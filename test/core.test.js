import test from 'node:test';
import assert from 'node:assert/strict';
import {compute,validate} from '../src/core.js';
import {readFileSync} from 'node:fs';

test('顶点和退化直线',()=>{
  const q=compute('quadratic',{a:1,b:-2,c:0});
  assert.deepEqual(q.vertex,[1,-1]);
  assert.equal(q.y(2),0);
  assert.equal(compute('quadratic',{a:0,b:1,c:0}).vertex,null);
});
test('水平速度不影响落地时间',()=>{
  for(let height=1;height<=50;height++) for(let speed=0;speed<=30;speed++) {
    const s=compute('projectile',{speed,height},60);
    assert.equal(s.y,0);
    assert.ok(Math.abs(4.9*s.t*s.t-height)<1e-10);
    assert.equal(s.x,speed*s.t);
  }
});
test('遍历共享与私有映射',()=>{
  for(let writes=0;writes<=6;writes++) for(const shared of [0,1]){
    const s=compute('copy',{writes,shared});
    assert.equal(s.visible,shared*writes);
    assert.equal(s.total,6+writes-s.visible);
  }
});
test('拒绝未知模型、非法值和额外字段',()=>{
  const s=validate(JSON.parse(readFileSync('examples/flight.json')));
  for(const patch of [{model:'constructor'},{script:'x'},{version:2},
      {inputs:{height:0,speed:1}},{inputs:{speed:0.5,height:5}}])
    assert.throws(()=>validate({...s,...patch}));
});
