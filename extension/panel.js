const generate = document.querySelector('#generate');
const cancel = document.querySelector('#cancel');
const selector = document.querySelector('#language');
const output = document.querySelector('#result');
const base = 'http://127.0.0.1:8765';
let context, job, shown = 0, timer, busy = false, revision = 0;
let subtitleRows=[], subtitleLanguage="", subtitlesComplete=false;
function publishSubtitles(rows, language, complete) {
 subtitleRows=rows;subtitleLanguage=language;subtitlesComplete=complete;
 document.dispatchEvent(new Event("subtitles-updated"));
}
async function api(path, body) {
  const r = await fetch(base+path, body ? {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)} : {cache:'no-store'}).catch(()=>{throw Error('请双击项目中的 Start-LinguaFlow 启动文件，等待服务就绪后重试。')});
  const data = await r.json();
  if (!r.ok) { const e=Error(r.status===404 && path.startsWith('/ai/') ? '本机服务尚未加载 AI 接口，请重启本地服务后重试。' : (data.detail || '请求失败'));e.status=r.status;throw e; }
  return data;
}
function controls(active) { generate.disabled=selector.disabled=active; cancel.disabled=!active; }
async function display(rows, language, expected = revision) {
  const targetContext=context, append=shown>0;
  if(expected!==revision)return;
  if (!rows.length) return;
  if (!shown) await chrome.scripting.executeScript({target:targetContext.target,files:['import.js']});
  if(expected!==revision)return;
  const [r] = await chrome.scripting.executeScript({target:targetContext.target,args:[rows,language,append,targetContext.path,targetContext.part],func:(rows,language,append,path,part)=>{
    if(location.pathname!==path || Number(new URL(location.href).searchParams.get('p')||1)!==part) return false;
    globalThis.linguaShowRows(rows,language,append);return true;
  }});
  if (!r.result) throw Error('视频页面已切换，请回到任务对应分集');
  if(expected===revision) shown+=rows.length;
}
async function poll() {
  if (busy || !job) return;
  busy=true;
  const expected=revision, currentJob=job;
  try {
    const data=await api('/bili-progress/'+currentJob.id);
    if(expected!==revision)return;
    const active=['running','cancelling'].includes(data.status);
    publishSubtitles(data.segments,data.language,data.status==='completed');
    controls(active);cancel.disabled=data.status!=='running';
    output.textContent=data.stage+' · '+data.segments.length+' 条字幕';
    if(data.status==='completed' && data.segments.length) {
      const previous=(await chrome.storage.local.get(currentJob.cacheKey))[currentJob.cacheKey];
      await chrome.storage.local.set({[currentJob.cacheKey]:{created:previous?.requestId===currentJob.id?previous.created:Date.now(),requestId:currentJob.id,segments:data.segments,language:data.language}});
    }
    if(expected!==revision)return;
    await display(data.segments.slice(shown),data.language,expected);
    if(!active) {
      clearInterval(timer);
      if(data.status==='completed') output.textContent='已加载 '+data.segments.length+' 条字幕，可复听或导出。';
    }
  } catch(e) {if(expected!==revision)return;if(e.status===404){controls(false);clearInterval(timer);}output.textContent=e.message==='Failed to fetch'?'本机服务未启动，请双击项目中的 Start-LinguaFlow 启动文件后重试':e.message;}
  finally {busy=false;}
}
function resetView() {
  revision++;clearInterval(timer);job=null;shown=0;
  publishSubtitles([],"",false);controls(false);
}
async function currentContext() {
  const [tab]=await chrome.tabs.query({active:true,currentWindow:true});
  const url=new URL(tab.url||'about:blank');
  const match=/^\/video\/(BV[A-Za-z0-9]{10})\/?$/.exec(url.pathname);
  if(url.origin!=='https://www.bilibili.com'||!match) throw Error('请在普通 B 站视频页打开侧栏');
  const [check]=await chrome.scripting.executeScript({target:{tabId:tab.id},func:()=>!!document.querySelector('video')?.currentSrc});
  if(!check.result) throw Error('请先播放视频，等待播放器就绪');
  const part=Number(url.searchParams.get('p')||1);
  return {bvid:match[1],part,path:url.pathname,target:{tabId:tab.id,documentIds:[check.documentId]},key:'task/'+tab.id+'/'+match[1]+'/'+part};
}
async function caches(ctx) {
  const saved=await chrome.storage.local.get(null);
  return Object.entries(saved).flatMap(([key,value])=>{
    const match=/^bili-([a-z]+)-v1\/(BV[A-Za-z0-9]{10})\/(\d+)$/.exec(key);
    if(!match||match[2]!==ctx.bvid||Number(match[3])!==ctx.part||!value?.segments?.length||!Number.isFinite(value.created)||Date.now()-value.created>=604800000)return [];
    return [{key,value,option:match[1],language:value.language||match[1]}];
  }).sort((a,b)=>b.value.created-a.value.created);
}
function pickCache(entries, language) {
  return entries.find(e=>e.option===language)||entries.find(e=>language==='auto'||e.language===language);
}
function showCacheList(entries) {
  const list=document.querySelector('#cache-list');list.replaceChildren();
  for(const entry of entries){
    const button=document.createElement('button');
    button.textContent=`加载 ${entry.language} 缓存 · ${entry.value.segments.length} 条`;
    button.onclick=()=>refresh(false,entry.key).catch(showError);
    list.append(button);
  }
  document.querySelector('#cache-status').textContent=entries.length?`当前分集有 ${entries.length} 份有效缓存`:'当前分集没有有效缓存';
}
async function loadCache(entry, expected) {
  if(expected!==revision)return;
  shown=0;await display(entry.value.segments,entry.language,expected);
  if(expected!==revision)return;
  publishSubtitles(entry.value.segments,entry.language,true);
  output.textContent='已从本机缓存加载 '+shown+' 条字幕（'+entry.language+'）';
  controls(false);
}
function showError(e){output.textContent=e.message;controls(false);}
async function refresh(start=false, cacheKey=null) {
  resetView();const expected=revision;
  const ctx=await currentContext();if(expected!==revision)return;context=ctx;
  const language=selector.value;
  const entries=await caches(ctx);if(expected!==revision)return;showCacheList(entries);
  const cached=cacheKey?entries.find(e=>e.key===cacheKey):pickCache(entries,language);
  if(cached){await loadCache(cached,expected);return;}
  if(cacheKey)throw Error('缓存已过期或页面已切换，请刷新缓存列表');
  const saved=(await chrome.storage.local.get(ctx.key))[ctx.key];if(expected!==revision)return;
  if(saved && (!start || saved.language===language)) {
    let state;
    try {state=await api('/bili-progress/'+saved.id);} catch(e) {if(e.status!==404)throw e;}
    if(expected!==revision)return;
    if(state && (['running','cancelling'].includes(state.status)||(!start&&state.status==='completed'))) {
      job=saved;selector.value=saved.language;controls(true);
      timer=setInterval(poll,1000);await poll();return;
    }
  }
  if(!start){output.textContent='可以生成字幕，或选择上方已有缓存。';return;}
  controls(true);
  const created={id:crypto.randomUUID(),language,cacheKey:'bili-'+language+'-v1/'+ctx.bvid+'/'+ctx.part};
  await api('/bili-jobs',{request_id:created.id,bvid:ctx.bvid,part:ctx.part,language});
  await chrome.storage.local.set({[ctx.key]:created});
  if(expected!==revision)return;
  job=created;timer=setInterval(poll,1000);await poll();
}
generate.onclick=()=>refresh(true).catch(showError);
selector.onchange=()=>refresh(false).catch(showError);
document.querySelector('#cache-refresh').onclick=()=>refresh(false).catch(showError);
let refreshTimer;
function scheduleRefresh(){clearTimeout(refreshTimer);refreshTimer=setTimeout(()=>refresh(false).catch(showError),200);}
chrome.tabs.onActivated?.addListener(scheduleRefresh);
chrome.tabs.onUpdated?.addListener((id,change)=>{if(id===context?.target.tabId && (change.status==='complete'||change.url))scheduleRefresh();});
cancel.onclick=async()=>{
  if(!job) return;
  cancel.disabled=true;
  try {await api('/bili-jobs/'+job.id+'/cancel',{});await poll();}
  catch(e){output.textContent=e.message;cancel.disabled=false;}
};
refresh(false).catch(showError);
