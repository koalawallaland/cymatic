export const model = Object.freeze({
  version: 'morphospace-lattice-1',
  width: 42, height: 28, dt: 0.05, steps: 1200, sampleEvery: 5,
  leak: 0.15, injuryLeak: 1.4, injuryDecay: 0.22, radius: 4,
});

export const parameters = Object.freeze({
  channel: { min: 0, max: 2, initial: 0.65 },
  coupling: { min: 0, max: 2, initial: 0.85 },
  field: { min: -1, max: 1, initial: 0 },
  injury: { min: 0, max: 1, initial: 0.8 },
});

export function createRun(settings) {
  const { width, height, radius } = model;
  const config = Object.fromEntries(Object.entries(parameters).map(([key, range]) => {
    const value = settings?.[key] ?? range.initial;
    if (!Number.isFinite(value) || value < range.min || value > range.max) {
      throw new RangeError('Invalid model parameter: ' + key);
    }
    return [key, value];
  }));
  const size = width * height;
  const center = new Uint8Array(size);
  for (let i = 0; i < size; i++) {
    center[i] = Math.hypot(i % width - (width - 1) / 2, Math.floor(i / width) - (height - 1) / 2) <= radius;
  }
  const run = {
    settings: Object.freeze(config), step: 0, voltage: new Float64Array(size).fill(-1),
    next: new Float64Array(size), center, damage: 0, events: [], samples: [],
  };
  sample(run);
  return run;
}

function sample(run) {
  let sum = 0, centerSum = 0, count = 0, edgeDifference = 0;
  const { width, height, dt } = model;
  for (let i = 0; i < run.voltage.length; i++) {
    const v = run.voltage[i];
    sum += v;
    if (run.center[i]) {
      centerSum += v;
      count++;
    }
  }
  for (let y = 0; y < height; y++) {
    edgeDifference += run.voltage[y * width + width - 1] - run.voltage[y * width];
  }
  run.samples.push({
    step: run.step, time: run.step * dt, mean: sum / run.voltage.length,
    center: centerSum / count, edgeDifference: edgeDifference / height,
  });
}

export function injure(run) {
  if (run.step >= model.steps) return;
  run.damage = run.settings.injury;
  run.events.push({ type: 'injury', step: run.step, strength: run.damage });
}

export function advance(run, steps = 1) {
  const { width, height, dt, leak, injuryLeak, injuryDecay } = model;
  const { channel, coupling, field } = run.settings;
  const end = Math.min(run.step + steps, model.steps);
  for (; run.step < end;) {
    const { voltage, next, center, damage } = run;
    for (let i = 0; i < voltage.length; i++) {
      const x = i % width;
      const v = voltage[i];
      const laplacian = (x > 0 ? voltage[i - 1] - v : 0)
        + (x < width - 1 ? voltage[i + 1] - v : 0)
        + (i >= width ? voltage[i - width] - v : 0)
        + (i < width * (height - 1) ? voltage[i + width] - v : 0);
      const bias = field * (2 * x / (width - 1) - 1);
      next[i] = v + dt * (-(leak + channel) * (v + 1) + coupling * laplacian
        - injuryLeak * damage * center[i] * v + bias);
    }
    run.voltage = next;
    run.next = voltage;
    run.damage *= Math.exp(-injuryDecay * dt);
    run.step++;
    if (run.step % model.sampleEvery === 0) sample(run);
  }
}

export function snapshot(run) {
  return {
    model, parameters: run.settings, injuryEvents: run.events,
    finalStep: run.step, finalTime: run.step * model.dt,
    timeSeries: run.samples,
    finalVoltageRowMajor: Array.from(run.voltage),
  };
}
