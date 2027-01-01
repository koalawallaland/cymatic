// Phase Memory Lab · matched spatial fields, protocol 1
// Primary: paired difference in fraction of active sites in largest component
// at cutoff (coherent minus randomized). All other comparisons descriptive.
export const protocol = Object.freeze({
  version: 1, size: 64, fraction: 0.1, seeds: 48,
  times: Object.freeze(Array.from({length:21}, (_,i)=>i)),
  persistence: 10, recurrenceStart: 2
});
