"""Short local tests. No production output paths and no network services."""
import io
import json
from contextlib import redirect_stdout, redirect_stderr
import math
import msvcrt
import shutil
import subprocess
import sys
import tempfile
import wave
import zlib
from unittest.mock import patch
from CheckExport import audio_status
from array import array
from pathlib import Path

from RenderProduction import (AUDIO, CHECKS, GROUPS, ENTRY, PROFILE, ROOT, digest, execute, fingerprint,
                              group_status, progress, project_for, read, require, run, safe, summary)


def reject(label, operation, reason):
    try:
        with redirect_stdout(io.StringIO()):
            operation()
    except ValueError as exc:
        require(reason in str(exc), f"{label}: {exc}")
        return
    raise AssertionError(label)


def console_checks(folder):
    log = folder / "progress.log"
    lines = ["Bundling 100%", "Getting composition", "Rendered 15/30", "Rendered 30/30", "Encoded 30/30"]
    with redirect_stdout(io.StringIO()) as redirected:
        code = execute([sys.executable, "-c", f"for s in {lines!r}: print(s); print(s)"],
                       log, dict(cause=None), True)
    text = redirected.getvalue()
    require(code == 0 and text.count("100%") == 3 and text.count("Загрузка композиции") == 1
            and "15/30" not in text and "\x1b" not in text and "\r" not in text
            and log.read_text("utf8").splitlines().count("Rendered 15/30") == 2, "Перенаправление прогресса")
    require(progress("Rendered 75/150, time remaining: 5s", 6) ==
            "Кадры  50% · 75/150 · 00:00:06 · осталось ≈ 5с", "Прогресс")
    require("осталось" not in progress("Rendered 1/150, time remaining: 2m", 1)
            and "Кодирование" in progress("Encoded 150/150", 10)
            and progress("unknown", 1) is None, "Недостоверный прогресс")
    # Negative CLI path before FFprobe. No media or project exports involved.
    (folder / "Project.json").write_text('{"fps":30,"scenes":[]}')
    log = folder / "test.log"
    cmd = [sys.executable, "-B", "-X", "utf8", Path(__file__).with_name("CheckExport.py"),
           folder / "Export/test.mp4", "--scale", "1", "--audio", "none", "--events"]
    record = dict(checks={k: {"status": "NOT RUN"} for k in CHECKS}, warnings=[], times={},
                  path="test.mp4", bytes=None, stage="Export QA")
    with redirect_stdout(io.StringIO()):
        code = execute(cmd, log, record)
    require(code == 1 and record["current"] == "file" and
            record["cause"] == "Некорректная шкала проекта" and record["cause"] in log.read_text("utf8"),
            "Ошибка передачи причины")
    keys = [key for group in GROUPS.values() for key in group]
    require(sorted(keys) == sorted(CHECKS) and len(keys) == 18, "Состав групп QA")
    checks = record["checks"]
    for key in keys:
        checks[key]["status"] = "PASS"
    for key in AUDIO:
        checks[key]["status"] = "N/A"
    checks["duration"]["value"] = "5.000000 с"
    checks["size"]["value"] = "1920 × 1080"
    checks["fps"]["value"] = "30 FPS"
    record.update(bytes=330063, times={"Рендер": 20, "Export QA": 0.6, "Всего": 21})
    # Presentation fixtures only. No rendered output or successful QA is inferred.
    for status, label in (("PASS", "Успешно"), ("REVIEW", "Требует проверки"), ("STOP", "Заблокировано")):
        record.update(status=status, error=record["cause"], exit=int(status == "STOP"))
        if status == "REVIEW":
            checks["BLACK"]["status"] = status
            record["warnings"] = [dict(key="BLACK", value="0–1 с")]
        if status == "STOP":
            checks["pts"]["status"] = status
            checks["frames"]["status"] = "NOT RUN"
            checks["STATIC"]["status"] = "NOT RUN"
            require(group_status(checks, ("BLACK", "STATIC")) == "REVIEW / NOT RUN", "Пропуск")
        before = json.dumps(record)
        for verbose in (False, True):
            with redirect_stdout(io.StringIO()) as output:
                summary(record, folder / "state", log, True, verbose)
            text = output.getvalue()
            require(f"[{label}] ИТОГ" in text and "Export QA <1 с" in text and
                    (status != "REVIEW" or "[Предупреждение] Тёмные кадры — 0–1 с" in text) and
                    (status != "STOP" or record["cause"] in text), "Сводка")
            if verbose:
                require(all(label in text for label in CHECKS.values()), "Подробный режим")
            else:
                require(text.count("[Не применимо]") == 1 and "Integrated LUFS" not in text and
                        (status != "STOP" or "[Заблокировано / Не выполнялось] Параметры видео" in text), "Группы")
            require(before == json.dumps(record), "Изменение данных при выводе")
        if status == "PASS" and sys.argv[1:] == ["--console"]:
            print("Пример сводки · тестовые данные · без рендера")
            summary(record, folder / "state", log, True)
    print("[Успешно] Прогресс, три сводки, 18 проверок, оба режима и передача ошибки QA")


