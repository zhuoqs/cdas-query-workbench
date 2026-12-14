// 编辑人：z；编辑时间：2026-11-28 11:40:23；主要功能：沿用原站执行流程并被动捕获结果，不重放生产请求。
(() => {
  'use strict';
  if(location.origin!=='https://cdas.paas.chinaunicom.cn:10225')return;
  if(window.__cdasWorkbenchBridge)return;
  window.__cdasWorkbenchBridge=true;
  const C=window.CDASCore;
  const send=(kind,data={})=>window.postMessage({source:'cdas-workbench-bridge',kind,...data},location.origin);
  // 编辑人：z；编辑时间：2026-11-28 11:40:23；主要功能：用词法关联函数/格式化 SQL，独立报告执行阶段。
  const sameSql=C.sameSql;
  let serial=0,submission=null;
  function readBody(body){
    try{let params;if(typeof body==='string'){try{params=JSON.parse(body);}catch{params=new URLSearchParams(body);}}else params=body;
      const value=params instanceof URLSearchParams||params instanceof FormData?params.get('sql'):params?.sql;
      if(!value)return {sql:'',database:''};
      const database=params instanceof URLSearchParams||params instanceof FormData?params.get('databaseName'):params.databaseName;
      return {sql:new TextDecoder().decode(Uint8Array.from(atob(value),c=>c.charCodeAt(0))),database:database||''};
    }catch{return {sql:'',database:''};}
  }
  function associate(request){
    if(!request.owner&&submission&&request.id>submission.afterRequest&&request.sql&&sameSql(request.sql,submission.sql)){
      request.owner=submission.id;request.submittedSql=submission.sql;submission=null;
    }
  }
  function begun(url,body,deferStart=false){
    if(!C.isQuery(url))return null;
    const request={id:++serial,url:new URL(url,location.href).pathname,...readBody(body),owner:null,startedAt:Date.now()};
    associate(request);
    if(!deferStart)send('start',{request});return request;
  }
  function complete(request,status,raw){
    if(!request)return;
    try {
      const result=typeof raw==='string'?JSON.parse(raw):raw;
      // fetch(Request) 无法同步取得请求体时，以可验证的响应 SQL 补充归属。
      if(!request.sql&&typeof result?.sql==='string')request.sql=result.sql;
      associate(request);
      request.finishedAt=Date.now();
      if(status>=200 && status<300 && Array.isArray(result?.rows) && result.status!=='error' && result.status!=='fail')send('result',{request,result});
      else send('failure',{request,message:String(result?.mess||result?.message||`请求未返回结果，HTTP ${status}`)});
    } catch {send('failure',{request,message:`查询响应不是可识别 JSON，HTTP ${status}，请查看原页面消息。`});}
  }
  const open=XMLHttpRequest.prototype.open, nativeSend=XMLHttpRequest.prototype.send;
  const urls=new WeakMap();
  XMLHttpRequest.prototype.open=function(method,url,...args){urls.set(this,String(url));return open.call(this,method,url,...args);};
  XMLHttpRequest.prototype.send=function(body){
    const request=begun(urls.get(this)||'',body);
    if(request)this.addEventListener('loadend',()=>{
      try {complete(request,this.status,this.responseType==='json'?this.response:this.responseText);}
      catch {send('failure',{request,message:'无法读取此查询响应，请回到原页面检查。'});}
    },{once:true});
    try{return nativeSend.call(this,body);}catch(e){if(request)send('failure',{request,message:e.message});throw e;}
  };
  const nativeFetch=window.fetch;
  if(nativeFetch)window.fetch=function(input,init){
    let bodyRead=null;
    if(input instanceof Request && !init?.body && C.isQuery(input.url))try{bodyRead=input.clone().text();}catch{}
    const request=begun(input instanceof Request?input.url:String(input),init?.body,!!bodyRead);
    const ready=request&&bodyRead?bodyRead.then(body=>{Object.assign(request,readBody(body));associate(request);send('start',{request});}).catch(()=>{}):Promise.resolve();
    const promise=nativeFetch.apply(this,arguments);
    if(request)promise.then(response=>Promise.all([ready,response.clone().text()]).then(([,raw])=>complete(request,response.status,raw)).catch(()=>send('failure',{request,message:'响应读取失败。'})),()=>ready.then(()=>send('failure',{request,message:'查询网络请求失败。'})));
    return promise;
  };
  const visible=el=>!!(el && el.getClientRects().length && getComputedStyle(el).visibility!=='hidden');
  function adapters(){
    const found=[];
    const containers=new Set();
    document.querySelectorAll('.CodeMirror').forEach(el=>{if(visible(el)&&el.CodeMirror){containers.add(el);found.push({type:'CodeMirror',get:()=>el.CodeMirror.getValue(),set:v=>{el.CodeMirror.setValue(v);el.CodeMirror.save?.();}});}});
    document.querySelectorAll('.ace_editor').forEach(el=>{const editor=el.env?.editor;if(visible(el)&&editor){containers.add(el);found.push({type:'Ace',get:()=>editor.getValue(),set:v=>editor.setValue(v,-1)});}});
    if(window.monaco?.editor?.getEditors){for(const e of window.monaco.editor.getEditors()){const el=e.getDomNode();if(visible(el)){containers.add(el);found.push({type:'Monaco',get:()=>e.getValue(),set:v=>e.setValue(v)});}}}
    // 旧版 Monaco 没有 getEditors；只在一个可见编辑器和一个模型时使用模型接口。
    if(!found.some(e=>e.type==='Monaco') && window.monaco?.editor?.getModels){
      const nodes=[...document.querySelectorAll('.monaco-editor')].filter(visible),models=window.monaco.editor.getModels().filter(m=>!m.isDisposed());
      if(nodes.length===1 && models.length===1){containers.add(nodes[0]);const model=models[0];found.push({type:'Monaco',get:()=>model.getValue(),set:v=>model.setValue(v)});}
    }
    // 普通 textarea 仅在明确声明 SQL 编辑器时适配，避免误改自然语言输入框。
    document.querySelectorAll('textarea[data-cdas-sql],textarea.sql-editor,textarea[name="sql"]').forEach(el=>{
      if(visible(el) && ![...containers].some(p=>p.contains(el)))found.push({type:'SQL textarea',get:()=>el.value,set:v=>{Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype,'value').set.call(el,v);el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}));}});
    });return found;
  }
  function buttons(){
    const list=[...document.querySelectorAll('button,a,[role="button"],span')].filter(el=>visible(el)&&/^执行\s*(?:[（(]\s*F8\s*[）)])?$/.test((el.innerText||'').trim()));
    return list.filter(el=>!list.some(other=>other!==el && el.contains(other)));
  }
  function diagnose(){const es=adapters(),bs=buttons();send('diagnostic',{editors:es.map(e=>e.type),buttons:bs.length,sql:es.length===1?es[0].get():''});}
  // 编辑人：z；编辑时间：2026-12-02；主要功能：仅接管本次工作台查询的明确函数提醒，保留原平台确认回调。
  const normalizeReminder=text=>String(text||'').replace(/\s/g,'').replace(/[，,。.!！?？]/g,'');
  // 编辑人：z；编辑时间：2026-12-14；主要功能：记录已处理的弹窗节点，下一语句等待退出动画，不重复确认。
  const closingReminders=new WeakSet();
  function functionDialogs(){
    const dialogs=[...document.querySelectorAll('[role="dialog"],.ant-modal,.el-message-box,.ivu-modal')].filter(visible);
    return dialogs.filter(dialog=>{
      const content=dialog.querySelector('.ant-modal-confirm-content,.el-message-box__message,.ivu-modal-confirm-body');
      const title=dialog.querySelector('.ant-modal-confirm-title,.el-message-box__title,.ivu-modal-confirm-head-title');
      return content&&normalizeReminder(content.textContent)==='SQL语句中包含函数操作您确定执行吗'&&title?.textContent.trim()==='操作提醒';
    }).filter(dialog=>!dialogs.some(other=>other!==dialog&&dialog.contains(other)&&other.querySelector('.ant-modal-confirm-content,.el-message-box__message,.ivu-modal-confirm-body')));
  }
  // 编辑人：z；编辑时间：2026-12-11 15:57；主要功能：兼容 Ant Design 确 定/取 消按钮空白，仍只处理已匹配的函数提醒。
  function reminderButtons(dialog,text){return [...dialog.querySelectorAll('button,[role="button"]')].filter(button=>visible(button)&&normalizeReminder(button.textContent)===text&&!button.disabled&&button.getAttribute('aria-disabled')!=='true');}
  function resolveReminder(id,confirmationId,proceed){
    const active=submission,confirmation=active?.confirmation;
    if(!active||active.id!==id||!confirmation||confirmation.id!==confirmationId)return;
    const es=adapters(),dialog=confirmation.dialog;
    if(!functionDialogs().includes(dialog)||es.length!==1||es[0].get()!==active.sql||serial!==active.afterRequest){submission=null;send('adapter-error',{id,message:'函数提醒或原页面 SQL 已变化，未代为确认，请返回原页面检查。'});return;}
    const candidates=reminderButtons(dialog,proceed?'确定':'取消');
    if(candidates.length!==1){submission=null;send('adapter-error',{id,message:'无法唯一识别函数提醒按钮，请返回原页面处理。'});return;}
    active.handledDialogs.add(dialog);active.confirmation=null;
    closingReminders.add(dialog);
    send('function-confirmation-closed',{id});
    if(!proceed)submission=null;
    try{candidates[0].click();if(!proceed)send('adapter-error',{id,message:'已取消函数查询，本批后续语句未提交。'});}
    catch(error){submission=null;send('adapter-error',{id,message:'函数提醒操作失败：'+error.message});}
  }
  setInterval(()=>{
    const active=submission;if(!active?.triggered)return;
    if(active.confirmation){if(!visible(active.confirmation.dialog)||!active.confirmation.dialog.isConnected){active.confirmation=null;send('function-confirmation-closed',{id:active.id});}return;}
    const dialogs=functionDialogs().filter(dialog=>!active.handledDialogs.has(dialog));
    if(dialogs.length!==1)return;
    const es=adapters();if(es.length!==1||es[0].get()!==active.sql||serial!==active.afterRequest)return;
    if(reminderButtons(dialogs[0],'确定').length!==1||reminderButtons(dialogs[0],'取消').length!==1)return;
    const confirmationId=active.id+'-function-'+Date.now();active.confirmation={id:confirmationId,dialog:dialogs[0]};
    send('function-confirmation',{id:active.id,confirmationId,sql:active.sql,automatic:active.autoFunctionConfirm});
    if(active.autoFunctionConfirm)resolveReminder(active.id,confirmationId,true);
  },150);
  // 编辑人：z；编辑时间：2026-11-30 10:00:39；主要功能：等待原按钮恢复可用再提交下一语句，始终只点击一次。
  window.addEventListener('message',async event=>{
    if(event.source!==window || event.origin!==location.origin || event.data?.source!=='cdas-workbench-ui')return;
    const msg=event.data;
    if(msg.kind==='diagnose'){diagnose();return;}
    if(msg.kind==='abandon'){if(submission?.id===msg.id)submission=null;return;}
    if(msg.kind==='function-confirm-decision'){resolveReminder(msg.id,msg.confirmationId,msg.proceed===true);return;}
    if(msg.kind!=='run')return;
    try{
      if(!C.readOnly(msg.sql))throw Error('每次提交仅支持一条 SELECT 或只读 WITH 查询。');
      const es=adapters(),bs=buttons();
      if(es.length!==1 || bs.length!==1)throw Error(`原页面识别到 ${es.length} 个编辑器、${bs.length} 个执行按钮。请回原页面执行查询，工作台仍会自动接收结果。`);
      const button=bs[0];
      if(submission)throw Error('原平台仍有待提交的工作台查询，请先处理或结束本地等待。');
      if(functionDialogs().some(dialog=>!closingReminders.has(dialog)))throw Error('原页面已有函数提醒，请先处理已有弹窗后再执行工作台查询。');
      submission={id:msg.id,sql:msg.sql,afterRequest:serial,autoFunctionConfirm:msg.autoFunctionConfirm===true,handledDialogs:new WeakSet(),triggered:false};
      const deadline=Date.now()+5000;
      while(button.disabled || button.getAttribute('aria-disabled')==='true'||functionDialogs().length){
        if(functionDialogs().some(dialog=>!closingReminders.has(dialog))){submission=null;throw Error('原页面出现新的函数提醒，请先处理弹窗后再执行工作台查询。');}
        if(Date.now()>=deadline){const closing=functionDialogs().length;submission=null;throw Error(closing?'上一条函数提醒仍未关闭，本批已暂停；请返回原页面检查后仅重试未执行语句。':'原页面执行按钮仍不可用，本批已暂停；请检查原页面后重新执行未完成语句。');}
        await new Promise(resolve=>setTimeout(resolve,100));
        if(submission?.id!==msg.id)return;
      }
      if(submission?.id!==msg.id)return;
      if(!visible(button)||!button.isConnected){submission=null;throw Error('原页面执行按钮已改变，请重新检查连接。');}
      es[0].set(msg.sql);
      submission.afterRequest=serial;
      // 等待 React/编辑器完成原有输入事件更新；不自行构造请求参数。
      setTimeout(()=>{
        try{if(submission?.id!==msg.id)return;if(button.disabled||button.getAttribute('aria-disabled')==='true'){submission=null;throw Error('原页面执行按钮已不可用，未提交。');}if(es[0].get()!==msg.sql)throw Error('原页面 SQL 同步校验失败，未执行。');send('submitted',{id:msg.id});submission.triggered=true;button.click();}
        catch(e){submission=null;send('adapter-error',{id:msg.id,message:e.message});}
      },120);
    }catch(e){if(submission?.id===msg.id)submission=null;send('adapter-error',{id:msg.id,message:e.message});}
  });
})();
