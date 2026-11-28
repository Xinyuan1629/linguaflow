(() => {
  const el=id=>document.getElementById(id);
  let original=null, candidate=null, snapshot='', working=false;
  const fingerprint=()=>JSON.stringify(subtitleRows);
  function sync(){
    el('ai-optimize').disabled=working||!subtitlesComplete||!subtitleRows.length;
    if(snapshot && snapshot!==fingerprint()){candidate=null;original=null;el('ai-preview').textContent='';el('ai-apply').disabled=true;el('ai-restore').disabled=true;}
  }
  document.addEventListener('subtitles-updated',sync);
  el('ai-provider').onchange=()=>{
    el('api-options').hidden=el('ai-provider').value!=='api';
    el('chatgpt-options').hidden=el('ai-provider').value!=='chatgpt';
    el('ai-model').value='';el('ai-model-list').replaceChildren();
  };
  el('ai-translate').onchange=()=>{el('ai-target').disabled=!el('ai-translate').checked;};
  const connection=()=>({provider:el('ai-provider').value,api_key:el('ai-key').value.trim()});
  async function act(fn){try {await fn();}catch(e){el('ai-status').textContent=e.message;}}
  el('ai-login').onclick=()=>act(async()=>{
    const data=await api('/ai/login',{});await chrome.tabs.create({url:data.url});
    el('ai-status').textContent='在新页面完成授权后，返回这里刷新模型列表。';
  });
  el('ai-logout').onclick=()=>act(async()=>{await api('/ai/logout',{});el('ai-account').textContent='已退出';el('ai-model').value='';});
  el('ai-models').onclick=()=>act(async()=>{
    el('ai-status').textContent='读取可用模型…';
    const data=await api('/ai/models',connection());
    el('ai-model-list').replaceChildren(...data.models.map(m=>{const o=document.createElement('option');o.value=m.id;o.label=m.name;return o;}));
    if(connection().provider==='chatgpt') {const s=await api('/ai/status');el('ai-account').textContent=s.account||'';}
    el('ai-status').textContent='已读取 '+data.models.length+' 个模型，请选择支持文字生成的模型。';
  });
  el('ai-optimize').onclick=()=>act(async()=>{
    const model=el('ai-model').value.trim();if(!model) throw Error('请先选择模型。');
    if(!subtitlesComplete||!subtitleRows.length) throw Error('请等待完整字幕加载。');
    working=true;sync();el('ai-apply').disabled=true;candidate=null;el('ai-preview').textContent='';
    const source=structuredClone(subtitleRows);snapshot=JSON.stringify(source);
    try {
      const [meta]=await chrome.scripting.executeScript({target:context.target,args:[context.path,context.part],func:(path,part)=>{
        if(location.pathname!==path||Number(new URL(location.href).searchParams.get('p')||1)!==part) throw Error('视频页面已切换');
        return {title:document.querySelector('h1')?.textContent||document.title,description:document.querySelector('meta[name="description"]')?.content||''};
      }});
      el('ai-status').textContent='正在结合视频文字信息优化，原字幕仍可使用…';
      const data=await api('/ai/optimize',{...connection(),model,translate:el('ai-translate').checked,target_language:el('ai-target').value,segments:source,context:JSON.stringify(meta.result).slice(0,5500)+'\n'+el('ai-context').value});
      if(snapshot!==fingerprint()) throw Error('字幕已变化，请重新优化。');
      candidate=data.segments;original=original||source;
      const changes=candidate.flatMap((r,i)=>r.text!==source[i].text||r.translation!==source[i].translation?[`${r.start.toFixed(2)} s\n原：${source[i].text}\n新：${r.text}${r.translation ? "\n译："+r.translation : ""}`]:[]);
      el('ai-preview').textContent=changes.join('\n\n');
      el('ai-status').textContent='优化完成，修改 '+changes.length+' 条；检查后点击应用。';
      el('ai-apply').disabled=false;
    } finally {working=false;sync();}
  });
  async function replace(rows){
    if(snapshot!==fingerprint()) throw Error('字幕已变化，请重新优化。');
    const [r]=await chrome.scripting.executeScript({target:context.target,args:[rows,subtitleLanguage,context.path,context.part],func:(rows,lang,path,part)=>{
      if(location.pathname!==path||Number(new URL(location.href).searchParams.get('p')||1)!==part) return false;
      globalThis.linguaShowRows(rows,lang,false);return true;
    }});
    if(!r.result) throw Error('视频已切换，未应用字幕。');
    subtitleRows=structuredClone(rows);snapshot=fingerprint();
  }
  el('ai-apply').onclick=()=>act(async()=>{if(!candidate)return;await replace(candidate);el('ai-restore').disabled=false;el('ai-apply').disabled=true;el('ai-status').textContent='已应用优化，可点击复听或导出；原始缓存保留。';});
  el('ai-restore').onclick=()=>act(async()=>{if(!original)return;await replace(original);el('ai-restore').disabled=true;el('ai-apply').disabled=!candidate;el('ai-status').textContent='已恢复原字幕。';});
  sync();
})();