def verify(project, result, status):
    export = project / "Export"
    line = (export / "Render.log").read_text("utf8").splitlines()[-1]
    require(result == read(export / "Render.json") == json.loads(line.split(" ", 2)[2])
            and result["status"] == status and result["exit"] ==
            (130 if result.get("failure") == "ABORTED" else int(status == "STOP")), "Журналы")


def guards(folder):
    reject("нет проекта", lambda: project_for("NoSuchChannel/999", "missing"), "Не найден")
    reject("некорректный ID", lambda: project_for("NeZdes/999", "../x"), "Неверный ID")
    reject("тестовый ID", lambda: project_for("NeZdes/999", "TechnicalTest"), "Неверный ID")
    reject("выход за каталог", lambda: safe(folder / ".." / "outside"), "Недопустимый")
    project = folder / "Guard"
    project.mkdir()
    shutil.copyfile(ROOT / "System/Diagnostics/000 - Technical Test/Project.json", project / "Project.json")
    reject("несовпадение ID", lambda: run(project, "wrong"), "Неверная композиция")
    reject("нет рендера", lambda: run(project, "TechnicalTest", True, audio="none"), "Нет подтверждённого")
    final = project / "Export/Production.mp4"
    with (project / "Export/Render.lock").open("r+b") as lock:
        msvcrt.locking(lock.fileno(), msvcrt.LK_NBLCK, 1)
        reject("параллельный запуск", lambda: run(project, "TechnicalTest", True, audio="none"), "занят")
    final.write_bytes(b"protected")
    reject("защита мастера", lambda: run(project, "TechnicalTest", audio="none"), "защищён")
    require(final.read_bytes() == b"protected", "Перезапись")


def repeat_failure(folder):
    # Invalid scene length stops the actual repeat QA before any media process.
    project = folder / "InvalidTimeline"
    export = project / "Export"
    export.mkdir(parents=True)
    data = dict(id="BadTimeline", width=640, height=360, fps=30,
                scenes=[dict(durationInFrames=30), dict(durationInFrames=0)])
    (project / "Project.json").write_text(json.dumps(data))
    final = export / "Production.mp4"
    final.write_bytes(b"guard")
    state = export / "Render.json"
    identity = dict(project=str(project), composition=data["id"], inputHash=fingerprint(project, ENTRY),
                    profile=PROFILE, audio="none", width=640, height=360, fps=30, frames=30)
    prior = dict(identity=identity, render="OK", token="00000000-0000-0000-0000-000000000001",
                 sha256=digest(final))
    state.write_text(json.dumps(prior))
    for verbose in (False, True):
        with redirect_stdout(io.StringIO()) as output:
            try:
                run(project, data["id"], True, audio="none", verbose=verbose)
            except ValueError as exc:
                require("Некорректная шкала проекта" in str(exc), str(exc))
            else:
                raise AssertionError("Принята неверная шкала")
        result = read(state)
        verify(project, result, "STOP")
        log = (export / "Render.log").read_text("utf8")
        require(result["reused"] and result["times"]["Рендер"] is None and
                result["sha256"] == digest(final) and result["identity"] == identity and
                set(result["checks"]) == set(CHECKS) and result["checks"]["file"]["status"] == "STOP"
                and "QA_EVENT" in log and "Traceback" in log and result["cause"] in log, "Диагностика")
        text = output.getvalue()
        require("Без рендера" in text and result["cause"] in text and
                ("Integrated LUFS" in text) == verbose, "Повторный QA")
    print("[Успешно] Повторный QA — остановка до FFprobe, сохранность журналов и файла")


