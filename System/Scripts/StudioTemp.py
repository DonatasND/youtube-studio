"""Private scratch space for one Windows CLI invocation."""
import ctypes as ct
import os
import re
import shutil
import stat
import subprocess
import sys
import time
import uuid
from contextlib import contextmanager
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / "System/Temp/Operations"
# Observed SevenMinutes webpack bundle, not a minimum for every project.
BUNDLE = 2_016_789_051
SCRATCH = re.compile(
    r"(?:remotion-webpack-bundle-|puppeteer_dev_chrome_profile-|remotion-shm-probe-|react-motion-render)[a-zA-Z0-9]{6}"
    r"|remotion-(?:v[\d.]+-assets|large-audio-mixing)[a-z0-9]{10}")


class StorageBlocked(OSError):
    """Explicit safety refusal, distinct from an unexpected I/O failure."""


def space(free, bundling, *, notice=print):
    if not free:
        raise StorageBlocked("на диске студии нет свободного места")
    if bundling and free < BUNDLE:
        notice(f"[Предупреждение] Свободно {free/2**30:.2f} ГиБ, меньше сборки SevenMinutes ({BUNDLE/2**30:.2f} ГиБ). Видео и кеш требуют дополнительного места.")


kernel = ct.WinDLL("kernel32", use_last_error=True)
kernel.CreateJobObjectW.restype = ct.c_void_p


def process_group(*, notice=print):
    # Attach before spawning anything. Descendants inherit membership even
    # when their immediate parent exits. Never kill a job on handle close.
    job = ct.c_void_p(kernel.CreateJobObjectW(None, None))
    if job and kernel.AssignProcessToJobObject(job, ct.c_void_p(-1)):
        return job
    if job:
        kernel.CloseHandle(job)
    notice("[Предупреждение] Не удалось изолировать дерево процессов. Автоочистка отключена.")
    return None


def alone(job):
    # JOBOBJECT_BASIC_ACCOUNTING_INFORMATION: four LARGE_INTEGERs, four DWORDs.
    counts = (ct.c_uint32 * 12)()
    for _ in range(21):
        if not job or not kernel.QueryInformationJobObject(job, 1, ct.byref(counts), ct.sizeof(counts), None):
            return False
        if counts[10] == 1:
            return True
        time.sleep(.1)
    return False


def linked(path):
    return bool(path.lstat().st_file_attributes & stat.FILE_ATTRIBUTE_REPARSE_POINT)


def cleanup(folder, identity, token, job, *, notice=print):
    marker = folder / "owner"
    if (not alone(job) or folder.parent != BASE or folder.resolve() != folder
            or not os.path.samestat(identity, folder.stat()) or linked(marker)
            or marker.read_text("ascii") != token):
        notice(f"[Предупреждение] Процессы активны или принадлежность не подтверждена. Сохранено {folder}")
        return
    unknown = False
    for item in list(folder.iterdir()):
        if item == marker:
            continue
        if not SCRATCH.fullmatch(item.name) or linked(item) or not item.is_dir():
            unknown = True
            continue
        if item.name.startswith("remotion-webpack-bundle-") and any(
                not re.fullmatch(r"(?:\d+\.)?bundle\.js(?:\.map)?|index\.html|favicon\.ico|[0-9a-f]{16}\.[a-z0-9]+", p.name)
                or not p.is_file() for p in item.iterdir()):
            unknown = True
            continue
        # Never traverse junctions, including nested ones.
        for parent, dirs, files in os.walk(item, onerror=raise_error):
            if any(linked(Path(parent) / name) or name.lower() in {
                    "export", "render.json", "render.log", "render.lock", "elevenlabs.json",
                    "receipts", "report.md"} or name.lower().startswith(".narration-")
                    or name.lower().endswith((".mp4", ".mov", ".webm")) for name in dirs + files):
                unknown = True
                break
        else:
            shutil.rmtree(item)
    if unknown:
        notice(f"[Предупреждение] Неопознанные или защищённые данные сохранены в {folder}")
        return
    marker.unlink()
    folder.rmdir()


def raise_error(error):
    raise error


@contextmanager
def operation(kind, *, notice=print):
    if kind not in ("render", "studio", "qa"):
        raise ValueError("Неизвестная операция")
    if BASE.resolve() != BASE:
        raise StorageBlocked("временный путь перенаправлен")
    space(shutil.disk_usage(ROOT).free, kind != "qa", notice=notice)
    BASE.mkdir(parents=True, exist_ok=True)
    for other in BASE.iterdir():
        # Windows PowerShell 5.1 turns native stderr into ErrorRecord under 2>&1.
        notice(f"[Предупреждение] Параллельная операция или остаток, оставлено без изменений — {other}", flush=True)
    if kind != "qa":
        for name in ("remotion-webpack-bundle-*", "react-motion-render*"):
            for other in BASE.parent.glob(name):
                notice(f"[Предупреждение] Возможная прежняя сборка, оставлена без изменений — {other}", flush=True)
    job = process_group(notice=notice)
    folder = BASE / (kind + "-" + uuid.uuid4().hex)
    folder.mkdir()
    identity = folder.stat()
    token = f"{os.getpid()} {uuid.uuid4().hex}"
    (folder / "owner").write_text(token, encoding="ascii")
    old = {key: os.getenv(key) for key in ("TEMP", "TMP", "TMPDIR")}
    try:
        os.environ.update(dict.fromkeys(old, str(folder)))
        yield folder
    finally:
        for key, value in old.items():
            if value is None:
                os.environ.pop(key, None)
            else:
                os.environ[key] = value
        try:
            cleanup(folder, identity, token, job, notice=notice)
        except (OSError, UnicodeError) as error:
            notice(f"[Предупреждение] Очистка не завершена — {folder} ({error})")
        finally:
            if job:
                kernel.CloseHandle(job)


if __name__ == "__main__":
    from FilmVoice import InvalidVoice, preflight

    try:
        for config in (ROOT / "Channels").glob("*/Projects/*/Project.json"):
            preflight(config.parent)
    except InvalidVoice as error:
        sys.exit(f"[Заблокировано] FilmVoice — {error}")
    except (OSError, KeyError, ValueError, subprocess.CalledProcessError) as error:
        sys.exit(f"[Ошибка] FilmVoice — {error}")
    with operation("studio" if sys.argv[1] == "studio" else "render"):
        try:
            sys.exit(subprocess.call(["node", ROOT / "node_modules/@remotion/cli/remotion-cli.js", *sys.argv[1:]]))
        except KeyboardInterrupt:
            sys.exit(130)
