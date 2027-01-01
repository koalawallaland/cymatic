// Scoring sees only a sequence of anonymous fields.
import { protocol as p } from './protocol.mjs?v=fields1';
import { mask, shape, overlap } from './measure.mjs?v=fields1';

export function score(frames){
  if(frames.length!==p.times.length) throw Error('Incomplete ringdown');
  const start=mask(frames[0]);
  const curve=frames.map(f=>overlap(start,mask(f)));
  const recurrence=Math.max(...curve.slice(p.recurrenceStart));
  return {...shape(start), persistence:curve[p.persistence], recurrence,
    peakTime:curve.indexOf(recurrence,p.recurrenceStart),curve};
}