def audio_fixture(folder):
    project = folder / "AudioTest"
    project.mkdir()
    data = {"id": "AudioTest", "width": 640, "height": 360, "fps": 30, "scenes": [{"durationInFrames": 120}]}
    (project / "Project.json").write_text(json.dumps(data))
    with wave.open(str(project / "tone.wav"), "wb") as out:
        out.setparams((2, 2, 48000, 0, "NONE", "NONE"))
        pcm = array("h")
        for i in range(48000 * 4):
            value = 0 if 72000 <= i < 105600 else round(5500 * math.sin(math.tau * i / 48))
            pcm.extend((value, value))
        out.writeframes(pcm.tobytes())
    return project


def simulated_qa(case):
    # Real parser, events and CLI. Only the codec outputs and measurements are fixtures.
    import CheckExport as qa
    track = dict(start_time="0", duration="4")
    streams = [dict(track, codec_type="video", codec_name="h264", width=640, height=360,
                    avg_frame_rate="30", r_frame_rate="30", time_base="1/30000"),
               dict(track, codec_type="audio", codec_name="aac", sample_rate="48000")]
    meta = dict(format=dict(format_name="mp4"), streams=streams)
    pts = dict(frames=[dict(pts=i*1000) for i in range(120)])

    def chunk(tag, data):
        return len(data).to_bytes(4, "big") + tag + data + zlib.crc32(tag+data).to_bytes(4, "big")

    def scan(video, stream, options, inspect):
        if stream == "v:0":
            payload = zlib.compress((b"\0" + b"x"*96)*54)
            png = (b"\x89PNG\r\n\x1a\n" + chunk(b"IDAT", payload[:7])
                   + chunk(b"IDAT", payload[7:]) + chunk(b"IEND", b""))
            inspect(io.BytesIO((png[:-1]+b"\0" if case == "crc" else png)*120))
        else:
            with (video.parents[1] / "tone.wav").open("rb") as source:
                inspect(source)

    with patch.object(qa.subprocess, "check_output", side_effect=[json.dumps(meta), json.dumps(pts)]), \
            patch.object(qa, "scan", scan), patch.object(qa, "loudness", return_value=(-17.01 if case == "edge" else -17.11, -4)):
        qa.cli()


def preparation_checks(folder):
    import RenderProduction as runner
    import AudioLibrary
    project = folder / "Denied"
    project.mkdir()
    key = "wide-0123456789abcdef"
    asset = dict(id=key, path=f"Local/Music/{key}.wav", source="demo", license="pending",
                 sha256="a"*64, status="unknown")
    data = dict(assets=[asset], sources={"demo": {"url": "https://example.invalid"}}, licenses={})
    (project / "Project.json").write_text(json.dumps(dict(id="Denied", audioLibrary=[key])))
    (project / "index.tsx").write_text(f"require('Library/Audio/{asset['path']}')")
    with patch.object(runner, "ROOT", folder), patch.object(runner, "project_for", return_value=project), \
            patch.object(AudioLibrary, "load", return_value=data), patch.object(runner, "execute") as launch, \
            patch.object(sys, "argv", ["film", "Test/001", "Denied"]), redirect_stdout(io.StringIO()) as output:
        (folder / "System").mkdir()
        try:
            runner.main()
        except SystemExit as error:
            require(error.code == 1, "Код отказа")
        else:
            raise AssertionError("Нет отказа")
        launch.assert_not_called()
    log, = (folder / "System/Temp").glob("RenderPreparation-*.log")
    details = log.read_text("utf8")
    text = output.getvalue()
    for token in (key, asset["sha256"], "https://example.invalid", "Traceback"):
        require(token in details and token not in text, "Диагностика лицензий")
    require("Нет подтверждённой лицензии" in text and str(log) in text, "Причина отказа")
    require("failure=STOP" in details and "[Заблокировано]" in text, "Категория лицензии")
    export = project / "Export"
    export.mkdir()
    protected = [export / name for name in ("Production.mp4", "Render.log", "Render.json")]
    for item in protected:
        item.write_bytes(b"protected")
    logs = folder / "System/Temp"
    for fault, status, label, code in (
            (runner.Blocked("guard"), "STOP", "Заблокировано", 1),
            (PermissionError("access"), "ERROR", "Ошибка", 1),
            (KeyboardInterrupt(), "ABORTED", "Прервано", 130)):
        before = set(logs.glob("*.log"))
        with patch.object(runner, "ROOT", folder), patch.object(runner, "project_for", return_value=project), \
                patch.object(runner, "project_check", side_effect=fault), redirect_stdout(io.StringIO()) as output, \
                patch.object(sys, "argv", ["film", "Test/001", "Denied"]):
            try:
                runner.main()
            except SystemExit as exc:
                require(exc.code == code, status)
            else:
                raise AssertionError(status)
        path, = set(logs.glob("*.log")) - before
        details = path.read_text("utf8")
        require(all(t in details for t in (f"failure={status}", "stage=Подготовка", f"exit={code}", "Traceback"))
                and str(path) in output.getvalue() and f"[{label}]" in output.getvalue(), status)
        require(all(item.read_bytes() == b"protected" for item in protected), "Повреждение экспорта")
    with patch.object(runner, "ROOT", folder / "missing"), patch.object(sys, "argv", ["film"]), \
            redirect_stdout(io.StringIO()) as output, redirect_stderr(io.StringIO()) as errors:
        try:
            runner.main()
        except SystemExit as exc:
            require(exc.code == 1 and "Ошибка записи журнала" in errors.getvalue()
                    and "Журнал подготовки" not in output.getvalue(), "Недоступный журнал")
    print("[Успешно] Подготовка — блокировка, ошибка, прерывание, недоступный журнал")
    print("[Успешно] Лицензионная блокировка и журнал подготовки")


