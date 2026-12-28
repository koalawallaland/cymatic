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
        el('h3',r.title), el('p',r.summary), el('p',r.limit), link);
      list.append(card);
    }
    get('w4-status').textContent = rows.length+' records · newest first';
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
  get('w4-close').onclick = () => panel.close();
  panel.querySelectorAll('[data-city]').forEach(b => b.onclick = () => open(b.dataset.city));
  if (location.hash === '#w4tchers') activate();
}
