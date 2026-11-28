chrome.action.onClicked.addListener(tab => {
  chrome.sidePanel.open({windowId:tab.windowId}).catch(console.error);
});

chrome.runtime.onInstalled.addListener(()=>{
  chrome.contextMenus.create({id:'import',title:'导入本地字幕（无需捕获）',contexts:['action']});
});
chrome.contextMenus.onClicked.addListener(async(info,tab)=>{
  if(info.menuItemId !== 'import' || !tab?.url) return;
  const url=new URL(tab.url);
  if(url.origin==='http://127.0.0.1:8765' || url.origin==='https://www.bilibili.com' && url.pathname.startsWith('/video/'))
    await chrome.scripting.executeScript({target:{tabId:tab.id},files:['import.js']});
});
