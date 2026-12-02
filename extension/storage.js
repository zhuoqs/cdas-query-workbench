// 编辑人：z；编辑时间：2026-11-30 10:15:00；主要功能：保存 SQL 草稿、共享 SQL 库和执行统计；兼容 Edge/360 Chromium 的 API 与 UUID 降级。
(() => {
  'use strict';
  const api=globalThis.chrome||globalThis.browser;
  const extension=!!api?.storage?.local;
  const prefix='cdas-workbench-v2:';
  const listeners=new Set();
  const fire=()=>listeners.forEach(fn=>fn());
  if(extension)api.storage.onChanged.addListener((changes,area)=>{if(area==='local'&&Object.keys(changes).some(k=>k.startsWith(prefix+'sql:')))fire();});
  else window.addEventListener('storage',e=>{if(e.key?.startsWith(prefix+'sql:'))fire();});
  function storageCall(method,arg){return new Promise((resolve,reject)=>{try{const fn=api.storage.local[method],done=value=>{const error=api.runtime?.lastError;if(error)reject(Error(error.message));else resolve(value);};const result=api===globalThis.browser&&api!==globalThis.chrome?fn.call(api.storage.local,arg):fn.call(api.storage.local,arg,done);if(result&&typeof result.then==='function')result.then(resolve,reject);}catch(e){reject(e);}})}
  const storageGet=key=>storageCall('get',key),storageSet=value=>storageCall('set',value),storageRemove=key=>storageCall('remove',key);
  function uuid(){if(globalThis.crypto?.randomUUID)return globalThis.crypto.randomUUID();return 'cdas-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2)+'-'+Math.random().toString(36).slice(2);}
  async function get(key){if(extension)return (await storageGet(prefix+key))[prefix+key];const raw=localStorage.getItem(prefix+key);return raw?JSON.parse(raw):undefined;}
  async function set(key,value){if(extension)await storageSet({[prefix+key]:value});else{localStorage.setItem(prefix+key,JSON.stringify(value));if(key.startsWith('sql:'))fire();}}
  async function remove(key){if(extension)await storageRemove(prefix+key);else{localStorage.removeItem(prefix+key);fire();}}
  async function library(){const all=extension?await storageGet(null):Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith(prefix+'sql:')).map(k=>[k,JSON.parse(localStorage.getItem(k))]));return Object.entries(all).filter(([key])=>key.startsWith(prefix+'sql:')).map(([,v])=>v).sort((a,b)=>b.updatedAt-a.updatedAt);}
  async function workspaces(){const all=extension?await storageGet(null):Object.fromEntries(Object.keys(localStorage).filter(k=>k.startsWith(prefix+'workspace:')).map(k=>[k,JSON.parse(localStorage.getItem(k))]));return Object.entries(all).filter(([key])=>key.startsWith(prefix+'workspace:')).map(([key,value])=>({id:key.slice((prefix+'workspace:').length),...value})).sort((a,b)=>(b.updatedAt||0)-(a.updatedAt||0));}
  let workspaceId;
  try{workspaceId=sessionStorage.getItem(prefix+'workspace');if(!workspaceId){workspaceId=uuid();sessionStorage.setItem(prefix+'workspace',workspaceId);}}catch{workspaceId=uuid();}
  function runtimeMessage(message){return new Promise((resolve,reject)=>{try{const done=value=>{const error=api.runtime?.lastError;if(error)reject(Error(error.message));else resolve(value);};const result=api===globalThis.browser&&api!==globalThis.chrome?api.runtime.sendMessage(message):api.runtime.sendMessage(message,done);if(result&&typeof result.then==='function')result.then(resolve,reject);}catch(e){reject(e);}})}
  const identity=extension?runtimeMessage({kind:'cdas-workspace-identity'}).then(value=>{if(!value?.workspaceId)throw Error('无法识别浏览器标签页，暂停自动保存以避免覆盖其他页面。');return workspaceId+'@'+value.workspaceId;}):Promise.resolve(workspaceId);
  globalThis.CDASStore={get,set,remove,library,workspaces,identity,subscribe:fn=>{listeners.add(fn);return()=>listeners.delete(fn);}};
})();
