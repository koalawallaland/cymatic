// KT's expressions, after her painted expression sheet (Default, Hi chat, Wink, Dying laughing,
// WAIT WHAT, Flustered, Pout, Smug, Rage quit, Sobbing, Dizzy, Love-struck, Locked in, GG! Victory,
// AFK / sleepy). Each is a set of face-shape weights (the ARKit 52 and the visemes in kt-3d.glb)
// plus the anime marks the sheet draws over her face: heart or star eyes, blush, sparkles, tears,
// sweat drops, the anger mark, "!!" and "z z". No imports, so the tests can read it in Node.

const both = (n, v) => ({ [n + 'Left']: v, [n + 'Right']: v });

export const EXPRESSIONS = {
  soft:    { shapes: { ...both('mouthSmile', .25), ...both('cheekSquint', .15) }, marks: [] },
  happy:   { shapes: { ...both('mouthSmile', .85), ...both('cheekSquint', .6), ...both('eyeBlink', .22), browInnerUp: .2, aa: .12 }, marks: ['blush'] },
  hi_chat: { shapes: { ...both('mouthSmile', .9), ...both('cheekSquint', .9), ...both('eyeBlink', .75), ...both('eyeSquint', .4), ...both('browOuterUp', .45), jawOpen: .12, aa: .35 }, marks: ['blush', 'sparkle'] },
  wink:    { shapes: { eyeBlinkLeft: 1, cheekSquintLeft: .9, mouthSmileLeft: .9, mouthSmileRight: .55, browDownLeft: .25, browOuterUpRight: .45, tongueOut: .4 }, marks: ['blush', 'sparkle'] },
  laugh:   { shapes: { ...both('mouthSmile', 1), ...both('cheekSquint', 1), ...both('eyeBlink', 1), ...both('eyeSquint', .5), browInnerUp: .45, jawOpen: .3, aa: .7 }, marks: ['blush', 'droplets'] },
  shock:   { shapes: { ...both('eyeWide', 1), browInnerUp: 1, ...both('browOuterUp', .9), jawOpen: .4, mouthFunnel: .55, oh: .5 }, marks: ['sweat', 'exclaim'] },
  wow:     { shapes: { ...both('eyeWide', .8), browInnerUp: .7, ...both('browOuterUp', .7), ...both('mouthSmile', .45), jawOpen: .25, oh: .35 }, marks: ['sparkle'] },
  fluster: { shapes: { browInnerUp: .9, ...both('eyeWide', .35), ...both('mouthStretch', .35), mouthRollLower: .3, mouthShrugUpper: .3, ...both('mouthLowerDown', .15) }, marks: ['blush', 'sweat'] },
  shy:     { shapes: { ...both('mouthSmile', .4), ...both('eyeLookDown', .45), ...both('eyeBlink', .3), browInnerUp: .45 }, marks: ['blush'] },
  pout:    { shapes: { mouthPucker: 1, mouthFunnel: .25, cheekPuff: .7, mouthLeft: .2, ...both('browDown', .55), browInnerUp: .25, ...both('eyeSquint', .3), mouthShrugLower: .3 }, marks: ['blush', 'anger'] },
  smug:    { shapes: { mouthSmileLeft: .8, mouthRight: .25, mouthPressRight: .4, mouthDimpleLeft: .4, ...both('eyeBlink', .42), ...both('eyeSquint', .25), browOuterUpLeft: .7, browDownRight: .3 }, marks: ['sparkle'] },
  rage:    { shapes: { ...both('browDown', 1), ...both('eyeSquint', .6), ...both('noseSneer', .7), ...both('mouthUpperUp', .4), ...both('mouthStretch', .5), ...both('mouthFrown', .3), jawOpen: .18, aa: .3 }, marks: ['anger'] },
  sad:     { shapes: { browInnerUp: .85, ...both('mouthFrown', .6), ...both('eyeBlink', .3), mouthPressLeft: .2, mouthPressRight: .2, ...both('eyeLookDown', .25) }, marks: [] },
  sob:     { shapes: { browInnerUp: 1, ...both('mouthFrown', 1), ...both('eyeSquint', .6), ...both('eyeBlink', .45), ...both('mouthStretch', .35), ...both('mouthLowerDown', .3), jawOpen: .15 }, marks: ['tears', 'blush'] },
  love:    { shapes: { ...both('mouthSmile', .7), ...both('cheekSquint', .5), browInnerUp: .35, aa: .12 }, marks: ['hearts', 'floatHearts', 'blush'] },
  dizzy:   { shapes: { browInnerUp: .6, ...both('mouthStretch', .3), mouthLeft: .3, jawOpen: .12, mouthShrugUpper: .3 }, marks: ['spiral', 'stars'] },
  locked:  { shapes: { ...both('eyeSquint', .55), ...both('browDown', .45), ...both('eyeBlink', .25), mouthPressLeft: .5, mouthPressRight: .5, mouthRollLower: .25 }, marks: [] },
  victory: { shapes: { ...both('mouthSmile', 1), ...both('cheekSquint', .7), ...both('browOuterUp', .6), ...both('eyeWide', .25), jawOpen: .35, aa: .65 }, marks: ['starEyes', 'sparkle', 'blush'] },
  sleepy:  { shapes: { ...both('eyeBlink', .97), browInnerUp: .2, jawOpen: .1, oh: .2, ...both('mouthSmile', .1) }, marks: ['zzz'] },
  curious: { shapes: { browOuterUpLeft: .75, browInnerUp: .3, browDownRight: .2, mouthLeft: .2, ...both('mouthSmile', .2), ...both('eyeWide', .15) }, marks: [] }
};

