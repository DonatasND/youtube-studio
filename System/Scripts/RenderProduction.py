"""Local Windows render and repeatable Export QA. Run from the studio root."""
import argparse
import errno
from contextlib import ExitStack
import hashlib
import json
import math
import msvcrt
import os
import re
import shutil
import time
import traceback
import subprocess
from CheckExport import BIN, CHECKS, AUDIO, STATUS_RU
from StudioTemp import StorageBlocked, operation
from AudioLibrary import project_check
from FilmVoice import InvalidVoice, preflight
import sys
import uuid
from datetime import datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
ENTRY = ROOT / "Engine/Renderer/index.tsx"
CLI = ROOT / "node_modules/@remotion/cli/remotion-cli.js"
PROFILE = ["--scale=1", "--crf=18", "--concurrency=2", "--x264-preset=fast",
           "--codec=h264", "--audio-codec=aac", "--hardware-acceleration=disable"]


class Blocked(ValueError):
    """An explicit validation or safety decision."""


class FilmParser(argparse.ArgumentParser):
    def error(self, message):
        raise Blocked(message)


def require(ok, message):
    if not ok:
        raise Blocked(message)


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def read(path):
    return json.loads(path.read_text(encoding="utf-8-sig"))


def safe(path):
    require(path.is_relative_to(ROOT) and path == path.resolve() and ".." not in path.parts,
            f"Недопустимый путь: {path}")
    return path


def project_for(key, cid):
    require(re.fullmatch(r"[A-Za-z0-9_-]+/[0-9]{3}", key), "Укажите канал/номер, например NeZdes/NNN")
    channel, number = key.split("/")
    require(re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9-]*", cid) and cid != "TechnicalTest", "Неверный ID")
    base = safe(ROOT / "Channels" / channel)
    projects = list((base / "Projects").glob(number + " - *"))
    require(len(projects) == 1, "Не найден единственный проект с этим номером")
    project = safe(projects[0])
    require(read(project / "Project.json")["id"] == cid, "ID не совпадает с Project.json")
    registry = (base / "Compositions.tsx").read_text(encoding="utf-8")
    source = re.escape("./Projects/" + project.name + "/Project.json")
    match = re.search(r"""import\s+(\w+)\s+from\s+['"]""" + source + """['"]""", registry)
    require(match and re.search(r"<Composition\s+[^>]*?\bid\s*=\s*\{\s*" + match[1] + r"\.id\s*\}", registry),
            "Нет регистрации Composition через ID проекта")
    require(f"/{channel}/Compositions" in ENTRY.read_text(encoding="utf-8"), "Канал не подключён")
    for item in ["Script.md", "Storyboard.md", "Scenes", "Audio/Narration.mp3"]:
        require((project / item).exists(), f"Отсутствует {item}")
    if read(project / "Project.json").get("narration"):
        require((project / "Audio/Alignment.json").is_file(), "Нет Audio/Alignment.json")
    return project


def fingerprint(project, entry):
    # Include source media and shared code. Exclude outputs, reports and scratch.
    roots = [project, entry, ROOT / "remotion.config.ts", ROOT / "package-lock.json", ROOT / "package.json"]
    if entry == ENTRY:
        channel = project.parents[1]
        roots += [ROOT / "Engine", ROOT / "Library", channel / "Library", channel / "Compositions.tsx"]
    h = hashlib.sha256()
    for root in roots:
        if root == ROOT / "Library":
            # Selected WAV hashes are verified separately before export.
            paths = sorted(p for child in root.iterdir() if child.name != "Audio"
                           for p in (child.rglob("*") if child.is_dir() else [child]))
        else:
            paths = sorted(root.rglob("*")) if root.is_dir() else [root]
        for path in paths:
            rel = path.relative_to(root)
            if not path.is_file() or "Export" in rel.parts or path.suffix == ".md" or any(
                    part.startswith(".narration-") for part in rel.parts):
                continue
            h.update(path.relative_to(ROOT).as_posix().encode() + b"\0" + bytes.fromhex(digest(path)))
    return h.hexdigest()


