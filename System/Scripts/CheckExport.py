"""Проверка экспорта студии. Подозрительные интервалы оцениваются по раскадровке."""
import argparse
import array
import json
import math
import re
import subprocess
import sys
import traceback
import wave
import zlib
from fractions import Fraction
from pathlib import Path

BIN = Path(__file__).resolve().parents[2] / "node_modules/@remotion/compositor-win32-x64-msvc"


STATUS_RU = {
    "PASS": "Успешно", "CONDITIONAL PASS": "Условно принято", "REVIEW": "Требует проверки",
    "FAIL": "Не пройдено", "STOP": "Заблокировано", "WARNING": "Предупреждение",
    "ERROR": "Ошибка", "RUNNING": "Выполняется", "NOT RUN": "Не выполнялось",
    "N/A": "Не применимо", "SKIPPED": "Пропущено", "ABORTED": "Прервано",
}

CHECKS = {
    "file": "Чтение файла и контейнер MP4", "video": "Видеокодек",
    "tracks": "Аудиопотоки", "size": "Разрешение", "fps": "Частота кадров",
    "duration": "Начало и длительность видео", "pts": "Временные отметки PTS",
    "frames": "Количество кадров", "BLACK": "Тёмные кадры", "STATIC": "Повтор кадров ≥ 1 с",
    "codec": "Аудиокодек", "rate": "Частота дискретизации", "sync": "Синхронизация аудио и видео",
    "pcm": "Уровень PCM16", "SILENCE": "Цифровая тишина ≥ 0,5 с",
    "level": "Integrated LUFS", "peak": "True Peak", "decode": "Целостность потоков и полное декодирование",
}
AUDIO = ("codec", "rate", "sync", "pcm", "SILENCE", "level", "peak")


class MaterialError(ValueError):
    """Confirmed profile violation, distinct from an incomplete inspection."""


def scan(video, stream, options, inspect):
    command = [BIN / "ffmpeg.exe", "-v", "error", "-xerror", "-i", video,
               "-map", stream, *options, "-"]
    with subprocess.Popen(command, stdout=subprocess.PIPE) as process:
        try:
            inspect(process.stdout)
        except BaseException:
            process.kill()
            raise
        if code := process.wait():
            raise RuntimeError(f"Ошибка декодирования {stream}, код FFmpeg {code}")


def check_pts(video, frames, fps, tick):
    # Decoded presentation order, not packet order (H.264 B-frames).
    raw = subprocess.check_output([BIN / "ffprobe.exe", "-v", "error", "-select_streams", "v:0",
                                   "-show_frames", "-show_entries", "frame=pts,best_effort_timestamp",
                                   "-of", "json", video])
    rows = json.loads(raw)["frames"]
    if len(rows) != frames:
        raise MaterialError(f"PTS: {len(rows)} кадров вместо {frames}")
    prev = None
    for i, row in enumerate(rows):
        stamp = row.get("pts", row.get("best_effort_timestamp"))
        if stamp is None or (prev is not None and stamp <= prev) or abs(stamp*tick-i/fps) > tick:
            raise MaterialError(f"PTS: кадр {i}, отметка {stamp}, шаг {tick}")
        prev = stamp



def loudness(video):
    result = subprocess.run([BIN / "ffmpeg.exe", "-hide_banner", "-nostats", "-xerror", "-i", video,
                             "-map", "0:a:0", "-af", "loudnorm=I=-16:TP=-1.5:print_format=json",
                             "-f", "null", "-"], stderr=subprocess.PIPE)
    if result.returncode:
        sys.stderr.buffer.write(result.stderr)
        result.check_returncode()
    match = re.search(rb'\{[^{}]*"input_i"[^{}]*\}', result.stderr)
    if not match:
        raise ValueError("Нет измерений громкости AAC")
    levels = json.loads(match[0])
    return float(levels["input_i"]), float(levels["input_tp"])


