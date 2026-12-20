// KT Live oracle: a three-card tarot spread (past / present / future) and an I Ching cast.
// No dependencies. All randomness is crypto.getRandomValues. Card art is original, typographic and geometric.
// KT's own draws (from haru-bridge/bridge.py) arrive through setKTDraw and replace fresh pulls.

const MAJORS = ["The Fool", "The Magician", "The High Priestess", "The Empress", "The Emperor", "The Hierophant", "The Lovers", "The Chariot", "Strength", "The Hermit", "Wheel of Fortune", "Justice", "The Hanged Man", "Death", "Temperance", "The Devil", "The Tower", "The Star", "The Moon", "The Sun", "Judgement", "The World"];
const MAJOR_KW = {"The Fool": ["beginnings", "openness", "leap of faith"], "The Magician": ["will", "skill", "making it real"], "The High Priestess": ["intuition", "mystery", "inner knowing"], "The Empress": ["abundance", "nurture", "fertile growth"], "The Emperor": ["structure", "authority", "steadiness"], "The Hierophant": ["tradition", "teaching", "belonging"], "The Lovers": ["union", "choice", "values"], "The Chariot": ["determination", "momentum", "control"], "Strength": ["courage", "patience", "gentle power"], "The Hermit": ["solitude", "reflection", "guidance"], "Wheel of Fortune": ["cycles", "change", "luck"], "Justice": ["fairness", "truth", "consequence"], "The Hanged Man": ["pause", "surrender", "a new view"], "Death": ["endings", "transition", "release"], "Temperance": ["balance", "moderation", "blending"], "The Devil": ["attachment", "temptation", "shadow"], "The Tower": ["upheaval", "revelation", "sudden change"], "The Star": ["hope", "renewal", "calm"], "The Moon": ["illusion", "fear", "the subconscious"], "The Sun": ["joy", "success", "vitality"], "Judgement": ["reckoning", "awakening", "calling"], "The World": ["completion", "integration", "wholeness"]};
const ROMAN = ["0", "I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII", "XIII", "XIV", "XV", "XVI", "XVII", "XVIII", "XIX", "XX", "XXI"];
const RANKS = ["Ace", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Page", "Knight", "Queen", "King"];
const RANK_KW = {Ace: "beginning", Two: "choice, balance", Three: "growth, teamwork", Four: "rest, stability", Five: "struggle", Six: "harmony, giving", Seven: "challenge", Eight: "movement, mastery", Nine: "almost there", Ten: "completion, heavy load", Page: "curiosity, news", Knight: "action, quest", Queen: "nurturing mastery", King: "command"};
const SUITS = {Wands: {g: "✦", kw: "drive, creativity"}, Cups: {g: "◡", kw: "feelings, love"}, Swords: {g: "†", kw: "thought, conflict, truth"}, Pentacles: {g: "⬟", kw: "work, body, money"}};

// 78 cards: 22 majors, then 56 minors (suits Wands, Cups, Swords, Pentacles; ranks Ace to King).
export const DECK = [
  ...MAJORS.map((name, i) => ({name, num: ROMAN[i], glyph: "✧", kw: MAJOR_KW[name].join(", ")})),
  ...Object.keys(SUITS).flatMap(s => RANKS.map(r => ({name: `${r} of ${s}`, num: r, glyph: SUITS[s].g, kw: `${RANK_KW[r]}, ${SUITS[s].kw}`}))),
];

const HEX = ["The Creative", "The Receptive", "Difficulty at the Beginning", "Youthful Folly", "Waiting", "Conflict", "The Army", "Holding Together", "Small Taming", "Treading", "Peace", "Standstill", "Fellowship", "Great Possession", "Modesty", "Enthusiasm", "Following", "Work on What Has Been Spoiled", "Approach", "Contemplation", "Biting Through", "Grace", "Splitting Apart", "Return", "Innocence", "Great Taming", "Nourishment", "Great Exceeding", "The Abysmal Water", "The Clinging Fire", "Influence", "Duration", "Retreat", "Great Power", "Progress", "Darkening of the Light", "The Family", "Opposition", "Obstruction", "Deliverance", "Decrease", "Increase", "Breakthrough", "Coming to Meet", "Gathering Together", "Pushing Upward", "Oppression", "The Well", "Revolution", "The Cauldron", "The Arousing Thunder", "Keeping Still", "Development", "The Marrying Maiden", "Abundance", "The Wanderer", "The Gentle Wind", "The Joyous Lake", "Dispersion", "Limitation", "Inner Truth", "Small Exceeding", "After Completion", "Before Completion"];
// Trigram lines bottom to top (1 = yang). Index order is also the King Wen table order.
const TRI = [[1, 1, 1], [1, 0, 0], [0, 1, 0], [0, 0, 1], [0, 0, 0], [0, 1, 1], [1, 0, 1], [1, 1, 0]];
const TRI_NAME = ["Heaven", "Thunder", "Water", "Mountain", "Earth", "Wind", "Fire", "Lake"];
const KING_WEN = [[1, 34, 5, 26, 11, 9, 14, 43], [25, 51, 3, 27, 24, 42, 21, 17], [6, 40, 29, 4, 7, 59, 64, 47], [33, 62, 39, 52, 15, 53, 56, 31], [12, 16, 8, 23, 2, 20, 35, 45], [44, 32, 48, 18, 46, 57, 50, 28], [13, 55, 63, 22, 36, 37, 30, 49], [10, 54, 60, 41, 19, 61, 38, 58]];

const triIndex = b => TRI.findIndex(t => t[0] === b[0] && t[1] === b[1] && t[2] === b[2]);
// lines: six bits bottom to top; lines 1-3 are the lower trigram, 4-6 the upper.
export function hexagramFromLines(lines) {
  const l = triIndex(lines.slice(0, 3)), u = triIndex(lines.slice(3, 6));
  return l < 0 || u < 0 ? null : KING_WEN[l][u];
}
const INV = [];
KING_WEN.forEach((row, l) => row.forEach((n, u) => { INV[n] = [...TRI[l], ...TRI[u]]; }));
export function linesFromHexagram(n) { return INV[n] ? INV[n].slice() : null; }

// "hexagram 10, Treading, with changing line 3, becoming hexagram 1, The Creative"
export function parseIching(s) {
  const str = String(s ?? ""), m = str.match(/hexagram\s+(\d+)/i);
  if (!m) return null;
  const number = +m[1];
  if (number < 1 || number > 64) return null;
  const part = (str.split(/changing lines?/i)[1] || "").split(/becoming/i)[0];
  const changing = (part.match(/\d+/g) || []).map(Number);
  if (changing.some(c => c < 1 || c > 6)) return null;
  const b = str.match(/becoming\s+hexagram\s+(\d+)/i);
  return {number, name: HEX[number - 1], changing, becoming: b ? +b[1] : null};
}

// ---------------------------------------------------------------- randomness (crypto only)
const rnd = n => {
  const a = new Uint32Array(1), lim = 4294967296 - (4294967296 % n);
  do { globalThis.crypto.getRandomValues(a); } while (a[0] >= lim);
  return a[0] % n;
};
const castSums = () => Array.from({length: 6}, () => [0, 1, 2].reduce(s => s + (rnd(2) ? 3 : 2), 0));
const drawTarot = () => { const pool = DECK.slice(), out = []; for (let k = 0; k < 3; k++) { const [card] = pool.splice(rnd(pool.length), 1); out.push({card, reversed: rnd(2) === 1}); } return out; };

// sums bottom to top: 6 old yin (changing), 7 young yang, 8 young yin, 9 old yang (changing)
function readCast(sums) {
  const lines = sums.map(v => (v === 7 || v === 9 ? 1 : 0));
  const chg = sums.reduce((a, v, i) => ((v === 6 || v === 9) ? a.concat(i + 1) : a), []);
  const laterLines = chg.length ? lines.map((b, i) => (chg.includes(i + 1) ? 1 - b : b)) : null;
  return {sums, lines, chg, n: hexagramFromLines(lines), laterLines, later: laterLines ? hexagramFromLines(laterLines) : null};
}
function castFromParsed(p) {
  const base = linesFromHexagram(p.number);
  if (!base) return null;
  return readCast(base.map((b, i) => (p.changing.includes(i + 1) ? (b ? 9 : 6) : (b ? 7 : 8))));
}
function parseCard(s) {
  const str = String(s ?? ""), reversed = /\(reversed\)\s*$/i.test(str), name = str.replace(/\s*\(reversed\)\s*$/i, "").trim();
  const card = DECK.find(c => c.name === name);
  return card ? {card, reversed} : null;
}

// ---------------------------------------------------------------- markup helpers
const esc = s => String(s).replace(/[&<>"']/g, c => ({"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"})[c]);
const FRESH = "Fresh pull", KT_CAP = "KT's draw for this chat";
const SUM_NAME = {6: "old yin, changing", 7: "young yang", 8: "young yin", 9: "old yang, changing"};
const reduce = () => !!(globalThis.matchMedia && globalThis.matchMedia("(prefers-reduced-motion: reduce)").matches);

function faceHTML({card, reversed}) {
  const roman = /^[IVX0]+$/.test(card.num);
  return `<span class="orc-in${reversed ? " orc-rev" : ""}"><span class="orc-num${roman ? "" : " orc-word"}">${esc(card.num)}</span><span class="orc-glyph">${esc(card.glyph)}</span><span class="orc-name">${esc(card.name)}</span><span class="orc-kw">${esc(reversed ? "blocked or inward: " + card.kw : card.kw)}</span></span>${reversed ? '<span class="orc-tag">reversed</span>' : ""}`;
}
function barsHTML(lines, chg = [], sums = null, ord = [5, 4, 3, 2, 1, 0]) {
  return ord.map(i => {
    const bit = lines[i], c = chg.includes(i + 1);
    return `<div class="orc-l" data-i="${i}"><span class="orc-mk">${c ? (sums && sums[i] === 9 ? "○" : sums ? "×" : "") : ""}</span><span class="orc-bw"><span class="orc-bar ${bit ? "orc-yang" : "orc-yin"}${c ? " orc-chg" : ""}"></span><span class="orc-sum">${sums ? "sum " + sums[i] : "&nbsp;"}</span></span></div>`;
  }).join("");
}
function triHTML(lines) {
  const l = triIndex(lines.slice(0, 3)), u = triIndex(lines.slice(3, 6));
  const tg = t => `<span class="orc-tg">${[2, 1, 0].map(k => `<span class="orc-bar ${t[k] ? "orc-yang" : "orc-yin"}"></span>`).join("")}</span>`;
  return `<span class="orc-stack">${tg(TRI[u])}${tg(TRI[l])}</span><span>${TRI_NAME[u]} over ${TRI_NAME[l]}</span>`;
}
function ioHTML(cast, anim) {
  const pend = anim ? " orc-pend" : "";
  const second = cast.later ? `<span class="orc-mid${pend}" aria-hidden="true">→</span><div class="orc-hex${pend}"><div class="orc-lines">${barsHTML(cast.laterLines, cast.chg)}</div><div class="orc-hn">becoming ${cast.later} · ${esc(HEX[cast.later - 1])}</div></div>` : "";
  return `<div class="orc-io-wrap"><div class="orc-hexrow"><div class="orc-hex"><div class="orc-lines">${barsHTML(cast.lines, cast.chg, cast.sums).replace(/class="orc-l"/g, `class="orc-l${pend}"`)}</div></div>${second}</div><div class="orc-title${pend}">Hexagram ${cast.n} · ${esc(HEX[cast.n - 1])}</div><div class="orc-tri${pend}">${triHTML(cast.lines)}</div><div class="orc-status" aria-live="polite"></div></div>`;
}

// ---------------------------------------------------------------- styles (injected once)
const CSS = `
.orc-root{display:grid;gap:18px;width:100%;max-width:100%;min-width:0;color:var(--ink,#f9eff9);overflow-wrap:anywhere}
.orc-root *{box-sizing:border-box}
.orc-sec{background:var(--panel,#211b2c);border:1px solid var(--line,#473951);border-radius:14px;padding:14px;min-width:0}
.orc-sec h3{margin:0 0 10px;font:600 1.05rem/1.2 Georgia,"Times New Roman",serif;letter-spacing:.02em;color:var(--pink,#f3a9d8)}
.orc-spread{display:flex;justify-content:space-between;align-items:flex-start;gap:2.5%}
.orc-slot{width:30%;min-width:0;display:grid;gap:6px;justify-items:center}
.orc-lbl{font-size:.7rem;letter-spacing:.14em;text-transform:uppercase;color:var(--muted,#bdb0cb)}
.orc-card{display:block;width:100%;aspect-ratio:5/8;padding:0;border:0;background:none;cursor:pointer;perspective:800px;container-type:inline-size;border-radius:10px;font:inherit;color:inherit;-webkit-tap-highlight-color:transparent}
.orc-card:focus-visible,.orc-btn:focus-visible{outline:2px solid var(--lime,#daed9f);outline-offset:3px}
.orc-card[aria-disabled=true]{cursor:default}
.orc-flip{position:relative;display:block;width:100%;height:100%;transform-style:preserve-3d;transition:transform .6s cubic-bezier(.3,.7,.3,1)}
.orc-card.orc-up .orc-flip{transform:rotateY(180deg)}
.orc-face{position:absolute;inset:0;border-radius:10px;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.orc-back{display:grid;place-items:center;border:1px solid var(--pink,#f3a9d8);background:radial-gradient(circle at 50% 50%,#211b2c 0 19%,#daed9f 19.5% 21%,transparent 21.5%),repeating-linear-gradient(45deg,rgba(243,169,216,.5) 0 1.5px,transparent 1.5px 10%),repeating-linear-gradient(-45deg,rgba(218,237,159,.4) 0 1.5px,transparent 1.5px 10%),#211b2c}
.orc-mono{display:grid;place-items:center;width:40%;aspect-ratio:1;border-radius:50%;background:#211b2c;border:1px solid #daed9f;font:600 max(11px,12cqw) Georgia,serif;letter-spacing:.06em;color:#f9eff9}
.orc-front{transform:rotateY(180deg);background:linear-gradient(170deg,#2b2339,#1a1526);border:1px solid #d8b862;box-shadow:inset 0 0 0 3px #1a1526,inset 0 0 0 4px rgba(243,169,216,.5)}
.orc-in{position:absolute;inset:6% 6%;display:flex;flex-direction:column;align-items:center;justify-content:space-between;text-align:center;min-width:0}
.orc-rev{transform:rotate(180deg)}
.orc-num{font:600 max(18px,26cqw)/1 Georgia,serif;color:#daed9f;margin-top:3cqw}
.orc-word{font-size:max(12px,15cqw)}
.orc-glyph{font-size:max(12px,14cqw);line-height:1;color:#f3a9d8}
.orc-name{font:600 max(10px,9.5cqw)/1.15 Georgia,serif;color:#f9eff9;overflow-wrap:anywhere}
.orc-kw{font-size:max(9px,7.4cqw);line-height:1.25;color:#bdb0cb;overflow-wrap:anywhere}
.orc-tag{position:absolute;left:50%;bottom:5%;transform:translateX(-50%);white-space:nowrap;font-size:max(8px,7cqw);letter-spacing:.12em;text-transform:uppercase;color:#211b2c;background:#daed9f;border-radius:99px;padding:.5em 1.2em}
.orc-cap{font-size:.8rem;font-style:italic;color:var(--muted,#bdb0cb)}
.orc-row{display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:12px}
.orc-btn{font:inherit;font-size:.85rem;color:var(--ink,#f9eff9);background:transparent;border:1px solid var(--pink,#f3a9d8);border-radius:999px;padding:.4em 1em;min-height:40px;cursor:pointer}
.orc-btn:disabled{opacity:.4;cursor:default}
.orc-io-wrap{display:flex;flex-direction:column;align-items:stretch;gap:10px}
.orc-hexrow{display:flex;flex-wrap:nowrap;justify-content:center;align-items:flex-start;gap:8px;width:100%}
.orc-hex{display:grid;justify-items:center;gap:6px;width:min(124px,40%);min-width:0}
.orc-lines{display:grid;gap:5px;width:100%}
.orc-l{display:grid;grid-template-columns:14px 1fr;column-gap:8px;align-items:center;transition:opacity .25s}
.orc-mk{font-size:14px;line-height:1;text-align:center;color:var(--lime,#daed9f)}
.orc-bw{display:grid;gap:2px;min-width:0}
.orc-bar{display:block;height:9px;border-radius:3px}
.orc-yang{background:var(--pink,#f3a9d8)}
.orc-yin{background:linear-gradient(90deg,var(--pink,#f3a9d8) 0 40%,transparent 40% 60%,var(--pink,#f3a9d8) 60%)}
.orc-chg{box-shadow:0 0 8px rgba(218,237,159,.6)}
.orc-chg.orc-yang{background:var(--lime,#daed9f)}
.orc-chg.orc-yin{background:linear-gradient(90deg,var(--lime,#daed9f) 0 40%,transparent 40% 60%,var(--lime,#daed9f) 60%)}
.orc-sum{font-size:10px;line-height:1;color:var(--muted,#bdb0cb);opacity:.55}
.orc-hn{font-size:.8rem;text-align:center;color:var(--ink,#f9eff9)}
.orc-mid{color:var(--lime,#daed9f);font-size:1.4rem;align-self:center;transition:opacity .25s}
.orc-title{font:600 1.05rem/1.25 Georgia,serif;text-align:center;transition:opacity .25s}
.orc-tri{display:flex;justify-content:center;align-items:center;gap:10px;font-size:.85rem;color:var(--muted,#bdb0cb);transition:opacity .25s}
.orc-stack{display:grid;gap:5px;width:56px}
.orc-tg{display:grid;gap:3px}
.orc-tg .orc-bar{height:4px}
.orc-status{min-height:1.2em;font-size:.8rem;text-align:center;color:var(--muted,#bdb0cb)}
.orc-pend{opacity:0}
@media (prefers-reduced-motion:reduce){.orc-root *{transition:none!important;animation:none!important}}
`;
function injectStyle(doc) {
  if (doc.getElementById("orc-style")) return;
  const s = doc.createElement("style");
  s.id = "orc-style";
  s.textContent = CSS;
  doc.head.appendChild(s);
}

// ---------------------------------------------------------------- the display
export function createOracle(container, {onDraw} = {}) {
  const doc = container.ownerDocument;
  injectStyle(doc);
  container.innerHTML = `<div class="orc-root"><section class="orc-sec"><h3>Tarot · past, present, future</h3><div class="orc-spread"></div><div class="orc-row"><span class="orc-cap orc-tcap"></span><button type="button" class="orc-btn orc-all">Flip all</button></div></section><section class="orc-sec"><h3>I Ching</h3><div class="orc-io"></div><div class="orc-row"><span class="orc-cap orc-icap"></span><button type="button" class="orc-btn orc-again">Cast again</button></div></section></div>`;
  const spread = container.querySelector(".orc-spread"), allBtn = container.querySelector(".orc-all");
  const tcap = container.querySelector(".orc-tcap"), io = container.querySelector(".orc-io"), icap = container.querySelector(".orc-icap");
  const againBtn = container.querySelector(".orc-again");
  let ktDraw = null, timers = [];
  const clear = () => { timers.forEach(clearTimeout); timers = []; };

  function flipCard(b) {
    if (!b || b.classList.contains("orc-up")) return;
    b.classList.add("orc-up");
    b.setAttribute("aria-label", b.dataset.reveal);
    b.setAttribute("aria-disabled", "true");
  }
  spread.addEventListener("click", e => { const b = e.target.closest(".orc-card"); if (b) flipCard(b); });
  allBtn.addEventListener("click", () => {
    const down = [...spread.querySelectorAll(".orc-card:not(.orc-up)")];
    down.forEach((b, k) => (reduce() ? flipCard(b) : timers.push(setTimeout(() => flipCard(b), k * 180))));
    allBtn.disabled = true;
  });
  againBtn.addEventListener("click", () => api.iching());

  function showTarot(src) {
    clear();
    const parsed = Array.isArray(src) ? src.map(parseCard) : null;
    const ok = !!parsed && parsed.length === 3 && parsed.every(Boolean);
    const cards = ok ? parsed : drawTarot();
    const labels = ["Past", "Present", "Future"];
    spread.innerHTML = cards.map((c, i) => {
      const tail = c.reversed ? ", reversed" : "";
      return `<div class="orc-slot"><span class="orc-lbl">${labels[i]}</span><button type="button" class="orc-card" data-reveal="${esc(labels[i] + ": " + c.card.name + tail)}" aria-label="${labels[i]}, face down. Tap to flip."><span class="orc-flip"><span class="orc-face orc-back"><span class="orc-mono">KT</span></span><span class="orc-face orc-front">${faceHTML(c)}</span></span></button></div>`;
    }).join("");
    allBtn.disabled = false;
    tcap.textContent = ok ? KT_CAP : FRESH;
  }

  function showIching(src, anim) {
    clear();
    const p = typeof src === "string" ? parseIching(src) : null;
    const fromKT = p ? castFromParsed(p) : null;
    const cast = fromKT || readCast(castSums());
    icap.textContent = fromKT ? KT_CAP : FRESH;
    io.innerHTML = ioHTML(cast, anim);
    const status = text => { const el = io.querySelector(".orc-status"); if (el) el.textContent = text; };
    const done = () => {
      io.querySelectorAll(".orc-pend").forEach(e => e.classList.remove("orc-pend"));
      status(cast.chg.length ? `Cast complete · changing line${cast.chg.length > 1 ? "s" : ""} ${cast.chg.join(", ")}` : "Cast complete · no changing lines");
    };
    if (!anim) return done();
    for (let k = 0; k < 6; k++) {
      timers.push(setTimeout(() => {
        io.querySelector(`.orc-l[data-i="${k}"]`)?.classList.remove("orc-pend");
        status(`Line ${k + 1} of 6 · sum ${cast.sums[k]} · ${SUM_NAME[cast.sums[k]]}`);
      }, k * 450));
    }
    timers.push(setTimeout(done, 6 * 450));
  }

  const api = {
    tarot(draw) {
      showTarot(draw ?? ktDraw?.tarot ?? null);
      onDraw?.("tarot");
    },
    iching(draw) {
      showIching(draw ?? ktDraw?.iching ?? null, !reduce());
      onDraw?.("iching");
    },
    setKTDraw(d) {
      ktDraw = d ? {tarot: d.tarot, iching: d.iching} : null;
    },
  };
  showTarot(null);
  showIching(null, false);
  return api;
}