def now():
    return datetime.now().astimezone().isoformat(timespec="seconds")


def clock(seconds):
    m, s = divmod(int(seconds), 60)
    return f"{m//60:02}:{m%60:02}:{s:02}"


def show(status, message):
    label = " / ".join(STATUS_RU[part] for part in status.split(" / "))
    line = f"[{label}] {message}"
    # Classic Windows consoles do not necessarily support ANSI escapes.
    color_status = status.split(" / ")[0]
    if sys.stdout.isatty() and color_status in ("PASS", "STOP", "REVIEW", "WARNING"):
        import ctypes
        console = ctypes.windll.kernel32
        handle = console.GetStdHandle(-11)
        info = (ctypes.c_short * 11)()
        if console.GetConsoleScreenBufferInfo(handle, ctypes.byref(info)):
            color = {"PASS": 10, "REVIEW": 14, "WARNING": 14, "STOP": 12}[color_status]
            console.SetConsoleTextAttribute(handle, (info[4] & ~15) | color)
            try:
                print(line, flush=True)
            finally:
                console.SetConsoleTextAttribute(handle, info[4])
            return
    print(line, flush=True)


def progress(line, elapsed):
    line = re.sub(r"\x1b\[[\d;]*m", "", line.strip())
    if match := re.match(r"Bundling (\d+%)", line):
        return "Сборка " + match[1] + " · " + clock(elapsed)
    if line == "Getting composition":
        return "Загрузка композиции · " + clock(elapsed)
    match = re.match(r"(Rendered|Encoded) (\d+)/(\d+)", line)
    if not match:
        return
    n, total = map(int, match.group(2, 3))
    if not 0 <= n <= total or not total:
        return
    op = "Кадры" if match[1] == "Rendered" else "Кодирование"
    eta = re.search(r"time remaining: ([\dhms ]+)$", line)
    left = ""
    if eta and total > n >= max(30, total/10):
        left = " · осталось ≈ " + eta[1].translate(str.maketrans("hms", "чмс"))
    return f"{op} {100*n//total:3}% · {n}/{total} · {clock(elapsed)}{left}"


def qa_event(record, data):
    key, status, value = data["key"], data["status"], data["value"]
    if status == "RUNNING":
        record["current"] = key
    elif status == "WARNING":
        record["warnings"].append(data)
    else:
        if record["current"] == key:
            record["current"] = None
        check = record["checks"][key]
        if check["status"] != "STOP":
            check.update(status=status, value=value)


def temp_notice(record, line, *, flush=True):
    notices = record.setdefault("tempNotices", [])
    if line in notices:
        return
    notices.append(line)
    routine = ("[Предупреждение] Параллельная операция или остаток,",
               "[Предупреждение] Возможная прежняя сборка,")
    if record.get("verbose") or not line.startswith(routine):
        print(line, flush=flush)
    elif not any(item.startswith(routine) for item in notices[:-1]):
        show("WARNING", "Есть другие временные каталоги. Оставлены без изменений, подробности в журнале.")