// The faces a visitor can pull from the stage, in the order of the painted sheet.
export const FACE_BUTTONS = [
  ['hi_chat', '😊', 'Hi chat'], ['wink', '😉', 'Wink'], ['laugh', '😆', 'Laugh'], ['shock', '😲', 'Wait what'],
  ['fluster', '😳', 'Flustered'], ['pout', '😤', 'Pout'], ['smug', '😏', 'Smug'], ['rage', '💢', 'Rage quit'],
  ['sob', '😭', 'Sob'], ['dizzy', '😵‍💫', 'Dizzy'], ['love', '😍', 'Heart eyes'], ['locked', '🎯', 'Locked in'],
  ['victory', '🏆', 'GG!'], ['sleepy', '😴', 'Sleepy']
];

// What she shows while she says something. First match wins, so the strong feelings come first.
const SAYING = [
  ['sob', /😭|\b(sob(bing)?|crying|i('m| am) (gonna|going to) cry|heartbroken|tears)\b/i],
  ['rage', /💢|😡|🤬|\b(rage quit|furious|so angry|grr+|argh+|i hate (this|it|that|you))\b/i],
  ['shock', /😱|😲|‼|\b(wait,? what|no way|oh no|yikes|holy (cow|moly|smokes)|oh my (god|gosh))\b|\?!|!\?/i],
  ['love', /😍|🥰|💕|💖|♡|❤|\b(love|adore|cutest|so cute|sweetheart)\b/i],
  ['laugh', /😂|🤣|😆|\b(ha(ha)+|hehe+|lol|lmao|hilarious|so funny)\b/i],
  ['victory', /🏆|🎉|\b(gg|we did it|nailed it|we won|i won|victory|woo+)\b|\blet'?s go+!|\byes+!/i],
  ['wow', /✨|🤩|\b(wow|whoa|woah|amazing|incredible|gorgeous|beautiful|stunning)\b/i],
  ['fluster', /😳|\b(embarrass\w*|blush\w*|oh stop|flatter\w*|eep)\b|\b(um+|uh+),/i],
  ['pout', /😤|😒|\b(hmph|unfair|not fair|meanie|pfft|boo+)\b/i],
  ['smug', /😏|\b(obviously|told you so|too easy|easy peasy|heh)\b/i],
  ['wink', /😉|\b(wink|just between us|our (little )?secret)\b/i],
  ['dizzy', /😵|\b(dizzy|so confus\w*|my head is spinning|head spins?)\b/i],
  ['sleepy', /😴|💤|\b(sleepy|so tired|yawn\w*|bedtime|good ?night)\b/i],
  ['sad', /😢|☹|🙁|\b(sad|sorry to hear|unfortunately|lonely|that hurts|i miss)\b/i],
  ['locked', /\b(i'?m focus(ed|ing)|concentrating|locked in|careful now|watch this|let me think)\b/i],
  ['hi_chat', /^\W*(hi+|hey+|hello|hiya|welcome( back)?|good (morning|afternoon|evening))\b/i]
];

// One finished bit of her speech in, one expression out (or null: she keeps her easy smile).
export function moodFromText(text) {
  const t = String(text || '').trim();
  if (!t || !/[\p{L}\p{Extended_Pictographic}♡]/u.test(t)) return null;
  for (const [name, re] of SAYING) if (re.test(t)) return { name, secs: name === 'sleepy' || name === 'sob' ? 4 : 3, strength: 1 };
  if (/\?\s*$/.test(t)) return { name: 'curious', secs: 2.2, strength: .8 };
  if (/!\s*$/.test(t)) return { name: 'happy', secs: 2.2, strength: .8 };
  return null;
}

// What a visitor typed, and how KT takes it (a compliment flusters her, a joke makes her laugh).
const HEARD = { love: 'fluster', laugh: 'laugh', sob: 'sad', sad: 'sad', rage: 'shock', shock: 'shock', hi_chat: 'hi_chat', victory: 'victory', wow: 'happy', smug: 'pout', pout: 'curious', fluster: 'smug', wink: 'fluster', sleepy: 'sleepy', dizzy: 'dizzy' };
export function reactionTo(text) {
  const m = moodFromText(text);
  if (!m) return { name: 'curious', secs: 1.8, strength: .7 };
  return { name: HEARD[m.name] || m.name, secs: 2.6, strength: .9 };
}

// When she's on her own between visitors: small, easy faces now and then.
export const IDLE_FACES = ['happy', 'soft', 'curious', 'smug', 'happy', 'wink', 'locked', 'soft'];
