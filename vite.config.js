// Vite (https://github.com/vitejs/vite) as an optional dev server: `npm run dev` gives instant reloads
// while you edit. The site itself still ships with no build step — GitHub Pages serves the files as they are.
// The game resolves 'three', 'postprocessing', '@mall/…' etc. through the import map in mall-world/index.html.
// Vite rewrites bare imports before the browser sees them, so this config reads that same import map
// and hands Vite the identical targets as aliases (one source of truth: edit the map, not this file).
import { readFileSync } from 'node:fs';

const html = readFileSync(new URL('./mall-world/index.html', import.meta.url), 'utf8');
const map = JSON.parse(html.match(/<script type="importmap">([\s\S]*?)<\/script>/)[1]).imports;
const esc = (s) => s.replace(/[.*+?^${}()|[\]\\/]/g, '\\$&');
const target = (url) => (/^https?:/.test(url) ? url : '/mall-world/' + url.replace(/^\.\//, ''));
const alias = Object.entries(map)
  .sort((a, b) => b[0].length - a[0].length)
  .map(([key, url]) => key.endsWith('/')
    ? { find: new RegExp('^' + esc(key) + '(.*)$'), replacement: target(url) + '$1' }
    : { find: new RegExp('^' + esc(key) + '$'), replacement: target(url) });

export default {
  appType: 'mpa',
  server: { port: 5173, open: '/mall-world/' },
  optimizeDeps: { noDiscovery: true, include: [] },
  resolve: { alias },
};