def storage_checks(folder):
    import RenderProduction as runner
    import StudioTemp as temp
    project = folder / "Storage"
    project.mkdir()
    shutil.copyfile(ROOT / "System/Diagnostics/000 - Technical Test/Project.json", project / "Project.json")
    base = folder / "Operations"
    (base / "other").mkdir(parents=True)
    export = project / "Export"
    export.mkdir()
    log = export / "Render.log"
    log.write_text("before")
    state = export / "Render.json"
    state.write_text("{}")
    with patch.object(temp, "BASE", base), patch.object(temp.shutil, "disk_usage") as disk, \
            patch.object(runner, "project_for", return_value=project), patch.object(runner, "execute") as launch, \
            patch.object(sys, "argv", ["film", "Test/001", "TechnicalTest"]):
        disk.return_value.free = 1
        with patch.object(temp, "process_group", side_effect=OSError("job test")), \
                patch.object(runner, "ROOT", folder), patch.object(runner, "fingerprint", return_value="sample"), \
                redirect_stdout(io.StringIO()) as output:
            try:
                runner.main()
            except SystemExit as exc:
                require(exc.code == 1 and "[Ошибка]" in output.getvalue(), "Отказ StudioTemp")
            path = next(p for p in (folder / "System/Temp").glob("*.log") if str(p) in output.getvalue())
            details = path.read_text("utf8")
            require(details.count("Свободно") == 1 and str(base / "other") in details and "job test" in details
                    and log.read_text() == "before" and state.read_text() == "{}", "Диагностика до рендера")
            launch.assert_not_called()
        launch.return_value = 7
        for verbose in (False, True):
            with patch.object(temp, "cleanup", side_effect=OSError("cleanup test")), \
                    redirect_stdout(io.StringIO()) as output, redirect_stderr(io.StringIO()) as errors:
                try:
                    run(project, "TechnicalTest", audio="none", verbose=verbose)
                except ValueError as exc:
                    require(getattr(exc, "reported", False), str(exc))
            result = read(state)
            verify(project, result, "STOP")
            notices = result["tempNotices"]
            text = output.getvalue()
            require(not errors.getvalue() and len(notices) == len(set(notices))
                    and (str(base / "other") in text) == verbose
                    and text.count("Есть другие временные каталоги") == int(not verbose), "Режим вывода")
            for marker in ("Свободно", "cleanup test"):
                require(text.count(marker) == 1 and sum(marker in n for n in notices) == 1, marker)
    # Exercise the actual child stdout path without invoking any codecs.
    record = dict(tempNotices=[], verbose=True)
    with redirect_stdout(io.StringIO()) as output:
        code = execute([sys.executable, "-B", "-c",
                        "import sys; sys.path.insert(0,'System/Scripts'); import StudioTemp as t; "
                        "t.space(1,True); t.space(1,True)"], log, record)
    require(code == 0 and len(record["tempNotices"]) == 1 and output.getvalue().count("Свободно") == 1,
            "Предупреждения дочерней операции")
    print("[Успешно] StudioTemp — журналы подготовки и рендера, оба режима, без повторов")


