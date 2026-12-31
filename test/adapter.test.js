import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {mkdtempSync,readFileSync,rmSync,symlinkSync,writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {render} from '../src/render.js';

const hash = data => createHash('sha256').update(data).digest('hex');
const body = readFileSync('examples/flight.json','utf8');
const input = {kind:'document',path:'scene.json',sha256:hash(body)};
const request = {protocol:1,capability:'aie',operation:'interactive.preview',
  request_id:'r1',inputs:[input],output_dir:'out'};

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(),'aie-'));
  t.after(()=>rmSync(cwd,{recursive:true,force:true}));
  writeFileSync(join(cwd,input.path),body);
  function call(changes) {
    const reply = JSON.parse(execFileSync(process.execPath,[resolve('src/aie.js')],
      {cwd,input:JSON.stringify({...request,...changes})}));
    assert.equal(reply.protocol,1);
    assert.equal(reply.request_id,'r1');
    for (const item of reply.artifacts)
      assert.equal(item.sha256,hash(readFileSync(join(cwd,item.path))));
    return reply;
  }
  return {cwd,call};
}

test('独立调用和重复预览保留原作品',t=>{
  const {call,cwd} = fixture(t);
  const first = call({});
  assert.deepEqual(first.artifacts.map(a=>a.kind),['interactive_source','interactive_html']);
  assert.equal(call({operation:'interactive.validate'}).artifacts.length,1);
  const second = call({operation:'interactive.export'});
  assert.notEqual(first.artifacts[1].path,second.artifacts[1].path);
  assert.equal(first.artifacts[1].sha256,second.artifacts[1].sha256);
  assert.equal(readFileSync(join(cwd,first.artifacts[1].path),'utf8'),render(JSON.parse(body)));
});

test('协议、摘要、路径和模型错误不产生制品',t=>{
  const {cwd,call} = fixture(t);
  for (const changes of [{protocol:2},{operation:'other'},{inputs:[]},
    {inputs:[{...input,sha256:'0'.repeat(64)}]},{output_dir:'../out'},
    {inputs:[{...input,path:'../scene.json'}]}]) {
    const result = call(changes);
    assert.equal(result.ok,false);
    assert.deepEqual(result.artifacts,[]);
    assert.equal(result.error.retryable,false);
  }
  if (process.platform !== 'win32') {
    symlinkSync(tmpdir(),join(cwd,'link'));
    assert.equal(call({output_dir:'link/sub'}).error.code,'invalid_path');
  }
  writeFileSync(join(cwd,input.path),'{}');
  assert.equal(call({inputs:[{...input,sha256:hash('{}')}]}).error.code,'invalid_scene');
});

test('制作交付只接收同一上游已通过的作品',t=>{
  const {call} = fixture(t);
  const artifact = {task_id:'parent',status:'accepted',artifact_kind:'interactive_source',body,sha256:hash(body)};
  const deliver = patch => call({operation:'interactive.deliver',inputs:undefined,
    from_task_id:'parent',context:{artifact:{...artifact,...patch}}});
  assert.equal(deliver({}).artifacts[0].sha256,hash(body));
  for (const patch of [{status:'pending'},{task_id:'other'},{body:body+' '}])
    assert.equal(deliver(patch).error.code,'invalid_review');
});

test('AIP 宿主联调',{skip:!process.env.AIP_BIN},t=>{
  const {cwd} = fixture(t);
  const ws = join(cwd,'ws');
  const cli = (...args)=>execFileSync(process.env.AIP_BIN,['--workspace',ws,'--json',...args],
    {encoding:'utf8',stdio:'pipe'});
  const data = (...args)=>JSON.parse(cli(...args)).data;
  const plugin = process.env.AIE_DIR || process.cwd();
  cli('workspace','init','--path',ws);
  cli('capability','discover',plugin);
  cli('capability','install',plugin);
  cli('capability','enable','aie');
  const file = join(cwd,'req.json');
  for (const op of ['validate','preview','export']) {
    writeFileSync(file,JSON.stringify({...request,operation:'interactive.'+op}));
    const reply = data('capability','invoke',plugin,cwd,file);
    assert.equal(reply.ok,true);
    assert.equal(reply.artifacts.length,op==='validate'?1:2);
  }
  if (process.env.AIP_INVOKE_ONLY) return;
  for (const name of ['Teacher','Other']) {
    cli('person','create','--name',name,'--bio','demo');
    cli('capability','person',name,'load','aie');
  }
  const create = name=>data('production','create','--person',name,'--pipeline','aie:interactive',
    '--source',join(cwd,input.path));
  const a = create('Teacher'), b = create('Other');
  assert.notEqual(a.task_id,b.task_id);
  assert.equal(a.next_action,'review');
  const review = id=>data('task','script-review',id);
  assert.equal(review(a.task_id).body,body);
  const accept = sha=>cli('task','accept',a.task_id,'--script-sha256',sha);
  assert.throws(()=>accept('0'.repeat(64)));
  accept(hash(body));
  assert.equal(review(b.task_id).status,'pending');
  const resume = name=>data('production','resume','--person',name,a.production_id);
  assert.throws(()=>resume('Other'));
  assert.equal(resume('Teacher').next_action,'export');
  const out = join(cwd,'result.html');
  const exportFile = ()=>cli('production','export','--person','Teacher',a.production_id,'--output',out);
  exportFile();
  assert.equal(readFileSync(out,'utf8'),render(JSON.parse(body)));
  assert.throws(exportFile);
});

test('chat contract describes actual controls and observation limits', async () => {
  const {controls} = await import('../src/core.js');
  const description = readFileSync('capability.toml','utf8').split('chat_document = """')[1].split('"""')[0];
  assert.ok(Buffer.byteLength(description) <= 2048);
  for (const [model, fields] of Object.entries(controls)) {
    assert.ok(description.includes(model));
    for (const key of Object.keys(fields)) assert.ok(description.includes(key+':'));
  }
  assert.match(description,/物理页总数与父任务可见的修改次数，无读页/);
  assert.match(description,/仅支持平抛/);
});