def execute(cmd, log, record, render=False):
    started = time.monotonic()
    last = -1
    tty = sys.stdout.isatty()
    milestones = set()
    with log.open("a", encoding="utf-8") as out:
        print(now(), *cmd, file=out, flush=True)
        with subprocess.Popen(cmd, cwd=ROOT, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                              encoding="utf-8", errors="replace",
                              env={**os.environ, "PYTHONIOENCODING": "utf-8"}) as child:
            try:
                for line in child.stdout:
                    out.write(line)
                    out.flush()
                    if not render and line.startswith("[Предупреждение]"):
                        temp_notice(record, line.rstrip())
                    elif render:
                        elapsed = time.monotonic() - started
                        message = progress(line, elapsed)
                        milestone = message.split()[0] if message else None
                        complete = message and ("100%" in message or message.startswith("Загрузка композиции"))
                        if message and ((complete and milestone not in milestones) or
                                        (tty and not complete and (elapsed-last >= 0.25 or last < 0))):
                            if complete:
                                milestones.add(milestone)
                            last = elapsed
                            if tty:
                                width = shutil.get_terminal_size().columns - 1
                                print("\r" + message[:width].ljust(width), end="", flush=True)
                            else:
                                print(message, flush=True)
                        if not record["cause"] and (error := re.search(r"\bError: ([^\x1b]+)", line)):
                            record["cause"] = "Причина из журнала — " + error[1].strip()[:180]
                        if re.match(r"^(?:\[warning\]|warning:|\[Предупреждение\])", line, re.I):
                            show("WARNING", line.strip())
                    elif line.startswith("QA_EVENT "):
                        qa_event(record, json.loads(line[9:]))
                    elif line.strip() in ("QA PASS", "QA REVIEW", "QA STOP"):
                        record["result"] = line.split()[1]
                    elif match := re.match(r"[\w.]+(?:Error|\.error): (.+)", line):
                        record["cause"] = match[1][:300]
                code = child.wait()
                record["renderCode" if render else "qaCode"] = code
                if code in (130, 0xC000013A, -1073741510):
                    raise KeyboardInterrupt
                return code
            except BaseException:
                if child.poll() is None:
                    child.kill()
                record["renderCode" if render else "qaCode"] = child.wait()
                raise
            finally:
                if tty and render and last >= 0:
                    print()


GROUPS = {
    "Целостность файла": ("file", "decode", "tracks"),
    "Параметры видео": ("video", "size", "fps", "duration", "pts", "frames"),
    "Параметры аудио": ("codec", "rate", "level", "peak"),
    "Синхронизация": ("sync",),
    "Визуальные аномалии": ("BLACK", "STATIC"),
    "Звуковые аномалии": ("pcm", "SILENCE"),
}


def group_status(checks, keys):
    states = {checks[key]["status"] for key in keys}
    issues = [status for status in ("STOP", "REVIEW", "NOT RUN") if status in states]
    return " / ".join(issues) or ("PASS" if "PASS" in states else "N/A")


def summary(record, state, log, diagnostic, verbose=False):
    status = record["status"]
    checks = record["checks"]
    params = []
    duration = checks["duration"].get("value")
    if duration:
        seconds = float(duration.split()[0])
        params.append(clock(round(seconds)) if math.isfinite(seconds) and seconds >= 1 else duration)
    params.extend(checks[k]["value"] for k in ("size", "fps") if checks[k].get("value"))
    params.extend(checks[k]["value"] for k in ("level", "peak") if checks[k].get("value"))
    if record["bytes"] is not None:
        size = record["bytes"] / 1048576
        params.append(f"{size:.1f} МиБ" if size >= 1 else f"{record['bytes']/1024:.1f} КиБ")
    if params:
        print("\nФИЛЬМ  " + " · ".join(params))
    if verbose:
        for key, check in checks.items():
            value = check.get("value")
            show(check["status"], CHECKS[key] + (" — " + value if value else ""))
    elif record["stage"] == "Export QA":
        skipped = []
        for label, keys in GROUPS.items():
            result = group_status(checks, keys)
            if result == "N/A":
                skipped.append(label.lower())
            else:
                show(result, label)
        if skipped:
            show("N/A", ", ".join(skipped))
    times = [f"{label} {clock(seconds) if seconds >= 1 else '<1 с'}"
             for label, seconds in record["times"].items() if seconds is not None]
    if times:
        print("\n" + " · ".join(times))
    errors = sum(c["status"] == "STOP" for c in checks.values())
    print("Ошибок:", max(errors, int(status == "STOP" and record.get("failure") != "ABORTED")),
          " Предупреждений QA:", len(record["warnings"]))
    for key in dict.fromkeys(item["key"] for item in record["warnings"]):
        items = [item["value"] for item in record["warnings"] if item["key"] == key]
        if not verbose and len(items) > 1 and key in ("BLACK", "STATIC", "SILENCE"):
            show("WARNING", f"{CHECKS[key]} — интервалов {len(items)}, см. Render.json")
        else:
            for value in items:
                show("WARNING", CHECKS[key] + " — " + value)
    titles = {"PASS": "Технический контроль пройден", "REVIEW": "До публикации разберите предупреждения и зафиксируйте решение",
              "STOP": "Файл не допущен к публикации"}
    show(status, "ИТОГ — " + titles[status])
    if status == "STOP":
        show(record.get("failure") or "STOP", record["stage"] + " — " + record["error"])
        print("Файл без допуска" if record["bytes"] is not None else "Файл отсутствует", record["path"])
    else:
        print("Сохранён", record["path"])
    print("Журналы", state, log, sep="\n")
    if verbose:
        print("Коды процессов · рендер", record.get("renderCode"), "· QA", record.get("qaCode"))
    print("Код завершения:", record["exit"])
    if diagnostic:
        print("Тестовый режим · файлы выпуска не затронуты.")
    elif status == "STOP":
        print("Не публикуйте. Сообщите производственному агенту об остановке для разбора журнала.")
    else:
        print("Сообщите производственному агенту о завершении для проверки перед приёмкой.")


