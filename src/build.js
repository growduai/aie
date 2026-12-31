import {readFileSync, readdirSync, mkdirSync, writeFileSync} from 'node:fs';
import {validate} from './core.js';
import {render} from './render.js';

const pages = readdirSync('examples').filter(f=>f.endsWith('.json')).map(file=>{
  const scene=validate(JSON.parse(readFileSync('examples/'+file,'utf8')));
  return [file.slice(0,-5),render(scene)];
});
mkdirSync('dist',{recursive:true});
for (const [name,html] of pages) writeFileSync('dist/'+name+'.html',html);
console.log('Exported',pages.length,'pages');
