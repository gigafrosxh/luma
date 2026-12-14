from pathlib import Path
import shutil, zipfile, hashlib, json
dist=Path('dist')
dist.mkdir(exist_ok=True)
files=['package.json','main.js','bridge.js','index.html','ui.js','style.css','art.js','stats.js']
electron=Path('node_modules/electron')
win=dist/'Luma'
if not (win/'Luma.exe').exists(): shutil.copytree(electron/'dist',win,dirs_exist_ok=True)
if not (win/'Luma.exe').exists(): (win/'electron.exe').replace(win/'Luma.exe')
target=win/'resources/app'
target.mkdir(exist_ok=True)
for f in files: shutil.copy(f,target)
for arch in ['arm64','x64']:
    src=Path(f'electron-v45.5.0-darwin-{arch}.zip')
    assert hashlib.sha256(src.read_bytes()).hexdigest()==json.loads((electron/'checksums.json').read_text())[src.name]
    with zipfile.ZipFile(src) as z, zipfile.ZipFile(dist/f'Luma-Mac-{arch}.zip','w',8,compresslevel=2) as out:
        for i in z.infolist():
            data=z.read(i)
            i.filename='Luma/'+i.filename
            out.writestr(i,data)
        for f in files: out.write(f,'Luma/app/'+f)
        launch=zipfile.ZipInfo('Luma/Luma.command')
        launch.create_system=3
        launch.external_attr=0o100755<<16
        out.writestr(launch,'#!/bin/zsh\ncd "$(dirname "$0")" || exit 1\nexec ./Electron.app/Contents/MacOS/Electron "$PWD/app"\n')