def failure_checks(folder):
    project = audio_fixture(folder / "Cases")
    entry = project / "tone.wav"
    export = project / "Export"

    def launch(cmd, log, record, render=False):
        if render and case == "parent":
            with patch("RenderProduction.progress", side_effect=KeyboardInterrupt):
                return execute([sys.executable, "-c", "import time; print('frame', flush=True); time.sleep(5)"],
                               log, record, True)
        if render and case == "child":
            return execute([sys.executable, "-c", "import sys; print('test stderr', file=sys.stderr); sys.exit(7)"],
                           log, record, True)
        if render and case != "interrupt":
            Path(cmd[5]).write_bytes(b"fixture")
            return 0
        args = (["-c", "import sys; sys.exit(130)"] if render else
                [__file__, "--fixture", case, *cmd[5:]])
        return execute([sys.executable, "-B", "-X", "utf8", *args], log, record, render)

    license_text = "game-0123456789abcdef · https://example.invalid · SHA-256 " + "b"*64
    for case, failure, qa_code in (("child", "ERROR", None), ("parent", "ABORTED", None),
                                   ("interrupt", "ABORTED", None), ("crc", "ERROR", 1),
                                   ("level", "STOP", 1), ("edge", None, 0)):
        verbose = case == "edge"
        with patch("RenderProduction.execute", launch), patch("RenderProduction.project_check", return_value=license_text), \
                redirect_stdout(io.StringIO()) as output:
            try:
                run(project, "AudioTest", case in ("level", "edge"), entry=entry, verbose=verbose)
            except (ValueError, KeyboardInterrupt) as exc:
                require(failure and getattr(exc, "reported", False), case)
        result = read(export / "Render.json")
        require(result["licenses"] == license_text and (license_text in output.getvalue()) == verbose
                and license_text in (export / "Render.log").read_text("utf8"), "Подробность лицензий")
        require(output.getvalue().count("Есть другие временные каталоги") <= 1, "Повтор уведомления")
        verify(project, result, "STOP" if failure else "REVIEW")
        require(result["failure"] == failure and result["qaCode"] == qa_code and
                result["renderCode"] == {"child": 7, "parent": 1, "interrupt": 130}.get(case, 0), case)
        if case == "child":
            require("test stderr" in (export / "Render.log").read_text("utf8"), "Потерян stderr")
        if case == "crc":
            require("Ошибка CRC" in output.getvalue(), "Причина PNG")
        if case in ("level", "edge"):
            require(result["checks"]["level"]["status"] == (failure or "REVIEW"), case)
    print("[Успешно] Прерывания, повреждение PNG, блокировка и пограничная громкость")


