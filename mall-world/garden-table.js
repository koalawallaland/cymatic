// The words for the letter table in Ciao Garden (garden-table.html), and its own save. The room and its rules are edelweiss.js.
// Keep the lines short and plain, and don't suggest anyone unseen is moving things. All wording is [ph] for Astra.
export const SAVE = 'mw-garden-table', SAVE_VIEWS = 'mw-garden-guesses';
const KEYS = { 'mw-edelweiss': SAVE, 'mw-edelweiss-views': SAVE_VIEWS };
export const store = { getItem: k => globalThis.localStorage.getItem(KEYS[k]), setItem: (k, v) => globalThis.localStorage.setItem(KEYS[k], v) };   // never mixes with the Council Room's save
export const GENTLE = .55;   // how much of a small wobble counts, next to 1 in the Council Room
export const SAY = {
  'Rest your hand again. It isn’t finished.': 'Hold the button again. Keep going!',
  'Hold the button to rest your hand on the trolley. Don’t push it.': 'Press the button and hold it down.',
  'It’s stopping…': 'It’s stopping… which letter?', 'Keep still. Let it roll.': 'Nice and still. Watch it roll.',
  'Let it draw. Don’t guide it.': 'It’s drawing! Stay still.', 'Now the notebook. Hold, and let the pen move.': 'Now hold the pen.',
  'Your hand pushed it. Hold still and it comes back.': 'Oops, a wiggle! Hold still and it comes back.',
  'A blot. You steered it. Still hands.': 'Oops, a little splat! That’s okay. Hold still.',
};
export const line = t => SAY[t] ?? t.replace(/^It spelled (\w+)\. Now the notebook\.$/, 'You got $1! Now let’s draw.').replace(/^The page is written\. Sitting (\w+)\.$/, (_, r) => `Your picture is done! Round ${{ I: 1, II: 2, III: 3 }[r]}.`);
export const goal = (n, board) => `Round ${n} of 3 · ${board ? 'the word' : 'the picture'}`;
export const PAGES = ['You listened first.', 'Your hand stayed still and a picture came.', 'Now it’s in your notebook, so you can keep it.'];
export const ASK = { day: 'Is it daytime?', water: 'Is there water?', people: 'Are there lots of people?', red: 'Is there a red glow?', smoke: 'Is there smoke?', close: 'Is something very close?', far: 'Can you see far away?', glass: 'Is there glass?' };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const seal = () => `<h2>Guess the secret picture</h2><p>The game hides a photo. You draw what you think it is, answer some questions, then see it!</p><button class="go" data-a="seal">Hide a picture</button><button data-a="close">Back</button>`;
export const sketch = () => `<h2>It’s hidden!</h2><p><b>Draw your guess.</b> Shapes and scribbles are great.</p><canvas id="vSketch" width="600" height="600" aria-label="Your drawing. Draw with a finger or mouse."></canvas><div class="row"><button data-a="clear">Erase</button><button class="go" data-a="ask">Next</button></div>`;
export const ask = (list, answers) => `<h2>What’s in it?</h2><p>Take a guess. You can skip any.</p><div class="qs">${list.map(d => `<div class="q" role="group" aria-label="${ASK[d.id]}"><span>${ASK[d.id]}</span>${[['y', 'Yes', true], ['n', 'No', false], ['u', 'Skip', undefined]].map(([k, l, v]) => `<button data-q="${d.id}" data-v="${k}" aria-pressed="${answers[d.id] === v}">${l}</button>`).join('')}</div>`).join('')}</div><button class="go" data-a="reveal">Show me!</button>`;
export const reveal = (j, mine) => `<h2>Here it is!</h2><div class="pair"><figure><img src="${j.target.img}" alt="${esc(j.target.en)}"><figcaption>${esc(j.target.en)}</figcaption></figure><figure>${mine ? `<img src="${mine}" alt="Your drawing">` : '<div class="nosketch">No drawing</div>'}<figcaption>Your drawing</figcaption></figure></div>
  <p class="verdict">${j.n ? `You guessed <b>${j.hit} of ${j.n}</b> right.` : 'You skipped the questions. How close was your drawing?'}</p><div class="row"><button class="go" data-a="again">Another one</button><button data-a="close">Back</button></div>`;
