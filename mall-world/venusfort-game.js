// VenusFort: rules. REAL: the place, its plazas and the hour-long painted day (see FINDS). STORY: the four coins, the door to Las
// Vegas and the way back through the tomb. Pick up a coin and the sky moves on; nothing chases you and nothing runs out.
// Pure module: no DOM, so node can test it.
export const KEY = 'mw-venusfort';
export const HOURS = [
  { id: 'day', en: 'Noon', zh: '正午' }, { id: 'dusk', en: 'Sunset', zh: '日落' }, { id: 'night', en: 'Night', zh: '夜晚' }, { id: 'dawn', en: 'Dawn', zh: '黎明' },
];
// One coin for each hour of the sky, in the order the sky turns.
export const COINS = [
  { id: 'day',   en: 'Noon. Something shines under the olive trees.',              zh: '正午。橄欖樹下有東西在發光。' },
  { id: 'dusk',  en: 'Sunset. Try the church, at the far end of the avenue.',      zh: '日落。去大道盡頭的教堂看看。' },
  { id: 'night', en: 'Night. Take the stairs past the olive trees, up to the third floor.', zh: '夜晚。經過橄欖樹，走樓梯上三樓。' },
  { id: 'dawn',  en: 'Dawn. The last one is on the first floor. Same stairs, all the way down.', zh: '黎明。最後一枚在一樓。走同一座樓梯，一直往下。' },
];
export const ZONES = ['fort', 'canal', 'desert', 'tomb'];
export function start() { return { v: 1, coins: 0, open: false, hour: 0, zone: 'fort', been: ['fort'], home: false, finds: [], t: 0 }; }
export function load(store) {
  try {
    const s = JSON.parse(store?.getItem?.(KEY) || 'null'); if (!s || s.v !== 1) return start(); const o = start();
    o.coins = Math.max(0, Math.min(4, s.coins | 0)); o.open = o.coins === 4 && s.open === true; o.home = o.open && s.home === true; o.hour = o.coins < 4 ? o.coins : Math.max(0, Math.min(3, s.hour | 0));
    o.zone = o.open && ZONES.includes(s.zone) ? s.zone : 'fort'; o.been = ZONES.filter(z => z === 'fort' || z === o.zone || (o.open && Array.isArray(s.been) && s.been.includes(z)));
    o.finds = Array.isArray(s.finds) ? [...new Set(s.finds.filter(i => FINDS.some(f => f.id === i)))] : []; o.t = Number.isFinite(s.t) ? s.t : 0; return o;
  } catch { return start(); }
}
export function save(store, s) { try { store?.setItem?.(KEY, JSON.stringify(s)); } catch {} }
export const coin = s => COINS[s.coins] || null;                       // the one that's shining now
export function take(s, id) { if (coin(s)?.id !== id) return null; s.coins++; s.hour = s.coins % 4; return s.coins === 4 ? 'all' : 'one'; }
export function mouth(s) { if (s.coins < 4) return 'more'; const first = !s.open; s.open = true; return first ? 'open' : 'again'; }
export function toss(s) { if (s.coins < 4) return false; s.hour = (s.hour + 1) % 4; return true; } // the sky is yours once you have all four
export function go(s, zone) { if (!ZONES.includes(zone) || (zone !== 'fort' && !s.open)) return false; if (zone === 'fort' && s.zone === 'tomb') s.home = true; s.zone = zone; if (!s.been.includes(zone)) s.been.push(zone); return true; }
export function goal(s) {
  if (s.zone === 'canal') return { en: 'Take the gondola, or walk. The canal ends in the desert.', zh: '搭貢多拉，或用走的。運河盡頭是沙漠。' };
  if (s.zone === 'desert') return { en: 'Follow the light to the pyramid.', zh: '跟著光走向金字塔。' };
  if (s.zone === 'tomb') return { en: 'Look around the tomb. There’s a door behind the treasury.', zh: '在墓室裡看看。寶庫後面有一扇門。' };
  if (s.home) return { en: 'Go anywhere. A coin in the fountain turns the sky.', zh: '想去哪裡都可以。往噴泉丟一枚硬幣，天空就會變。' };
  if (s.open) return { en: 'The door in the pink court is open.', zh: '粉紅色中庭的門開了。' };
  const c = coin(s); return c ? { en: c.en, zh: c.zh } : { en: 'Four coins. Put your hand in the Mouth of Truth, in the pink court.', zh: '四枚硬幣齊了。到粉紅色中庭，把手放進真實之口。' };
}
const WWD = 'https://www.wwdjapan.com/articles/1343541';
// Eight brass plaques. Real, each with its source, checked 2026-12-26.
export const FINDS = [
  { id: 'open',   zone: 'fort',   date: '25 AUGUST 1999', en: 'VenusFort opened in Odaiba, Tokyo, as a shopping mall dressed as an old European town.', zh: 'VenusFort 在東京台場開幕，是一座打扮成歐洲古城的購物中心。', url: WWD },
  { id: 'sky',    zone: 'fort',   date: 'THE SKY', en: 'A computer ran the painted ceiling from noon to sunset, night and dawn. A whole day took about an hour.', zh: '電腦控制彩繪天花板，從正午到日落、夜晚、黎明。一整天大約一小時就過完。', url: WWD },
  { id: 'size',   zone: 'fort',   date: '295 METRES', en: 'The building was 295 metres long, with five plazas. The side streets were made confusing on purpose.', zh: '建築長二百九十五公尺，有五座廣場。小路是故意設計得讓人迷路的。', url: WWD },
  { id: 'closed', zone: 'fort',   date: '27 MARCH 2022', en: 'VenusFort closed for good.', zh: 'VenusFort 永久閉館。', url: 'https://tokyo-odaiba.net/en/genre/ヴィーナスフォート' },
  { id: 'same',   zone: 'canal',  date: 'ONE DESIGNER', en: 'Terry Dougall’s studio led VenusFort’s interiors. It also worked on the Forum Shops, the Venetian and Mandalay Bay in Las Vegas.', zh: 'VenusFort 的室內由 Terry Dougall 的工作室主導。拉斯維加斯的 Forum Shops、威尼斯人和曼德勒海灣也有他們的設計。', url: 'https://platinum.hospitalitydesign.com/terry-dougall/' },
  { id: 'canal',  zone: 'canal',  date: '16 JUNE 1999', en: 'The Venetian’s indoor canal shops opened in Las Vegas, ten weeks before VenusFort.', zh: '拉斯維加斯威尼斯人的室內運河商店街開幕，比 VenusFort 早十週。', url: 'https://en.wikipedia.org/wiki/Grand_Canal_Shoppes' },
  { id: 'luxor',  zone: 'desert', date: '15 OCTOBER 1993', en: 'The Luxor opened: a black glass pyramid with a beam of light at the top. Its elevators climb at a slant, 39 degrees.', zh: '盧克索酒店開幕：一座黑玻璃金字塔，頂端射出一道光。電梯沿著三十九度的斜面上升。', url: 'https://historiclasvegasproject.com/Luxor-Las-Vegas.html' },
  { id: 'tut',    zone: 'tomb',   date: '1993 TO 2008', en: 'The Luxor had a full copy of King Tut’s tomb. About 50 Egyptian artists made it. It’s now in a Las Vegas museum.', zh: '盧克索酒店曾有一座圖坦卡門墓的完整複製品，由約五十位埃及藝術家製作，現在收藏在拉斯維加斯的博物館。', url: 'https://www.casino.org/news/lost-vegas-luxors-forgotten-king-tut-tomb/' },
];
export function find(s, id) { if (!FINDS.some(f => f.id === id) || s.finds.includes(id)) return null; s.finds.push(id); return s.finds.length === FINDS.length ? 'all' : 'new'; }
