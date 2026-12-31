import {readFileSync} from 'node:fs';

const runtime = ['core.js','player.js']
  .map(name => readFileSync(new URL(name, import.meta.url),'utf8')).join('\n');

export function render(scene) {
  const data = JSON.stringify(scene).replaceAll('<','\\u003c');
  return `<!doctype html><html lang="zh-CN"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<style>
body{margin:4vh auto;padding:0 5vw;max-width:760px;background:#f3f7fa;color:#19374a;font:16px/1.65 system-ui;overflow-wrap:anywhere}
b,summary{color:#1068cc;letter-spacing:.08em}h1{margin:10px 0;font-size:clamp(26px,5vw,38px)}
canvas{background:white;width:100%;border-radius:16px;display:block}
#stats{font-variant-numeric:tabular-nums;text-align:center;padding:14px;color:#135290}
label{display:grid;grid-template-columns:9em 1fr 3em;gap:8px;align-items:center;margin:14px 0}
input{width:100%;min-width:0;accent-color:#1068cc}output{text-align:right}
button{font:inherit;padding:8px 22px;border:none;border-radius:10px;color:white;background:#1068cc;cursor:pointer}
#reset{background:#dfe9f1;color:#19374a}details{border-top:1px solid #cadbe6;margin-top:20px;padding-top:14px}summary{cursor:pointer}
</style><main><b>AIE　/　互动实验室</b><h1 id="title"></h1><p id="task"></p>
<canvas id="plot" width="1280" height="640" aria-describedby="stats"></canvas>
<div id="stats"></div><div id="controls"></div><button id="play">播放</button>
<button id="reset">重置</button><details><summary>查看原理</summary><p id="explanation"></p></details></main>
<script type="application/json" id="scene">${data}</script><script type="module">${runtime}</script></html>`;
}
