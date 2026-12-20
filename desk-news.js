const banner = document.querySelector('[data-news-banner]');
const panel = document.querySelector('#desk-news');
const status = panel.querySelector('[data-news-status]');
const list = panel.querySelector('[data-news-items]');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const featuredCyber = { title: 'Google reports autonomous AI-driven exploitation framework exploit_agent', url: 'https://cyberscoop.com/google-fully-automated-ai-cyberattack/', date: '2026-11-16', source: 'CyberScoop / Google Threat Intelligence' };
const stories = [
  {
    label: 'Aviation',
    short: 'FAA ground stop updates',
    match: /nationwide ground stop|air traffic control communications/i,
  },
  {
    label: 'New Orleans',
    short: 'Tanker collision updates',
    match: /tanker.{0,90}(riverboat|cruise ship)|(?:riverboat|cruise ship).{0,90}tanker/i,
  },
  {
    label: 'Cybersecurity',
    short: 'AI cyberattacks: autonomous exploit agents',
    match: /cyber.?attack|ransomware|cybersecurity|data breach|government portal|cryptocurrency stolen|stolen.{0,35}cryptocurrency|exploit.agent|autonomous.{0,35}(hack|exploit)|AI.{0,25}(hack|attack)/i,
  },
];
const feeds = [
  'https://abcnews.com/abcnews/topstories',
  'https://abcnews.com/abcnews/usheadlines',
  'https://abcnews.com/abcnews/technologyheadlines',
];
const freshFor = 48 * 60 * 60 * 1000;
const archiveHeadline = 'ARCHIVE · Nov 16 · Google AI exploit-agent report';
let headlines = ['NEWS · Checking source feeds…'];
let current = 0;
let timer;
let lastSuccess = 0;

function featuredRow() {
  const featured = document.createElement('li');
  const featureLink = document.createElement('a');
  featureLink.href = featuredCyber.url;
  featureLink.textContent = featuredCyber.title;
  featured.append('Archive · Nov 16 · ', featureLink, ' — reported by ', featuredCyber.source, ' (historical report; not a live incident alert)');
  return featured;
}

function showHeadline() {
  banner.textContent = headlines[current];
}

function updateRotation() {
  clearInterval(timer);
  current = 0;
  showHeadline();
  if (!motion.matches && !document.hidden && headlines.length > 1) {
    timer = setInterval(() => {
      current = (current + 1) % headlines.length;
      showHeadline();
    }, 10000);
  }
}

async function readFeed(url) {
  const response = await fetch(url, { signal: AbortSignal.timeout(10000), cache: 'no-cache' });
  if (!response.ok) throw new Error('News feed unavailable');
  const xml = new DOMParser().parseFromString(await response.text(), 'text/xml');
  if (!xml.querySelector('rss channel')) throw new Error('Invalid news feed');
  return Array.from(xml.querySelectorAll('item'), item => ({
    title: item.querySelector('title')?.textContent.trim(),
    url: item.querySelector('link')?.textContent.trim(),
    date: Date.parse(item.querySelector('pubDate')?.textContent),
  })).filter(item => item.title && /^https:\/\/(?:www\.)?abcnews\.com\//i.test(item.url) &&
    item.date > Date.now() - freshFor && item.date <= Date.now());
}

async function refresh() {
  if (document.hidden) return;
  const results = await Promise.allSettled(feeds.map(readFeed));
  const working = results.filter(result => result.status === 'fulfilled');
  if (!working.length) {
    const recentCache = lastSuccess && Date.now() - lastSuccess <= freshFor;
    status.textContent = recentCache ? 'Refresh unavailable. Showing previously retrieved headlines; not live.' :
      'Automatic refresh unavailable. Showing the dated archive only. Open a source below for the latest coverage.';
    if (!recentCache) {
      headlines = [archiveHeadline];
      list.replaceChildren(featuredRow());
      updateRotation();
    }
    return;
  }

  const items = working.flatMap(result => result.value).sort((a, b) => b.date - a.date);
  const matches = stories.map(story => ({
    ...story,
    item: items.find(item => story.match.test(item.title) &&
      (story.label !== 'Cybersecurity' || !stories[0].match.test(item.title))),
  })).filter(story => story.item);
  const rows = matches.map(({ label, item }) => {
    const row = document.createElement('li');
    const anchor = document.createElement('a');
    anchor.href = item.url;
    anchor.textContent = item.title;
    const date = document.createElement('time');
    date.dateTime = new Date(item.date).toISOString();
    date.textContent = new Date(item.date).toLocaleString([], {
      month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZoneName: 'short',
    });
    row.append(`${label} · `, anchor, ' — ', date);
    return row;
  });
  list.replaceChildren(featuredRow(), ...rows);
  lastSuccess = Date.now();
  const time = new Date(lastSuccess).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });
  status.textContent = matches.length
    ? `ABC News feeds checked at ${time}. ${working.length < feeds.length ? 'Some feeds unavailable.' : 'Refreshes every 2 minutes.'}`
    : `No matching recent headlines at ${time}. Source links are below.`;
  headlines = matches.length ? [...matches.map(story => 'NEWS · ' + story.short), archiveHeadline] : [archiveHeadline];
  updateRotation();
}

motion.addEventListener('change', updateRotation);
document.addEventListener('visibilitychange', () => {
  updateRotation();
  if (!document.hidden) refresh();
});
updateRotation();
refresh();
setInterval(refresh, 120000);
