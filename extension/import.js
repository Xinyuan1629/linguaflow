(() => {
  document.querySelector('#linguaflow-import')?.remove();
  const box = document.createElement('section');
  box.id = 'linguaflow-import';
  const local = location.protocol === 'file:' && document.querySelector('video[data-local]');
  const root = box.attachShadow({mode:'open'});
  const content = document.createElement('div');
  root.append(content);
  const label = document.createElement('label');
  label.textContent = '导入同版本视频的字幕 ';
  const file = document.createElement('input');
  file.type = 'file'; file.accept = '.json';
  const status = document.createElement('p'), list = document.createElement('ol');
  label.append(file);
  const header=document.createElement('header');
  const title=document.createElement('strong');title.textContent='字幕';
  const brand=document.createElement('span');brand.textContent='LinguaFlow';
  header.append(title,brand);
  const details=document.createElement('details'), summary=document.createElement('summary');
  summary.textContent='导入字幕';details.append(summary,label);
  content.append(header,status,list,details);
  let track, video;
  let exportRows = [];
  const exports = document.createElement('div');
  const plain = document.createElement('button'), timed = document.createElement('button');
  plain.textContent = '导出全部字幕 TXT';
  timed.textContent = '导出时间戳字幕 SRT';
  plain.disabled = timed.disabled = true;
  const hint = document.createElement('small');
  hint.textContent = '导出当前已加载字幕；完整导出请等待识别完成。';
  hint.style.display = 'block';
  exports.append(plain, timed, hint);content.insertBefore(exports, details);
  function timestamp(seconds){
    const ms = Math.round(seconds * 1000);
    return String(Math.floor(ms / 3600000)).padStart(2,'0') + ':' +
      String(Math.floor(ms / 60000) % 60).padStart(2,'0') + ':' +
      String(Math.floor(ms / 1000) % 60).padStart(2,'0') + ',' +
      String(ms % 1000).padStart(3,'0');
  }
  const bilingual = r => r.text + (r.translation ? '\n' + r.translation : '');
  function download(timestamps){
    if (!exportRows.length) return;
    const text = timestamps
      ? exportRows.map((r,i)=>`${i+1}\n${timestamp(r.start)} --> ${timestamp(r.end)}\n${bilingual(r).replace(/\r?\n\s*\r?\n/g,'\n')}`).join('\n\n') + '\n'
      : exportRows.map(bilingual).join('\n') + '\n';
    const url = URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/plain;charset=utf-8'}));
    const link = document.createElement('a');
    const name = (document.title || 'LinguaFlow').replace(/[\\/:*?"<>|\x00-\x1f]/g,'_').slice(0,100);
    link.href=url;link.download=name + (timestamps ? '.srt' : '.txt');
    root.append(link);link.click();link.remove();
    setTimeout(()=>URL.revokeObjectURL(url),10000);
  }
  plain.onclick=()=>download(false);timed.onclick=()=>download(true);
  function clear(){
    if(track) track.mode='disabled';
    track=null;list.replaceChildren();status.textContent='';
    exportRows=[];plain.disabled=timed.disabled=true;
  }
  const viewportEvents = new AbortController();
  if(!local){
    const close=document.createElement('button');
    close.textContent='×';close.title='关闭字幕';close.setAttribute('aria-label','关闭字幕');close.onclick=()=>box.remove();header.append(close);
    enableFloatingFrame();
  }
  const style=document.createElement('style');
  style.textContent=`
    :host{font:14px/1.6 -apple-system,BlinkMacSystemFont,"Segoe UI","PingFang SC",sans-serif;color:#202124;text-align:left;color-scheme:light}
    *{box-sizing:border-box} .body{height:100%;display:flex;flex-direction:column;overflow:hidden;border-radius:inherit;background:#fff}
    header{display:flex;align-items:center;gap:12px;padding:15px 18px 5px;cursor:grab;flex-shrink:0}
    header strong{font-size:16px;font-weight:600}header span{font-size:11px;color:#80868b;letter-spacing:.2px}
    button{font:inherit;cursor:pointer;border:1px solid #dadce0;border-radius:6px;background:#fff;color:#3c4043;padding:6px 10px}
    button:hover:not(:disabled){background:#f1f3f4}button:disabled{opacity:.4;cursor:default}
    button:focus-visible,summary:focus-visible{outline:2px solid #1a73e8;outline-offset:2px}
    header button{margin-left:auto;border:0;font-size:22px;line-height:1;padding:3px 7px;color:#80868b}
    p{margin:0;padding:0 18px 12px;font-size:11px;color:#80868b;flex-shrink:0}
    ol{list-style:none;margin:0;padding:0 8px;overflow:auto;overscroll-behavior:contain;min-height:60px;flex:1;scrollbar-width:thin;scrollbar-color:#dadce0 transparent;border-top:1px solid #f1f3f4;border-bottom:1px solid #f1f3f4}
    li{display:grid;grid-template-columns:62px minmax(0,1fr);gap:5px 10px;padding:15px 10px;border-bottom:1px solid #f1f3f4;align-items:start}
    li:last-child{border:0}li:hover{background:#f8fafd}li button{font:11px/1.6 Menlo,Consolas,monospace;color:#1967d2;border:0;background:#edf4ff;padding:3px 4px;font-variant-numeric:tabular-nums;margin-top:1px;white-space:nowrap}
    .words{cursor:text;overflow-wrap:anywhere;font-size:14px;line-height:1.7}div.words{grid-column:2;color:#70757a;font-size:13px}
    .exports{padding:12px 18px 8px;display:flex;flex-wrap:wrap;gap:8px;flex-shrink:0}.exports button{font-size:11px;padding:6px 9px}.exports small{width:100%;font-size:10px;line-height:1.5;color:#80868b}
    details{padding:0 18px 12px;flex-shrink:0}summary{font-size:11px;color:#70757a;cursor:pointer}label{font-size:11px;display:block;padding-top:8px}input{max-width:100%;font:inherit}
    .edge{position:absolute;touch-action:none;user-select:none}
    [data-edge="n"],[data-edge="s"]{left:10px;right:10px;height:6px;cursor:ns-resize}
    [data-edge="w"],[data-edge="e"]{top:10px;bottom:10px;width:6px;cursor:ew-resize}
    [data-edge^="n"]{top:0}[data-edge^="s"]{bottom:0}[data-edge$="w"]{left:0}[data-edge$="e"]{right:0}
    [data-edge="nw"],[data-edge="se"]{width:10px;height:10px;cursor:nwse-resize}[data-edge="ne"],[data-edge="sw"]{width:10px;height:10px;cursor:nesw-resize}
  `;
  root.append(style);content.className='body';exports.className='exports';
  function enableFloatingFrame(){
    box.style.cssText = `
      position:fixed;right:12px;bottom:12px;z-index:2147483647;
      box-sizing:border-box;width:min(400px,95vw);height:min(520px,68vh);
      padding:0;border:1px solid #cbd1da;border-radius:12px;background:#fff;
      color:#20252d;box-shadow:0 4px 20px #20212420;
    `;
    for (const edge of ['n','s','e','w','ne','nw','se','sw']){
      const handle = document.createElement('div');
      handle.className = 'edge';
      handle.dataset.edge = edge;
      root.append(handle);
    }
    let drag;
    const clamp = (n,min,max)=>Math.min(max,Math.max(min,n));
    function place(left,top,width,height){
      Object.assign(box.style,{
        right:'auto',bottom:'auto',left:left+'px',top:top+'px',
        width:width+'px',height:height+'px'
      });
    }
    root.addEventListener('pointerdown',e=>{
      if (e.button!==0 || !e.isPrimary || e.target.closest('input,label,button,summary,details,.words,.status') || (!header.contains(e.target) && !e.target.dataset.edge)) return;
      if (content.contains(e.target) && e.clientX >= content.getBoundingClientRect().left+content.clientWidth) return;
      drag = {id:e.pointerId,x:e.clientX,y:e.clientY,rect:box.getBoundingClientRect(),edge:e.target.dataset.edge};
      box.setPointerCapture(e.pointerId);
      e.preventDefault();
    });
    box.addEventListener('pointermove',e=>{
      if (!drag || e.pointerId!==drag.id) return;
      const {rect,edge}=drag, dx=e.clientX-drag.x, dy=e.clientY-drag.y;
      const w=innerWidth,h=innerHeight;
      if (!edge){
        place(clamp(rect.left+dx,0,w-rect.width),clamp(rect.top+dy,0,h-rect.height),rect.width,rect.height);
        return;
      }
      let {left,right,top,bottom}=rect;
      const minW=Math.min(190,w,rect.width),minH=Math.min(100,h,rect.height);
      if(edge.includes('w')) left=clamp(left+dx,0,right-minW);
      if(edge.includes('e')) right=clamp(right+dx,left+minW,w);
      if(edge.includes('n')) top=clamp(top+dy,0,bottom-minH);
      if(edge.includes('s')) bottom=clamp(bottom+dy,top+minH,h);
      place(left,top,right-left,bottom-top);
    });
    box.addEventListener('lostpointercapture',()=>{drag=null});
    window.addEventListener('resize',()=>{
      const r=box.getBoundingClientRect(),w=Math.min(r.width,innerWidth),h=Math.min(r.height,innerHeight);
      place(clamp(r.left,0,innerWidth-w),clamp(r.top,0,innerHeight-h),w,h);
    },{signal:viewportEvents.signal});
  }
  const observer=new MutationObserver(()=>{
    if(!box.isConnected || video && !video.isConnected){clear();box.remove();viewportEvents.abort();observer.disconnect();}
  });
  document.body.append(box);observer.observe(document.body,{childList:true,subtree:true});
  function showRows(rows,lang="",append=false){
      if(!box.isConnected) throw Error("字幕浮窗已关闭");
      if(!Array.isArray(rows)||!rows.length||rows.some(r=>!r || !Number.isFinite(r.start)||!Number.isFinite(r.end)||r.start<0||r.end<=r.start||typeof r.text!=='string'||(r.translation!==undefined&&typeof r.translation!=='string'))) throw Error('字幕格式无效');
      video=document.querySelector('video');
      if(!video?.currentSrc || video.mediaKeys) throw Error('请先打开普通视频');
      if (!append || !track){
      clear();
      track=video.addTextTrack('subtitles','LinguaFlow',lang);
      track.mode='showing';
      video.addEventListener('emptied',clear,{once:true});
      }
      for(const r of rows){
        track.addCue(new VTTCue(r.start,r.end,bilingual(r).replaceAll('&','&amp;').replaceAll('<','&lt;')));
        const li=document.createElement('li'), btn=document.createElement('button');
        btn.textContent=r.start.toFixed(2)+' s';
        btn.onclick=()=>{video.currentTime=r.start};
        const words=document.createElement('span');
        words.className='words';words.textContent=r.text;
        li.append(btn,words);
        if(r.translation){
          const translated=document.createElement('div');
          translated.className='words';translated.textContent=r.translation;
          li.append(translated);
        }
        list.append(li);
      }
      exportRows.push(...rows.map(r=>({start:r.start,end:r.end,text:r.text,...(r.translation ? {translation:r.translation} : {})})));
      plain.disabled=timed.disabled=false;
      const count=document.createElement('span');count.className='status';
      count.textContent=list.childElementCount+' 条字幕';status.replaceChildren(count);
  }
  globalThis.linguaShowRows = showRows;
  file.onchange=async()=>{
    try {showRows(JSON.parse(await file.files[0].text()));}
    catch(e){status.textContent=e.message;}
    file.value='';
  };
})();
