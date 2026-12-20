// A community motif guide, not a new travel or save system.
if (!document.getElementById('preview-end')) {
  const intro = document.getElementById('intro');
  const enter = document.getElementById('enter');
  const pause = document.getElementById('pause');
  const destination = document.getElementById('destination');
  const zone = document.getElementById('zone');
  const hud = document.getElementById('hud');
  const stops = [
    { id: 'hotel', title: 'Hotel corridors', state: 'IN GAME', icon: 'hotel', note: 'The hotel lobby is playable. Different dreams describe much longer corridors.', to: 'hotel', aliases: /^(hotel lobby|beverly hills hotel)/i },
    { id: 'pools', title: 'Pools & lockers', state: 'IN GAME', icon: 'pools', note: 'Find the tiled Poolrooms. Locker rooms are a reported motif.', to: 'pools', aliases: /^poolrooms/i },
    { id: 'airport', title: 'Airport gates', state: 'IN GAME', icon: 'gates', note: 'Visit the gates at Sunset Terminal.', to: 'airport', aliases: /^sunset terminal/i },
    { id: 'atrium', title: 'Mall atrium', state: 'IN GAME', icon: 'mall', note: 'The shared gathering point. Fountain plazas recur in dream maps; this game’s Food Court is in the Concourse.', to: 'atrium', aliases: /^(the atrium|studio \/ character)/i },
    { id: 'plaza', title: 'Escalators & food court', state: 'WALK FROM THE PLAZA', icon: 'stairs', note: 'Enter the Plaza and ride down. Follow the Concourse to the Food Court.', to: 'plaza', aliases: /the plaza|the concourse(?!.*(parking|p2))/i },
    { id: 'garage', title: 'P2 · parking below', state: 'WALK FROM THE PLAZA', icon: 'parking', note: 'Follow the lower Concourse ramp beyond the Food Court. P2 plays as an impossible level, not a literal garage.', to: 'plaza', aliases: /the concourse.*(parking|p2)/i },
    { id: 'toilets', title: 'Toilet World', state: 'IN GAME', icon: 'toilets', note: 'Explore the weird stalls and mirrors. Bathrooms that keep going are part of the shared lore.', to: 'toilets', aliases: /^toilet world/i },
    { id: 'tokyo', title: 'Tokyo · Mushroom Trail', state: 'KT’S ADDITION', icon: 'tokyo', note: 'Follow three singing caps from the atrium into the Observation Lounge. The Night Gallery is also playable. Tokyo Tower, Skytree, Mori and Park Hyatt are references, not recreated buildings.', to: 'tokyo', aliases: /^tokyo \/ night gallery/i },
    { id: 'reports', title: 'Rail tunnels & school', state: 'REPORTED ONLY', icon: 'reports', note: 'These are connections reported in the community. There is no direct route from this map.' }
  ];
  const glyph = {
    hotel:'M5 19V5h14v14M8 8h2m4 0h2M8 12h2m4 0h2m-5 7v-4h2v4',
    pools:'M4 8q2-3 4 0t4 0 4 0 4 0M4 13q2-3 4 0t4 0 4 0 4 0M4 18q2-3 4 0t4 0 4 0 4 0',
    gates:'m3 14 6-3V5a1.5 1.5 0 0 1 3 0v5l9 4v2l-9-2v3l3 2v1l-4-1-4 1v-1l2-2v-3l-6 2z',
    mall:'M3 18h18M6 18v-5h12v5m-6-5V6m-4 4c0-2 2-4 4-4s4 2 4 4m-10 1H4m14 0h2',
    stairs:'M3 19h5v-5h4V9h4V4h5',
    parking:'M7 20V4h6a4 4 0 0 1 0 8H7',
    toilets:'M5 20V4h14v16M9 8h6v12H9m3-7h1',
    tokyo:'M4 20h16M7 20l5-17 5 17m-8-6h6m-5-5h4',
    reports:'M4 12h16m-4-4 4 4-4 4M8 8l-4 4 4 4'
  };
  const pictogram = key => '<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+glyph[key]+'"/></svg>';
  const illustrated = {
    hotel:'M4 30h40M7 30V15l8-6h18l8 6v15M13 15V7h22v8M18 30V18h12v12M10 21h4m20 0h4m-15-1v10m-5-6h12M20 11h8',
    pools:'M3 8h42v23H3z M8 12h24v14H8z M12 19q3-4 6 0t6 0 6 0M12 23q3-3 6 0t6 0 6 0M36 12h5v14h-5m0-10h5m-5 5h5',
    gates:'M4 25h40M7 25v-8h10v8m14 0v-8h10v8M5 29h38m-32 3h6m5 0h6m6 0h6M19 10l4-3V3h2v4l5 3v2l-5-1v3l2 1v1l-3-.5-3 .5v-1l2-1v-3l-4 1z',
    mall:'M4 19c0-8 9-13 20-13s20 5 20 13-9 13-20 13S4 27 4 19Z M10 19c0-6 6-9 14-9s14 3 14 9-6 9-14 9-14-3-14-9Zm4 2c3 5 17 5 20 0M24 6V2m-7 14c1-4 4-7 7-7s6 3 7 7m-10 4v-4m6 4v-4',
    stairs:'M4 29h40 M7 27l21-16h9M10 29l21-16h7M8 23l19-15h10M8 23v4m29-19v6M14 22l2 2m2-5 2 2m2-5 2 2m2-5 2 2M31 23l5-4h6v8H31z',
    parking:'M3 8h42v23H3z M7 12h10v7H7z m14 0h9v7h-9zm13 0h7v7h-7z M7 25h9m4 0h8m5 0h8M4 21h39',
    toilets:'M4 8h33v23H4z M8 11h7v12H8z m10 0h7v12h-7z m10 0h7v12h-7z M9 22h5m5 0h5m5 0h5M11 14v4m10-4v4m10-4v4M37 26h6v5h-6',
    tokyo:'M3 30h42M7 30V20h7v10m3 0V14h7v16m3 0V8h6v22m3 0V17h6v13M30 8V3m-12 16h5m5-5h4m5 8h4M9 23h3',
    reports:'M4 22h40M8 17h32M7 14v11m8-11v11m9-11v11m9-11v11m8-11v11M10 8q14-11 28 0m-25 0q11-8 22 0'
  };
  const illustration = key => '<svg class="sdm-icon" aria-hidden="true" viewBox="0 0 48 36"><path d="'+illustrated[key]+'"/></svg>';
  const dlg = document.createElement('dialog');
  dlg.id='shared-dream-map';
  dlg.setAttribute('aria-labelledby','shared-map-heading');
  dlg.innerHTML=`<header><div><p class="sdm-kicker">CRYNET / PUBLIC DIRECTORY</p><h2 id="shared-map-heading">Shared Dream Map</h2></div><button type="button" id="shared-map-close" autofocus>Close</button></header>
    <p class="sdm-intro">A directory of familiar places from overlapping dream reports.</p>
    <p class="sdm-locator" role="status" aria-live="polite"></p>

    <div class="sdm-plan" aria-label="Schematic landmark directory">
     <svg class="sdm-floorplan" viewBox="0 0 640 500" preserveAspectRatio="none" aria-hidden="true">
       <defs>
        <pattern id="sdm-grid" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M16 0H0v16" fill="none" stroke="#363c47" opacity=".12" stroke-width=".8"/></pattern>
        <pattern id="sdm-tiles" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M8 0H0v8" fill="none" stroke="#514c5d" opacity=".24" stroke-width=".6"/></pattern>
        <pattern id="sdm-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(38)"><path d="M0 0v7" stroke="#6b6260" opacity=".35" stroke-width=".8"/></pattern>
       </defs>
       <path fill="url(#sdm-grid)" d="M0 0h640v500H0z"/>
       <path class="sdm-datum" d="M16 16h608v468H16zM16 34H7m9 432H7m626-432h-9m9 432h-9M40 16V7m560 9V7M40 493v-9m560 9v-9"/>
       <g class="sdm-construction">
        <path d="M36 49l38-24h94l24 25v72l-25 21H57l-21-22z M49 56l27-18h87l16 15v61l-17 16H61l-12-14z"/>
        <path d="M251 46l25-19h87l26 19v79l-17 16H267l-16-17z M266 51l14-11h79l15 11v66l-9 11h-91l-8-9z"/>
        <path d="M447 51l22-22h118l29 22v81H447z M459 57l15-15h110l19 15v62H459z M470 33v11m18-14v14m77-14v14m19-14v14"/>
        <path d="M33 198l22-22h112l22 23v96l-27 21H53l-20-22z M46 205l15-16h100l15 16v83l-18 15H58l-12-15z"/>
        <path d="M452 197l19-19h116l27 25v100l-19 14H469l-17-17z M465 204l14-13h102l20 17v89l-12 8H477l-12-11z"/>
        <path d="M31 372h132l25 19v72l-18 13H30z M45 384h111l19 14v55l-9 10H43z" stroke-dasharray="4 5"/>
        <path d="M245 375l23-18h104l25 22v85H245z M259 382l15-12h94l16 15v67H259z" fill="url(#sdm-tiles)"/>
        <path d="M455 381l17-19h120l24 21v84H455z M468 387l11-12h108l16 13v66H468z" fill="url(#sdm-hatch)"/>
        <g class="sdm-fountain">
         <path d="M216 196l36-34h137l36 34v104l-36 38H251l-35-38z" fill="#eae7d8"/>
         <path d="M228 202l30-29h125l30 29v93l-30 31H257l-29-31z" fill="url(#sdm-tiles)"/>
         <path d="M242 207l21-23h115l21 23v82l-23 26H264l-22-25z"/>
         <path d="M254 202h18m-27 14h20m108-14h18m-12 14h18m-151 60h18m111 0h18m-137 18h18m104 0h18"/>
        </g>
       </g>
       <g class="sdm-waves" fill="none">
        <ellipse cx="320" cy="246" rx="79" ry="62" stroke="#7b52cb" stroke-width="12" opacity=".14"/>
        <ellipse cx="320" cy="246" rx="66" ry="50" stroke="#7b52cb" stroke-width="2" opacity=".44"/>
        <ellipse cx="320" cy="246" rx="49" ry="39" stroke="#3f8a6e" stroke-width="11" opacity=".23"/>
        <ellipse cx="320" cy="246" rx="40" ry="31" stroke="#ab6f27" stroke-width="2" opacity=".48"/>
        <ellipse cx="320" cy="246" rx="26" ry="19" stroke="#6e51ab" stroke-width="5" opacity=".29"/>
        <path d="M274 227q46-24 92 0m-95 15q49-25 98 0m-93 16q44-25 88 0" stroke="#7458ac" opacity=".30"/>
       </g>
       <g class="sdm-routes">
        <path d="M320 190v-41H119v-10m201 10h214v-17m-214 17v-10M218 246h-31m235 0h33M320 323v29h216v11M320 352v10"/>
        <path class="sdm-unbuilt" d="M254 352H113v19"/>
       </g>
       <g class="sdm-plan-marks">
        <path d="M19 237h9m-4-5v10M611 339h9m-4-5v10M210 103h9m-4-5v10M435 129h9m-4-5v10M203 408h9m-4-5v10M423 410h9m-4-5v10M19 151h8m591 5h-9M19 343h12m585-327h-20M622 473h-12"/>
       </g>
      </svg>
    </div>
    <div class="sdm-legend" aria-label="Legend"><span>◆ In game</span><span>↳ Walk from the Plaza</span><span>◇ Reported only</span><span>✧ KT’s addition</span></div>
    <section class="sdm-detail" aria-labelledby="shared-map-selected"><h3 id="shared-map-selected"></h3><p class="sdm-note"></p><button type="button" id="shared-map-go" disabled></button><button type="button" id="shared-map-hotel" hidden>KT’s Beverly Hills Hotel exterior</button><button type="button" id="shared-map-trail" hidden>Walk Mushroom Trail → Tokyo Lounge</button><p class="sdm-feedback" role="status"></p></section>
    <details class="sdm-index"><summary>Text directory</summary><div class="sdm-index-items"></div></details>
    <footer>One reading of the overlapping dream reports, not a canon or a scale map. <a href="https://mallworld.org/atlas" target="_blank" rel="noopener noreferrer">Community Dream Atlas ↗</a> · <a href="https://www.reddit.com/r/TheMallWorld/comments/1gue9j9/mall_world_map/" target="_blank" rel="noopener noreferrer">Community hand-map ↗</a> · <a href="https://www.tiktok.com/@tiltonicatiktok/video/7557400272918613278" target="_blank" rel="noopener noreferrer">Jessica Tilton’s separate map ↗</a></footer>`;
  document.body.append(dlg);
  const $ = s => dlg.querySelector(s);
  const plan = $('.sdm-plan'), locator = $('.sdm-locator'), go = $('#shared-map-go'), feedback = $('.sdm-feedback');
  const hotel=$('#shared-map-hotel'), trail=$('#shared-map-trail');
  const passage=document.createElement('dialog');
  passage.id='mushroom-passage';
  passage.setAttribute('aria-label','Mushroom Trail passage');
  passage.innerHTML='<button type="button" id="mushroom-passage-close" autofocus>← Return to Mall</button><div class="mushroom-frame"></div>';
  document.body.append(passage);
  let trailFrame;
  const returnToMall=()=>{if(passage.open)passage.close();};
  passage.querySelector('button').onclick=returnToMall;
  passage.addEventListener('close',()=>{
    trailFrame?.remove();
    trailFrame=null;
    if(!enter.disabled)enter.click();
  });
  window.addEventListener('message',e=>{
    if(passage.open && e.origin===location.origin && e.source===trailFrame?.contentWindow && e.data==='mushroom-trail-return')returnToMall();
  });
  let current, selected, wasInGame, opener, restoreOnClose, loadedWatch, hasEntered=false;
  enter.addEventListener('click',()=>{ if(!enter.disabled && enter.textContent.trim()!=='Retry')hasEntered=true; });
  for (const stop of stops) {
    const node = document.createElement('button');
    node.type='button'; node.dataset.landmark=stop.id; node.setAttribute('aria-pressed','false');
    const tag=stop.id==='tokyo'?'KT’S ADDITION':stop.id==='reports'?'REPORTED':'';
    node.setAttribute('aria-label',stop.title+', '+stop.state);
    node.innerHTML=illustration(stop.icon)+'<span class="sdm-name">'+stop.title+'</span>'+(tag?'<small>'+tag+'</small>':'')+'<span class="sdm-here" hidden>You are here</span>';
    const textButton=document.createElement('button');
    textButton.type='button';textButton.textContent=stop.title+' · '+stop.state;
    textButton.onclick=()=>select(stop);
    $('.sdm-index-items').append(textButton);
    node.onclick=()=>select(stop);
    plan.append(node); stop.node=node;
  }
  const findCurrent=()=>stops.find(s=>s.aliases?.test(zone.textContent.trim()));
  function select(stop){
    selected=stop;
    for(const s of stops)s.node.setAttribute('aria-pressed',String(s===stop));
    $('#shared-map-selected').textContent=stop.title;
    $('.sdm-note').textContent=stop.note;
    go.hidden=!stop.to;
    go.textContent=stop.id==='tokyo'?'Go to Night Gallery':stop.to===stop.id?'Go to '+stop.title:'Go to Plaza entrance';
    hotel.hidden=stop.id!=='hotel';
    trail.hidden=stop.id!=='tokyo';
    refreshTravel();
  }
  function refreshTravel(){
    const ready=hasEntered && !enter.disabled && enter.textContent.trim()!=='Retry' && [...destination.options].some(o=>o.value===selected.to&&!o.disabled);
    go.disabled=!selected.to||!ready;
    trail.disabled=!ready;
    hotel.disabled=!ready||![...destination.options].some(o=>o.value==='beverlyhillshotel'&&!o.disabled);
    feedback.textContent=selected.to&&!ready?(hasEntered?'Travel is unavailable while the game is loading.':'Enter the mall first to travel. You can browse now.'):'';
  }
  function open(e) {
    if(dlg.open || document.querySelector('dialog[open]'))return;
    opener=e.currentTarget;
    current=findCurrent();
    wasInGame=intro.hidden;
    if(wasInGame)hasEntered=true;
    restoreOnClose=true;
    if(wasInGame)pause.click();
    for(const s of stops){
      s.node.classList.toggle('sdm-current',s===current);
      s.node.querySelector('.sdm-here').hidden=s!==current;
      if(s===current)s.node.setAttribute('aria-current','location');else s.node.removeAttribute('aria-current');
    }
    locator.textContent='You are here · '+(zone.textContent.trim()||'Location not on this map');
    select(current||stops.find(s=>s.id==='atrium'));
    dlg.showModal();
    loadedWatch=new MutationObserver(refreshTravel);
    loadedWatch.observe(enter,{attributes:true,childList:true,subtree:true});
    loadedWatch.observe(destination,{childList:true});
  }
  $('#shared-map-close').onclick=()=>dlg.close();
  dlg.addEventListener('close',()=>{
    loadedWatch?.disconnect();
    if(restoreOnClose&&wasInGame&&!enter.disabled){
      enter.click();
    } else opener?.focus({preventScroll:true});
  });
  function travelTo(key){
    destination.value=key;
    destination.dispatchEvent(new Event('change',{bubbles:true}));
    // Existing room restrictions can refuse a jump; never bypass them.
    if(destination.value!==key){feedback.textContent='This room blocks travel. Leave it normally, then reopen the map.';return;}
    restoreOnClose=false;dlg.close();if(!enter.disabled)enter.click();
  }
  go.onclick=()=>{if(!go.disabled && selected.to)travelTo(selected.to);};
  hotel.onclick=()=>{if(!hotel.disabled)travelTo('beverlyhillshotel');};
  trail.onclick=()=>{
    if(trail.disabled || !dlg.open || passage.open)return;
    restoreOnClose=false;
    dlg.close();
    trailFrame=document.createElement('iframe');
    trailFrame.title='Mushroom Trail to Tokyo Observation Lounge';
    trailFrame.src='unreal/mushroom-trail/?passage=1';
    passage.querySelector('.mushroom-frame').replaceChildren(trailFrame);
    passage.showModal();
  };
  function button(id, host, before) {
    const b=document.createElement('button');
    b.type='button'; b.id=id; b.className='shared-map-open'; b.title='Shared Dream Map (Y)'; b.setAttribute('aria-keyshortcuts','Y'); b.dataset.sharedMapButton='';
    b.setAttribute('aria-haspopup','dialog');b.setAttribute('aria-controls',dlg.id);
    b.innerHTML=pictogram('mall')+'<span>Shared Dream Map</span>'+(id==='shared-map-hud' ? '<kbd>Y</kbd>' : '');
    b.onclick=open;host.insertBefore(b,before);
  }
  button('shared-map-entry',enter.parentNode,enter.nextSibling);
  button('shared-map-hud',hud,destination.nextSibling);
  addEventListener('keydown',e=>{
    if(e.code!=='KeyY'||e.repeat||e.metaKey||e.altKey||e.ctrlKey||e.target.matches?.('input,select,textarea,[contenteditable]'))return;
    if(document.querySelector('dialog[open]'))return;
    e.preventDefault();
    document.getElementById(intro.hidden?'shared-map-hud':'shared-map-entry').click();
  });
}