def run(project, cid, qa_only=False, *, entry=ENTRY, audio="aac", verbose=False, audit=None):
    started = time.monotonic()
    diagnostic = project.is_relative_to(ROOT / "System/Temp")
    print("\n[1/3] Подготовка ·", "Тест" if diagnostic else project.parents[1].name, "·", project.name, "·", cid, flush=True)
    project = safe(project)
    meta = read(project / "Project.json")
    require(meta["id"] == cid, "Неверная композиция")
    try:
        preflight(project)
    except InvalidVoice as error:
        raise Blocked(str(error)) from error
    if audit is not None:
        audit.extend([str(project), str(PROFILE), "audioLibrary " + str(meta.get("audioLibrary", []))])
    try:
        license_result = project_check(project, meta, audit=audit)
    except (UnicodeError, json.JSONDecodeError):
        raise
    except ValueError as exc:
        raise Blocked(f"Библиотека звука — {exc}") from exc
    if verbose and license_result:
        print(license_result, flush=True)
    else:
        show("PASS" if license_result else "N/A", "Библиотека звука")
    frames = sum(s["durationInFrames"] for s in meta["scenes"])
    require(frames == meta.get("durationInFrames", frames) and frames > 0 and meta["fps"] > 0,
            "Неверная длительность")
    print(f"{meta['width']} × {meta['height']} · {meta['fps']} FPS · {frames} кадров · H.264 · "
          + ("AAC" if audio == "aac" else "без звука"), flush=True)
    if verbose:
        print("Композиция", cid, *PROFILE)
    export = safe(project / "Export")
    export.mkdir(exist_ok=True)
    final = safe(export / "Production.mp4")
    state = safe(export / "Render.json")
    log = safe(export / "Render.log")
    with safe(export / "Render.lock").open("a+b") as lock, ExitStack() as scratch:
        lock.seek(0)
        try:
            msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
        except OSError as exc:
            if exc.errno not in (errno.EACCES, errno.EDEADLK, errno.EAGAIN):
                raise
            raise Blocked("Экспорт занят или недоступен. Проверьте другой запуск") from exc
        identity = dict(project=str(project), composition=cid, inputHash=fingerprint(project, entry),
                        profile=PROFILE, audio=audio, width=meta["width"], height=meta["height"],
                        fps=meta["fps"], frames=frames)
        prior = read(state) if state.exists() else {}
        ready = prior.get("render") == "OK"
        if ready or final.exists():
            require(ready and prior["identity"] == identity, "Экспорт защищён: отсутствует или устарел журнал")
            part = safe(export / ("Render-" + str(uuid.UUID(prior["token"])) + ".mp4"))
            video = final if final.exists() else part
            require(video.is_file() and digest(video) == prior["sha256"], "Файл отсутствует или изменён")
            record = prior
        else:
            require(not qa_only, "Нет подтверждённого рендера для QA")
            token = str(uuid.uuid4())
            video = safe(export / ("Render-" + token + ".mp4"))
            require(not video.exists(), "Занято имя временного файла")
            record = dict(identity=identity, token=token, render="RUNNING", renderStart=now(), renderCode=None)
        record.update(mode="qa" if qa_only else "film", started=now(), end=None, path=str(video),
                      qa="PENDING", qaCode=None, error=None, failure=None, exit=None,
                      status="RUNNING", stage="Рендер", current=None, result=None, cause=None,
                      warnings=[], tempNotices=[], verbose=verbose, licenses=license_result,
                      checks={k: {"status": "NOT RUN"} for k in CHECKS},
                      times={"Рендер": None, "Export QA": None}, reused=ready, bytes=None)
        # Enter before changing export journals. Buffer notices for an early refusal.
        logging_started = False

        def notice(line, **kwargs):
            if line in record["tempNotices"]:
                return
            if logging_started:
                with log.open("a", encoding="utf-8") as out:
                    print(line, file=out)
            elif audit is not None:
                audit.append(line)
            temp_notice(record, line, **kwargs)

        if not ready:
            if not CLI.is_file() or not shutil.which("node"):
                raise FileNotFoundError("Не найден Node.js или Remotion CLI")
            scratch.enter_context(operation("render", notice=notice))
        for tool in ("ffmpeg.exe", "ffprobe.exe"):
            if not (BIN / tool).is_file():
                raise FileNotFoundError(str(BIN / tool))
        def save(**fields):
            record.update(fields)
            tmp = safe(export / ("state-" + str(uuid.uuid4()) + ".tmp"))
            tmp.write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding="utf-8")
            tmp.replace(state)

        def finish(status, **fields):
            for key, check in record["checks"].items():
                if check["status"] == "NOT RUN":
                    if record["current"] == key:
                        check["status"] = "STOP"
                    elif audio == "none" and key in AUDIO:
                        check["status"] = "N/A"
            record["times"]["Всего"] = time.monotonic() - started
            save(status=status, end=now(), exit=130 if record["failure"] == "ABORTED" else int(status == "STOP"),
                 bytes=video.stat().st_size if video.is_file() else None, **fields)
            with log.open("a", encoding="utf-8") as out:
                print(now(), status, json.dumps(record, ensure_ascii=False), file=out)
            if record["stage"] == "Export QA":
                show(status, "[3/3] Export QA")
            summary(record, state, log, diagnostic, verbose)

        with log.open("a", encoding="utf-8") as out:
            print(now(), sys.argv, project, cid, PROFILE, license_result,
                  *record["tempNotices"], sep="\n", file=out)
        save()
        logging_started = True
        stage_start = time.monotonic()
        try:
            show("PASS", "Исходники проверены")
            if verbose:
                print("Журнал:", log, flush=True)
            if ready:
                show("N/A", "[2/3] Без рендера — повторный QA сохранённого файла")
            else:
                print("[2/3] Финальный рендер…", flush=True)
                with scratch.pop_all():
                    code = execute(["node", CLI, "render", entry, cid, video, *PROFILE], log, record, True)
                record["times"]["Рендер"] = time.monotonic() - stage_start
                save(renderCode=code, renderEnd=now())
                require(code == 0 and video.is_file() and video.stat().st_size,
                        f"Ошибка рендера, код {code}. " + (record["cause"] or "Не получен готовый MP4"))
                require(fingerprint(project, entry) == identity["inputHash"], "Исходники изменились")
                save(render="OK", sha256=digest(video))
                show("PASS", "[2/3] Финальный рендер")
            print("[3/3] Export QA…", flush=True)
            record["stage"] = "Export QA"
            stage_start = time.monotonic()
            qa = [sys.executable, "-B", "-X", "utf8", Path(__file__).with_name("CheckExport.py"),
                  video, "--scale", "1", "--audio", audio, "--events"]
            if audio == "aac":
                qa.extend(["--av-ms", str(math.ceil(1000/meta["fps"] + 1024000/48000))])
            save(qa="RUNNING", qaArgs=list(map(str, qa)))
            code = execute(qa, log, record)
            record["times"]["Export QA"] = time.monotonic() - stage_start
            save(qaCode=code)
            require(code == 0 and record["result"] in ("PASS", "REVIEW"),
                    f"Ошибка QA, код {code}. " + (record["cause"] or "Проверка не завершена"))
            require(all(c["status"] in (("N/A",) if audio == "none" and k in AUDIO else ("PASS", "REVIEW"))
                        for k, c in record["checks"].items()) and record["current"] is None,
                    "Неполные результаты QA")
            review = bool(record["warnings"]) or any(c["status"] == "REVIEW" for c in record["checks"].values())
            require(review == (record["result"] == "REVIEW"), "Противоречивый итог QA")
            require(digest(video) == record["sha256"] and fingerprint(project, entry) == identity["inputHash"],
                    "Результат или исходники изменились во время QA")
            if video != final:
                # Windows rename fails if the destination already exists.
                require(not final.exists(), "Итоговый файл уже существует")
                video.rename(final)
                video = final
            finish(record["result"], qa=record["result"], path=str(final))
            return record
        except (Exception, KeyboardInterrupt) as exc:
            with log.open("a", encoding="utf-8") as out:
                traceback.print_exc(file=out)
            failure = ("ABORTED" if isinstance(exc, KeyboardInterrupt) else
                       "STOP" if record["result"] == "STOP" else "ERROR")
            record["failure"] = failure
            if record["render"] != "OK":
                record.update(render=failure, renderEnd=now(), qa="NOT RUN")
                show("STOP", "[2/3] Финальный рендер")
                show("NOT RUN", "[3/3] Export QA")
            else:
                record.update(qa=failure)
            if record["times"][record["stage"]] is None:
                record["times"][record["stage"]] = time.monotonic() - stage_start
            finish("STOP", error="Прервано" if failure == "ABORTED" else str(exc) or type(exc).__name__)
            exc.reported = True
            raise


