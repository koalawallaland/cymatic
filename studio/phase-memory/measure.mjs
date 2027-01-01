// Label-free measurements on the periodic field. Inputs are never modified.
import {protocol} from './protocol.mjs?v=fields1';

const side = protocol.size, area = side * side;
const quota = Math.round(area * protocol.fraction);

export function mask(field) {
  if (field.length !== area) throw new RangeError('Incorrect field size');
  const sorted = new Float64Array(field).sort();
  if (!Number.isFinite(sorted[0]) || !Number.isFinite(sorted[area - 1]))
    throw new RangeError('Expected a finite field');
  const cutoff = sorted[area - quota];
  let ties = 1;
  while (ties < quota && sorted[area - quota + ties] === cutoff) ties++;
  const binary = new Uint8Array(area);
  for (let i = 0; i < area; i++) {
    if (field[i] > cutoff) binary[i] = 1;
    else if (field[i] === cutoff && ties > 0) {
      binary[i] = 1;
      ties--;
    }
  }
  return binary;
}

export function overlap(a, b) {
  if (a.length !== area || b.length !== area) throw new RangeError('Incorrect mask size');
  let total = 0, shared = 0;
  for (let i = 0; i < area; i++) {
    total += a[i] + b[i];
    shared += a[i] & b[i];
  }
  return total ? 2 * shared / total : 1;
}

// Clockwise from north. Even slots are the four edge neighbors.
const neighbors = new Uint16Array(area * 8);
for (let i = 0; i < area; i++) {
  const x = i % side, y = Math.floor(i / side);
  const left = (x + side - 1) % side, right = (x + 1) % side;
  const up = ((y + side - 1) % side) * side, down = ((y + 1) % side) * side;
  neighbors.set([up+x, up+right, y*side+right, down+right,
    down+x, down+left, y*side+left, up+left], 8*i);
}

function components(mask, stride) {
  const remaining = mask.slice(), stack = new Uint16Array(area);
  let count = 0, total = 0, largest = 0;
  for (let i = 0; i < area; i++) {
    if (!remaining[i]) continue;
    count++;
    let length = 1, size = 0;
    remaining[i] = 0;
    stack[0] = i;
    while (length) {
      const base = stack[--length] * 8;
      size++;
      for (let k = base; k < base + 8; k += stride) {
        const j = neighbors[k];
        if (!remaining[j]) continue;
        remaining[j] = 0;
        stack[length++] = j;
      }
    }
    total += size;
    largest = Math.max(largest, size);
  }
  return {count, share: total ? largest / total : 0};
}

function ring(mask, i) {
  let bits = 0;
  for (let k = 0; k < 8; k++) bits |= mask[neighbors[8*i + k]] << k;
  return bits;
}

// Zhang–Suen thinning with simultaneous deletion in each half-step.
// Count separated arms as runs of occupied pixels on the 8-neighbor ring.
function branchClusters(binary) {
  const skeleton = binary.slice(), pending = new Uint16Array(area);
  const arms = i => {
    let n = 0;
    for (let d = 0; d < 8; d++)
      if (!skeleton[neighbors[8*i+d]] && skeleton[neighbors[8*i+(d+1)%8]]) n++;
    return n;
  };
  let changed;
  do {
    changed = false;
    for (let pass = 0; pass < 2; pass++) {
      let length = 0;
      for (let i = 0; i < area; i++) {
        if (!skeleton[i]) continue;
        const bits = ring(skeleton, i);
        let degree = 0;
        for (let b = bits; b; b &= b - 1) degree++;
        if (degree < 2 || degree > 6 || arms(i) !== 1) continue;
        const n = bits & 1, e = bits & 4, s = bits & 16, w = bits & 64;
        if (pass === 0 ? (e && s && (n || w)) : (n && w && (e || s))) continue;
        pending[length++] = i;
      }
      if (length) changed = true;
      for (let k = 0; k < length; k++) skeleton[pending[k]] = 0;
    }
  } while (changed);
  const junctions = new Uint8Array(area);
  for (let i = 0; i < area; i++) if (skeleton[i] && arms(i) >= 3) junctions[i] = 1;
  return components(junctions, 1).count;
}

// OLS slope of log2(occupied boxes) vs. log2(1 / width). Fixed origin.
// For widths 1, 2, 4, 8, 16 the centered x values are 2, 1, 0, -1, -2.
function boxSlope(binary) {
  let sum = 0;
  for (let power = 0; power <= 4; power++) {
    const across = side >> power;
    const boxes = new Uint8Array(across * across);
    let count = 0;
    for (let i = 0; i < area; i++) {
      if (!binary[i]) continue;
      const j = (Math.floor(i / side) >> power) * across + ((i % side) >> power);
      if (!boxes[j]) { boxes[j] = 1; count++; }
    }
    if (!count) return 0;
    sum += (2 - power) * Math.log2(count);
  }
  return sum / 10;
}

export function shape(binary) {
  if (binary.length !== area) throw new RangeError('Incorrect mask size');
  return {
    largest: components(binary, 2).share,
    branches: branchClusters(binary),
    dimension: boxSlope(binary)
  };
}
