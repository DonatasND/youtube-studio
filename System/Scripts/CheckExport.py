"""Проверка экспорта студии. Подозрительные интервалы оцениваются по раскадровке."""
import argparse
import array
import json
import subprocess
import wave
from fractions import Fraction
from pathlib import Path

BIN = Path(__file__).resolve().parents[2] / "node_modules/@remotion/compositor-win32-x64-msvc"


def scan(video, stream, options, inspect):
    command = [BIN / "ffmpeg.exe", "-v", "error", "-xerror", "-i", video,
               "-map", stream, *options, "-"]
    with subprocess.Popen(command, stdout=subprocess.PIPE) as process:
        try:
            inspect(process.stdout)
        except Exception:
            process.kill()
            raise
        if process.wait():
            raise ValueError(f"Ошибка декодирования {stream}")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("video", type=Path, help="MP4 в каталоге Export проекта")
    parser.add_argument("--scale", type=Fraction, required=True)
    parser.add_argument("--audio", choices=["aac", "none"], required=True)
    parser.add_argument("--av-ms", type=int, help="Допуск расхождения границ дорожек, мс")
    args = parser.parse_args()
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

    def check(key, actual, expected):
        if actual != expected:
            errors.append(f"{key}: {actual} (ожидалось {expected})")

    check("Контейнер MP4", "mp4" in metadata["format"]["format_name"].split(",") and video.suffix.lower() == ".mp4", True)
    check("Project.durationInFrames", project.get("durationInFrames", frames), frames)
    check("Видео", [s["codec_name"] for s in streams if s["codec_type"] == "video"], ["h264"])
    sound = [s for s in streams if s["codec_type"] == "audio"]
    check("Аудио", [s["codec_name"] for s in sound], [] if args.audio == "none" else ["aac"])
    if not any(s["codec_type"] == "video" for s in streams):
        raise ValueError("Нет видео")
    v = next(s for s in streams if s["codec_type"] == "video")
    for key in ("width", "height"):
        check(key, v[key], project[key] * args.scale)
    for key in ("avg_frame_rate", "r_frame_rate"):
        check(key, Fraction(v[key]), fps)
    if abs(float(v["start_time"])) > Fraction(v["time_base"]):
        errors.append("Видео не начинается на нулевой отметке")
    if abs(float(v["duration"]) - frames / fps) > Fraction(v["time_base"]) + 1e-6:
        errors.append("Длительность видео расходится с суммой сцен более чем на тик контейнера")
    print(project["id"], v["width"], v["height"], v["avg_frame_rate"], v["duration"], "s")

    def picture(pipe):
        # Один декодированный PNG соответствует одному кадру.
        start = count = 0
        previous = None
        longest = (0, 0)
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
                if header[4:] == b"IDAT":
                    current.extend(block)
                if header[4:] == b"IEND":
                    break
            if current != previous:
                start = count
            previous = current
            if count - start + 1 > longest[0]:
                longest = (count - start + 1, start)
            count += 1
        check("Декодированные кадры", count, frames)
        print("Кадры", count, "макс. серия одинаковых миниатюр, длина и начало", longest)

    scan(video, "v:0", ["-vsync", "0", "-vf", "scale=96:54", "-c:v", "png", "-f", "image2pipe"], picture)
    for i, a in enumerate(sound):
        start_delta = float(a["start_time"]) - float(v["start_time"])
        end_delta = start_delta + float(a["duration"]) - float(v["duration"])
        print("A/V начало и конец, мс", round(start_delta*1000, 3), round(end_delta*1000, 3))
        if args.av_ms is not None and max(abs(start_delta), abs(end_delta))*1000 > args.av_ms:
            errors.append(f"Рассинхронизация границ a:{i}")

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
                    silent = silent + 1 if level == 0 else 0
                    offset += 1
                    if silent > longest[0]:
                        longest = (silent, offset-silent)
                if peak == 0:
                    errors.append("Полностью пустая аудиодорожка")
                print("Пик PCM16", peak, "отсчёты на пределе", rail,
                      "макс. цифровая тишина, длина и начало в окнах ~10 мс", longest)

        scan(video, f"a:{i}", ["-c:a", "pcm_s16le", "-f", "wav"], audio)
    if errors:
        raise ValueError(" / ".join(errors))
    print("Технические параметры совпали. Сверьте изображение, паузы и звук с планом.")


if __name__ == "__main__":
    main()
