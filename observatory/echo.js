// ECHO consumes a regional public aviation snapshot, never aircraft tracks.
const MAX_AGE = 60 * 60 * 1000;
const MAX_POSITION_AGE = 120;
const REFRESH_INTERVAL = 60 * 1000;
const UNKNOWN = 'Unknown';
const PROVIDERS = ['ADSB.lol', 'ADSB One', 'adsb.fi'];

export function aggregateSnapshot(snapshot, nowMs = Date.now()) {
  const unavailable = status => ({ count: null, provider: null, snapshotAt: null, status });
  const data = snapshot?.locations?.beverly;
  if (data == null) return unavailable('missing');
  if (typeof data !== 'object' || !Array.isArray(data.ac)
      || !PROVIDERS.includes(data.source)
      || typeof data.fetchedAt !== 'string'
      || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{1,3})?Z$/.test(data.fetchedAt)) return unavailable('invalid');
  const stamp = Date.parse(data.fetchedAt);
  if (!Number.isFinite(stamp) || !Number.isFinite(nowMs) || stamp > nowMs + 5 * 60 * 1000
      || new Date(stamp).toISOString().slice(0, 19) !== data.fetchedAt.slice(0, 19)) {
    return unavailable('invalid');
  }

  const base = { provider: data.source, snapshotAt: new Date(stamp).toISOString() };
  // Position age is mandatory. Missing/stale positions do not contribute.
  const positioned = data.ac.filter(a => a && Number.isFinite(a.lat) && Math.abs(a.lat) <= 90
    && Number.isFinite(a.lon) && Math.abs(a.lon) <= 180
    && Number.isFinite(a.seen_pos) && a.seen_pos >= 0 && a.seen_pos < MAX_POSITION_AGE);
  const stale = nowMs - stamp > MAX_AGE;
  if (data.ac.length === 0) return { ...base, count: 0, status: stale ? 'stale' : 'empty' };
  if (positioned.length === 0) return { ...base, count: null, status: stale ? 'stale' : 'no-positions' };
  return { ...base, count: positioned.length, status: stale ? 'stale' : 'recent' };
}

const STATUS = {
  missing: 'Snapshot unavailable',
  invalid: 'Snapshot could not be validated',
  stale: 'Stale snapshot · more than 60 minutes old',
  empty: 'Snapshot contains no returns',
  'no-positions': 'No returns with usable recent positions',
  recent: 'Recent cached snapshot',
};

function renderReports(list, reports) {
  list.replaceChildren();
  if (!Array.isArray(reports)) throw new Error('Invalid reports');
  for (const report of reports) {
    // Accept only the expected source domains and secure links.
    const url = new URL(report.url);
    if (url.protocol !== 'https:' || !['beverlyhills.granicus.com', 'www.beverlyhills.org',
      'www.lapdonline.org', 'www.weho.org'].includes(url.hostname)) throw new Error('Invalid source URL');
    const card = document.createElement('article');
    const meta = document.createElement('small');
    meta.textContent = report.city + ' · ' + report.period;
    const title = document.createElement('h3');
    title.textContent = report.title;
    const body = document.createElement('p');
    body.textContent = report.summary;
    const limit = document.createElement('p');
    limit.textContent = report.limit;
    const link = document.createElement('a');
    link.textContent = 'Read official report ↗';
    link.href = url.href;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
    card.append(meta, title, body, limit, link);
    list.append(card);
  }
}

export function mountEcho(panel) {
  if (panel.dataset.echoMounted) return;
  panel.dataset.echoMounted = 'true';
  const get = id => panel.querySelector('#' + id);
  const put = (id, value) => { const node = get(id); if (node) node.textContent = value; };
  const refresh = get('echo-refresh');
  let timer, busy = false, reportsLoaded = false;
  const list = get('echo-report-list');

  put('echo-drone-count', UNKNOWN);
  put('echo-receiver', 'Unknown · no verified Remote ID receiver feed');
  put('echo-note', 'ADS-B covers the provider’s broad regional query around Beverly Hills (100 nautical miles). The cache refresh is scheduled every 15 minutes. Results are positioned returns, not drone identifications or a complete aircraft census. No individual tracks are displayed. An absent return does not establish an empty sky.');

  const fetchJson = async path => {
    const response = await fetch(path, { cache: 'no-store', credentials: 'same-origin' });
    if (!response.ok) throw new Error('Source unavailable');
    return response.json();
  };

  async function update() {
    if (!panel.open || busy) return;
    busy = true;
    if (refresh) refresh.disabled = true;
    try {
      const snapshot = await fetchJson('./data/aircraft.json');
      const result = aggregateSnapshot(snapshot);
      put('echo-air-count', result.count ?? UNKNOWN);
      put('echo-air-status', STATUS[result.status]);
      put('echo-source', result.provider ?? 'Provider unavailable');
      put('echo-checked', (result.snapshotAt ? 'Snapshot ' + result.snapshotAt.replace('T', ' ').replace(/\.\d{3}Z$/, ' UTC') : 'Snapshot time unknown') + ' · checked ' + new Date().toISOString().slice(11,16) + ' UTC');
    } catch {
      put('echo-air-count', UNKNOWN);
      put('echo-air-status', 'Snapshot unavailable');
      put('echo-source', 'Provider unavailable');
      put('echo-checked', 'Snapshot time unknown · checked ' + new Date().toISOString().slice(11,16) + ' UTC');
    }
    try {
      if (!reportsLoaded && list) {
        renderReports(list, await fetchJson('./echo-reports.json'));
        reportsLoaded = true;
      }
    } catch {
      if (list) list.textContent = 'Official reports unavailable. Refresh to try again.';
    } finally {
      busy = false;
      if (refresh) refresh.disabled = false;
    }
  }

  function sync() {
    if (panel.open) {
      if (!timer) {
        update();
        timer = setInterval(update, REFRESH_INTERVAL);
      }
    } else if (timer) {
      clearInterval(timer);
      timer = undefined;
    }
  }

  if (refresh) refresh.addEventListener('click', update);
  panel.addEventListener('close', sync);
  new MutationObserver(sync).observe(panel, { attributes: true, attributeFilter: ['open'] });
  sync();
  return update;
}
