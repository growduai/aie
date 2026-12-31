const get = id => document.getElementById(id);
const scene = validate(JSON.parse(get('scene').textContent));
const {model} = scene;
const p = {...scene.inputs};
document.title = scene.title;
for (const key of ['title','task','explanation']) get(key).textContent = scene[key];
const ctx = get('plot').getContext('2d');
ctx.scale(2,2);
const blue = '#1068cc', orange = '#dc612e', ink = '#19374a';
function dot(x,y,color,r=8) {
  ctx.fillStyle=color;
  ctx.beginPath();
  ctx.arc(x,y,r,0,Math.PI*2);
  ctx.fill();
}
function line(points,color,width=1) {
  ctx.beginPath();
  for (const [x,y] of points) ctx.lineTo(x,y);
  ctx.strokeStyle=color;
  ctx.lineWidth=width;
  ctx.stroke();
}
let time=0, start, frame;
function draw() {
  ctx.clearRect(0,0,640,320);
  const s = compute(model,p,time);
  let text;
  if (model==='quadratic') {
    for (let i=0;i<=640;i+=20) {
      line([[i,0],[i,320]],i===320?ink:'#dde9ee');
      line([[0,i],[640,i]],i===160?ink:'#dde9ee');
    }
    line(Array.from({length:641},(_,i)=>[i,160-20*s.y((i-320)/20)]),blue,3);
    if (s.vertex) dot(320+20*s.vertex[0],160-20*s.vertex[1],orange,6);
    text='y = '+p.a+'x² + ('+p.b+')x + ('+p.c+')   ·   '+
      (s.vertex?'顶点 ('+s.vertex.join(', ')+')':'直线')+'   ·   每格 1 单位';
  } else if (model==='projectile') {
    const X = x => 42+550*x/(30*s.duration);
    const Y = y => 285-245*y/p.height;
    line([[42,40],[42,285],[612,285]],ink,2);
    for (let i=0;i<30;i++) {
      const point=compute(model,p,s.t*i/30);
      dot(X(point.x),Y(point.y),blue,2);
    }
    dot(42,Y(s.y),orange,11);
    dot(X(s.x),Y(s.y),blue);
    text='时间 '+s.t.toFixed(2)+' s   ·   水平距离 '+s.x.toFixed(2)+' m   ·   离地 '+s.y.toFixed(2)+' m';
  } else {
    ctx.font='18px system-ui';
    for (let i=0;i<6;i++) {
      const x=60+90*i;
      ctx.fillStyle=i<p.writes && p.shared?orange:blue;
      ctx.fillRect(x,70,70,65);
      ctx.fillStyle='white';
      ctx.fillText('P'+i,x+23,110);
      if (i<s.copies) {
        line([[x+35,135],[x+35,190]],ink);
        ctx.fillStyle=orange;
        ctx.fillRect(x,190,70,65);
        ctx.fillStyle='white';
        ctx.fillText('副本',x+17,229);
      }
    }
    text='橙色为写入页   ·   共 '+s.total+' 个物理页   ·   父任务可见 '+s.visible+' 次修改';
  }
  get('stats').textContent=text;
}
function stop() {
  cancelAnimationFrame(frame);
  frame=undefined;
  get('play').textContent='播放';
}
function tick(now) {
  time=compute(model,p,(now-start)/1000).t;
  draw();
  if (time>=compute(model,p).duration) stop();
  else frame=requestAnimationFrame(tick);
}
get('play').hidden=model!=='projectile';
get('play').onclick=()=>{
  if (frame!==undefined) return stop();
  if (time>=compute(model,p).duration) time=0;
  start=performance.now()-time*1000;
  get('play').textContent='暂停';
  frame=requestAnimationFrame(tick);
};
for (const [key,[name,min,max,step]] of Object.entries(controls[model])) {
  const label=document.createElement('label');
  const input=document.createElement('input');
  const output=document.createElement('output');
  Object.assign(input,{type:'range',min,max,step,value:p[key]});
  label.append(name,input,output);
  get('controls').append(label);
  input.oninput=()=>{
    stop();
    time=0;
    p[key]=Number(input.value);
    output.textContent=key==='shared'?(p[key]?'是':'否'):input.value;
    draw();
  };
  input.oninput();
}
get('reset').onclick=()=>location.reload();
