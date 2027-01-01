// Input planes contain equally sized, registered, row-major luminance samples.
function normalized(xy, xx, yy) {
  if (xx <= 0 || yy <= 0) return 0;
  return Math.max(-1, Math.min(1, xy / Math.sqrt(xx * yy)));
}

export function compare(a, b, w, h) {
  const rowsA = new Float64Array(h), rowsB = new Float64Array(h);
  const colsA = new Float64Array(w), colsB = new Float64Array(w);
  let meanA = 0, meanB = 0;
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i++) {
      rowsA[y] += a[i];
      rowsB[y] += b[i];
      colsA[x] += a[i];
      colsB[x] += b[i];
    }
    meanA += rowsA[y];
    meanB += rowsB[y];
    rowsA[y] /= w;
    rowsB[y] /= w;
  }
  meanA /= w * h;
  meanB /= w * h;
  for (let x = 0; x < w; x++) {
    // Column means after removing the row means.
    colsA[x] = colsA[x] / h - meanA;
    colsB[x] = colsB[x] / h - meanB;
  }

  let ab = 0, aa = 0, bb = 0, dab = 0, daa = 0, dbb = 0;
  for (let y = 0, i = 0; y < h; y++) {
    for (let x = 0; x < w; x++, i++) {
      const u = a[i] - meanA, v = b[i] - meanB;
      aa += u * u;
      bb += v * v;
      ab += u * v;
      const du = a[i] - rowsA[y] - colsA[x], dv = b[i] - rowsB[y] - colsB[x];
      daa += du * du;
      dbb += dv * dv;
      dab += du * dv;
    }
  }
  return {
    correlation: normalized(ab, aa, bb),
    // Ignore rounding residue when the image consists entirely of row/column offsets.
    detail: daa <= aa * 1e-20 || dbb <= bb * 1e-20 ? 0 : normalized(dab, daa, dbb)
  };
}

// Search only the expected band-spacing range in the lower 65% of the crop.
// Center each column independently and normalize by the energy of each overlap.
export function spacing(a, w, h) {
  const start = Math.floor(h * 0.35), n = h - start;
  const lo = 40, hi = Math.min(59, n - 2);
  if (hi < lo) return 0;
  const column = new Float64Array(n), scores = new Float64Array(hi + 1);
  let count = 0;
  for (let x = 0; x < w; x++) {
    let sum = 0;
    for (let y = 0; y < n; y++) {
      column[y] = a[(y + start) * w + x];
      sum += column[y];
    }
    const mean = sum / n;
    let energy = 0;
    for (let y = 0; y < n; y++) {
      column[y] -= mean;
      energy += column[y] * column[y];
    }
    if (!energy) continue;
    count++;
    for (let lag = lo; lag <= hi; lag++) {
      let ab = 0, aa = 0, bb = 0;
      for (let i = 0; i < n - lag; i++) {
        const u = column[i], v = column[i + lag];
        ab += u * v;
        aa += u * u;
        bb += v * v;
      }
      scores[lag] += normalized(ab, aa, bb);
    }
  }
  if (!count) return 0;
  // Every lag has the same column count, so the sum and average peak together.
  let peak = lo;
  for (let lag = lo + 1; lag <= hi; lag++) {
    if (scores[lag] > scores[peak]) peak = lag;
  }
  if (peak === lo || peak === hi) return peak;
  const left = scores[peak - 1], right = scores[peak + 1];
  return peak + 0.5 * (right - left) / (2 * scores[peak] - left - right);
}
