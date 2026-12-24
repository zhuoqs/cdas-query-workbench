// 编辑人：z；编辑时间：2026-11-30 18:20:00；主要功能：多查询页签、SQL 自动保存、批次结果管理及可选 Codex 本地导出。
(async () => {
  'use strict';
  if(document.getElementById('cdas-workbench-host'))return;
  const demo=location.protocol==='file:'||document.documentElement.dataset.cdasDemo==='true';
  if(!demo&&location.origin!=='https://cdas.paas.chinaunicom.cn:10225')return;
  // 编辑人：z；编辑时间：2026-12-01 10:34:25；主要功能：问题模板入口与执行来源快照。
  const C=globalThis.CDASCore,S=globalThis.CDASStore,T=globalThis.CDASTemplates;
  let workspaceId;
  try{workspaceId=await S.identity;}catch(error){const host=document.createElement('div');host.id='cdas-workbench-host';host.textContent='CDAS 查询工作台暂不可用：浏览器未提供扩展存储或标签页身份接口。请使用 Edge、Chrome 或 360 极速模式，并允许该扩展访问当前 CDAS 站点。';document.documentElement.append(host);return;}
  const host=document.createElement('div');host.id='cdas-workbench-host';
  const api=globalThis.chrome||globalThis.browser;
  const shadowSupported=!!host.attachShadow;const root=shadowSupported?host.attachShadow({mode:'open'}):host,css=document.createElement('link');css.rel='stylesheet';css.href=demo?'extension/workbench.css':api.runtime.getURL('workbench.css');root.append(css);
  const shell=document.createElement('div');
  shell.innerHTML=`<button class="launcher">打开查询工作台</button><section class="panel hidden">
  <header class="head"><div><h1>CDAS 查询工作台 <small>0.5.11</small></h1><p>问题模板 · 多语句顺序查询 · 每条 SQL 独立结果</p></div><span class="spacer"></span><span class="badge">${demo?'离线演示 · 固定模拟数据':'沿用当前 CDAS 会话 · '+(navigator.userAgent.includes('Edg/')?'Edge':/360\s*[SE]|QIHU/i.test(navigator.userAgent)?'360 极速模式':'Chromium')}</span><button id="template-toggle">问题模板</button><button id="library-toggle">SQL 库</button><button id="close">返回原页面</button></header>
  <div class="tabbar"><div id="tabs" role="tablist" aria-label="查询页签"></div><button id="new-tab">新建查询</button><button id="remove-tab">关闭当前页签</button></div>
  <div class="layout"><div class="body"><div class="editor-head"><input id="query-name" aria-label="查询名称" maxlength="80"><span id="save-state" class="muted">正在读取草稿…</span><span class="spacer"></span><button id="save-sql">保存到 SQL 库</button><button id="download-sql">导出 SQL</button><button id="sync">读取原页面 SQL / 检查连接</button></div>
  <div id="template-context" class="muted hidden"></div>
  <textarea class="editor" spellcheck="false" aria-label="SQL 编辑器" placeholder="先在原页面选择数据库；在此输入 SELECT / WITH 查询；多条使用分号分隔，顺序执行。Ctrl+Enter 执行，Ctrl+S 保存到 SQL 库。"></textarea>
  <div class="toolbar"><button class="primary" id="run">执行查询</button><span id="connection" class="muted">等待检查原页面连接</span><span class="spacer"></span><button id="clear">清空本页历史</button></div>
  <div id="global-execution" class="global hidden"><span id="execution-text"></span><button id="stop-batch" class="hidden">停止后续语句</button><button id="release" class="hidden">结束本地等待</button></div>
  <div class="status" role="status">等待查询。草稿自动保存到本机。</div><div id="notice" class="notice" aria-live="polite"></div>
  <section class="results"><div class="result-head"><strong>查询结果</strong><select id="batches" aria-label="选择响应批次"></select><span class="muted" id="counts"></span><span class="spacer"></span></div>
  <div class="result-snapshot"><div class="toolbar"><strong>本批执行 SQL</strong><span id="result-meta" class="muted"></span><span class="spacer"></span><button id="restore-sql">载入该 SQL 到新页签</button><button id="copy-sql">复制执行 SQL</button></div><pre id="result-sql">尚无执行记录</pre></div>
  <div class="toolbar export-toolbar"><button data-export="json-copy">复制 JSON</button><button data-export="tsv">复制表格</button><button data-export="json">下载 JSON</button><button data-export="bundle">下载 SQL 与结果</button><button data-export="codex-batch" id="codex-export" disabled>导出 Codex 批次</button><button data-export="excel">下载 Excel (.xlsx)</button><button data-export="csv">下载 CSV</button><button data-export="txt">下载 TXT</button><span class="spacer"></span><button id="prev-rows">上一屏</button><span class="muted" id="table-page"></span><button id="next-rows">下一屏</button></div>
  <div class="table-wrap"><div class="empty">等待查询结果</div></div></section>
  <textarea class="copybox hidden" readonly aria-label="手动复制内容"></textarea>
  <div class="foot">SQL、草稿和执行统计保存在本机；生产结果行仅保留在当前页面内存。各批独立，不自动翻页查询。<span id="source"></span></div></div>
  <aside class="sidebar"><section id="library" class="hidden"><div class="side-head"><strong>本机共享 SQL 库</strong><button id="library-refresh">刷新</button></div><p class="muted">同一浏览器的 CDAS 页面共用，打开后新建独立草稿。</p><div id="library-items"></div><details><summary>恢复其他页面的草稿</summary><p class="muted">含已关闭页面的草稿，恢复为副本，不执行 SQL。</p><div id="recovery-items"></div></details></section><div class="side-head"><strong>当前页签执行历史</strong><span id="history-count" class="muted"></span></div><p class="muted">点击查看 SQL、状态和统计；不会自动执行。</p><div id="execution-history"></div></aside></div></section>`;
  root.append(shell);document.documentElement.append(host);
  if(!shadowSupported){const fallbackCss=document.createElement('style');fallbackCss.textContent=`#cdas-workbench-host{position:fixed;z-index:2147483647;inset:12px;background:#f3f6fb;color:#16263a;font:14px Arial,sans-serif}#cdas-workbench-host .hidden{display:none!important}#cdas-workbench-host button,#cdas-workbench-host input,#cdas-workbench-host textarea{font:inherit}#cdas-workbench-host .panel{height:100%;overflow:auto}`;document.head.append(fallbackCss);}
  const $=s=>root.querySelector(s),editor=$('.editor'),id=()=>globalThis.crypto?.randomUUID?crypto.randomUUID():'cdas-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2),formatTime=value=>new Date(value).toLocaleString('zh-CN',{hour12:false});
  const send=(kind,extra={})=>window.postMessage({source:'cdas-workbench-ui',kind,...extra},location.origin);
  const newTab=(sql='',name)=>({id:id(),name:name||`查询 ${tabs.length+1}`,sql,history:[],selected:null,libraryId:null});
  let tabs=[],currentId=null,pending=null,batch=null,ready=false,pageIndex=0,saveTimer=null,saveQueue=Promise.resolve(),codexTransfer=false,autoFunctionConfirm=false;
  // 编辑人：z；编辑时间：2026-12-02；主要功能：可拉伸 SQL 区域、结果 SQL 折叠、最大化和侧栏切换，适配低分辨率屏幕。
  const resizer=document.createElement('div');resizer.id='editor-resizer';resizer.tabIndex=0;resizer.setAttribute('role','separator');resizer.setAttribute('aria-label','调整 SQL 编辑区高度');resizer.setAttribute('aria-orientation','horizontal');resizer.title='上下拖动调整 SQL 高度；方向键调整，双击恢复默认';resizer.textContent='⋯ 上下拖动调整 SQL 区域 ⋯';editor.after(resizer);
  const panel=$('.panel'),sidebar=$('.sidebar');
  const maximize=document.createElement('button');maximize.id='maximize-workbench';maximize.textContent='最大化';maximize.setAttribute('aria-pressed','false');$('#close').before(maximize);maximize.onclick=()=>{const expanded=panel.classList.toggle('maximized');maximize.textContent=expanded?'还原窗口':'最大化';maximize.setAttribute('aria-pressed',String(expanded));};
  const historyToggle=document.createElement('button');historyToggle.id='toggle-history';historyToggle.textContent='收起侧栏';historyToggle.setAttribute('aria-expanded','true');$('#library-toggle').after(historyToggle);historyToggle.onclick=()=>{const hidden=sidebar.classList.toggle('hidden');historyToggle.textContent=hidden?'展开侧栏':'收起侧栏';historyToggle.setAttribute('aria-expanded',String(!hidden));};
  const sqlToggle=document.createElement('button');sqlToggle.id='toggle-result-sql';sqlToggle.textContent='收起 SQL';sqlToggle.setAttribute('aria-expanded','true');sqlToggle.setAttribute('aria-controls','result-sql');$('#copy-sql').after(sqlToggle);sqlToggle.onclick=()=>{const hidden=$('#result-sql').classList.toggle('hidden');sqlToggle.textContent=hidden?'展开 SQL':'收起 SQL';sqlToggle.setAttribute('aria-expanded',String(!hidden));};
  const editorLimit=()=>Math.max(64,Math.floor(innerHeight*.5));
  function resizeEditor(height){height=Math.round(Math.min(editorLimit(),Math.max(64,height)));editor.style.height=height+'px';resizer.setAttribute('aria-valuenow',String(height));resizer.setAttribute('aria-valuemin','64');resizer.setAttribute('aria-valuemax',String(editorLimit()));}
  const saveEditorHeight=()=>S.set('layout-editor-height',Math.round(editor.getBoundingClientRect().height)).catch(()=>notice('布局尺寸未保存；当前调整仍有效。'));
  resizer.addEventListener('pointerdown',event=>{if(event.button!==0)return;event.preventDefault();const startY=event.clientY,startHeight=editor.getBoundingClientRect().height;resizer.setPointerCapture(event.pointerId);const move=e=>resizeEditor(startHeight+e.clientY-startY);const stop=()=>{resizer.removeEventListener('pointermove',move);resizer.removeEventListener('pointerup',stop);resizer.removeEventListener('pointercancel',stop);saveEditorHeight();};resizer.addEventListener('pointermove',move);resizer.addEventListener('pointerup',stop);resizer.addEventListener('pointercancel',stop);});
  resizer.addEventListener('keydown',event=>{if(!['ArrowUp','ArrowDown','Home','End'].includes(event.key))return;event.preventDefault();const height=event.key==='Home'?64:event.key==='End'?editorLimit():editor.getBoundingClientRect().height+(event.key==='ArrowDown'?16:-16);resizeEditor(height);saveEditorHeight();});
  resizer.ondblclick=()=>{editor.style.height='';S.remove('layout-editor-height').catch(()=>{});};
  editor.addEventListener('pointerup',saveEditorHeight);window.addEventListener('resize',()=>{if(editor.style.height)resizeEditor(parseFloat(editor.style.height));});

  // 编辑人：z；编辑时间：2026-12-02；主要功能：本机可选自动确认；默认在工作台内手动继续或取消函数提醒。
  const functionOptions=document.createElement('label');functionOptions.className='function-toggle';functionOptions.innerHTML='<input id="auto-function-confirm" type="checkbox">自动确认函数提醒（默认关闭）';$('#run').parentElement.append(functionOptions);
  const functionPanel=document.createElement('section');functionPanel.id='function-confirmation';functionPanel.className='function-confirmation hidden';functionPanel.setAttribute('role','region');functionPanel.setAttribute('aria-label','函数操作确认');functionPanel.innerHTML='<strong>原平台函数提醒</strong><p>SQL语句中包含函数操作，您确定执行吗？</p><pre id="function-confirm-sql"></pre><button id="function-confirm-continue" class="primary">继续执行</button> <button id="function-confirm-cancel">取消本批查询</button>';$('#global-execution').after(functionPanel);
  $('#auto-function-confirm').onchange=async()=>{if(pending||batch){$('#auto-function-confirm').checked=autoFunctionConfirm;return;}const previous=autoFunctionConfirm;autoFunctionConfirm=$('#auto-function-confirm').checked;try{await S.set('auto-function-confirm',autoFunctionConfirm);notice(autoFunctionConfirm?'已开启自动确认：仅处理本工作台当前查询的函数提醒。':'已关闭自动确认；函数提醒将在工作台内等待你的选择。');}catch(error){autoFunctionConfirm=previous;$('#auto-function-confirm').checked=previous;notice('设置保存失败：'+error.message);}};
  for(const [selector,proceed] of [['#function-confirm-continue',true],['#function-confirm-cancel',false]])$(selector).onclick=()=>{if(pending?.stage!=='function-confirmation')return;$('#function-confirm-continue').disabled=true;$('#function-confirm-cancel').disabled=true;send('function-confirm-decision',{id:pending.id,confirmationId:pending.confirmationId,proceed});};
  const requestRecords=new Map();
  // 编辑人：z；编辑时间：2026-12-01 12:15:00；主要功能：保留最近两批结果，失败后仍可一次复制已完成结果与错误。
  const resultBatches=new Map();
  const batchButtons=document.createElement('span');batchButtons.innerHTML='<button id="copy-batch-results">复制本批结果</button> <button id="download-batch-results">下载本批结果</button>';
  root.querySelector('.export-toolbar').prepend(batchButtons);
  const current=()=>tabs.find(t=>t.id===currentId),selected=()=>current()?.history.find(r=>r.id===current().selected);
  // 编辑人：z；编辑时间：2026-12-11 15:57；主要功能：导出严格关联当前记录或捕获页签，不回退到其他查询批次。
  const exportBatchId=()=>{const record=selected();return resultBatches.has(record?.batchId)?record.batchId:null;};
  const notice=text=>{$('#notice').textContent=text;};
  // 编辑人：z；编辑时间：2026-12-01 10:34:25；主要功能：模板筛选、说明与生成新页签；环境选择只标记，不改变 CDAS 数据库。
  const templatePanel=document.createElement('section');templatePanel.id='template-panel';templatePanel.className='template-panel hidden';
  templatePanel.innerHTML=`<div class="side-head"><strong>问题排查模板</strong><span>v1.0</span></div><p id="template-environment-note">生产与测试均只生成查询；环境标记不会切换或验证 CDAS 数据库，请核对原页面。</p><div class="template-fields"><label>环境<select id="template-environment"><option value="production">生产 · 仅查询</option><option value="test">测试 · 仅查询与验证</option></select></label><label>业务模块<select id="template-module"><option value="">全部模块</option></select></label><label>合同情况<select id="template-mode"></select></label><label>搜索问题<input id="template-search" placeholder="例如：条款、未销账"></label><label class="wide">问题现象<select id="template-choice"></select></label><label class="wide">合同编号<input id="template-contract" maxlength="80" placeholder="完整合同编号"></label><label>账期<input id="template-month" type="month"></label><label>确认单 GUID（选填）<input id="template-summary" maxlength="64"></label></div><div id="template-details"></div><p id="template-error" role="alert"></p><button id="template-generate" class="primary">生成查询到新页签</button><p class="muted">生成后检查 SQL，再点击执行查询。测试修复步骤目前保留为说明，不生成写入脚本。</p>`;
  $('.sidebar').prepend(templatePanel);
  const option=(value,label)=>{const o=document.createElement('option');o.value=value;o.textContent=label;return o;};
  for(const name of [...new Set(T.catalog.map(t=>t.module))])$('#template-module').append(option(name,name));
  for(const [key,label] of Object.entries(T.modes))$('#template-mode').append(option(key,label));
  const today=new Date();$('#template-month').value=today.getFullYear()+'-'+String(today.getMonth()+1).padStart(2,'0');
  function drawTemplateDetails(){
    const item=T.catalog.find(t=>t.id===$('#template-choice').value),box=$('#template-details');box.replaceChildren();$('#template-error').textContent='';$('#template-generate').disabled=!item;
    if(!item){box.textContent='没有匹配模板。';return;}
    const title=document.createElement('h3');title.textContent=item.title;const meta=document.createElement('p');meta.className='muted';meta.textContent=`${item.id} · v${item.version} · ${item.updatedAt} · ${item.validation}`;box.append(title,meta);
    const list=document.createElement('ol');for(const text of item.steps){const li=document.createElement('li');li.textContent=text;list.append(li);}box.append(list);
    const cases=document.createElement('details'),summary=document.createElement('summary');summary.textContent='历史案例与来源';cases.append(summary);for(const text of item.cases){const p=document.createElement('p');p.textContent=text;cases.append(p);}const source=document.createElement('p');source.className='muted';source.textContent='SQL 字段来源：'+item.source;cases.append(source);box.append(cases);
    const test=document.createElement('p');test.className='muted';test.textContent=$('#template-environment').value==='test'?'测试验证：先保留查询基线，再通过已有业务流程复现，处理后按相同合同和账期重新查询对照。':'生产查询：结果是定位线索；无记录或金额差异不能直接作为数据修复依据。';box.append(test);
    $('#template-month').required=!!item.monthRequired;$('#template-summary').disabled=item.id!=='monthly-confirm';
  }
  function filterTemplates(){const select=$('#template-choice'),previous=select.value,term=$('#template-search').value.trim().toLowerCase(),module=$('#template-module').value;select.replaceChildren();for(const item of T.catalog.filter(t=>(!module||t.module===module)&&(t.title+t.id+t.steps.join('')).toLowerCase().includes(term)))select.append(option(item.id,item.title));if([...select.options].some(o=>o.value===previous))select.value=previous;drawTemplateDetails();}
  $('#template-toggle').onclick=()=>templatePanel.classList.toggle('hidden');$('#template-module').onchange=filterTemplates;$('#template-search').oninput=filterTemplates;$('#template-choice').onchange=drawTemplateDetails;$('#template-environment').onchange=drawTemplateDetails;
  $('#template-generate').onclick=()=>{try{const result=T.generate($('#template-choice').value,{contract:$('#template-contract').value,month:$('#template-month').value,summaryGuid:$('#template-summary').disabled?'':$('#template-summary').value,environment:$('#template-environment').value,contractMode:$('#template-mode').value});const tab=addTab(result.sql,result.context.title);if(!tab)return;tab.templateContext=result.context;tab.templateSql=result.sql;drawTemplateContext();persist();$('#template-error').textContent='';notice('已生成到独立页签，尚未执行。请核对原页面数据库、合同编号及账期。');}catch(e){$('#template-error').textContent=e.message;}};
  function drawTemplateContext(){const tab=current(),box=$('#template-context');box.classList.toggle('hidden',!tab?.templateContext);if(tab?.templateContext){const t=tab.templateContext;box.textContent=`模板 ${t.templateId} v${t.version} · ${t.environment==='production'?'生产':'测试'} · ${T.modes[t.contractMode]} · ${t.contract} ${t.month||''}`+(tab.sql!==tab.templateSql?' · SQL 已修改，后续执行不再标记为原模板。':' · 请核对 CDAS 当前数据库');}}
  filterTemplates();
  const setStatus=(text,type='')=>{$('.status').textContent=text;$('.status').className='status '+type;};
  function snapshot(){return {currentId,updatedAt:Date.now(),tabs:tabs.map(t=>({...t,history:t.history.map(({result,...r})=>({...r}))}))};}
  function persist(){
    if(!ready)return Promise.resolve();clearTimeout(saveTimer);
    const data=snapshot();$('#save-state').textContent='正在保存草稿…';
    saveQueue=saveQueue.catch(()=>{}).then(()=>S.set('workspace:'+workspaceId,data)).then(()=>{$('#save-state').textContent='草稿已自动保存到本机';}).catch(e=>{$('#save-state').textContent='保存失败，请导出 SQL';notice('本地保存失败：'+e.message);});return saveQueue;
  }
  function draftChanged(){const tab=current();if(!tab)return;tab.sql=editor.value;drawTemplateContext();$('#save-state').textContent='草稿待保存…';clearTimeout(saveTimer);saveTimer=setTimeout(persist,200);}
  function drawTabs(){
    const bar=$('#tabs');bar.replaceChildren();
    tabs.forEach(tab=>{const button=document.createElement('button');button.setAttribute('role','tab');button.setAttribute('aria-selected',String(tab.id===currentId));button.textContent=tab.name+(pending?.tabId===tab.id?' · 执行中':'');button.title=tab.sql;button.onclick=()=>switchTab(tab.id);bar.append(button);});
    $('#remove-tab').disabled=pending?.tabId===currentId;$('#new-tab').disabled=tabs.length>=20;
  }
  function switchTab(tabId){currentId=tabId;editor.value=current().sql;$('#query-name').value=current().name;pageIndex=0;$('.copybox').classList.add('hidden');drawTemplateContext();drawTabs();drawHistory();drawResult();drawStatus();persist();}
  function addTab(sql='',name){if(tabs.length>=20){notice('最多 20 个查询页签，请先关闭不需要的页签。');return;}const tab=newTab(sql,name);tabs.push(tab);switchTab(tab.id);return tab;}
  function drawHistory(){
    const tab=current(),list=$('#execution-history');list.replaceChildren();$('#history-count').textContent=`${tab.history.length} 次`;
    for(const record of tab.history){const button=document.createElement('button');button.className='history-item'+(record.id===tab.selected?' chosen':'');button.title=record.sql;
      const title=document.createElement('strong');title.textContent=`${formatTime(record.startedAt)} · ${record.status}${record.batchTotal>1?' · '+record.batchIndex+'/'+record.batchTotal:''}`;
      const sql=document.createElement('code');sql.textContent=record.sql.slice(0,180)||'无法读取 SQL';
      const stats=document.createElement('span');stats.className='muted';stats.textContent=record.rows==null?record.message||'等待返回':`${record.rows} 行 / ${record.columns} 列 · ${record.elapsed??0} ms`+(record.result?'':' · 结果未缓存');
      button.append(title,sql,stats);button.onclick=()=>{tab.selected=record.id;pageIndex=0;drawHistory();drawResult();drawStatus();persist();};list.append(button);
    }
    if(!tab.history.length){const p=document.createElement('p');p.className='muted';p.textContent='尚无执行记录。';list.append(p);}
  }
  function drawStatus(){
    const record=selected();
    if(!record){setStatus(demo?'离线演示：执行后返回固定模拟记录，未连接生产。':'等待查询。草稿自动保存到本机。');return;}
    if(record.status==='成功')setStatus(`${demo?'离线演示 · ':''}查询返回成功：实际收到 ${record.rows} 行；${record.columns} 列；平台耗时 ${record.platformTime??'未知'} ms。此处不代表所有分页。`,'ok');
    else if(['失败','未完成','等待确认','已结束本地等待'].includes(record.status))setStatus(record.message||record.status,'error');
    else setStatus(record.message||record.status);
  }
  function drawResult(){
    const tab=current(),record=selected(),result=record?.result,select=$('#batches');select.replaceChildren();
    tab.history.forEach((r,i)=>{const option=document.createElement('option');option.value=String(i);option.textContent=`${new Date(r.startedAt).toLocaleTimeString('zh-CN',{hour12:false})} · ${r.status} · ${r.rows??'—'} 行 · ${r.sql.replace(/\s+/g,' ').slice(0,45)}`;option.title=r.sql;select.append(option);});
    select.selectedIndex=record?tab.history.indexOf(record):-1;
    $('#counts').textContent=record?.rows!=null?`${record.rows} 行 / ${record.columns} 列`:'';
    $('#result-sql').textContent=record?.sql||'尚无执行记录';
    $('#result-meta').textContent=record?`${formatTime(record.startedAt)} · ${record.status}${record.batchTotal>1?' · 语句 '+record.batchIndex+'/'+record.batchTotal:''} · 总耗时 ${record.elapsed??'—'} ms`+(record.database?` · 数据库 ${record.database}`:''):'';
    $('#source').textContent=record?` 数据来源 SQL：${record.actualSql||record.sql}。返回上限参数：${result?.SQL_MAX_ROWS??'未提供'}。`:'';
    $('#restore-sql').disabled=!record?.sql;$('#copy-sql').disabled=!record?.sql;
    root.querySelectorAll('[data-export]').forEach(button=>button.disabled=!result);
    const payload=partialPayload(),groups=payload?.queries.length||0,label=tab.external?'本页捕获':'本批';
    $('#codex-export').disabled=!codexTransfer||!groups;
    $('#copy-batch-results').textContent=`复制${label}结果（${groups}组）`;$('#download-batch-results').textContent=`下载${label}结果（${groups}组）`;
    $('#copy-batch-results').title=$('#download-batch-results').title=tab.external?'导出当前捕获页签保留的执行记录，按请求开始顺序排列；每条 SQL 与响应独立，不能推断原页面脚本是否全部执行。':'导出选中执行记录所属批次，每条 SQL 与响应独立。';
    $('#copy-batch-results').disabled=!groups;$('#download-batch-results').disabled=!groups;
    const area=$('.table-wrap');area.replaceChildren();
    const fields=result?C.fields(result):[],size=Math.max(1,Math.min(200,Math.floor(4000/(fields.length||1)))),count=result?.rows.length||0;
    pageIndex=Math.max(0,Math.min(pageIndex,Math.max(0,Math.ceil(count/size)-1)));
    $('#prev-rows').disabled=pageIndex===0;$('#next-rows').disabled=!result||(pageIndex+1)*size>=count;
    $('#table-page').textContent=result?`本地显示 ${count?pageIndex*size+1:0}–${Math.min((pageIndex+1)*size,count)} / ${count} 行`:'';
    if(!result){const div=document.createElement('div');div.className='empty';div.textContent=record?.status==='失败'?'当前查询失败，没有本条结果。可从下拉框选择成功记录复制，或点击“复制本批结果 / 下载本批结果”取出已返回内容。':record?.rows!=null?'SQL 与统计已保存；结果行已因刷新或缓存上限清除，请重新执行查询。':'本页签等待查询结果。';area.append(div);return;}
    const table=document.createElement('table'),head=document.createElement('thead'),tr=document.createElement('tr');
    ['#',...fields.map(f=>f.title)].forEach(text=>{const th=document.createElement('th');th.textContent=text;tr.append(th);});head.append(tr);table.append(head);
    const body=document.createElement('tbody');for(let i=pageIndex*size;i<Math.min((pageIndex+1)*size,count);i++){const row=result.rows[i],r=document.createElement('tr'),num=document.createElement('td');num.textContent=i+1;r.append(num);for(const f of fields){const cell=document.createElement('td'),v=row[f.field];cell.textContent=v==null?'NULL':typeof v==='object'?JSON.stringify(v):String(v);if(v==null)cell.className='null';r.append(cell);}body.append(r);}table.append(body);area.append(table);
  }
  function findRecord(recordId){for(const tab of tabs){const record=tab.history.find(r=>r.id===recordId);if(record)return {tab,record};}return null;}
  function addRecord(tab,sql,recordId=id(),startedAt=Date.now()){
    const record={id:recordId,sql,startedAt,status:'准备提交',message:'正在将 SQL 交给原平台…'};tab.history.unshift(record);tab.history=tab.history.slice(0,50);tab.selected=record.id;return record;
  }
  // 编辑人：z；编辑时间：2026-11-30 18:10:00；主要功能：启用 Codex 导出时保留活动批次全部结果直到整批文件生成。
  function trimResults(){const records=tabs.flatMap(t=>t.history).filter(r=>r.result&&!(codexTransfer&&batch?.id===r.batchId)).sort((a,b)=>b.startedAt-a.startedAt);for(const record of records.slice(20))delete record.result;}
  function drawProgress(){
    $('#auto-function-confirm').disabled=!!pending||!!batch;functionPanel.classList.toggle('hidden',pending?.stage!=='function-confirmation');
    $('#run').disabled=!!pending||!!batch||!ready;$('#stop-batch').classList.toggle('hidden',!batch||batch.statements.length<2);$('#global-execution').classList.toggle('hidden',!pending);
    $('#release').classList.toggle('hidden',!pending?.warned);
    if(pending){const pair=findRecord(pending.id);$('#execution-text').textContent=`${pair?.tab.name||'查询'}${pair?.record.batchTotal>1?' · 语句 '+pair.record.batchIndex+'/'+pair.record.batchTotal:''} · ${pair?.record.message||'原平台处理中'} · 已等待 ${Math.floor((Date.now()-pending.startedAt)/1000)} 秒`;}
    drawTabs();
  }
  // 编辑人：z；编辑时间：2026-11-30 09:59:00；主要功能：仅匹配当前语句成功结果后推进队列，失败或停止不续跑。
  function finish(recordId,success=false){
    if(pending?.id!==recordId)return;
    clearTimeout(pending.warningTimer);clearTimeout(pending.timeoutTimer);clearInterval(pending.tick);pending=null;
    if(batch){
      if(success&&batch.next<batch.statements.length){startStatement();return;}
      if(!success)notice('本批已停止，后续语句未提交。已完成结果保留。');
      else {notice(`本批 ${batch.statements.length} 条语句已完成，各条结果可在历史中查看。`);}
      batch=null;
      trimResults();
    }
    drawProgress();
  }
  function updateView(tab){for(const record of tab.history){if(record.batchId&&resultBatches.has(record.batchId))resultBatches.get(record.batchId).records.set(record.batchIndex,{...resultBatches.get(record.batchId).records.get(record.batchIndex),...record});}if(tab.id===currentId){drawHistory();drawResult();drawStatus();}drawProgress();persist();}
  function trackRequest(request){
    const existing=requestRecords.get(request.id);if(existing)return findRecord(existing);
    let pair=request.owner?findRecord(request.owner):null;
    // 编辑人：z；编辑时间：2026-12-01；主要功能：未知SQL先等响应补齐；可识别的外部查询统一进入独立页签，不抢占批次选中项。
    if(!pair&&!request.owner&&!request.sql)return null;
    if(!pair){let tab= tabs.find(t=>t.external);if(!tab){if(tabs.length>=20)return null;tab=newTab('','原页面捕获');tab.external=true;tabs.push(tab);}
      const record=addRecord(tab,request.sql||'（请求未提供 SQL）',id(),request.startedAt);record.sqlUnknown=!request.sql;pair={tab,record};}
    requestRecords.set(request.id,pair.record.id);pair.record.requestId=request.id;pair.record.actualSql=request.sql||pair.record.actualSql;pair.record.database=request.database||pair.record.database;
    return pair;
  }
  function accept(data){
    if(data.kind==='function-confirmation'){
      if(pending?.id!==data.id)return;const pair=findRecord(data.id);if(!pair)return;
      clearTimeout(pending.warningTimer);clearTimeout(pending.timeoutTimer);pending.stage='function-confirmation';pending.confirmationId=data.confirmationId;pending.warned=false;
      $('#function-confirm-sql').textContent=data.sql;$('#function-confirm-continue').disabled=false;$('#function-confirm-cancel').disabled=false;
      pair.record.status='等待函数确认';pair.record.message=data.automatic?'已按本机设置自动确认函数提醒。':'请在工作台内继续执行或取消；等待确认期间批次保持暂停。';updateView(pair.tab);return;
    }
    if(data.kind==='function-confirmation-closed'){
      if(pending?.id!==data.id)return;pending.stage='submit';pending.confirmationId=null;pending.warned=false;armPendingTimers();const pair=findRecord(data.id);if(pair){pair.record.status='平台校验';pair.record.message='函数提醒已处理，等待原平台提交查询。';updateView(pair.tab);}return;
    }
    if(data.kind==='diagnostic'){
      const ok=data.editors.length===1&&data.buttons===1;
      $('#connection').textContent=ok?`已识别 ${data.editors[0]} 编辑器及执行按钮，使用原页面当前数据库`:`识别到 ${data.editors.length} 个编辑器、${data.buttons} 个执行按钮，请回原页面检查`;
      if(data.sql&&!editor.value.trim()){editor.value=data.sql;draftChanged();}return;
    }
    if(data.kind==='adapter-error'){const pair=findRecord(data.id);if(!pair)return;pair.record.status='失败';pair.record.message=data.message;pair.record.finishedAt=Date.now();pair.record.elapsed=Date.now()-pair.record.startedAt;finish(data.id);updateView(pair.tab);return;}
    if(data.kind==='submitted'){const pair=findRecord(data.id);if(!pair||pair.record.requestId)return;pair.record.status='平台校验';pair.record.message='已触发原平台，等待鉴权、解析或审批；尚未发出查询请求。';updateView(pair.tab);return;}
    if(!['start','result','failure'].includes(data.kind))return;
    const pair=trackRequest(data.request);if(!pair)return;const {tab,record}=pair;
    if(data.kind==='start'){
      record.status='查询中';record.message='生产平台已发出查询请求，等待服务器返回。';
      if(pending?.id===record.id){pending.stage='request';pending.warned=false;armPendingTimers();}
      updateView(tab);return;
    }
    const owned=data.request.owner?findRecord(data.request.owner):null;
    if(owned&&owned.record!==record){tab.history=tab.history.filter(r=>r.id!==record.id);requestRecords.set(data.request.id,owned.record.id);return accept(data);}
    record.finishedAt=data.request.finishedAt||Date.now();record.elapsed=record.finishedAt-record.startedAt;
    record.actualSql=data.result?.sql||data.request.sql||record.actualSql;if(record.sqlUnknown&&record.actualSql){record.sql=record.actualSql;record.sqlUnknown=false;}record.database=data.request.database||record.database;
    if(data.kind==='failure'){record.status='失败';record.message=data.message+' 请返回原页面查看详细消息。';}
    else {record.result=data.result;record.status='成功';record.rows=data.result.rows.length;record.columns=C.fields(data.result).length;record.platformTime=data.result.time;record.message='查询返回成功';if(codexTransfer&&batch?.id===record.batchId)batch.codexResults[record.batchIndex-1]={index:record.batchIndex,total:record.batchTotal,sql:record.sql,status:record.status,rowCount:record.rows,columnCount:record.columns,elapsed:record.elapsed,platformTime:record.platformTime,database:record.database||'',result:data.result};trimResults();}
    if(record.batchId&&resultBatches.has(record.batchId))resultBatches.get(record.batchId).records.set(record.batchIndex,{...record});
    finish(record.id,data.kind==='result');updateView(tab);
  }
  // 编辑人：z；编辑时间：2026-11-30 10:15:00；主要功能：冻结批次脚本和各语句，跨页签编辑不改变执行内容；兼容 Edge/360 Chromium。
  function run(){
    if(pending||batch||!ready)return;const script=editor.value,statements=C.splitStatements(script);
    if(!statements?.length){notice('请使用分号分隔 SELECT / 只读 WITH；整批须为只读查询，字符串与注释须闭合。');return;}
    // 编辑人：z；编辑时间：2026-12-14；主要功能：单批支持500条只读语句，超限在整批提交前拒绝。
    if(statements.length>500){notice('单批最多 500 条语句，请拆分后执行。');return;}
    notice('');batch={id:id(),tabId:currentId,script,templateContext:current().templateSql===script?{...current().templateContext}:null,statements:statements.length===1&&C.readOnly(script)?[script]:statements,next:0,codexResults:[]};resultBatches.set(batch.id,{script,total:statements.length,records:new Map()});while(resultBatches.size>2)resultBatches.delete(resultBatches.keys().next().value);startStatement();
  }
  function startStatement(){
    const active=batch,tab=tabs.find(t=>t.id===active.tabId),sql=active.statements[active.next++],record=addRecord(tab,sql);
    Object.assign(record,{batchId:active.id,batchIndex:active.next,batchTotal:active.statements.length,batchScript:active.script,templateContext:active.templateContext});pageIndex=0;
    resultBatches.get(active.id)?.records.set(record.batchIndex,{...record});
    pending={id:record.id,tabId:tab.id,startedAt:record.startedAt,stage:'submit',warned:false};
    pending.tick=setInterval(drawProgress,1000);
    armPendingTimers();
    updateView(tab);
    if(demo){const request={id:Date.now(),owner:record.id,sql,startedAt:Date.now(),database:'demo'};accept({kind:'start',request});setTimeout(()=>accept({kind:'result',request:{...request,finishedAt:Date.now()},result:{rows:[{guid:'2069341779681210371',description:'模拟记录 A',amount:'3200.00'},{guid:'2069341779681210375',description:null,amount:'3200.00'}],sql,time:89,SQL_MAX_ROWS:5000,status:'success'}}),300);}
    else send('run',{sql,id:record.id,autoFunctionConfirm});
  }
  function armPendingTimers(){
    if(!pending)return;clearTimeout(pending.warningTimer);clearTimeout(pending.timeoutTimer);const token=pending.id,pair=findRecord(token);if(!pair)return;const {record,tab}=pair;
    pending.warningTimer=setTimeout(()=>{if(pending?.id!==token||pending.stage==='function-confirmation')return;pending.warned=true;if(pending.stage==='request'){drawProgress();return;}if(batch?.statements.length>1){batch=null;notice('本批后续语句已停止，请先在原平台处理当前查询。');}record.message='原平台 8 秒内尚未发出查询请求，请返回原页面检查函数解析、权限提示或审批弹窗。';updateView(tab);},8000);
    pending.timeoutTimer=setTimeout(()=>{if(pending?.id!==token||pending.stage==='function-confirmation')return;pending.warned=true;batch=null;record.status='等待确认';record.message='90 秒内未完成。生产查询可能仍在执行，请先回原页面确认；结束本地等待不会取消服务器查询。';updateView(tab);},90000);
  }
  function download(text,name,type){const url=URL.createObjectURL(new Blob([text],{type})),a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);}
  // 编辑人：z；编辑时间：2026-11-30 10:35:00；主要功能：按开关生成整批 Codex 输入文件，关闭时不收集或导出 Codex 数据。
  // 编辑人：z；编辑时间：2026-11-30 18:10:00；主要功能：仅从用户明确启用的本地开关导出完整批次，不向 Codex 网络传送数据。
  // 编辑人：z；编辑时间：2026-11-30 19:00:00；主要功能：手动导出时按原执行序号还原多语句查询顺序。
  // 编辑人：z；编辑时间：2026-12-01；主要功能：未完成批次也可导出，保留等待状态并明确标识缺失数据。
  // 编辑人：z；编辑时间：2026-12-01；主要功能：未完成批次也可导出，保留等待状态并明确标识缺失数据。
  function codexPayload(batchId,activeResults){
    const saved=resultBatches.get(batchId),records=saved?[...saved.records.values()].sort((a,b)=>a.batchIndex-b.batchIndex):tabs.flatMap(t=>t.history).filter(r=>r.batchId===batchId).sort((a,b)=>a.batchIndex-b.batchIndex),first=records[0];
    const queries=activeResults||records.map(record=>({index:record.batchIndex,total:record.batchTotal,sql:record.sql,status:record.status,message:record.message,rowCount:record.rows??null,columnCount:record.columns??null,elapsed:record.elapsed??null,platformTime:record.platformTime??null,database:record.database||'',result:record.result||null}));
    const total=saved?.total||first?.batchTotal||queries.length;
    return {schema:'cdas-codex-query-batch/v1',batchId,templateContext:first?.templateContext||null,createdAt:first?.startedAt||Date.now(),script:saved?.script||first?.batchScript||'',database:first?.database||'',total,notExecuted:Math.max(0,total-queries.length),complete:queries.length===total&&queries.every(q=>q?.status==='成功'&&q.result),queries};
  }
  function downloadCodexBatch(batchId,activeResults){if(!codexTransfer)return;const payload=codexPayload(batchId,activeResults);download(JSON.stringify(payload,null,2),`codex-query-batch-${batchId}.json`,'application/json;charset=utf-8');}
  async function copy(text){try{await navigator.clipboard.writeText(text);$('.copybox').classList.add('hidden');notice('已复制。表格粘贴到 Excel 前请先将目标区域设为文本。');}catch{const box=$('.copybox');box.classList.remove('hidden');box.value=text;box.focus();box.select();notice('浏览器未允许直接写入剪贴板，已选中内容，请按 Ctrl+C。');}}
  // 编辑人：z；编辑时间：2026-12-11 15:57；主要功能：整批或当前原页面捕获集合完整导出 SQL、统计、逐组响应和缺页标记。
  function partialPayload(){
    const tab=current(),batchId=exportBatchId(),saved=resultBatches.get(batchId),captured=tab?.external&&!selected()?.batchId;
    if(!saved&&!captured)return null;
    const records=saved?[...saved.records.values()].sort((a,b)=>a.batchIndex-b.batchIndex):[...tab.history].filter(r=>!r.batchId).sort((a,b)=>a.startedAt-b.startedAt||(a.requestId||0)-(b.requestId||0));
    const queries=records.map((r,i)=>({index:r.batchIndex||i+1,sql:r.sql,actualSql:r.actualSql||r.sql,status:r.status,message:r.message,rowCount:r.rows??null,columnCount:r.columns??null,elapsed:r.elapsed??null,platformTime:r.platformTime??null,database:r.database||'',hasMoreResult:r.result?.hasMoreResult??null,result:r.result||null,templateContext:r.templateContext||null}));
    const total=saved?.total||queries.length,complete=queries.length===total&&queries.every(q=>q.status==='成功'&&q.result);
    const allRowsComplete=!complete||queries.some(q=>q.hasMoreResult===true)?false:queries.every(q=>q.hasMoreResult===false)?true:null;
    return {schema:'cdas-query-batch/v1',scope:captured?'captured-tab':'workbench-batch',batchId:captured?null:batchId,script:saved?.script||queries.map(q=>q.sql).join(';\n'),total,complete,allRowsComplete,notExecuted:captured?null:Math.max(0,total-queries.length),scopeNote:captured?'当前捕获页签保留的记录（最多50条，结果缓存20条）；不代表原页面脚本全部执行或服务器全部分页。':'当前选中记录所属批次；complete仅表示本批响应齐全，分页请检查各结果hasMoreResult。',queries};
  }
  $('#copy-batch-results').onclick=()=>{const p=partialPayload();if(p)copy(JSON.stringify(p,null,2));};$('#download-batch-results').onclick=()=>{const p=partialPayload();if(p)download(JSON.stringify(p,null,2),'cdas-batch-results.json','application/json;charset=utf-8');};
  async function drawLibrary(){
    try{const docs=await S.library(),list=$('#library-items');list.replaceChildren();
      for(const doc of docs){const item=document.createElement('div');item.className='library-item';const title=document.createElement('strong');title.textContent=doc.name;const sql=document.createElement('code');sql.textContent=doc.sql.slice(0,180);const time=document.createElement('span');time.className='muted';time.textContent=formatTime(doc.updatedAt);const open=document.createElement('button');open.textContent='打开';open.setAttribute('aria-label','打开已保存 SQL');open.onclick=()=>addTab(doc.sql,doc.name);const remove=document.createElement('button');remove.textContent='删除';remove.setAttribute('aria-label','删除已保存 SQL');remove.onclick=async()=>{try{await S.remove('sql:'+doc.id);await drawLibrary();notice('已从本机 SQL 库删除，现有查询草稿不受影响。');}catch(e){notice('删除失败：'+e.message);}};item.append(title,time,sql,open,remove);list.append(item);}
      if(!docs.length)list.textContent='尚未保存 SQL。点击“保存到 SQL 库”可供其他 CDAS 页面打开。';
      const recovery=$('#recovery-items');recovery.replaceChildren();const saved=await S.workspaces();
      for(const workspace of saved.filter(w=>w.id!==workspaceId).slice(0,30)){for(const draft of workspace.tabs||[]){if(!draft.sql.trim())continue;const item=document.createElement('div');item.className='library-item';const title=document.createElement('strong');title.textContent=draft.name;const sql=document.createElement('code');sql.textContent=draft.sql.slice(0,100);const open=document.createElement('button');open.textContent='恢复草稿';open.onclick=()=>{const tab=addTab(draft.sql,draft.name+'（恢复）');if(!tab)return;tab.history=(draft.history||[]).map(r=>({...r,id:id(),status:['准备提交','平台校验','查询中','等待确认','等待函数确认'].includes(r.status)?'未完成':r.status}));tab.selected=tab.history[0]?.id;updateView(tab);};item.append(title,sql,open);recovery.append(item);}}
    }catch(e){notice('读取 SQL 库失败：'+e.message);}
  }
  const incoming=[];window.addEventListener('message',e=>{if(e.source===window&&e.origin===location.origin&&e.data?.source==='cdas-workbench-bridge'){if(ready)accept(e.data);else incoming.push(e.data);}});
  $('.launcher').onclick=()=>{$('.panel').classList.remove('hidden');$('.launcher').classList.add('hidden');if(!demo)send('diagnose');};
  $('#close').onclick=()=>{$('.panel').classList.add('hidden');$('.launcher').classList.remove('hidden');persist();};
  $('#new-tab').onclick=()=>addTab();$('#remove-tab').onclick=()=>{if(pending?.tabId===currentId)return;tabs=tabs.filter(t=>t.id!==currentId);if(!tabs.length)tabs.push(newTab());switchTab(tabs[0].id);};
  $('#query-name').onchange=()=>{current().name=$('#query-name').value.trim()||'未命名查询';drawTabs();persist();};
  editor.addEventListener('input',draftChanged);editor.addEventListener('keydown',e=>{if(e.ctrlKey&&e.key==='Enter'){e.preventDefault();run();}if(e.ctrlKey&&e.key.toLowerCase()==='s'){e.preventDefault();$('#save-sql').click();}});
  $('#run').onclick=run;$('#sync').onclick=()=>{if(demo)$('#connection').textContent='离线演示不连接生产';else send('diagnose');};
  const codexLabel=document.createElement('label');codexLabel.className='codex-toggle';const codexCheckbox=document.createElement('input');codexCheckbox.type='checkbox';codexCheckbox.checked=false;codexLabel.title='开启后可手动导出查询 SQL 和返回数据；查询完成不会自动下载。';codexLabel.append(codexCheckbox,document.createTextNode('启用手动 Codex 导出'));root.querySelector('.export-toolbar').prepend(codexLabel);
  codexCheckbox.onchange=async()=>{if(pending||batch){codexCheckbox.checked=codexTransfer;notice('请在下一批查询开始前调整 Codex 导出选项。');return;}codexTransfer=codexCheckbox.checked;await S.set('codex-transfer-enabled',codexTransfer);trimResults();notice(codexTransfer?'已启用本地 Codex 批次文件导出；仅点击导出按钮时下载，不会自动下载或联网发送。':'已关闭 Codex 批次文件导出，不会自动生成该文件。');drawResult();};
  $('#stop-batch').onclick=()=>{batch=null;notice('已停止后续语句。当前已提交查询继续等待返回，服务器查询未取消。');drawProgress();};
  $('#release').onclick=()=>{if(!pending)return;batch=null;const token=pending.id,pair=findRecord(token);if(pair){pair.record.status='已结束本地等待';pair.record.message='本地等待已结束，不表示服务器查询已取消。晚到结果仍会更新该执行记录。';}send('abandon',{id:token});finish(token);if(pair)updateView(pair.tab);};
  $('#clear').onclick=()=>{if(pending?.tabId===currentId){notice('当前页签仍在执行，请先处理原平台查询。');return;}const tab=current();tab.history=[];tab.selected=null;drawHistory();drawResult();drawStatus();persist();};
  $('#batches').onchange=()=>{current().selected=current().history[Number($('#batches').value)]?.id;pageIndex=0;drawHistory();drawResult();drawStatus();persist();};
  $('#restore-sql').onclick=()=>{const record=selected();if(record)addTab(record.sql,'历史查询');};$('#copy-sql').onclick=()=>copy(selected()?.sql||'');
  $('#prev-rows').onclick=()=>{pageIndex--;drawResult();};$('#next-rows').onclick=()=>{pageIndex++;drawResult();};
  $('#library-toggle').onclick=()=>{$('#library').classList.toggle('hidden');drawLibrary();};$('#library-refresh').onclick=drawLibrary;S.subscribe(()=>{if(!$('#library').classList.contains('hidden'))drawLibrary();});
  $('#save-sql').onclick=async()=>{const tab=current();if(!tab.sql.trim()){notice('请先输入 SQL。');return;}try{const docId=tab.libraryId||id();await S.set('sql:'+docId,{id:docId,name:tab.name,sql:tab.sql,updatedAt:Date.now()});tab.libraryId=docId;await persist();notice('SQL 已保存到本机共享 SQL 库，其他 CDAS 页面可打开。');drawLibrary();}catch(e){notice('保存 SQL 失败，请先导出文件：'+e.message);}};
  $('#download-sql').onclick=()=>download(editor.value,'cdas-query.sql','text/plain;charset=utf-8');
  root.querySelectorAll('[data-export]').forEach(button=>button.onclick=()=>{
    const record=selected();if(button.dataset.export==='codex-batch'){if(codexTransfer){const payload=partialPayload();if(payload)download(JSON.stringify({...payload,schema:'cdas-codex-query-batch/v1'},null,2),'codex-query-batch.json','application/json;charset=utf-8');}return;}if(!record?.result)return;const result=record.result,kind=button.dataset.export;
    if(kind==='tsv')return copy(C.tsv(result));if(kind==='json-copy')return copy(JSON.stringify(result,null,2));
    // 编辑人：z；编辑时间：2026-12-24；主要功能：直接下载原生XLSX、带BOM的CSV/TXT，无需修改扩展名或打开方式。
    if(kind==='excel'){try{download(C.xlsx(result),'cdas-result.xlsx','application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');notice('已导出 Excel (.xlsx)，所有单元格按文本保存，保留长编号与前导零。');}catch(error){notice('Excel 导出未完成：'+error.message);}return;}
    if(kind==='csv'){download(C.csv(result),'cdas-result.csv','text/csv;charset=utf-8');notice('已导出 UTF-8 CSV。Excel可能自动转换数字和日期；长编号建议使用XLSX。');return;}
    if(kind==='txt'){download(C.txt(result),'cdas-result.txt','text/plain;charset=utf-8');notice('已导出 UTF-8 TXT，含表头，以制表符分隔；单元格换行和引号按表格规则转义。');return;}
    const {result:raw,...execution}=record;download(JSON.stringify(kind==='bundle'?{execution,result:raw}:raw,null,2),kind==='bundle'?'cdas-sql-and-result.json':'cdas-result.json','application/json;charset=utf-8');
  });
  window.addEventListener('pagehide',()=>{if(ready){clearTimeout(saveTimer);current().sql=editor.value;persist();}});
  try{const savedHeight=await S.get('layout-editor-height');if(Number.isFinite(savedHeight))resizeEditor(savedHeight);}catch{}
  try{autoFunctionConfirm=(await S.get('auto-function-confirm'))===true;$('#auto-function-confirm').checked=autoFunctionConfirm;codexTransfer=(await S.get('codex-transfer-enabled'))===true;codexCheckbox.checked=codexTransfer;const saved=await S.get('workspace:'+workspaceId);if(saved?.tabs?.length){tabs=saved.tabs;currentId=saved.currentId;for(const tab of tabs){for(const record of tab.history){if(['准备提交','平台校验','查询中','等待确认','等待函数确认'].includes(record.status)){record.status='未完成';record.message='页面已刷新；原服务器任务状态未知，请先回原页面确认。';}}}}}
  catch(e){notice('无法恢复草稿：'+e.message);}
  if(!tabs.length){tabs.push(newTab(demo?'SELECT guid, description, amount\nFROM demo_receipts\nORDER BY guid;':''));currentId=tabs[0].id;}
  if(!tabs.some(t=>t.id===currentId))currentId=tabs[0].id;
  ready=true;switchTab(currentId);drawProgress();incoming.forEach(accept);
  if(demo){$('.launcher').click();$('#connection').textContent='离线演示 · 未连接生产';}
})();