def audio_status(level, peak):
    # Compare endpoints directly, avoiding subtraction at the 0.1 LUFS boundary.
    status = "PASS" if -17 <= level <= -15 else "REVIEW" if -17.1 <= level <= -14.9 else "STOP"
    return status, "PASS" if math.isfinite(peak) and peak <= -1.5 else "STOP"


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video", type=Path, help="MP4 в каталоге Export проекта")
    parser.add_argument("--scale", type=Fraction, required=True)
    parser.add_argument("--audio", choices=["aac", "none"], required=True)
    parser.add_argument("--av-ms", type=int, help="Допуск расхождения границ дорожек, мс")
    parser.add_argument("--events", action="store_true", help=argparse.SUPPRESS)
    args = parser.parse_args()

    def event(key, status="RUNNING", value=""):
        if args.events:
            print("QA_EVENT", json.dumps(dict(key=key, status=status, value=value)), flush=True)

    event("file")
    if args.scale <= 0 or (args.audio == "aac" and (args.av_ms is None or args.av_ms < 0)):
        parser.error("Нужен положительный масштаб и для AAC неотрицательный --av-ms")
    video = args.video.resolve()
    project = json.loads((video.parents[1] / "Project.json").read_text(encoding="utf-8-sig"))
    fps = Fraction(str(project["fps"]))
    durations = [s["durationInFrames"] for s in project["scenes"]]
    frames = sum(durations)
    if not durations or any(type(n) is not int or n <= 0 for n in durations) or fps <= 0:
        raise ValueError("Некорректная шкала проекта")
    result = subprocess.check_output([BIN / "ffprobe.exe", "-v", "error", "-show_streams", "-show_format",
                                      "-of", "json", video])
    metadata = json.loads(result)
    streams = metadata["streams"]
    errors = []

    def check(key, actual, expected, name=None):
        if name:
            value = actual[0] if isinstance(actual, list) and len(actual) == 1 else actual
            event(name, "PASS" if actual == expected else "STOP", "MP4" if name == "file" and actual else str(value))
        if actual != expected:
            errors.append(f"{key}: {actual} (ожидалось {expected})")

    is_mp4 = "mp4" in metadata["format"]["format_name"].split(",") and video.suffix.lower() == ".mp4"
    check("Контейнер MP4", is_mp4, True, "file")
    check("Project.durationInFrames", project.get("durationInFrames", frames), frames)
    check("Видео", [s["codec_name"] for s in streams if s["codec_type"] == "video"], ["h264"], "video")
    sound = [s for s in streams if s["codec_type"] == "audio"]
    check("Аудиопотоки", len(sound), int(args.audio == "aac"), "tracks")
    if args.audio == "none":
        for name in AUDIO:
            event(name, "N/A")
    check("Аудио", [s["codec_name"] for s in sound], [] if args.audio == "none" else ["aac"],
          "codec" if sound and args.audio == "aac" else None)
    if not any(s["codec_type"] == "video" for s in streams):
        raise MaterialError("Нет видео")
    v = next(s for s in streams if s["codec_type"] == "video")
    event("size")
    before = len(errors)
    for key in ("width", "height"):
        check(key, v[key], project[key] * args.scale)
    event("size", "STOP" if len(errors) > before else "PASS", f"{v['width']} × {v['height']}")
    event("fps")
    before = len(errors)
    for key in ("avg_frame_rate", "r_frame_rate"):
        check(key, Fraction(v[key]), fps)
    event("fps", "STOP" if len(errors) > before else "PASS", str(Fraction(v["avg_frame_rate"])) + " FPS")
    event("duration")
    before = len(errors)
    if abs(float(v["start_time"])) > Fraction(v["time_base"]):
        errors.append("Видео не начинается на нулевой отметке")
    if abs(float(v["duration"]) - frames / fps) > Fraction(v["time_base"]) + 1e-6:
        errors.append("Длительность видео расходится с суммой сцен более чем на тик контейнера")
    print(project["id"], v["width"], v["height"], v["avg_frame_rate"], v["duration"], "s")
    event("duration", "STOP" if len(errors) > before else "PASS", v["duration"] + " с")
    event("pts")
    check_pts(video, frames, fps, Fraction(v["time_base"]))
    print("PTS OK" if args.events else "PTS — " + STATUS_RU["PASS"], frames)
    event("pts", "PASS")
    event("decode")
    warnings = []

    def warn(kind, start, end, rate):
        event(kind, "WARNING", f"{float(start/rate):.3f}–{float(end/rate):.3f} с")
        warnings.append(f"{kind} [{start/rate:.3f}, {end/rate:.3f}) s")

    def picture(pipe):
        # Один декодированный PNG соответствует одному кадру.
        start = count = 0
        previous = None
        longest = (0, 0)
        dark = None
        while signature := pipe.read(8):
            if signature != b"\x89PNG\r\n\x1a\n":
                raise ValueError("Нарушена граница кадра PNG")
            current = bytearray()
            while True:
                header = pipe.read(8)
                size = int.from_bytes(header[:4], "big") + 4
                block = pipe.read(size)
                if len(header) != 8 or len(block) != size:
                    raise ValueError("Оборван кадр PNG")
                # PNG CRC covers the chunk type and payload, outside the zlib stream.
                data = block[:-4]
                if zlib.crc32(header[4:] + data) != int.from_bytes(block[-4:], "big"):
                    raise ValueError(f"Ошибка CRC блока PNG, кадр {count}")
                if header[4:] == b"IDAT":
                    current.extend(data)
                if header[4:] == b"IEND":
                    break
            if not current:
                raise ValueError(f"Пустой PNG, кадр {count}")
            # Gray8, PNG predictor disabled. Each row begins with a zero filter byte.
            raw = zlib.decompress(current)
            if len(raw) != 97*54 or any(raw[::97]):
                raise ValueError(f"Неожиданный формат миниатюры, кадр {count}")
            if max(raw) <= 12:
                if dark is None:
                    dark = count
            elif dark is not None:
                warn("BLACK", dark, count, fps)
                dark = None
            if current != previous:
                if count-start >= fps:
                    warn("STATIC", start, count, fps)
                start = count
            previous = current
            if count - start + 1 > longest[0]:
                longest = (count - start + 1, start)
            count += 1
        if dark is not None:
            warn("BLACK", dark, count, fps)
        if count-start >= fps:
            warn("STATIC", start, count, fps)
        check("Декодированные кадры", count, frames, "frames")
        print("Кадры", count, "макс. серия одинаковых миниатюр, длина и начало", longest)

    scan(video, "v:0", ["-vsync", "0", "-vf", "scale=96:54", "-pix_fmt", "gray", "-c:v", "png",
                         "-pred", "none", "-f", "image2pipe"], picture)
    def intervals(kind):
        event(kind, "REVIEW" if any(w.startswith(kind) for w in warnings) else "PASS")

    intervals("BLACK")
    intervals("STATIC")
    for i, a in enumerate(sound):
        check("Частота AAC", int(a["sample_rate"]), 48000, "rate" if args.audio == "aac" else None)
        before = len(errors)
        start_delta = float(a["start_time"]) - float(v["start_time"])
        end_delta = start_delta + float(a["duration"]) - float(v["duration"])
        print("A/V начало и конец, мс", round(start_delta*1000, 3), round(end_delta*1000, 3))
        if args.av_ms is not None and max(abs(start_delta), abs(end_delta))*1000 > args.av_ms:
            errors.append(f"Рассинхронизация границ a:{i}")

        if args.av_ms is not None and args.audio == "aac":
            event("sync", "STOP" if len(errors) > before else "PASS",
                  f"{start_delta*1000:.2f} / {end_delta*1000:.2f} мс")
        def audio(pipe):
            # У канала Windows нет позиционирования, включая пропуск метаданных WAV.
            class Stream:
                read = pipe.read

            with wave.open(Stream(), "rb") as wav:
                peak = rail = silent = 0
                longest = (0, 0)
                offset = 0
                while data := wav.readframes(wav.getframerate() // 100):
                    samples = array.array("h", data)
                    level = max(abs(min(samples)), max(samples))
                    peak = max(peak, level)
                    rail += samples.count(-32768) + samples.count(32767)
                    if level and silent >= 50:
                        warn("SILENCE", offset-silent, offset, 100)
                    silent = silent + 1 if level == 0 else 0
                    offset += 1
                    if silent > longest[0]:
                        longest = (silent, offset-silent)
                if silent >= 50:
                    warn("SILENCE", offset-silent, offset, 100)
                if peak == 0:
                    errors.append("Полностью пустая аудиодорожка")
                if rail:
                    event("pcm", "WARNING", f"{rail} отсчётов на пределе")
                    warnings.append(f"PCM16: {rail} отсчётов на пределе")
                if args.audio == "aac":
                    event("pcm", "STOP" if not peak else "REVIEW" if rail else "PASS", str(peak))
                print("Пик PCM16", peak, "отсчёты на пределе", rail,
                      "макс. цифровая тишина, длина и начало в окнах ~10 мс", longest)

        scan(video, f"a:{i}", ["-c:a", "pcm_s16le", "-f", "wav"], audio)
    event("decode", "PASS")
    if sound and args.audio == "aac":
        intervals("SILENCE")
        event("level")
        level, peak = loudness(video)
        print("AAC", level, "LUFS", peak, "dBTP")
        level_status, peak_status = audio_status(level, peak)
        if level_status == "REVIEW":
            reason = f"{level} LUFS вне −17…−15, отклонение до 0,1 LUFS. Прослушать и записать решение владельца в Report.md"
            warnings.append("level " + reason)
            event("level", "WARNING", reason)
        event("level", level_status, f"{level} LUFS")
        event("peak", peak_status, f"{peak} dBTP")
        if "STOP" in (level_status, peak_status):
            errors.append("Громкость AAC вне профиля −16 ±1 LUFS / ≤ −1,5 dBTP")
    for item in warnings:
        if args.events:
            print("REVIEW", item)
        else:
            kind, _, detail = item.partition(" ")
            print(f'[{STATUS_RU["WARNING"]}]', CHECKS.get(kind, kind), detail)
    if errors:
        raise MaterialError(" / ".join(errors))
    result = "REVIEW" if warnings else "PASS"
    print("QA", result if args.events else STATUS_RU[result])
    print("Сверьте изображение, паузы и звук с планом.")


def cli():
    from StudioTemp import operation
    try:
        with operation("qa"):
            main()
    except MaterialError:
        if "--events" in sys.argv:
            print("QA STOP", flush=True)
        raise
    except KeyboardInterrupt:
        traceback.print_exc()
        sys.exit(130)


if __name__ == "__main__":
    cli()
