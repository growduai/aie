import {copyFileSync, mkdirSync, readFileSync, writeFileSync} from 'node:fs';

const windows = (process.argv[2] ?? process.platform) === 'win32';
const out = windows ? 'dist/aie-windows' : 'dist/aie';
mkdirSync(out+'/src',{recursive:true});
for (const file of ['package.json','src/aie.js','src/core.js','src/render.js','src/player.js'])
  copyFileSync(file,out+'/'+file);
let manifest = readFileSync('capability.toml','utf8');
if (windows) {
  manifest = manifest.replace('entry = "src/aie.js"','entry = "aie.cmd"');
  writeFileSync(out+'/aie.cmd','@echo off\r\nnode "%~dp0src\\aie.js"\r\nexit /b %ERRORLEVEL%\r\n');
}
writeFileSync(out+'/capability.toml',manifest);
console.log(out);
