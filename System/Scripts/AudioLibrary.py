"""Local studio audio search, integrity checks and recovery from pinned archives."""
import argparse
import hashlib
import json
import re
import subprocess
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
BASE = ROOT / 'Library/Audio'
LOCAL = BASE / 'Local'


def digest(path):
    with path.open('rb') as stream:
        return hashlib.file_digest(stream, 'sha256').hexdigest()


def load():
    data = json.loads((BASE / 'Catalog.json').read_text('utf8'))
    for key in ('id', 'path'):
        if len({a[key] for a in data['assets']}) != len(data['assets']):
            raise ValueError('Дублируется ' + key)
    return data


def location(relative):
    path = BASE / relative
    if not path.is_relative_to(LOCAL) or path.resolve() != path:
        raise ValueError(f'Путь вне локального хранилища — {relative}')
    return path


def approved(data, a):
    src = data['sources'].get(a.get('source'), {})
    terms = data['licenses'].get(a.get('license'), {})
    if a.get('pack') == 'game' and (not src.get('snapshot') or
            not a['member'].endswith('_' + a['source'] + '.wav')):
        return False
    return (a.get('status') == 'verified' and a.get('license')
            and src.get('license') == a['license'] and src.get('url') and src.get('author')
            and a.get('pack') in data['packs'] and terms.get('url') and terms.get('status') == 'verified'
            and terms.get('commercialYouTube') is True
            and terms.get('distribution') in ('allowed', 'embedded-only')
            and (terms.get('attribution') is False or
                 (terms.get('attribution') is True and src.get('credit', '').strip()))
            and a['path'] == f"Local/{a['category']}/{a['id']}.wav"
            and a['category'] != 'Quarantine')


def check_file(a):
    path = location(a['path'])
    if not path.is_file() or digest(path) != a['sha256']:
        raise ValueError('Файл отсутствует или изменён — ' + a['path'])


def document_path(pack, name):
    return 'Local/Evidence/' + pack.get('evidenceDir', '') + Path(name).name


def evidence(pack):
    for name, h in pack['documents'].items():
        if digest(location(document_path(pack, name))) != h:
            raise ValueError('Изменено доказательство — ' + name)


def credits(data, ids):
    assets = {a['id']: a for a in data['assets']}
    lines = []
    checked = set()
    for key in sorted(ids):
        a = assets.get(key)
        if not a or not approved(data, a):
            raise ValueError('Нет подтверждённой лицензии — ' + key)
        check_file(a)
        if a['pack'] not in checked:
            evidence(data['packs'][a['pack']])
            checked.add(a['pack'])
        source = data['sources'][a['source']]
        credit = source['credit'] if data['licenses'][a['license']]['attribution'] else 'не требуется'
        lines.append(f"- {key} · {a['license']} · {source['url']} · SHA-256 {a['sha256']} · Атрибуция — {credit}")
    return '\n'.join(['Библиотека звука — Успешно', *lines])


def project_check(project, meta, report=True, *, audit=None):
    # Only literal project-local references are supported. No runtime path construction.
    declared = meta.get('audioLibrary', [])
    if not isinstance(declared, list) or not all(isinstance(k, str) for k in declared):
        raise ValueError('Неверный список audioLibrary')
    refs = set()
    copies = []
    for path in project.rglob('*'):
        if 'Export' in path.relative_to(project).parts:
            continue
        if path.suffix.lower() == '.wav':
            copies.append(path)
        if path.suffix.lower() not in ('.ts', '.tsx', '.js', '.jsx', '.mjs', '.json'):
            continue
        if 'Export' in path.parts or ('Audio' in path.parts and path.suffix == '.json'):
            continue
        code = path.read_text('utf-8-sig').replace('\\', '/')
        for match in re.finditer(r'Library/Audio(?:/|(?=[\x22\x27`]))', code, re.I):
            tail = code[match.end():]
            literal = re.match(r"""(Local/[\w-]+/[\w-]+\.wav)['"]""", tail)
            if not literal:
                raise ValueError(f'Нужен буквальный путь к звуку — {path.name}')
            refs.add(literal[1])
    if not refs and not declared and not copies:
        return ''
    data = load()
    hashes = {a['sha256'] for a in data['assets']}
    for path in copies:
        if digest(path) in hashes:
            raise ValueError(f'Копия библиотечного WAV — {path.name}. Подключите оригинал по ID')
    if not refs and not declared:
        return ''
    by_path = {a['path']: a['id'] for a in data['assets']}
    if audit is not None:
        audit.append(f"Пути Library/Audio — {sorted(refs)}")
        for a in data['assets']:
            if a['id'] in declared or a['path'] in refs:
                url = data['sources'].get(a.get('source'), {}).get('url')
                audit.append(f"{a['id']} · {a.get('license')} · {url} · SHA-256 {a.get('sha256')}")
    if not refs.issubset(by_path) or sorted(declared) != sorted(by_path[r] for r in refs):
        raise ValueError('Сверьте пути Library/Audio и audioLibrary в Project.json')
    result = credits(data, declared)
    if audit is not None:
        audit.append(result)
    if report and result not in (project / 'Report.md').read_text('utf-8-sig'):
        raise ValueError('Обновите в Report.md результат команды AudioLibrary.py check')
    return result


