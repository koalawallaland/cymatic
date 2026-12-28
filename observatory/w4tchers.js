// City reference points only. No device positions or individual aircraft tracks.
import { mountEcho } from "./echo.js?v=1";
export function mount(map, L, closePanel, setAirspacePrivacy) {
  const cities = {
    BH: ['Beverly Hills', 34.0736, -118.4004],
    WH: ['West Hollywood', 34.0900, -118.3617],
    LA: ['Los Angeles', 34.0522, -118.2437]
  };
  const get = id => document.getElementById(id);
  const panel = get('w4-panel'), launch = get('w4-open'), list = get('w4-list');
  const layer = L.layerGroup();
  const refreshEcho = mountEcho(panel);
  function tab(view) {
    get('w4-manifesto').hidden = view !== 'manifesto';
    get('w4-manifesto-tab').setAttribute('aria-pressed', view === 'manifesto');
    get('w4-echo').hidden = view !== 'echo';
    get('w4-records').hidden = view !== 'records';
    get('w4-echo-tab').setAttribute('aria-pressed', view === 'echo');
    get('w4-records-tab').setAttribute('aria-pressed', view === 'records');
    panel.scrollTop = 0;
    if (view === 'echo') refreshEcho();
  }
  let records, selected = 'all', previous;
  function el(tag, text) {
    const item = document.createElement(tag);
    item.textContent = text;
    return item;
  }
  // Editorial prompts stay separate from the public record and its limits.
  const prompts = {
    'LA/2026-10-21': ['Which later entry in file 26-1394 would show a final vote?', 'Who could halt the pilot if residents challenged its use?'],
    'LA/2026-10-02': ['Which clauses in the agreement govern sharing and deletion?', 'Who can audit searches and hear complaints about improper sharing?'],
    'WH/2025-06-23': ['Is there a signed policy amendment or a dated launch notice?', 'Would the city or the Sheriff’s Department review a complaint about footage?'],
    'LA/2025-02-18': ['Is there an installation report tied to donation file 25-0036?', 'Who reviews plate matches and how could a driver contest an error?'],
    'BH/2025-01-31': ['Does a redacted audit show how often police accessed school cameras?', 'Who reviews emergency access logs and where could families challenge misuse?'],
    'WH/2024-07-15': ['Has the city published the promised evaluation or an implementation date?', 'Can residents comment on the evaluation before any renewal?'],
    'BH/2023-07-12': ['What does the current city policy say about deleting unmatched reads?', 'Who verifies deletions and how can a driver report a suspected violation?']
  };
  const lenses = el('div', '');
  lenses.className = 'w4-lenses';
  lenses.setAttribute('role', 'group');
  lenses.setAttribute('aria-label', 'Read public records through a lens');
  const guide = el('p', '');
  guide.id = 'w4-guide';
  guide.hidden = true;
  get('w4-status').before(lenses, guide);
  let lens = 'Original';
  for (const name of ['Original', 'Sousveillance', 'Equiveillance']) {
    const button = el('button', name);
    button.type = 'button';
    button.dataset.lens = name.toLowerCase();
    button.setAttribute('aria-controls', 'w4-list');
    button.setAttribute('aria-pressed', name === lens);
    button.onclick = () => {
      lens = name;
      for (const b of lenses.children) b.setAttribute('aria-pressed', b === button);
      guide.hidden = lens === 'Original';
      guide.textContent = lens === 'Sousveillance'
        ? 'Watch the watchers. Follow the paper trail from a public decision to what happened on the ground.'
        : 'Compare institutional power with the public’s ability to inspect, challenge and correct it.';
      if (records) render();
    };
    lenses.append(button);
  }
  function render() {
    const rows = records.filter(r => selected === 'all' || r.city === selected);
    list.replaceChildren();
    for (const r of rows) {
      const card = el('article','');
      const link = el('a','Read original record ↗');
      link.href = r.url;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      card.append(el('small',cities[r.city][0]+'  /  '+r.date+'  ·  '+r.stage),
        el('h3',r.title), el('p',r.summary), el('p',r.limit));
      if (lens !== 'Original') {
        const check = lens === 'Sousveillance';
        const pair = prompts[r.city + '/' + r.date] || [
          'What later public record could verify implementation?',
          'Who reviews this decision and how can residents appeal?'
        ];
        card.append(el('small', check ? 'What to verify' : 'Who can intervene?'),
          el('p', pair[check ? 0 : 1]));
      }
      card.append(link);
      list.append(card);
    }
    get('w4-status').textContent = rows.length+' records · newest first · '+lens;
    panel.querySelectorAll('[data-city]').forEach(b => b.setAttribute('aria-pressed', b.dataset.city === selected));
    panel.scrollTop = 0;
  }
  async function open(city) {
    selected = city;
    if (!panel.open) panel.showModal();
    tab('records');
    if (!records) {
      get('w4-status').textContent = 'Loading records…';
      try {
        const response = await fetch('w4tchers.json?v=1');
        if (!response.ok) throw Error();
        records = (await response.json()).sort((a,b) => b.date.localeCompare(a.date));
      } catch {
        get('w4-status').textContent = 'Records unavailable. Close and reopen to retry.';
        return;
      }
    }
    render();
  }
  for (const [code,[name,lat,lng]] of Object.entries(cities)) {
    const icon = L.divIcon({className:'w4-pin',html:code,iconSize:[36,36]});
    L.marker([lat,lng],{icon,title:name+' public records',zIndexOffset:1200})
      .on('click',()=>open(code)).addTo(layer);
  }
  function activate() {
    closePanel();
    if (!map.hasLayer(layer)) {
      previous = [map.getCenter(),map.getZoom()];
      setAirspacePrivacy(true);
      layer.addTo(map);
      get('w4-off').hidden = false;
      launch.classList.add('active');
    }
    map.fitBounds(Object.values(cities).map(c=>c.slice(1)),{padding:[48,60],animate:false,maxZoom:12});
    if (!panel.open) panel.showModal();
    tab('echo');
  }
  launch.onclick = activate;
  get('w4-off').onclick = () => {
    layer.remove();
    setAirspacePrivacy(false);
    launch.classList.remove('active');
    get('w4-off').hidden = true;
    map.setView(...previous,{animate:false});
    if (location.hash === '#w4tchers') history.replaceState(null,'',location.pathname+location.search);
  };
  get('w4-echo-tab').onclick = () => tab('echo');
  get('w4-records-tab').onclick = () => open(selected);
  get('w4-manifesto-tab').onclick = () => tab('manifesto');
  get('w4-read').onclick = () => { get('w4-records-tab').focus(); open(selected); };
  get('w4-close').onclick = () => panel.close();
  panel.querySelectorAll('[data-city]').forEach(b => b.onclick = () => open(b.dataset.city));
  if (location.hash === '#w4tchers') activate();
}