def voice_checks(folder):
    import FilmVoice as voice
    import RenderProduction as runner
    project = folder / "Voice"
    audio = project / "Audio"
    audio.mkdir(parents=True)
    (project / "Scenes").mkdir()
    timeline = project / "Scenes/Timeline.ts"
    (project / "Scenes/Audio.tsx").write_text("require('../Audio/FilmVoice.wav')")
    meta = project / "Project.json"
    master = audio / "Narration.mp3"
    target = audio / "FilmVoice.wav"
    master.write_bytes(b"fixture")
    (audio / "Alignment.json").write_text(json.dumps(dict(audioHash=digest(master))))
    config = dict(id="Voice", fps=30, scenes=[dict(durationInFrames=6)],
                  durationInFrames=6, audio="Audio/Narration.mp3")
    meta.write_text(json.dumps(config))

    def edit(rows):
        timeline.write_text("export const speech=" + json.dumps(rows) + ";")

    rows = [[1, 0, 1], [3, 1, 2]]
    edit(rows)
    pcm = b"\x01\x02" * 4000
    with patch.object(voice, "CACHE", folder / "cache"), patch.object(voice, "decode", return_value=pcm) as decode:
        reject("отсутствие WAV", lambda: runner.run(project, "Voice"), "отсутствует")
        first = voice.prepare(project, build=True)
        original = target.read_bytes()
        require(original[44:] == bytes(3200) + pcm[:3200] + bytes(3200) + pcm[3200:] + bytes(4800),
                "PCM или паузы")
        require(voice.prepare(project, build=True) == first and decode.call_count == 1, "Повторная сборка")
        reject("закрытие без SHA", lambda: voice.prepare(project, approved=True), "filmVoiceSha256")
        meta.write_text(json.dumps(dict(config, filmVoiceSha256=first)))
        voice.preflight(project)
        target.unlink()
        require(voice.prepare(project, approved=True, build=True) == first, "Восстановление по SHA")
        pinned = meta.read_bytes()
        edit([[0, 0, 1], [3, 1, 2]])
        reject("другая версия", lambda: voice.prepare(project, build=True, replace=True), "SHA-256")
        require(target.read_bytes() == original and meta.read_bytes() == pinned, "Потеря эталона")
        edit(rows)
        meta.write_text(json.dumps(dict(config, filmVoiceSha256="0" * 64)))
        reject("Studio", lambda: voice.preflight(project), "SHA-256")
        reject("рендер", lambda: runner.run(project, "Voice"), "SHA-256")
        target.unlink()
        reject("неверный SHA", lambda: voice.prepare(project, build=True), "SHA-256")
        require(not target.exists(), "Опубликован непроверенный WAV")
        meta.write_text(json.dumps(config))
        target.write_bytes(original)
        master.write_bytes(b"changed")
        reject("мастер", lambda: voice.prepare(project), "Alignment")
        master.write_bytes(b"fixture")
        for bad in ([[1, 0, 0]], [[1, 0, 2], [2, 2, 1]], [[0, 0, 1], [2, 2, 1]],
                    [[0, 0, 2], [3, 1, 2]], [[5, 0, 3]], [[0, 0, 2]]):
            edit(bad)
            reject("диапазоны", lambda: voice.prepare(project, build=True, replace=True),
                   "Шкала" if bad == [[0, 0, 2]] else "Диапазон")
        edit([[0, 0, 1], [3, 1, 2]])
        reject("смещение", lambda: voice.prepare(project), "устарела")
        with patch.object(wave.Wave_write, "writeframesraw", side_effect=KeyboardInterrupt):
            try:
                voice.prepare(project, build=True, replace=True)
            except KeyboardInterrupt:
                pass
            else:
                raise AssertionError("Нет прерывания")
        require(target.read_bytes() == original and not list(audio.glob("*.tmp")), "Потеря WAV")
        edit(rows)
        meta.write_text(json.dumps(dict(config, durationInFrames=7)))
        reject("длина", lambda: voice.prepare(project), "Длительность")
        meta.write_text(json.dumps(config))
        for bad in (original[:-1], original[:6444] + b"x" + original[6445:]):
            target.write_bytes(bad)
            reject("порча", lambda: voice.prepare(project), "повреждена")
            require(voice.prepare(project, build=True, replace=True) == first, "Восстановление")
        timeline.unlink()
        try:
            voice.prepare(project, build=True, replace=True)
        except FileNotFoundError:
            pass
        else:
            raise AssertionError("Нет обязательной шкалы")
        require(target.read_bytes() == original and master.read_bytes() == b"fixture", "Сохранность")
    print("[Успешно] FilmVoice — диапазоны, PCM, тишина, актуальность и безопасная замена")


