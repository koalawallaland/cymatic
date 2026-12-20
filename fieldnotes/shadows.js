(() => {
  const root = document.querySelector('#shadows-313').attachShadow({mode:'open'});
  root.innerHTML = `
<style>
:host{display:block;margin:26px 0;scroll-margin-top:12px;container-type:inline-size}
*{box-sizing:border-box}
figure{margin:0;background:#14180a;color:#f6ffd4;padding:clamp(14px,4cqw,28px);border-radius:5px 16px 16px 5px;font:15px/1.5 system-ui,sans-serif}
header,.row,nav,.pair{display:flex;align-items:center;justify-content:space-between;gap:8px}
header,label,small,summary{font:700 11px/1.45 ui-monospace,monospace;letter-spacing:.1em;text-transform:uppercase;color:#cbe64a}
h3{font:italic 400 clamp(26px,6.6cqw,48px)/1.1 Georgia,serif;letter-spacing:-.035em;margin:12px 0}
p{margin:6px 0 12px}
.art{display:grid;grid-template-columns:2fr 1fr;align-items:center;background:radial-gradient(ellipse at 32% 50%,#28341e,transparent 63%);margin:6px 0}
svg{width:100%;display:block}
.matrix{justify-self:center;position:relative}
.matrix:before{content:"";position:absolute;inset:-4% 33%;background:#d8ff6815;border:1px solid #d8ff6866;border-radius:60px;pointer-events:none}
button,summary,input{cursor:pointer}
button{background:none;border:1px solid #68764b;border-radius:5px;color:inherit;min-height:44px;font:600 14px ui-monospace,monospace}
button:hover,button[aria-pressed=true]{background:#cbe64a;color:#14180a}
:focus-visible{outline:2px solid #e8bcff;outline-offset:3px}
.matrix button{position:relative;display:grid;grid-template-columns:repeat(3,1fr);width:clamp(126px,25cqw,180px);font:400 clamp(32px,6.8cqw,50px)/1.16 Georgia,serif;border-color:transparent;padding:0}
.matrix button[aria-pressed=true],.matrix button:hover{background:#ffffff0b;color:#fff;border-color:#b7a5cf}
b,output{color:#dcff75;font-weight:400}
nav{margin:10px 0;gap:5px}
nav button{flex:1;padding:4px}
.read{font:400 clamp(24px,5cqw,35px)/1.4 Georgia,serif;color:#ecd5ff}
hr{border:0;border-top:1px solid #526039;margin:20px 0}
input{width:100%;accent-color:#cbe64a;height:38px;margin:0}
.pair>div{flex:1;min-width:0}
.pair output{display:block;font:400 clamp(21px,5cqw,36px)/1.4 ui-monospace,monospace}
.pair div+div{border-left:1px solid #526039;padding-left:12px}
.pair div+div output,.pair div+div small{color:#e3c7ff}
summary{padding:15px 0;min-height:44px}
details{border-top:1px solid #526039}
aside{font:italic 18px/1.45 Georgia,serif;color:#eedcff}
@container(max-width:480px){
.art{grid-template-columns:1fr}
svg{max-height:154px}
.matrix{margin:10px 0}
.matrix button{width:160px}
nav button{font-size:12px}
figure{font-size:14px}
}
</style>
<figure>
<header><span>Field plate 020 · A</span><span>1 / 3 / 9</span></header>
<h3>Numbers as Shadows</h3>
<p>Read the bright column from top to bottom. Then choose 313 and switch to hex.</p>
<div class="art">
<svg viewBox="0 0 480 260" aria-hidden="true"></svg>
<div class="matrix" role="group" aria-label="Choose a decimal number"></div>
</div>
<nav aria-label="Numeral system">
<button data-base="10">Decimal</button><button data-base="16">Hex</button><button data-base="2">Binary</button>
</nav>
<div aria-live="polite"><div class="read"></div><p id="proof"></p></div>
<hr>
<label class="row" for="power"><span>The fourth term</span><span id="term"></span></label>
<p>Slide past 393. What happens if you keep the threes at the edges?</p>
<input type="range" min="0" max="6" value="2" id="power">
<div aria-live="polite">
<div class="pair"><div><small>Triple the gap</small><output id="gap"></output></div>
<div><small>Keep the 3s</small><output id="wrap"></output></div></div>
<p id="rule"></p>
</div>
<details><summary>Under the glass · arithmetic</summary>
<p>Measure from 303. The gaps are 10, 30 and 90. Tripling the gap again gives 303 + 270 = 573. Writing 27 between two threes gives 3273. Both rules fit the first three terms.</p>
<p>Another mirror appears in the factors. 393 = 3 × 131, and 313 × 3 = 939. Swap the 1s and 3s in the inputs and the 3s and 9s trade places in the products.</p>
<p>These three palindromes came from a set of view counts, sorted here by size. Another count was 1,230. Multiply the outer terms and you get 313 × 393 = 123,009 = 1,230 × 100 + 9. A coincidence spotted after the fact.</p>
</details>
<details><summary>Scry · a reading for play</summary>
<aside>303 is an empty room. At 313 someone steps inside. At 333 the mirror catches them. At 393 the room behind the glass goes on for miles. When the next digit arrives, which gives way first, the walls or the spell?</aside>
</details>
</figure>`;
  const get = s => root.querySelector(s);
  let selected = 313, base = 10;
  function read() {
    for (const btn of root.querySelectorAll('button')) {
      const active = btn.dataset.base ? +btn.dataset.base === base : +btn.value === selected;
      btn.setAttribute('aria-pressed', String(active));
    }
    const digits = selected.toString(base).toUpperCase();
    get('.read').textContent = base === 10 ? selected + ' in base 10' :
      selected + '₁₀ = ' + digits + (base === 16 ? '₁₆' : '₂');
    const places = [...digits].map((d,i) => [parseInt(d,base),base ** (digits.length-1-i)])
      .filter(([n]) => n).map(([n,p]) => base === 2 ? p : n + ' × ' + p);
    const note = base === 16 && selected === 313 ? ' The center column spells 139 in hex.' :
      base === 2 && selected === 313 ? ' Still a palindrome, even in binary.' :
      base === 10 ? ' The centers are 1, 3 and 9, successive powers of three.' : '';
    get('#proof').textContent = places.join(' + ') + ' = ' + selected + '.' + note;
  }
  for (const n of [313,333,393]) {
    const btn = document.createElement('button');
    btn.value = n;
    btn.setAttribute('aria-label', String(n));
    btn.innerHTML = '<span>3</span><b>' + String(n)[1] + '</b><span>3</span>';
    btn.onclick = () => { selected = n; read(); };
    get('.matrix').append(btn);
  }
  for (const btn of root.querySelectorAll('[data-base]')) {
    btn.onclick = () => { base = +btn.dataset.base; read(); };
  }
  const slider = get('input');
  function step() {
    const i = +slider.value, power = 3 ** i;
    const a = 303 + 10 * power, b = '3' + power + '3';
    get('#term').textContent = 'Term ' + (i+1) + ' / 7';
    slider.setAttribute('aria-valuetext','Term ' + (i+1) + ' of 7');
    get('#gap').value = a;
    get('#wrap').value = b;
    get('#rule').textContent = '303 + ' + (10*power) + ' = ' + a + '. Put ' + power +
      ' between two threes and you get ' + b + '.' + (i === 3 ? ' The middle now needs two digits.' : '');
    drawIris(get('svg'),i);
  }
  slider.oninput = step;
  read();
  step();
// The engraving is a visual response to the step, not a plot of its value.
function drawIris(svg, stage) {
  const ink = '#14180a', acid = '#e7ff72', mint = '#92f4ce', lilac = '#d4bcff';
  const repeat = (n, fn) => Array.from({length: n}, (_, i) => fn(i)).join('');
  const wheel = (n, mark) => repeat(n, i =>
    '<g transform="rotate(' + (360*i/n).toFixed(3) + ')">' + mark + '</g>');
  const path = (d, color, width, alpha = 1) =>
    `<path d="${d}" stroke="${color}" stroke-width="${width}" opacity="${alpha}"/>`;
  const ring = (r, color, width = 1) =>
    `<circle r="${r}" stroke="${color}" stroke-width="${width}"/>`;
  const petals = 6 + stage * 3, pupil = 24 + stage * 1.4;
  const star = 'M0 -10 Q1 -1 7 0 Q1 1 0 10 Q-1 1 -7 0 Q-1 -1 0 -10Z';
  // Two families of mirrored curves weave the eyelids and the white of the eye.
  const lid = repeat(9, i => {
    const y = 119 + i * 5;
    return path(`M-218 0 C-70 ${-y} 70 ${-y} 218 0`, acid, i ? .65 : 1.6, 1 - i*.08);
  }) + repeat(17, i => {
    const y = 5 * i;
    return path(`M-218 0 C-115 ${-y} -80 ${y-84} 0 -84 S115 ${-y} 218 0`, i%2 ? mint : lilac, .6, .62);
  });
  svg.setAttribute('viewBox','0 0 480 260');
  svg.innerHTML = `
    <rect width="480" height="260" fill="${ink}"/>
    <g transform="translate(240 130)" fill="none" stroke-linecap="round">
      ${lid}<g transform="scale(1 -1)">${lid}</g>
      <circle r="87" fill="${ink}"/>
      ${ring(87, acid, 1.3)}${ring(83, mint, .6)}
      ${wheel(90,path('M0 -85V-81 M2 -80V-78',acid,.8))}
      ${wheel(petals*6,path(`M0 -78 Q${10+stage} -54 0 ${-pupil}`,mint,.65,.78))}
      ${wheel(petals*3,path(`M0 -79 Q-26 -58 0 ${-pupil}`,lilac,.9,.85))}
      ${wheel(petals,path(`M0 ${-pupil} C-35 -39 -9 -78 0 -78 S35 -39 0 ${-pupil}Z`, acid,1.2))}
      ${wheel(petals*2,path('M0 -76V-68 M0 -65V-63',acid,1.8))}
      ${ring(pupil+9,lilac,.8)}
      ${wheel(72,path(`M0 ${-pupil-1}v-5`,mint,.85))}
      ${ring(pupil,acid,2)}
      <path d="${star}" transform="translate(-9 -10) scale(.86)" fill="${acid}"/>
      <circle cx="6" cy="9" r="2.5" fill="${mint}"/>
      ${[-1,1].map(sign => `<g transform="scale(${sign} 1)">
        <path transform="translate(224 0)" fill="${acid}" d="${star}"/>
        ${[-1,1].map(v => `<g transform="scale(1 ${v})">
          <path transform="translate(144 83) scale(.72)" fill="${lilac}" d="${star}"/>
          <circle cx="160" cy="76" r="1.7" fill="${mint}"/>
          <circle cx="172" cy="69" r="1" fill="${acid}"/>
        </g>`).join('')}
      </g>`).join('')}
    </g>`;
}
})();
