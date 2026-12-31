export const controls = {
  quadratic: {a: ['a', -3, 3, 0.5], b: ['b', -4, 4, 1], c: ['c', -4, 4, 1]},
  projectile: {speed: ['水平速度 (m/s)', 0, 30, 1], height: ['高度 (m)', 1, 50, 1]},
  copy: {writes: ['已写页数', 0, 6, 1], shared: ['共享地址空间', 0, 1, 1]}
};

export function validate(scene) {
  const exact = (obj, keys) => obj && typeof obj === 'object' && !Array.isArray(obj)
    && Object.keys(obj).length === keys.length && keys.every(k => Object.hasOwn(obj,k));
  const texts = ['title','task','explanation'];
  const keys = ['version','model','inputs',...texts];
  if (scene && Object.hasOwn(scene,'shots')) {
    keys.push('shots');
    if (scene.model!=='copy' || !Array.isArray(scene.shots) || !scene.shots.length || scene.shots.length>20)
      throw Error('此模型不支持分镜或数量超出 1 至 20');
    const {shots,...base}=scene;
    for (const shot of shots) {
      if (!exact(shot,['title','text','inputs'])) throw Error('分镜字段错误');
      for (const [key,max] of [['title',14],['text',32]]) {
        const s=shot[key];
        if (typeof s!=='string' || !s.trim() || Array.from(s).length>max || /[\x00-\x1f]/.test(s))
          throw Error('分镜 '+key+' 无效或超长');
      }
      validate({...base,inputs:shot.inputs});
    }
  }
  if (!exact(scene,keys) || scene.version !== 1 ||
      typeof scene.model !== 'string' || !Object.hasOwn(controls,scene.model))
    throw Error('检查作品字段、version 与 model');
  for (const k of texts)
    if (typeof scene[k] !== 'string' || !scene[k].trim() || scene[k].length > 500) throw Error(k);
  const spec = controls[scene.model];
  if (!exact(scene.inputs,Object.keys(spec))) throw Error('inputs 与模型不符');
  for (const [k,[,min,max,step]] of Object.entries(spec)) {
    const x = scene.inputs[k];
    if (!Number.isFinite(x) || x < min || x > max || !Number.isInteger((x-min)/step))
      throw Error('inputs.'+k+' 超出范围或步长不符');
  }
  return scene;
}

export function compute(model, p, elapsed = 0) {
  if (model === 'quadratic') {
    const {a,b,c} = p;
    const y = x => a*x*x+b*x+c;
    const x = a ? -b/(2*a) : null;
    return {y, vertex: a ? [x,y(x)] : null};
  }
  if (model === 'projectile') {
    const duration = Math.sqrt(2*p.height/9.8);
    const t = Math.max(0,Math.min(elapsed,duration));
    return {duration,t,x:p.speed*t,y:t===duration ? 0 : p.height-4.9*t*t};
  }
  if (model === 'copy') {
    const copies = p.shared ? 0 : p.writes;
    return {copies,total:6+copies,visible:p.writes-copies};
  }
  throw Error('未知模型');
}