def search(data, args):
    words = re.findall(r'\w+', ' '.join(args.query).lower().replace('ё', 'е'))
    words = [w for w in words if w not in ('по', 'на', 'в', 'из', 'и', 'on', 'the', 'in')]
    matches = []
    for a in data['assets']:
        if not approved(data, a) or not args.min <= a['seconds'] <= args.max:
            continue
        if args.category and a['category'].lower() != args.category.lower():
            continue
        if (args.favorite and not a['favorite']) or (args.used and not a['used']):
            continue
        keys = set(a['keywords'] + [a['category'].lower()] + re.findall(r'\w+', a['title'].lower()))
        if not all(w in keys for w in words):
            continue
        title = a['title'].lower()
        rank = (sum(w in title for w in words), int(a['favorite']), len(a['used']),
                int('ambience' in title and a['category'] == 'Ambience'))
        matches.append((rank, a))
    matches.sort(key=lambda pair: pair[1]['id'])
    matches.sort(key=lambda pair: pair[0], reverse=True)
    seen = set()
    for _, a in matches:
        if a['sha256'] in seen:
            continue
        seen.add(a['sha256'])
        check_file(a)
        print(a['id'], a['category'], a['seconds'], a['title'], a['license'], a['path'])
        if len(seen) == args.limit:
            break
    if not matches:
        print('Нет допущенных совпадений')


def restore(data, directory):
    directory = directory.resolve(strict=True)
    unpacked = (directory / 'Evidence').is_dir()
    for key, pack in data['packs'].items():
        archive = directory / pack['archive']
        files = [(a['member'], a['path'], a['sha256']) for a in data['assets'] if a['pack'] == key]
        files.extend((n, document_path(pack, n), h) for n, h in pack['documents'].items())
        if unpacked:
            for _, relative, expected in files:
                path = location(relative)
                source = directory / Path(relative).relative_to('Local')
                if source.resolve() != source or digest(path if path.exists() else source) != expected:
                    raise ValueError('Не совпадает SHA-256 — ' + relative)
                if not path.exists():
                    raw = source.read_bytes()
                    if hashlib.sha256(raw).hexdigest() != expected:
                        raise ValueError('Источник изменён — ' + relative)
                    path.parent.mkdir(exist_ok=True, parents=True)
                    with path.open('xb') as dest:
                        dest.write(raw)
            continue
        if archive.parent != directory or archive.resolve() != archive or digest(archive) != pack['sha256']:
            raise ValueError('Не совпадает архив — ' + str(archive))
        with archive.open('rb') as stream:
            z = zipfile.ZipFile(stream) if archive.suffix == '.zip' else None
            for name, relative, expected in files:
                path = location(relative)
                if path.exists():
                    if digest(path) != expected:
                        raise ValueError(f'Существующий файл отличается — {path}')
                    continue
                raw = z.read(name) if z else subprocess.check_output(['tar', '-xOf', archive, '--', name])
                if hashlib.sha256(raw).hexdigest() != expected:
                    raise ValueError('Не совпадает SHA-256 — ' + name)
                path.parent.mkdir(exist_ok=True, parents=True)
                with path.open('xb') as dest:
                    dest.write(raw)


def verify(data):
    for a in data['assets']:
        check_file(a)
        if a['status'] != 'blocked' and not approved(data, a):
            raise ValueError('Проверьте условия — ' + a['id'])
    if {location(a['path']) for a in data['assets']} != set(LOCAL.rglob('*.wav')):
        raise ValueError('Состав WAV не совпадает с каталогом')
    for pack in data['packs'].values():
        evidence(pack)
    print('Успешно —', len(data['assets']), 'WAV')


def main():
    parser = argparse.ArgumentParser()
    sub = parser.add_subparsers(required=True, dest='action')
    s = sub.add_parser('search')
    s.add_argument('query', nargs='*')
    s.add_argument('--category')
    s.add_argument('--min', type=float, default=0)
    s.add_argument('--max', type=float, default=float('inf'))
    s.add_argument('--limit', type=int, default=5)
    s.add_argument('--favorite', action='store_true')
    s.add_argument('--used', action='store_true')
    sub.add_parser('restore').add_argument('directory', type=Path, help='Копия Local или внешний каталог пяти архивов')
    sub.add_parser('verify')
    sub.add_parser('check').add_argument('project', type=Path)
    args = parser.parse_args()
    if args.action == 'check':
        meta = json.loads((args.project / 'Project.json').read_text('utf-8-sig'))
        print(project_check(args.project, meta, False) or 'Библиотека звука — Не применимо')
        return
    data = load()
    if args.action == 'search':
        if args.limit < 1:
            parser.error('Лимит должен быть положительным')
        search(data, args)
    else:
        if args.action == 'restore':
            restore(data, args.directory)
        verify(data)


if __name__ == '__main__':
    try:
        main()
    except (OSError, ValueError, KeyError, subprocess.CalledProcessError) as error:
        raise SystemExit(f'[Заблокировано] {error}')