def media(folder):
    silent = folder / "Silent"
    silent.mkdir()
    shutil.copyfile(ROOT / "System/Diagnostics/000 - Technical Test/Project.json", silent / "Project.json")
    result = run(silent, "TechnicalTest", audio="none")
    verify(silent, result, "PASS")
    require(result["checks"]["level"]["status"] == "N/A", "Немой тест")
    require(result["qaCode"] == 0, "Silent QA")
    bad = subprocess.run([sys.executable, "-B", "-X", "utf8", Path(__file__).with_name("CheckExport.py"),
                          result["path"], "--scale", "1", "--audio", "aac", "--av-ms", "55"],
                         capture_output=True, encoding="utf-8")
    require(bad.returncode and "Аудио" in bad.stderr, "Не обнаружено отсутствие AAC")
    project = audio_fixture(folder)
    entry = project / "index.tsx"
    code = """import React from 'react';
import {registerRoot, Composition, AbsoluteFill, Html5Audio, useCurrentFrame} from 'remotion';
const Film=()=>{
  const frame=useCurrentFrame();
  return <AbsoluteFill style={{backgroundColor:frame<45?'black':'#486ea0'}}>
    <Html5Audio src={require('./tone.wav')} />
  </AbsoluteFill>;
};
registerRoot(()=> <Composition id="AudioTest" component={Film} width={640} height={360}
  fps={30} durationInFrames={120}/>);
"""
    # Real Remotion failure on the first frame; retry with the fault removed.
    entry.write_text(code.replace("return <AbsoluteFill", "throw Error('TEST_ABORT'); return <AbsoluteFill"))
    export = project / "Export"
    final = export / "Production.mp4"
    log = export / "Render.log"
    reject("намеренный сбой рендера", lambda: run(project, "AudioTest", entry=entry), "Ошибка рендера")
    stopped = read(export / "Render.json")
    verify(project, stopped, "STOP")
    require(stopped["checks"]["pts"]["status"] == "NOT RUN", "Пропуск QA")
    require("TEST_ABORT" in log.read_text("utf-8", errors="replace") and not final.exists(), "Неверная причина отказа")
    entry.write_text(code)
    first = run(project, "AudioTest", entry=entry)
    verify(project, first, "REVIEW")
    require({w["key"] for w in first["warnings"]} >= {"BLACK", "STATIC", "SILENCE"}, "Интервалы")
    require(first["qa"] == "REVIEW" and first["sha256"] == digest(final), "QA или SHA-256")
    report = log.read_text("utf-8", errors="replace")
    for marker in ["REVIEW BLACK", "REVIEW STATIC", "REVIEW SILENCE", "LUFS", "dBTP", "PTS OK"]:
        require(marker in report, "Отсутствует " + marker)
    stamp = final.stat().st_mtime_ns
    again = run(project, "AudioTest", True, entry=entry)
    verify(project, again, "REVIEW")
    require(again["reused"] and again["times"]["Рендер"] is None, "Повторный QA")
    require(again["token"] == first["token"] and final.stat().st_mtime_ns == stamp, "Повтор рендера")
    entry.write_text(code + "\n")
    reject("изменение исходника", lambda: run(project, "AudioTest", True, entry=entry), "защищён")
    entry.write_text(code)
    with final.open("r+b") as out:
        out.truncate(128)
    reject("повреждение файла", lambda: run(project, "AudioTest", True, entry=entry), "изменён")
    print("[Успешно] Реальные медиа · TechnicalTest, AAC, QA, повтор и защита", first["sha256"])


if __name__ == "__main__":
    if sys.argv[1:2] == ["--fixture"]:
        case = sys.argv[2]
        del sys.argv[1:3]
        simulated_qa(case)
        sys.exit(0)
    for level, expected in [(-17.11, "STOP"), (-17.1, "REVIEW"), (-17.01, "REVIEW"),
                            (-17, "PASS"), (-16, "PASS"), (-15, "PASS"), (-14.99, "REVIEW"),
                            (-14.9, "REVIEW"), (-14.89, "STOP"), (math.nan, "STOP")]:
        require(audio_status(level, -1.5) == (expected, "PASS"), str(level))
        require(audio_status(level, -1.499) == (expected, "STOP"), "True Peak")
    temp = safe(ROOT / "System/Temp")
    temp.mkdir(exist_ok=True)
    with tempfile.TemporaryDirectory(dir=temp, prefix="film-") as work:
        folder = Path(work)
        console_checks(folder)
        if sys.argv[1:] == ["--console"]:
            sys.exit(0)
        guards(folder)
        print("[Успешно] Защита проекта, путей, параллельного запуска и мастера")
        repeat_failure(folder)
        preparation_checks(folder)
        storage_checks(folder)
        (folder / "Cases").mkdir()
        failure_checks(folder)
        voice_checks(folder)
        if sys.argv[1:] != ["--guards"]:
            try:
                media(folder)
            except Exception:
                for log in folder.glob("*/Export/Render.log"):
                    print(log.parent.parent.name, log.read_text("utf-8", errors="replace")[-1400:])
                raise
