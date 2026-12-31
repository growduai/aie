#!/usr/bin/env node
import {createHash} from 'node:crypto';
import {lstatSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {validate} from './core.js';
import {render} from './render.js';

const digest = data => createHash('sha256').update(data).digest('hex');
const operations = ['interactive.validate','interactive.preview','interactive.export','interactive.deliver'];

function fail(code, message) {
  throw Object.assign(new Error(message), {failure: {code, message, retryable: false}});
}

// AIP runs the entry in the task root. Check each ancestor before creating children.
function taskPath(path, directory = false) {
  if (typeof path !== 'string' || /[\\:\0]/.test(path)) fail('invalid_path','需要任务相对路径');
  let current = '';
  for (const part of path.split('/')) {
    if (!part || part === '.' || part === '..') fail('invalid_path','路径段无效');
    current = current ? current+'/'+part : part;
    let stat = lstatSync(current,{throwIfNoEntry:false});
    if (!stat && directory) {
      mkdirSync(current);
      stat = lstatSync(current);
    }
    const expectDirectory = directory || current !== path;
    if (expectDirectory ? !stat?.isDirectory() : !stat?.isFile())
      fail('invalid_path','路径不存在、类型错误或包含符号链接');
  }
  return current;
}

function source(req) {
  if (req.operation === 'interactive.deliver' || req.from_task_id != null || req.context?.artifact != null) {
    const item = req.context?.artifact;
    if (req.operation !== 'interactive.deliver' || req.inputs?.length ||
        !req.from_task_id || item?.task_id !== req.from_task_id ||
        item.status !== 'accepted' || item.artifact_kind !== 'interactive_source' ||
        typeof item.body !== 'string' || digest(item.body) !== item.sha256)
      fail('invalid_review','需要同一上游任务已接受且摘要一致的作品');
    return item.body;
  }
  if (!Array.isArray(req.inputs) || req.inputs.length !== 1 ||
      !['document','interactive_source'].includes(req.inputs[0]?.kind))
    fail('invalid_input','inputs 需要一份作品 JSON');
  const input = req.inputs[0];
  const data = readFileSync(taskPath(input.path));
  if (digest(data) !== input.sha256?.toLowerCase?.()) fail('digest_mismatch','inputs[0].sha256 不匹配');
  try { return new TextDecoder('utf-8',{fatal:true}).decode(data); }
  catch { fail('invalid_input','作品需要 UTF-8 编码'); }
}

function run(req) {
  if (req?.protocol !== 1 || req.capability !== 'aie' || !response.request_id.trim() ||
      !operations.includes(req.operation)) fail('invalid_request','检查协议、能力、操作和请求号');
  const body = source(req);
  let scene;
  try { scene = validate(JSON.parse(body)); }
  catch (err) { fail('invalid_scene',err instanceof SyntaxError ? '作品 JSON 格式错误' : err.message); }

  const output = taskPath(req.output_dir,true);
  const dir = mkdtempSync(output+'/aie-');
  const artifacts = [];
  function emit(kind,name,data) {
    const path = dir+'/'+name;
    writeFileSync(path,data,{flag:'wx'});
    artifacts.push({kind,path,sha256:digest(data)});
  }
  try {
    emit('interactive_source','scene.json',body);
    if (req.operation !== 'interactive.validate')
      emit('interactive_html','index.html',render(scene));
    return artifacts;
  } catch (error) {
    rmSync(dir,{recursive:true,force:true});
    throw error;
  }
}

const response = {protocol:1,request_id:'',ok:false,artifacts:[]};
try {
  const req = JSON.parse(readFileSync(0,'utf8'));
  if (typeof req?.request_id === 'string') response.request_id = req.request_id;
  response.artifacts = run(req);
  response.ok = true;
} catch (error) {
  response.error = error.failure ?? (error instanceof SyntaxError
    ? {code:'invalid_request',message:'请求 JSON 格式错误',retryable:false}
    : {code:'io_error',message:'无法读写任务文件',retryable:true});
}
console.log(JSON.stringify(response));
