// An original sound-to-color instrument inspired by Foxlight Labs' Synesthesia Box.
// Pitch classes are arranged by ascending perfect fifths, not light frequencies.
export const FIFTHS = [0,7,2,9,4,11,6,1,8,3,10,5];
export const NOTES = ['C','C♯ / D♭','D','E♭','E','F','F♯ / G♭','G','A♭','A','B♭','B'];
const COLORS=['#7be8fa','#86f2c9','#a5f28d','#dbf48d','#ffe98c','#ffcd91','#ffa5a8','#f7a2cc','#e6a3ed','#c59af2','#a2b1fb','#92d5f6'];
export const noteColor=n=>COLORS[FIFTHS.indexOf(n)]||'#b9a6ec';
export const noteHz=n=>440*2**((n-9)/12); // C4 through B4 in 12-TET, A4=440
export const fifthDistance=(a,b)=>{const d=Math.abs(FIFTHS.indexOf(a)-FIFTHS.indexOf(b));return Math.min(d,12-d);};
export const INTERVALS=['Unison','Minor second','Major second','Minor third','Major third','Perfect fourth','Tritone','Perfect fifth','Minor sixth','Major sixth','Minor seventh','Major seventh'];
export const LESSONS=[
 {name:'One voice',notes:[0],text:'Play one note. Every C is assigned the same cyan color, regardless of octave. The colors are an artistic code, not literal light frequencies.'},
 {name:'A perfect fifth',notes:[0,7],text:'C and G sit together on the wheel. Listen for the open, stable sound. A pure fifth has a frequency ratio of 3:2; this instrument uses equal temperament.'},
 {name:'A major chord',notes:[0,4,7],text:'C–E–G: root, major third, perfect fifth. It is consonant even though E is farther around the fifths wheel. Circle distance is a color rule, not an exact roughness meter.'},
 {name:'A tritone',notes:[0,6],text:'C and F♯ lie opposite one another. Hear the unsettled interval; see the contrasting hues. Tension is musically useful, not a mistake.'},
 {name:'Resolve',notes:[11,5],resolve:[0,4],text:'B and F form a tritone. Play it, then resolve B up to C and F down to E (choose the nearest octaves on a real keyboard). Listen to the tension release.'}
];
export function pairInfo(notes){
 const clean=[...new Set(notes)].filter(n=>Number.isInteger(n)&&n>=0&&n<12);
 const pairs=[];for(let i=0;i<clean.length;i++)for(let j=i+1;j<clean.length;j++){
  const a=clean[i],b=clean[j],semitones=(b-a+12)%12;
  pairs.push({a,b,semitones,name:INTERVALS[semitones],distance:fifthDistance(a,b)});
 }
 return pairs;
}
export function toggleNote(notes,n){if(!FIFTHS.includes(n))return notes.slice();if(notes.includes(n))return notes.filter(x=>x!==n);return notes.length<4?[...notes,n]:notes.slice();}
