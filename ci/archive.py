"""Archive the native AIE package and exercise its installed entry from a task directory."""
import hashlib
import json
import os
from pathlib import Path
import platform
import re
import shutil
import subprocess
import tempfile
import tomllib


def digest(data):
    return hashlib.sha256(data).hexdigest()


def smoke(plugin, task):
    manifest = tomllib.loads((plugin / 'capability.toml').read_text(encoding='utf-8'))
    entry = plugin / manifest['entry']
    scene = Path('examples/flight.json').read_bytes()
    (task / 'scene.json').write_bytes(scene)
    request = dict(protocol=1, capability='aie', request_id='ci', output_dir='out',
                   inputs=[dict(kind='document', path='scene.json', sha256=digest(scene))])
    html = Path('dist/flight.html').read_bytes()
    for op in ('validate', 'preview', 'export'):
        request['operation'] = 'interactive.' + op
        if request['operation'] not in manifest['operations']:
            raise ValueError(f'Missing operation {op}')
        result = subprocess.run([str(entry)], cwd=task, input=json.dumps(request).encode(),
                                stdout=subprocess.PIPE, check=True, timeout=15)
        reply = json.loads(result.stdout)
        if reply['protocol'] != 1 or reply['request_id'] != 'ci' or not reply['ok']:
            raise ValueError(reply)
        expected = {'interactive_source': scene}
        if op != 'validate':
            expected['interactive_html'] = html
        for item in reply['artifacts']:
            path = (task / item['path']).resolve(strict=True)
            if not path.is_relative_to((task / 'out').resolve()):
                raise ValueError('Unexpected output path')
            data = path.read_bytes()
            if data != expected.pop(item['kind']) or digest(data) != item['sha256']:
                raise ValueError(f'Invalid artifact for {op}')
        if expected:
            raise ValueError(f'Missing artifacts for {op}')


def main():
    system = platform.system().lower().replace('darwin', 'macos')
    windows = system == 'windows'
    package = Path('dist') / ('aie-windows' if windows else 'aie')
    manifest = tomllib.loads((package / 'capability.toml').read_text(encoding='utf-8'))
    version = manifest['version']
    if manifest['id'] != 'aie' or manifest['protocol'] != 1 or not re.fullmatch(
            r'\d+\.\d+\.\d+(?:-[a-zA-Z0-9.-]+)?', version):
        raise ValueError('Invalid AIE manifest')
    if os.getenv('GITHUB_REF_TYPE') == 'tag' and os.getenv('GITHUB_REF_NAME') != 'v' + version:
        raise ValueError('Tag must match capability.toml version')
    dest = Path('dist/archives')
    dest.mkdir(exist_ok=True)
    name = dest / f'aie-v{version}-{system}'
    archive = Path(shutil.make_archive(str(name), 'zip' if windows else 'gztar',
                                       root_dir=package.parent, base_dir=package.name))
    with tempfile.TemporaryDirectory(prefix='aie package ') as tmp:
        root = Path(tmp).resolve()
        shutil.unpack_archive(archive, root)
        task = root / 'task'
        task.mkdir()
        smoke(root / package.name, task)
    checksum = f'{digest(archive.read_bytes())}  {archive.name}\n'
    archive.with_name(archive.name + '.sha256').write_bytes(checksum.encode())
    print(checksum, end='')


if __name__ == '__main__':
    main()
