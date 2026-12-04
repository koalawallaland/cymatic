// A separate desk toy. Its save never enters the morning, salvage or grid state.
const KEY = 'mw-hhkb-bench-v1';
export const PARTS = [
  { name:'Lower case', shape:'case', align:0, cue:'Set the case onto the mat with the opening up.' },
  { name:'Plate + circuit board', shape:'plate', align:90, cue:'Turn the notch toward the guide mark.' },
  { name:'Domes + sliders', shape:'domes', align:180, cue:'Turn the sheet so its corner marks line up.' },
  { name:'Top housing', shape:'housing', align:90, cue:'Match the long edge to the mat. Use the driver to close it.' },
  { name:'Keycap set', shape:'caps', align:0, cue:'Fit the caps with the legends facing you.' },
];
export const PROOF = 'HELLO';
export function loadBench(storage, legacy = 0) {
  try {
    const raw = storage?.getItem(KEY);
    if (raw !== null && raw !== undefined) {
      const n = Number(raw);
      if (Number.isInteger(n) && n >= 0 && n <= PARTS.length + 1) return n;
    }
  } catch {}
  return Number.isInteger(legacy) ? Math.min(PARTS.length + 1, Math.max(0, legacy)) : 0;
}
export function fitCheck(step, picked, angle) {
  if (step >= PARTS.length || picked < 0 || picked >= PARTS.length) return 'Pick a part from the tray.';
  if (picked !== step) return 'That part fits later. Try the next highlighted piece.';
  if (angle !== PARTS[picked].align) return PARTS[picked].cue;
  return '';
}
export function advanceProof(buffer, key) {
  if (key === 'Backspace') return buffer.slice(0,-1);
  const next = buffer + key.toUpperCase();
  return PROOF.startsWith(next) ? next : key.toUpperCase() === PROOF[0] ? PROOF[0] : '';
}

const CSS = `
#hhkb-bench .hhkb-head{display:flex;justify-content:space-between;gap:8px;align-items:start}
#hhkb-bench h3{margin:.18em 0 .5em;font-size:1.2rem}
#hhkb-bench .hhkb-label{font:11px/1.2 ui-monospace,monospace;letter-spacing:.1em;color:#d6bde0}
#hhkb-bench .hhkb-mat{min-height:122px;display:grid;place-items:center;padding:10px;overflow:hidden;background:repeating-linear-gradient(90deg,#19182044 0 1px,transparent 1px 18px),repeating-linear-gradient(#19182044 0 1px,#72587540 1px 18px),#392d42;border:1px solid #765c83;border-radius:11px;margin:10px 0;perspective:440px}
#hhkb-bench .hhkb-part{width:min(62%,213px);height:62px;position:relative;box-sizing:border-box;background:#d5c1ba;border:3px solid #f3d9cd;box-shadow:0 8px 0 #816b78,0 16px 18px #160f1fb0;transform:rotateX(23deg) rotateZ(var(--angle,0deg));border-radius:8px;transition:transform .16s ease}
#hhkb-bench .hhkb-part::after{content:"";display:block;position:absolute;right:6px;top:5px;width:8px;height:8px;background:#ffe597;border-radius:50%;box-shadow:0 0 8px #ffe5979e}
#hhkb-bench .part-plate{background:repeating-linear-gradient(90deg,#66586b 0 5px,#b7a4c4 5px 13px);border-color:#aca0b8}
#hhkb-bench .part-domes{background:radial-gradient(circle,#d5c2cf 35%,#614663 42%,#866881 52%);background-size:13px 13px}
#hhkb-bench .part-housing{background:#705b6f;box-shadow:inset 0 0 0 5px #a28498,0 8px 0 #816b78}
#hhkb-bench .part-caps,#hhkb-bench .part-ready{background:repeating-linear-gradient(90deg,transparent 0 12px,#65526a 12px 14px),repeating-linear-gradient(#e2ccd6 0 12px,#65526a 12px 14px);border-color:#c4aec1}
#hhkb-bench .hhkb-tray,#hhkb-bench .hhkb-tools,#hhkb-bench .hhkb-keys{display:flex;flex-wrap:wrap;gap:6px;margin:8px 0}
#hhkb-bench button[data-next=true]{border-color:#e0bc8a}
#hhkb-bench [role=status]{min-height:1.5em;color:#f1d6a3}
#hhkb-bench .hhkb-test{min-width:5em;font:18px ui-monospace,monospace;letter-spacing:.18em}
@media(prefers-reduced-motion:reduce){#hhkb-bench .hhkb-part{transition:none}}
`;

