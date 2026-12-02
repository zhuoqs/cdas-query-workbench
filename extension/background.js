// 编辑人：z；编辑时间：2026-11-30 10:15:00；主要功能：使用浏览器标签身份隔离草稿，兼容 Edge/360 Chromium。
const extensionApi=globalThis.browser||globalThis.chrome;
extensionApi.runtime.onMessage.addListener((message,sender,reply)=>{
  if(message?.kind==='cdas-workspace-identity'&&sender.tab?.id!=null){reply({workspaceId:'tab-'+sender.tab.id});}
});