def main():
    parser = FilmParser(description=__doc__)
    parser.add_argument("project", help="Channel/NNN")
    parser.add_argument("id", help="Composition ID")
    parser.add_argument("--qa", action="store_true", help="Только проверка сохранённого рендера")
    parser.add_argument("--verbose", action="store_true", help="Показать отдельные проверки и пути журналов")
    audit = [now(), subprocess.list2cmdline([sys.executable, *sys.argv])]
    try:
        args = parser.parse_args()
        run(project_for(args.project, args.id), args.id, args.qa, verbose=args.verbose, audit=audit)
    except (Exception, KeyboardInterrupt) as error:
        code = 130 if isinstance(error, KeyboardInterrupt) else 1
        if not getattr(error, "reported", False):
            failure = ("ABORTED" if code == 130 else
                       "STOP" if isinstance(error, (Blocked, StorageBlocked)) else "ERROR")
            details = "\n".join([*audit, f"stage=Подготовка failure={failure}", traceback.format_exc(), f"exit={code}"])
            verbose = "--verbose" in sys.argv[1:]
            reason = str(error) or type(error).__name__
            if not verbose:
                reason = re.sub(r"\b[\w-]+-[0-9a-f]{16,}\b|https?://\S+|\b[0-9a-f]{64}\b", "…", reason)
            show(failure, f"[1/3] Подготовка — {reason}")
            show("NOT RUN", f"[2/3] Рендер и [3/3] Export QA. Код завершения {code}.")
            try:
                folder = safe(ROOT / "System/Temp")
                folder.mkdir(exist_ok=True)
                path = folder / f"RenderPreparation-{uuid.uuid4()}.log"
                with path.open("x", encoding="utf-8") as out:
                    out.write(details)
                print("Журнал подготовки", path)
                if verbose:
                    print("\n".join(line for line in details.splitlines() if not line.startswith("[Предупреждение]")))
            except (OSError, ValueError) as fault:
                print("Ошибка записи журнала", fault, details, file=sys.stderr)
            print("Фильм не подтверждён. Сохраните файлы и сообщите агенту о причине остановки.")
        sys.exit(code)


if __name__ == "__main__":
    main()