export function createHHKBBench({storage, legacy = 0, onComplete = () => {}} = {}) {
  let step = loadBench(storage, legacy), picked = -1, angle = 0, buffer = '';
  const put = () => { try { storage?.setItem(KEY, String(step)); } catch {} };
  return {
    get progress(){ return step; },
    render(container) {
      const doc = container.ownerDocument;
      if (!doc.getElementById('hhkb-bench-style')) {
        const style = doc.createElement('style'); style.id = 'hhkb-bench-style'; style.textContent = CSS; doc.head.append(style);
      }
      const bench = doc.createElement('article'); bench.id = 'hhkb-bench';
      container.replaceChildren(bench);
      bench.innerHTML = '<div class="hhkb-head"><div><small class="hhkb-label">SIDE QUEST / MOD LAB</small><h3>HHKB work mat</h3></div><span class="hhkb-count"></span></div><progress max="6" aria-label="HHKB build progress"></progress><div class="hhkb-mat"><div class="hhkb-part" aria-hidden="true"></div></div><p class="hhkb-instruction"></p><div class="hhkb-tray" role="group" aria-label="Parts tray"></div><div class="hhkb-tools"></div><div class="hhkb-proof"></div><p class="hhkb-status" role="status"></p><small>Optional. Close the desktop any time; you don’t need it to finish the morning or Eyes Above.</small>';
      const q = s => bench.querySelector(s);
      const button = (parent,label,fn) => { const b=doc.createElement('button'); b.type='button'; b.textContent=label; b.onclick=fn; parent.append(b); return b; };
      const announce = msg => { q('.hhkb-status').textContent = msg; };
      const repaint = () => {
        const done = step > PARTS.length, testing = step === PARTS.length, part=PARTS[picked], installing = !done && !testing;
        q('.hhkb-count').textContent=step+'/6'; q('progress').value=step;
        const visual = q('.hhkb-part'); visual.className='hhkb-part part-'+(done||testing?'ready':part?.shape || PARTS[Math.max(0,step-1)].shape);
        visual.style.setProperty('--angle', (installing?angle:0)+'deg');
        q('.hhkb-instruction').textContent = done ? 'Every key answered. Keyboard ready.' : testing ? 'Test the board: type HELLO, or tap the letters below.' : part ? 'Holding '+part.name+' · '+angle+'°. '+part.cue : 'Next: '+PARTS[step].name+'. Pick it up from the parts tray.';
        const tray=q('.hhkb-tray'), tools=q('.hhkb-tools'), proof=q('.hhkb-proof');
        tray.replaceChildren(); tools.replaceChildren(); proof.replaceChildren();
        if (installing) {
          PARTS.forEach((p,i) => {
            const b=button(tray,p.name+(i<step?' ✓':''),() => { picked=i; angle=0; repaint(); q('.hhkb-tools button').focus(); announce('Picked up '+p.name+'.'); });
            b.disabled=i<step; b.dataset.next=String(i===step); b.setAttribute('aria-pressed',String(i===picked));
          });
          if (part) {
            button(tools,'Rotate 90°',() => { angle=(angle+90)%360; repaint(); q('.hhkb-tools button').focus(); announce('Turned to '+angle+'°.'); });
            button(tools,picked===3?'Use driver':'Fit part',() => {
              const error=fitCheck(step,picked,angle); if(error){announce(error);return;}
              const installed=part.name; step++; picked=-1; angle=0; put(); repaint();
              (q('.hhkb-tray button[data-next=true]') || q('.hhkb-keys button'))?.focus(); announce(installed+' seated.');
            });
          }
        }
        if (testing) {
          const typed=doc.createElement('output'); typed.className='hhkb-test'; typed.setAttribute('aria-label','Keys registered'); proof.append(typed);
          const keys=doc.createElement('div'); keys.className='hhkb-keys'; proof.append(keys);
          const echo=()=>{ typed.textContent=buffer.padEnd(PROOF.length,'·'); };
          const feed=(key) => {
            if(step!==PARTS.length)return; // a detached key must not finish twice
            buffer=advanceProof(buffer,key); echo();
            if(buffer===PROOF){step++;put();repaint();q('.hhkb-instruction').tabIndex=-1;q('.hhkb-instruction').focus();announce('HELLO registered. Keyboard ready.');onComplete();}
          };
          for(const key of ['H','E','L','O','Backspace']) button(keys,key,()=>feed(key));
          bench.onkeydown=e=>{if(!/^[a-z]$/i.test(e.key)&&e.key!=='Backspace')return;e.preventDefault();e.stopPropagation();feed(e.key);};
          echo();
        } else bench.onkeydown=null;
      };
      repaint();
    },
  };
}
