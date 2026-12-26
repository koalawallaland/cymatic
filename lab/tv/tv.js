// Lab TV. Loaded by the resin lab and by the home page; both play lab/tv/channels.json.
(function(){
  var ROOT=new URL('../',document.currentScript.src).href; // the lab/ folder: file paths in channels.json start here
  document.currentScript.insertAdjacentHTML('afterend',`<dialog id="labTv" class="lab-dialog lab-tv" aria-labelledby="labTvTitle"><button type="button" class="dialog-close" data-tv-close aria-label="Close TV">×</button><h2 id="labTvTitle">Lab TV</h2>
<div class="tv-screen" id="labTvScreen"></div>
<div class="tv-bar"><button type="button" id="labTvPrev" aria-label="Previous channel">◀ CH</button><span id="labTvNow" aria-live="polite"></span><button type="button" id="labTvNext" aria-label="Next channel">CH ▶</button></div>
<p class="tv-note" id="labTvNote"></p>
<p class="tv-credits" id="labTvCredits" hidden></p>
<a class="route" id="labTvOut" target="_blank" rel="noopener" hidden>Open in a new tab ↗</a>
<div class="tv-tabs" id="labTvTabs" role="group" aria-label="TV channels"></div></dialog>`);
  /* Channels live in tv/channels.json. Each channel: {name, url, [type], [poster], [note], [credits], [id]}.
     A YouTube playlist link is one channel that keeps up with the playlist by itself.
     type is optional: it is worked out from the url (youtube, vimeo, a .mp4/.webm file), otherwise "embed" (an iframe). */
  var FALLBACK=[{name:"My clip",url:"tv/lab-tv.mp4",poster:"tv/poster.jpg"}];
  var d=document.getElementById('labTv'),tabs=document.getElementById('labTvTabs'),screen=document.getElementById('labTvScreen'),note=document.getElementById('labTvNote'),out=document.getElementById('labTvOut'),now=document.getElementById('labTvNow');
  var chans=FALLBACK,cur=0,loaded=false,auto=false;
  function kind(c){
    if(c.type)return c.type;var u=c.url||'';
    if(/(?:youtube\.com|youtu\.be)\//i.test(u))return 'youtube';
    if(/instagram\.com\/(?:reel|p)\//i.test(u))return 'instagram';
    if(/vimeo\.com\//i.test(u))return 'vimeo';
    if(/\.(mp4|webm|mov|m4v)(\?|$)/i.test(u))return 'video';
    return 'embed';
  }
  function ytId(u){var m=u.match(/(?:youtu\.be\/|[?&]v=|\/embed\/|\/shorts\/|\/live\/)([\w-]{11})/);return m&&m[1]}
  function ytList(u){var m=u.match(/[?&]list=([\w-]+)/);return m&&m[1]}
  function abs(u){return new URL(u,ROOT).href}
  function vmId(u){var m=u.match(/vimeo\.com\/(?:video\/|event\/)?(\d+)/);return m&&m[1]}
  function frame(src){var f=document.createElement('iframe');f.title=chans[cur].name;f.setAttribute('allow','autoplay; fullscreen; picture-in-picture');f.setAttribute('allowfullscreen','');f.setAttribute('referrerpolicy','strict-origin-when-cross-origin');f.src=src;return f}
  function build(c){
    var k=kind(c),u=c.url||'',el;
    if(k==='video'){el=document.createElement('video');el.controls=true;el.setAttribute('playsinline','');el.preload='none';if(c.poster)el.poster=abs(c.poster);el.src=abs(u);el.addEventListener('ended',next)}
    else if(k==='youtube'){
      var y=ytId(u),l=ytList(u),q='?rel=0&enablejsapi=1&origin='+encodeURIComponent(location.origin)+(auto?'&autoplay=1':'');
      el=frame(y||l?'https://www.youtube-nocookie.com/embed/'+(y||'videoseries')+q+(l?'&list='+l:''):u);
      if(!l)el.addEventListener('load',function(){this.contentWindow.postMessage('{"event":"listening","id":1}','https://www.youtube-nocookie.com')});
    }
    else if(k==='vimeo'){var v=vmId(u);el=v?frame('https://player.vimeo.com/video/'+v):frame(u)}
    else if(k==='instagram')el=frame('https://www.instagram.com/reel/'+u.match(/\/(?:reel|p)\/([\w-]+)/)[1]+'/embed/');
    else el=frame(abs(u));
    return el;
  }
  function start(i){auto=true;show(i);auto=false;var v=screen.querySelector('video');if(v)v.play().catch(function(){})}
  // Autoplay stays on the shelf it started on.
  function next(){var n=chans[cur+1];if(n&&n.shelf===chans[cur].shelf)start(cur+1)}
  // The desk's record player pauses while the TV is on.
  function tell(on){dispatchEvent(new CustomEvent('kwl-lab-tv',{detail:{on:on}}))}
  // YouTube says when a video ends (state 0), so the next channel can follow it.
  addEventListener('message',function(e){
    var f=screen.querySelector('iframe');if(!f||e.source!==f.contentWindow||e.origin!=='https://www.youtube-nocookie.com'||ytList(chans[cur].url))return;
    var m;try{m=JSON.parse(e.data)}catch(x){return}
    if(m&&(m.event==='onStateChange'?m.info:m.info&&m.info.playerState)===0)next();
  });
  function show(i){
    cur=(i+chans.length)%chans.length;var c=chans[cur];
    screen.classList.toggle('tall',kind(c)==='instagram');screen.textContent='';screen.appendChild(build(c));
    tabs.querySelectorAll('button').forEach(function(b,j){b.setAttribute('aria-pressed',j===cur?'true':'false')});
    now.textContent='CH '+(cur+1)+' / '+chans.length;var ti=document.createElement('b');ti.textContent=c.name||'';now.appendChild(ti);
    note.textContent=c.note||'';
    var cr=document.getElementById('labTvCredits');cr.textContent='';cr.hidden=!(c.credits&&c.credits.length);
    (c.credits||[]).forEach(function(x){var s=document.createElement('span'),a=document.createElement('a');a.textContent=x.name;a.href=x.url;a.target='_blank';a.rel='noopener';s.append(x.role+':',a);cr.appendChild(s)});
    var k=kind(c);if(k==='video'){out.hidden=true}else{out.hidden=false;out.href=c.link||c.url}
  }
  function render(){
    tabs.textContent='';var row,shelf;
    chans.forEach(function(c,i){
      if(!row||c.shelf!==shelf){shelf=c.shelf;if(shelf){var h=document.createElement('h3');h.textContent=shelf;tabs.appendChild(h)}row=document.createElement('div');tabs.appendChild(row)}
      var b=document.createElement('button');b.type='button';b.textContent=c.name||('Channel '+(i+1));b.addEventListener('click',function(){start(i);d.scrollTo({top:0,behavior:matchMedia('(prefers-reduced-motion:reduce)').matches?'auto':'smooth'})});row.appendChild(b)});
    document.getElementById('labTvPrev').hidden=document.getElementById('labTvNext').hidden=chans.length<2;
  }
  function stop(){screen.textContent='';tell(false)}
  document.getElementById('labTvPrev').addEventListener('click',function(){start((cur-1+chans.length)%chans.length)});
  document.getElementById('labTvNext').addEventListener('click',function(){start((cur+1)%chans.length)});
  d.querySelector('[data-tv-close]').addEventListener('click',function(){d.close()});
  d.addEventListener('click',function(e){if(e.target===d)d.close()});
  d.addEventListener('close',stop);
  function load(){
    if(loaded)return Promise.resolve();
    return fetch(ROOT+'tv/channels.json',{cache:'no-cache'}).then(function(r){return r.ok?r.json():Promise.reject()}).then(function(j){
      var list=(Array.isArray(j)?j:j.channels||[]).filter(function(c){return c&&c.url});
      if(list.length)chans=list;loaded=true;
    }).catch(function(){});
  }
  window.openLabTv=function(id,play){tell(true);load().then(function(){var i=chans.findIndex(function(c){return id&&c.id===id});render();if(!d.open)d.showModal();(play?start:show)(Math.max(0,i))})};
  // The set on the home page: shows what's on, and opens the player in place.
  document.querySelectorAll('[data-lab-tv]').forEach(function(a){
    a.addEventListener('click',function(e){if(e.metaKey||e.ctrlKey||e.shiftKey)return;e.preventDefault();window.openLabTv(null,true)});
    load().then(function(){var n=a.querySelector('[data-lab-tv-now]');if(n)n.textContent=chans[0].name});
  });
  if(document.querySelector('[data-lab-tv]'))return;
  // A direct link to a channel: lab/#tv=deep-drones (or just #tv).
  function fromLink(){var m=location.hash.match(/^#tv(?:=([\w-]+))?$/);if(m)window.openLabTv(m[1])}
  addEventListener('load',fromLink);addEventListener('hashchange',fromLink);
})();
