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
  // 编辑人：z；编辑时间：2026-12-24；主要功能：CSV/TXT以UTF-8 BOM导出，复用列顺序、文本转义和公式前缀保护。
  function csv(result){
    const cell=value=>{const s=safe(typeof value==='object'&&value!==null?JSON.stringify(value):value);return /[,"\r\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s;};
    const cols=fields(result);
    return '\ufeff'+[cols.map(c=>cell(c.title)).join(','),...(result.rows||[]).map(r=>cols.map(c=>cell(r[c.field])).join(','))].join('\r\n');
  }
  const txt=result=>'\ufeff'+tsv(result);
  // 编辑人：z；编辑时间：2026-12-24；主要功能：本地生成标准OOXML/ZIP工作簿，无外部请求，单元格明确为文本。
  function xlsx(result){
    const cols=fields(result),rows=result.rows||[],encoder=new TextEncoder();
    if(cols.length>16384||rows.length>1048575)throw Error('XLSX最多支持16384列、1048575条数据，请使用JSON导出。');
    const xml=value=>{
      const s=value==null?'':typeof value==='object'?JSON.stringify(value):String(value);
      if(s.length>32767)throw Error('单元格超过32767字符，请使用JSON导出。');
      if(/[^\u0009\u000a\u000d\u0020-\ud7ff\ue000-\ufffd\u{10000}-\u{10ffff}]/u.test(s))throw Error('结果包含XML不支持的字符，请使用JSON保留原始值。');
      return escape(s).replace(/\r/g,'&#13;');
    };
    const colName=index=>{let s='';for(let n=index+1;n;n=Math.floor((n-1)/26))s=String.fromCharCode(65+(n-1)%26)+s;return s;};
    const row=(values,index)=>'<row r="'+index+'">'+values.map((v,i)=>'<c r="'+colName(i)+index+'" t="inlineStr"><is><t xml:space="preserve">'+xml(v)+'</t></is></c>').join('')+'</row>';
    const ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    const entries={
      '[Content_Types].xml':'<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
      '_rels/.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
      'xl/workbook.xml':'<workbook xmlns="'+ns+'" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="CDAS结果" sheetId="1" r:id="rId1"/></sheets></workbook>',
      'xl/_rels/workbook.xml.rels':'<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
      'xl/worksheets/sheet1.xml':'<worksheet xmlns="'+ns+'"><sheetData>'+row(cols.map(c=>c.title),1)+rows.map((r,i)=>row(cols.map(c=>r[c.field]),i+2)).join('')+'</sheetData></worksheet>'
    };
    // ZIP STORE模式避免浏览器压缩API差异；CRC32用于标准ZIP完整性校验。
    const table=Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
    const crc=bytes=>{let c=0xffffffff;for(const b of bytes)c=table[(c^b)&255]^(c>>>8);return (c^0xffffffff)>>>0;};
    const locals=[],central=[];let offset=0;
    for(const [name,content] of Object.entries(entries)){
      const n=encoder.encode(name),data=encoder.encode('<?xml version="1.0" encoding="UTF-8" standalone="yes"?>'+content),checksum=crc(data);
      const local=new Uint8Array(30+n.length),v=new DataView(local.buffer);
      v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint16(12,33,true);v.setUint32(14,checksum,true);v.setUint32(18,data.length,true);v.setUint32(22,data.length,true);v.setUint16(26,n.length,true);local.set(n,30);
      const header=new Uint8Array(46+n.length),h=new DataView(header.buffer);
      h.setUint32(0,0x02014b50,true);h.setUint16(4,20,true);h.setUint16(6,20,true);h.setUint16(8,0x800,true);h.setUint16(14,33,true);h.setUint32(16,checksum,true);h.setUint32(20,data.length,true);h.setUint32(24,data.length,true);h.setUint16(28,n.length,true);h.setUint32(42,offset,true);header.set(n,46);
      locals.push(local,data);central.push(header);offset+=local.length+data.length;
    }
    const size=central.reduce((n,b)=>n+b.length,0),end=new Uint8Array(22),view=new DataView(end.buffer);
    view.setUint32(0,0x06054b50,true);view.setUint16(8,central.length,true);view.setUint16(10,central.length,true);view.setUint32(12,size,true);view.setUint32(16,offset,true);
    const output=new Uint8Array(offset+size+22);let cursor=0;for(const part of [...locals,...central,end]){output.set(part,cursor);cursor+=part.length;}return output;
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
  const api={splitStatements,fields,tsv,csv,txt,xlsx,excel,excelXml,readOnly,sameSql,isQuery:url=>{try{const parsed=new URL(url,'https://cdas.paas.chinaunicom.cn:10225');return parsed.origin==='https://cdas.paas.chinaunicom.cn:10225'&&/^\/cdasapi\/products\/execSql\/dauth\/i\/executeSql\/\d+\/?$/.test(parsed.pathname);}catch{return false;}}};
  if(typeof module!=='undefined' && module.exports)module.exports=api;
  else root.CDASCore=api;
})(globalThis);
