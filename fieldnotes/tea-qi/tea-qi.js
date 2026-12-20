(() => {
  'use strict';
  const $ = s => document.querySelector(s);
  const $$ = s => [...document.querySelectorAll(s)];
  const stages = {
    t1: ['1–4 years · nonvolatile profile','The earliest group of samples in the reported taste-related classification.','1–4 年 · 非揮發性成分','研究中滋味相關成分分類的最早期茶樣。'],
    t2: ['6–10 years · nonvolatile profile','A separate intermediate cluster of taste-related compounds was resolved.','6–10 年 · 非揮發性成分','滋味相關成分形成獨立的中期分群。'],
    t3: ['14–18 years · nonvolatile profile','After roughly year 14, differences in nonvolatile chemistry weakened, even as aroma profiles continued to change.','14–18 年 · 非揮發性成分','約第 14 年後，非揮發性成分的差異趨於縮小，但香氣仍持續改變。'],
    t4: ['19–22 years · nonvolatile profile','The latest nonvolatile cluster in the study; it does not imply the chemistry stops changing or predict 40-year-old tea.','19–22 年 · 非揮發性成分','本研究最晚期分群；不代表化學變化停止，也不能預測 40 年老茶。'],
    a1: ['1–10 years · aroma-active profile','The earliest aroma grouping spans the first two taste-related clusters.','1–10 年 · 呈香成分','最早期香氣分群橫跨前兩個滋味相關分群。'],
    a2: ['14–19 years · aroma-active profile','The intermediate aroma grouping spans parts of two later taste-related clusters.','14–19 年 · 呈香成分','中期香氣分群橫跨後兩個滋味相關分群的一部分。'],
    a3: ['20–22 years · aroma-active profile','The latest aroma cluster shows that aroma kept reorganizing after differences in nonvolatile profiles weakened.','20–22 年 · 呈香成分','最新香氣分群顯示，即使非揮發性成分差異縮小，香氣仍持續重組。']
  };
  const factors = {
    chem:['The absorbed mixture could affect physiology. Aging-specific constituents require quantitative infusion chemistry, absorption and target studies.','實際被人體吸收的混合物可能影響生理；陳化特有成分需有茶湯定量、吸收與作用標的研究。'],
    phys:['Warmth, salivation, heart rate and blood-pressure changes can contribute to a felt state. They are distinct measurements, not an energy reading.','暖意、生津、心率與血壓變化可能共同形塑感受。各項量測有其意義，不是能量讀數。'],
    attention:['Attending to the breath, pulse or internal sensations can change what a person notices and reports.','將注意力放在呼吸、脈搏或內部感受，可能改變我們注意到及描述的經驗。'],
    context:['Ritual, prior experience, language, environment and beliefs about the tea may shape its subjective effects. Blind comparisons help disentangle these factors.','儀式、經驗、語言、環境及對茶的信念，可能影響主觀效果。盲測有助於區分這些因素。']
  };
  let lang='en', stage='t3', factor=null, filter='all';
  const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const write = (key,value) => { try { localStorage.setItem(key,value); return true; } catch { return false; } };
  const note=$('#field-note'), status=$('#note-status');
  const noteKey='kwl-tea-qi-field-note';
  note.value=read(noteKey)||'';
  const param=new URLSearchParams(location.search).get('lang');
  function refreshStage(){
    const pair=stages[stage], offset=lang==='zh'?2:0;
    $('#stage-title').textContent=pair[offset];$('#stage-copy').textContent=pair[offset+1];
    $$('[data-stage]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.stage===stage)));
  }
  function refreshFactor(){
    $('#factor-info').textContent=factor?factors[factor][lang==='zh'?1:0]:lang==='zh'?'選擇任一因素，探索假設的回饋模型。':'Select a factor to explore the proposed feedback loop.';
    $$('[data-factor]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.factor===factor)));
  }
  function noteStatus(){
    status.textContent=lang==='zh'?'筆記僅儲存於此瀏覽器，不會上傳。':'Notes stay in this browser; nothing is uploaded.';
  }
  function setLang(next,remember=false){
    lang=next==='zh'?'zh':'en';document.documentElement.lang=lang==='zh'?'zh-Hant':'en';
    document.title=lang==='zh'?'茶氣 · 茶、時間與感知 — Cymatic Studio':'茶氣 · Tea, Time & Perception — Cymatic Studio';
    $$('[data-lang]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.lang===lang)));
    note.placeholder=lang==='zh'?'例如：文獻、茶品來源、尚待確認的觀察……':'e.g. citation, tea provenance, a question still open…';
    refreshStage();refreshFactor();noteStatus();
    if(remember){write('kwl-lang',lang);const url=new URL(location.href);url.searchParams.set('lang',lang);history.replaceState(null,'',url);}
  }
  setLang(param==='zh'||param==='en'?param:(read('kwl-lang')||(/^zh/i.test(navigator.language)?'zh':'en')));
  $$('[data-lang]').forEach(btn=>btn.addEventListener('click',()=>setLang(btn.dataset.lang,true)));
  $$('[data-stage]').forEach(btn=>btn.addEventListener('click',()=>{stage=btn.dataset.stage;refreshStage();}));
  $$('[data-factor]').forEach(btn=>btn.addEventListener('click',()=>{factor=btn.dataset.factor;refreshFactor();}));
  const applyFilter = next => {
    filter=next;
    $$('[data-filter]').forEach(btn=>btn.setAttribute('aria-pressed',String(btn.dataset.filter===filter)));
    $$('.sources li').forEach(li=>{li.hidden=filter!=='all'&&li.dataset.kind!==filter;});
  };
  $$('[data-filter]').forEach(btn=>btn.addEventListener('click',()=>applyFilter(btn.dataset.filter)));
  // Reference links remain useful even if the ledger has been filtered.
  function showReference(){if(/^#s\d+$/.test(location.hash)){applyFilter('all');const target=document.getElementById(location.hash.slice(1));if(target)target.scrollIntoView();}}
  window.addEventListener('hashchange',showReference);
  document.addEventListener('click',event=>{const link=event.target.closest('a[href^="#s"]');if(link&&/^#s\d+$/.test(link.hash))applyFilter('all');});
  note.addEventListener('input',()=>{const ok=write(noteKey,note.value);status.textContent=ok?(lang==='zh'?'已儲存於此瀏覽器。':'Saved in this browser.'):(lang==='zh'?'無法使用本機儲存；可匯出筆記。':'Local storage unavailable; export your note to keep it.');});
  $('#clear-note').addEventListener('click',()=>{if(!note.value)return;if(confirm(lang==='zh'?'清除此瀏覽器的筆記？':'Clear the note stored in this browser?')){note.value='';write(noteKey,'');noteStatus();}});
  $('#export-note').addEventListener('click',()=>{const blob=new Blob(['Cymatic Studio / 茶氣 · Tea, Time & Perception\n'+new Date().toISOString()+'\n\n'+note.value],{type:'text/plain;charset=utf-8'});const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download='tea-qi-field-note.txt';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
})();
