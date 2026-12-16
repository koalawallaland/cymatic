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
    { id: 'tokyo', title: 'Tokyo · Night Gallery', state: 'KT’S ADDITION', icon: 'tokyo', note: 'The Night Gallery is playable. Tokyo Tower, Skytree, Mori and Park Hyatt are reference points for KT’s personal district, not shared landmarks or playable destinations on this map.', to: 'tokyo', aliases: /^tokyo \/ night gallery/i },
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
  const dlg = document.createElement('dialog');
  dlg.id='shared-dream-map';
  dlg.setAttribute('aria-labelledby','shared-map-heading');
  dlg.innerHTML=`<header><div><p class="sdm-kicker">CRYNET / PUBLIC DIRECTORY</p><h2 id="shared-map-heading">Shared Dream Map</h2></div><button type="button" id="shared-map-close" autofocus>Close</button></header>
    <p class="sdm-intro">Does this place feel familiar? Find the landmarks dreamers keep describing, then walk this game’s interpretation.</p>
    <p class="sdm-locator" role="status" aria-live="polite"></p>
    <div class="sdm-legend" aria-label="Legend"><span>◆ In game</span><span>↳ Walk from the Plaza</span><span>◇ Reported only</span><span>✧ KT’s addition</span></div>
    <div class="sdm-plan" aria-label="Schematic landmark directory">
     <svg class="sdm-lines" viewBox="0 0 600 430" preserveAspectRatio="none" aria-hidden="true"><path d="M300 180V55H100M300 55h200M300 180H100M300 180h200M300 180v145h200M300 180v145"/><path class="sdm-dashed" d="M300 180v145H100"/></svg>
    </div>
    <section class="sdm-detail" aria-labelledby="shared-map-selected"><h3 id="shared-map-selected"></h3><p class="sdm-note"></p><button type="button" id="shared-map-go" disabled></button><button type="button" id="shared-map-hotel" hidden>KT’s Beverly Hills Hotel exterior</button><a id="shared-map-trail" href="unreal/mushroom-trail/" target="_blank" rel="noopener" hidden>Walk Mushroom Trail (opens separate scene) ↗</a><p class="sdm-feedback" role="status"></p></section>
    <footer>One reading of the overlapping dream reports, not a canon or a scale map. <a href="https://mallworld.org/atlas" target="_blank" rel="noopener noreferrer">Community Dream Atlas ↗</a> · <a href="https://www.reddit.com/r/TheMallWorld/comments/1gue9j9/mall_world_map/" target="_blank" rel="noopener noreferrer">Community hand-map ↗</a> · <a href="https://www.tiktok.com/@tiltonicatiktok/video/7557400272918613278" target="_blank" rel="noopener noreferrer">Jessica Tilton’s separate map ↗</a></footer>`;
  document.body.append(dlg);
  const $ = s => dlg.querySelector(s);
  const plan = $('.sdm-plan'), locator = $('.sdm-locator'), go = $('#shared-map-go'), feedback = $('.sdm-feedback');
  const hotel=$('#shared-map-hotel'), trail=$('#shared-map-trail');
  let current, selected, wasInGame, opener, restoreOnClose, loadedWatch, hasEntered=false;
  enter.addEventListener('click',()=>{ if(!enter.disabled && enter.textContent.trim()!=='Retry')hasEntered=true; });
  for (const stop of stops) {
    const node = document.createElement('button');
    node.type='button'; node.dataset.landmark=stop.id; node.setAttribute('aria-pressed','false');
    node.innerHTML=pictogram(stop.icon)+'<span class="sdm-name">'+stop.title+'</span><small>'+stop.state+'</small><span class="sdm-here" hidden>You are here</span>';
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
    go.textContent=stop.to===stop.id?'Go to '+stop.title:'Go to Plaza entrance';
    hotel.hidden=stop.id!=='hotel';
    trail.hidden=stop.id!=='tokyo';
    refreshTravel();
  }
  function refreshTravel(){
    const ready=hasEntered && !enter.disabled && enter.textContent.trim()!=='Retry' && [...destination.options].some(o=>o.value===selected.to&&!o.disabled);
    go.disabled=!selected.to||!ready;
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

