// 编辑人：z；编辑时间：2026-11-30 10:20:00；主要功能：列解析、无损文本导出与兼容较旧 Chromium 的查询处理。
(function(root){
  'use strict';
  const escape = x => String(x ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const safe = x => /^[\s]*[=+@-]/.test(String(x ?? '')) ? "'"+x : String(x ?? '');
  function fields(result) {
    try {
      const raw=typeof result.columns==='string'?JSON.parse(result.columns):result.columns;
      const cols=[].concat(...raw).filter(c=>c && typeof c.field==='string' && !c.checkbox);
      if(cols.length) return cols.map(c=>({field:c.field,title:String(c.title ?? c.field)}));
    } catch {}
    return [...new Set([].concat(...(result.rows||[]).map(r=>Object.keys(r))))].map(field=>({field,title:field}));
  }
  function tsv(result) {
    const cols=fields(result);
    const cell=x=>{const s=safe(x);return /[\t\r\n"]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
    return [cols.map(c=>cell(c.title)).join('\t'),...result.rows.map(r=>cols.map(c=>cell(r[c.field])).join('\t'))].join('\r\n');
  }
  function excel(result) {
    const cols=fields(result);
    const td=x=>'<td style="mso-number-format:\'\\@\';white-space:pre-wrap">'+escape(safe(x))+'</td>';
    return '<!doctype html><html><head><meta charset="utf-8"></head><body><table><tr>'+cols.map(c=>td(c.title)).join('')+'</tr>'+result.rows.map(r=>'<tr>'+cols.map(c=>td(r[c.field])).join('')+'</tr>').join('')+'</table></body></html>';
  }
  // 编辑人：z；编辑时间：2026-12-24；主要功能：生成真实SpreadsheetML，以XML扩展名导出，所有单元格明确为字符串。
  function excelXml(result) {
    const cols=fields(result),rows=result.rows||[];
    if(cols.length>256||rows.length>65535)throw Error('Excel XML 最多支持256列、65535条数据；请使用 JSON 导出完整结果。');
    const xml=value=>{
      const text=value==null?'':typeof value==='object'?JSON.stringify(value):String(value);
      if(text.length>32767)throw Error('单元格超过32767字符，请使用 JSON 导出完整结果。');
      if(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/u.test(text))throw Error('结果包含 XML 不支持的字符，请使用 JSON 导出保留原始值。');
      return escape(text).replace(/\r/g,'&#13;');
    };
    const cell=value=>'<Cell><Data ss:Type="String" xml:space="preserve">'+xml(value)+'</Data></Cell>';
    return '<?xml version="1.0" encoding="UTF-8"?>\n<?mso-application progid="Excel.Sheet"?>\n'+
      '<Workbook xmlns="urn:schemas-microsoft-com:office:spreadsheet" xmlns:ss="urn:schemas-microsoft-com:office:spreadsheet">'+
      '<Worksheet ss:Name="CDAS结果"><Table><Row>'+cols.map(c=>cell(c.title)).join('')+'</Row>'+
      rows.map(row=>'<Row>'+cols.map(c=>cell(row[c.field])).join('')+'</Row>').join('')+'</Table></Worksheet></Workbook>';
  }
  // 编辑人：z；编辑时间：2026-11-28 11:40:23；主要功能：线性 SQL 扫描，区分函数与写语句并可靠关联格式化后的 SQL。
  function lex(sql,keepEnd=false) {
    const s=String(sql),out=[];let i=0;
    while(i<s.length){
      if(/\s/.test(s[i])){i++;continue;}
      if(s[i]==='#'||(s.slice(i,i+2)==='--'&&(!s[i+2]||/\s/.test(s[i+2])))){while(i<s.length&&!/[\r\n]/.test(s[i]))i++;continue;}
      if(s.slice(i,i+2)==='/*'){if(/^\/\*\s*(?:!|M!)/i.test(s.slice(i,i+12)))return null;const end=s.indexOf('*/',i+2);if(end<0)return null;i=end+2;continue;}
      const start=i,ch=s[i];
      if(ch==="'"||ch==='"'||ch==='`'){
        i++;let closed=false;
        while(i<s.length){if(s[i]==='\\' && ch!=='`'){i+=2;continue;}if(s[i]===ch){if(s[i+1]===ch){i+=2;continue;}i++;closed=true;break;}i++;}
        if(!closed)return null;out.push({type:'quoted',text:s.slice(start,i),start,end:i});continue;
      }
      if(/[\w$\u0080-\uffff]/.test(ch)){while(i<s.length&&/[\w$\u0080-\uffff]/.test(s[i]))i++;out.push({type:'word',text:s.slice(start,i),start,end:i});continue;}
      out.push({type:'symbol',text:ch,start,end:i+1});i++;
    }
    if(!keepEnd&&out[out.length-1]?.text===';')out.pop();return out;
  }
  const keywords=new Set('select with as from where and or not null is in on join left right inner outer cross union all distinct group by order asc desc having limit offset case when then else end over partition between like exists true false recursive'.split(' '));
  function sameSql(a,b){
    const normalize=sql=>{const tokens=lex(sql);return tokens&&tokens.map((t,i)=>t.type==='word'&&(keywords.has(t.text.toLowerCase())||tokens[i+1]?.text==='(')?t.text.toLowerCase():t.text);};
    const x=normalize(a),y=normalize(b);return !!x&&!!y&&x.length===y.length&&x.every((v,i)=>v===y[i]);
  }
  function readOnly(sql) {
    const tokens=lex(sql);if(!tokens?.length||!['select','with'].includes(tokens[0].text.toLowerCase()))return false;
    const deny=new Set('insert update delete merge drop alter create truncate replace call exec grant revoke into outfile dumpfile lock'.split(' '));
    return !tokens.some((t,i)=>t.text===';'||(t.type==='word'&&deny.has(t.text.toLowerCase())&&!(['replace','insert'].includes(t.text.toLowerCase())&&tokens[i+1]?.text==='(')));
  }
  // 编辑人：z；编辑时间：2026-11-30 09:59:00；主要功能：按词法位置拆分并在首次提交前校验整批只读语句。
  function splitStatements(sql){
    const source=String(sql),tokens=lex(source,true);if(!tokens)return null;
    const statements=[];let start=0,hasTokens=false;
    for(const token of tokens){
      if(token.text===';'&&token.type==='symbol'){
        if(hasTokens)statements.push(source.slice(start,token.start).trim());
        start=token.end;hasTokens=false;
      }else hasTokens=true;
    }
    if(hasTokens)statements.push(source.slice(start).trim());
    return statements.every(readOnly)?statements:null;
  }
  const api={splitStatements,fields,tsv,excel,excelXml,readOnly,sameSql,isQuery:url=>{try{const parsed=new URL(url,'https://cdas.paas.chinaunicom.cn:10225');return parsed.origin==='https://cdas.paas.chinaunicom.cn:10225'&&/^\/cdasapi\/products\/execSql\/dauth\/i\/executeSql\/\d+\/?$/.test(parsed.pathname);}catch{return false;}}};
  if(typeof module!=='undefined' && module.exports)module.exports=api;
  else root.CDASCore=api;
})(globalThis);
