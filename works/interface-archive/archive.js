const $ = (id) => document.getElementById(id);
const root = 'https://aresluna.org/ui-style-guides/';
const eras = [
  ['lisa','Lisa / early Macintosh','1980–1987','Make the available actions visible, keep names literal, and show exactly which item is selected.','A compact menu with persistent labels and a clearly selected item.','macintosh','Choose a band, then file it. The vault keeps your last selection.','SIGNAL DESK : FILE'],
  ['next','NeXTSTEP','1990','A dock gives repeat actions a stable address. Workspace content can change without making the controls move.','A fixed dock for the two most frequent tasks beside one workspace.','nextstep','Use the dock to switch between tuning and storage.','Signal Workspace'],
  ['magic','Magic Cap','1995','A room can explain what unfamiliar software does. Make objects read as things you use, not as unlabeled icons.','A room with a labeled Receiver and Vault, each opening a distinct action.','magic-cap','The receiver is on the desk. Filed signals go into the vault.','The Signal Room'],
  ['palm','Palm OS','2003','On a small screen, one clear task per view beats a desktop squeezed into a rectangle.','One task per screen, short labels and a visible confirmation.','palm-os','Pick a band. File it. See the result.','SIGNAL / PALM'],
  ['aqua','Apple Aqua','2000–2009','Use material and depth sparingly. A single dimensional primary control can explain what comes next.','One dimensional primary button with a legible secondary path.','mac','The raised File button is the next step; Vault lets you check the result.','Signal Utility'],
  ['ipad','Early iPad','2010','A notebook metaphor gives writing and filing a place. Keep the useful structure, not all of the ornament.','A notebook surface with big targets and a labeled index.','ios-ipados','Pick a signal on the receiver page, then look for it in the vault index.','Signal Notebook']
];
const targets = {
 mod:['Mod Lab / parts tray','../mod-lab/','Find a switch, inspect it, and return to the parts tray on a phone without losing your place.'],
 zep:['Zeptoverse / keep and retrieve','../../zeptoverse/','Store a sample, leave the vault view, reopen it, and retrieve the same sample without guessing.'],
 crynet:['Mall World / CRYNET terminal','../../mall-world/preview.html','Find the current objective, open its log, and return to the terminal without losing selection.'],
 studio:['Cymatic Studio / project desk','../../home.html','Open a project from the desk and get back to the desk in one action.']
};
const key = 'cymatic.interface-archive.v1';
function read() {
  try { const data = JSON.parse(localStorage.getItem(key) || '{}');
    return data && typeof data === 'object' ? data : {};
  } catch { return {}; }
}
const state = read();
const saved = new Set(Array.isArray(state.saved) ? state.saved.filter(x => typeof x === 'string') : []);
let signal = ['110','220','330'].includes(state.signal) ? state.signal : '';
let all = [], limit = 12, selectedEra;
function persist() {
  try { localStorage.setItem(key, JSON.stringify({era:selectedEra[0],saved:[...saved],signal})); return true; }
  catch { return false; }
}
function tag(tagName, text, cls) {
 const out = document.createElement(tagName); if (text) out.textContent = text; if (cls) out.className = cls; return out;
}
function labelForSignal(value) {
 const option = [...$('frequency').options].find(option => option.value === value);
 return option ? option.text : '';
}
function updateSignal() {
 $('stored').textContent = signal ? labelForSignal(signal) : 'No signal filed yet.';
 $('undo').disabled = !signal;
}
function selectView(id) {
 for (const b of document.querySelectorAll('[data-view]')) {
   const active = b.dataset.view === id;
   b.setAttribute('aria-pressed', String(active));
   $(b.dataset.view).hidden = !active;
 }
}
document.querySelectorAll('[data-view]').forEach(b => b.addEventListener('click', () => selectView(b.dataset.view)));
$('file').addEventListener('click', () => {
 signal = $('frequency').value;
 updateSignal();
 const stored = persist();
 $('spec-status').textContent = 'Filed ' + labelForSignal(signal) + '. Open ' + document.querySelector('[data-view=vault]').textContent + ' to see it.' + (stored ? '' : ' This session only.');
});
$('undo').addEventListener('click', () => {
 signal = ''; persist(); updateSignal();
 $('spec-status').textContent = 'The vault is empty.';
 document.querySelector('[data-view=vault]').focus();
});
for (const [id,name] of eras) $('era').add(new Option(name,id));
const params = new URLSearchParams(location.search);
const current = params.get('era') || state.era;
if (eras.some(x => x[0] === current)) $('era').value = current;
if (Object.hasOwn(targets, params.get('target'))) $('target').value = params.get('target');
if (signal) $('frequency').value = signal;
function renderBrief() {
 const [,name,year,,,section] = selectedEra;
 const [target,link,test] = targets[$('target').value];
 $('brief').value = `# Cymatic design brief: ${target}\n\nReference: ${name} (${year})\n${root}#${section}\n\nTry: ${selectedEra[4]}\nKeep Cymatic’s own art and language. Borrow the interaction, not the original assets.\n\nPlaytest: ${test}\nCheck at phone width and with a keyboard. Keep focus visible and never rely on color alone.\n`;
 $('target-link').href = link;
 $('target-link').textContent = 'Open ' + target.split(' / ')[0] + ' ↗';
 $('brief-status').textContent = '';
}
function changeEra(remember) {
 selectedEra = eras.find(x => x[0] === $('era').value) || eras[0];
 const [id,name,year,lesson,,section,instruction,title] = selectedEra;
 $('specimen').dataset.era = id;
 $('era-year').textContent = year;
 $('era-name').textContent = name;
 $('era-why').textContent = lesson;
 $('era-source').href = root + '#' + section;
 $('spec-instruction').textContent = instruction;
 $('spec-title').textContent = title;
 const words = ({
    lisa:['Receiver','Vault','File this signal'],
    next:['Tune','Store','File this signal'],
    magic:['Receiver on desk','Vault cabinet','Put signal in the vault'],
    palm:['Tune','Filed','File signal'],
    aqua:['Receiver','Vault','File this signal'],
    ipad:['Receiver page','Vault index','File in notebook']
 })[id];
 document.querySelector('[data-view=receiver]').textContent = words[0];
 document.querySelector('[data-view=vault]').textContent = words[1];
 $('file').textContent = words[2];
 if (remember) persist();
 renderBrief();
}
$('era').addEventListener('change', () => changeEra(true));
$('target').addEventListener('change', renderBrief);
$('copy').addEventListener('click', async () => {
 try { await navigator.clipboard.writeText($('brief').value); $('brief-status').textContent = 'Brief copied.'; }
 catch { $('brief').focus(); $('brief').select(); $('brief-status').textContent = 'Brief selected. Use your device’s Copy command.'; }
});
$('download').addEventListener('click', () => {
 const url = URL.createObjectURL(new Blob([$('brief').value],{type:'text/markdown;charset=utf-8'}));
 const a = tag('a'); a.href = url; a.download = 'cymatic-interface-brief.md'; document.body.append(a); a.click(); a.remove();
 setTimeout(() => URL.revokeObjectURL(url), 1000);
});
function normalize(s) {
 return s.toLowerCase().normalize('NFKD').replace(/[\p{Diacritic}\u00ad]/gu,'');
}
const yearLabel = (years) => {
 if (!years.length) return 'Undated';
 return years.length === 1 ? String(years[0]) : years[0] + '–' + years.at(-1);
};
function renderCatalog() {
 const search = normalize($('search').value.trim()).split(/\s+/);
 const period = Number($('period').value);
 const marked = $('saved-only').checked;
 const hits = all.filter(x => (!period || x.years.some(y => y >= period && y < period + 10)) &&
   (!marked || saved.has(x.id)) && search.every(s => x.search.includes(s)));
 const cards = hits.slice(0,limit).map(entry => {
   const li = tag('li'), top = tag('div','', 'cardtop'), title = tag('div');
   title.append(tag('small',entry.platform + ' / ' + yearLabel(entry.years)), tag('h3',entry.title));
   const save = tag('button','Save'), details = tag('details'); save.type = 'button';
   const update = () => {
     save.textContent = saved.has(entry.id) ? 'Saved ✓' : 'Save';
     save.setAttribute('aria-pressed', String(saved.has(entry.id)));
   };
   save.setAttribute('aria-label', 'Save ' + entry.title);
   update();
   save.addEventListener('click', () => {
     if (saved.has(entry.id)) saved.delete(entry.id); else saved.add(entry.id);
     const stored = persist(); update();
     if (marked) { renderCatalog(); $('saved-only').focus(); }
     if (!stored) $('catalog-status').textContent += ' Saves are available for this session only.';
   });
   top.append(title,save); li.append(top);
   details.append(tag('summary',entry.links.length === 1 ? 'Read the source' : 'Choose source / edition (' + entry.links.length + ')'));
   for (const link of entry.links) {
     const a = tag('a',link.label + ' ↗'); a.href = link.url; a.target = '_blank'; a.rel = 'noopener noreferrer'; details.append(a);
   }
   li.append(details); return li;
 });
 $('guides').replaceChildren(...cards);
 $('catalog-status').textContent = hits.length === 0 ? (marked ? 'No saved guides match.' : 'No guides match.') :
   `Showing ${cards.length} of ${hits.length} matching guide entries.`;
 $('more').hidden = cards.length >= hits.length;
}
for (const [id,event] of [['search','input'],['period','change'],['saved-only','change']]) $(id).addEventListener(event, () => {limit = 12; renderCatalog();});
$('more').addEventListener('click', () => {
 const old = limit; limit += 12; renderCatalog();
 const summary = $('guides').children[old]?.querySelector('summary'); if (summary) summary.focus();
});
changeEra(false); updateSignal();
$('catalog-status').textContent = 'Loading guide index…';
try {
 const response = await fetch(new URL('./catalog.json',import.meta.url));
 if (!response.ok) throw new Error('Unavailable');
 all = (await response.json()).map(entry => ({ ...entry,
   search:normalize([entry.platform,entry.title,...entry.years,...entry.links.map(l=>l.label)].join(' '))
 }));
 const sections = new Set(all.map(x=>x.platform)).size;
 $('catalog-info').textContent = `${all.length} archived guide entries in ${sections} platform sections, with original PDFs, mirrors, and library viewers linked where available.`;
 renderCatalog();
} catch { $('catalog-status').textContent = 'The local index did not load. You can still open the complete original archive below.'; }
