// Lists every line that needs a voice, grouped in packs.
import * as L from '../../sonny/lines.js';import fs from 'fs';
const P={talk:[],learn:[],play:[],num:[]},add=(p,...x)=>x.flat(9).forEach(s=>typeof s==='string'&&!P[p].includes(s)&&P[p].push(s));
add('talk',Object.values(L.SAFE).map(x=>x.say),L.CHAT.map(x=>x.say),L.FEEL.map(x=>x.say),L.FACTS.map(x=>x.a),Object.values(L.TOPICS).map(x=>x[1]),Object.values(L.SAY));
add('learn',L.LEARN.map(t=>t.l.map(l=>[l.i,l.q,l.w])));
add('play',L.JOKES,L.RIDDLES.map(r=>[r.q,r.w]),L.RATHER.map(r=>r[0]),L.RATHERSAY,L.STORY.start,L.STORY.ask,L.STORY.end,L.STORY.parts.map(p=>p.map(x=>x[1])),Object.values(L.NUMBER),Object.values(L.BREATHE));
for(let i=0;i<=144;i++)add('num',`It's ${i}!`);
fs.writeFileSync(new URL('./lines.json',import.meta.url),JSON.stringify(P));for(const k in P)console.log(k,P[k].length,P[k].join(' ').length);
