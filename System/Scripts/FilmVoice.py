"""Verify or explicitly publish the single speech track used by a film."""
import argparse
import hashlib
import io
import json
import re
import struct
import subprocess
import tempfile
import wave
from pathlib import Path

from CheckExport import BIN

ROOT = Path(__file__).resolve().parents[2]
CACHE = ROOT / "System/Cache/FilmVoice"
FFMPEG = BIN / "ffmpeg.exe"
RATE = 48000


class InvalidVoice(ValueError):
    pass


def check(condition, message):
    if not condition:
        raise InvalidVoice(message)


def digest(path):
    with path.open("rb") as stream:
        return hashlib.file_digest(stream, "sha256").hexdigest()


def inputs(project):
    meta = json.loads((project / "Project.json").read_text("utf-8-sig"))
    fps = meta["fps"]
    frames = meta["durationInFrames"]
    check(type(fps) is int and fps > 0 and RATE % fps == 0, "FPS несовместим с 48 кГц")
    check(type(frames) is int and 0 < frames * (RATE // fps) * 2 < 2**32 - 36
          and frames == sum(s["durationInFrames"] for s in meta["scenes"]),
          "Длительность не совпадает с суммой сцен")
    timeline = (project / "Scenes/Timeline.ts").read_text("utf-8-sig")
    matches = re.findall(r"^export\s+const\s+speech\s*=\s*([^;]+);", timeline, re.M)
    check(len(matches) == 1, "Нужен один export const speech = [...]; в Timeline.ts")
    clips = json.loads(matches[0])
    check(isinstance(clips, list) and clips, "Нет речевых диапазонов")
    source_end = end = 0
    for i, row in enumerate(clips, 1):
        check(isinstance(row, list) and len(row) == 3 and all(type(v) is int for v in row),
              f"Диапазон {i} — нужны три целых числа")
        start, source, length = row
        check(source == source_end and start >= end and length > 0 and start + length <= frames,
              f"Диапазон {i} — пропуск, перекрытие или неверная длина")
        source_end, end = source + length, start + length
    check(meta["audio"] == "Audio/Narration.mp3", "Ожидается мастер Audio/Narration.mp3")
    master = project / meta["audio"]
    signature = digest(master)
    alignment = json.loads((master.parent / "Alignment.json").read_text("utf-8-sig"))
    check(signature == alignment["audioHash"], "Мастер не соответствует Alignment.json")
    return signature, frames, RATE // fps, clips, meta.get("filmVoiceSha256")


def decode(master):
    data = subprocess.check_output([FFMPEG, "-nostdin", "-v", "error", "-xerror", "-i", master,
                                    "-vn", "-ar", str(RATE), "-ac", "1", "-c:a", "pcm_s16le", "-f", "wav", "-"])
    with wave.open(io.BytesIO(data)) as wav:
        check((wav.getnchannels(), wav.getsampwidth(), wav.getframerate()) == (1, 2, RATE),
              "Декодер не вернул PCM16 mono 48 кГц")
        return wav.readframes(wav.getnframes())


def blocks(pcm, frames, step, clips):
    stride = 2 * step
    count = clips[-1][1] + clips[-1][2]
    check(len(pcm) % 2 == 0 and (count - 1) * stride < len(pcm) <= count * stride,
          "Шкала должна покрывать мастер до последнего неполного кадра включительно")
    cursor = 0
    for start, source, length in clips:
        yield bytes(start * stride - cursor)
        speech = memoryview(pcm)[source * stride:(source + length) * stride]
        yield speech
        cursor = start * stride + len(speech)
    yield bytes(frames * stride - cursor)


def prepare(project, *, build=False, replace=False, approved=False):
    project = project.resolve()
    target = project / "Audio/FilmVoice.wav"
    check(target.resolve() == target and not target.is_symlink(), "Перенаправленный путь FilmVoice")
    before = inputs(project)
    _, frames, step, clips, pinned = before
    if approved or pinned is not None:
        check(isinstance(pinned, str) and re.fullmatch("[0-9a-f]{64}", pinned),
              "Нужен утверждённый filmVoiceSha256 в Project.json (64 строчных hex-символа)")
    current = digest(target) if target.exists() else None
    if not current and not build:
        raise InvalidVoice(f"{project.name}: отсутствует FilmVoice.wav, выполните --build")
    # A disposable fingerprint, never a second edit list. A cache miss requires full PCM verification.
    key = hashlib.sha256(json.dumps([digest(Path(__file__)), digest(FFMPEG), before]).encode()).hexdigest()
    stamp = CACHE / key
    if current and stamp.is_file() and stamp.read_text("ascii") == current and pinned in (None, current):
        return current
    pcm = decode(target.with_name("Narration.mp3"))

    def verify(path):
        size = frames * step * 2
        if path.stat().st_size != 44 + size:
            return False
        with path.open("rb") as stream:
            expected = struct.pack("<4sI8sIHHIIHH4sI", b"RIFF", size + 36, b"WAVEfmt ", 16,
                                   1, 1, RATE, RATE * 2, 2, 16, b"data", size)
            return stream.read(44) == expected and all(
                stream.read(len(chunk)) == chunk for chunk in blocks(pcm, frames, step, clips))

    if current and verify(target):
        result = current
    else:
        check(build and (not current or replace),
              f"{project.name}: FilmVoice повреждена или устарела. Проверьте входы перед --build --replace")
        with tempfile.NamedTemporaryFile(dir=target.parent, suffix=".tmp", delete=False) as file:
            temp = Path(file.name)
        try:
            with wave.open(str(temp), "wb") as wav:
                wav.setparams((1, 2, RATE, frames * step, "NONE", ""))
                for chunk in blocks(pcm, frames, step, clips):
                    wav.writeframesraw(chunk)
            check(verify(temp), "Проверка PCM или тишины не пройдена")
            result = digest(temp)
            check(pinned in (None, result), "SHA-256 отличается от утверждённого")
            check(inputs(project) == before and (digest(target) if target.exists() else None) == current,
                  "Исходники или дорожка изменились во время сборки")
            if current is None:
                temp.rename(target)  # Windows refuses to overwrite a newly appeared file.
            else:
                temp.replace(target)
        finally:
            temp.unlink(missing_ok=True)
    check(pinned in (None, result), "SHA-256 отличается от утверждённого")
    CACHE.mkdir(parents=True, exist_ok=True)
    stamp.write_text(result, "ascii")
    return result


def preflight(project):
    audio = project / "Scenes/Audio.tsx"
    if ((project / "Audio/FilmVoice.wav").exists()
            or (audio.is_file() and "FilmVoice.wav" in audio.read_text("utf-8-sig"))
            or '"filmVoiceSha256"' in (project / "Project.json").read_text("utf-8-sig")):
        prepare(project)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("project", type=Path)
    parser.add_argument("--build", action="store_true")
    parser.add_argument("--replace", action="store_true")
    parser.add_argument("--approved", action="store_true", help="Требовать утверждённый filmVoiceSha256")
    args = parser.parse_args()
    try:
        print("[Успешно] FilmVoice SHA-256", prepare(args.project, build=args.build, replace=args.replace,
                                                  approved=args.approved))
    except InvalidVoice as error:
        parser.exit(1, f"[Заблокировано] FilmVoice — {error}\n")
    except (OSError, KeyError, ValueError, subprocess.CalledProcessError) as error:
        parser.exit(1, f"[Ошибка] FilmVoice — {error}\n")
