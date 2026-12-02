import { advance, createRun, injure, model, parameters, snapshot } from './model.js';

const get = (id) => document.getElementById(id);
const parameterLabels = {
  channel: 'Ion-channel activity', coupling: 'Gap-junction coupling',
  field: 'Horizontal field drive', injury: 'Injury strength',
};
const inputs = {};
let run = createRun();
let frame = null;
let previousTime = 0;
let stepBudget = 0;

for (const [key, limits] of Object.entries(parameters)) {
  const id = 'parameter-' + key;
  const label = document.createElement('label');
  const readout = document.createElement('output');
  label.className = 'parameter';
  label.htmlFor = id;
  readout.htmlFor = id;
  readout.setAttribute('aria-live', 'off');
  label.append(parameterLabels[key], readout);
  const input = document.createElement('input');
  Object.assign(input, { id, type: 'range', min: limits.min, max: limits.max, step: 0.01, value: limits.initial });
  readout.textContent = input.value;
  inputs[key] = input;
  input.addEventListener('input', () => {
    readout.textContent = input.value;
    reset();
  });
  get('parameters').append(label, input);
}

const tissue = get('tissue').getContext('2d');
const plots = [
  { title: 'Mean and injury-region voltage', min: -8, max: 6,
    series: [['mean', '#53226d'], ['center', '#ad2b69']] },
  { title: 'Right minus left edge mean', min: -14, max: 14,
    series: [['edgeDifference', '#344884']] },
];
for (const plot of plots) {
  const canvas = document.createElement('canvas');
  canvas.width = 600;
  canvas.height = 232;
  canvas.setAttribute('role', 'img');
  canvas.setAttribute('aria-label', plot.title + '. Current values are available below. Full trace data can be exported.');
  get('plots').append(canvas);
  plot.ctx = canvas.getContext('2d');
}

function drawTissue() {
  const size = tissue.canvas.width / model.width;
  for (let i = 0; i < run.voltage.length; i++) {
    const value = run.voltage[i];
    const fraction = Math.min(1, Math.abs(value + 1) / 7);
    const base = [187, 167, 244];
    const end = value < -1 ? [50, 35, 83] : [255, 223, 235];
    const color = base.map((component, index) => Math.round(component + fraction * (end[index] - component)));
    tissue.fillStyle = 'rgb(' + color.join(',') + ')';
    tissue.fillRect(i % model.width * size, Math.floor(i / model.width) * size, size - 1, size - 1);
  }
  tissue.beginPath();
  tissue.arc(tissue.canvas.width / 2, tissue.canvas.height / 2, model.radius * size, 0, 2 * Math.PI);
  tissue.setLineDash([5, 5]);
  tissue.lineWidth = 2;
  tissue.strokeStyle = '#382646';
  tissue.stroke();
}

function drawPlot({ ctx, title, min, max, series }) {
  const x = (time) => 46 + time / (model.steps * model.dt) * 528;
  const y = (value) => 182 - (value - min) / (max - min) * 135;
  ctx.clearRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  ctx.fillStyle = '#382646';
  ctx.font = 'bold 19px system-ui';
  ctx.fillText(title, 8, 23);
  ctx.font = '16px system-ui';
  for (const value of [min, 0, max]) {
    ctx.fillText(String(value), 7, y(value) + 5);
    ctx.fillStyle = '#ddd0e4';
    ctx.fillRect(x(0), y(value), 528, 1);
    ctx.fillStyle = '#382646';
  }
  for (const time of [0, 15, 30, 45, 60]) {
    ctx.fillText(String(time), x(time) - 7, 205);
  }
  const names = { mean: 'Whole lattice', center: 'Injury region', edgeDifference: 'Edge difference' };
  series.forEach(([key, color], index) => {
    ctx.strokeStyle = color;
    ctx.fillStyle = color;
    ctx.lineWidth = 2.5;
    ctx.setLineDash(index === 1 ? [6, 4] : []);
    ctx.beginPath();
    run.samples.forEach((sample, point) => {
      if (point === 0) ctx.moveTo(x(sample.time), y(sample[key]));
      else ctx.lineTo(x(sample.time), y(sample[key]));
    });
    ctx.stroke();
    const last = run.samples.at(-1);
    ctx.fillRect(x(last.time) - 2, y(last[key]) - 2, 4, 4);
    ctx.fillText(names[key], 46 + index * 140, 228);
  });
}

const metrics = { time: 'Model time', mean: 'Mean voltage', center: 'Injury-region mean', edgeDifference: 'Right − left edge' };
const readouts = Object.fromEntries(Object.entries(metrics).map(([key, label]) => {
  const group = document.createElement('div');
  const term = document.createElement('dt');
  const value = document.createElement('dd');
  term.textContent = label;
  group.append(term, value);
  get('readout').append(group);
  return [key, value];
}));

function render() {
  drawTissue();
  plots.forEach(drawPlot);
  const last = run.samples.at(-1);
  for (const [key, value] of Object.entries(readouts)) value.textContent = last[key].toFixed(2);
  const complete = run.step === model.steps;
  get('play').textContent = frame === null ? 'Run' : 'Pause';
  get('play').disabled = complete;
  get('step').disabled = complete || frame !== null;
  get('injure').disabled = complete;
  const status = (complete ? 'Run complete' : frame === null ? 'Paused' : 'Running')
    + ' · ' + run.events.length + ' injury events';
  if (get('status').textContent !== status) get('status').textContent = status;
}

function pause() {
  if (frame !== null) cancelAnimationFrame(frame);
  frame = null;
}

function tick(now) {
  stepBudget += Math.min(now - previousTime, 100) * Number(get('speed').value) / 50;
  previousTime = now;
  const batches = Math.floor(stepBudget);
  if (batches > 0) {
    stepBudget -= batches;
    advance(run, batches * model.sampleEvery);
  }
  frame = run.step === model.steps ? null : requestAnimationFrame(tick);
  if (batches > 0) render();
}

function reset() {
  pause();
  run = createRun(Object.fromEntries(Object.entries(inputs).map(([key, input]) => [key, input.valueAsNumber])));
  render();
}

function download(extension, type, content) {
  const link = document.createElement('a');
  link.href = URL.createObjectURL(new Blob([content], { type }));
  link.download = 'morphospace-step-' + run.step + '.' + extension;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

get('play').addEventListener('click', () => {
  if (frame === null) {
    previousTime = performance.now();
    stepBudget = 0;
    frame = requestAnimationFrame(tick);
  } else {
    pause();
  }
  render();
});
get('step').addEventListener('click', () => {
  advance(run, model.sampleEvery);
  render();
});
get('injure').addEventListener('click', () => {
  injure(run);
  render();
});
get('reset').addEventListener('click', reset);
get('json').addEventListener('click', () => download('json', 'application/json', JSON.stringify(snapshot(run), null, 2)));
get('csv').addEventListener('click', () => {
  const rows = run.samples.map(({ step, time, mean, center, edgeDifference }) =>
    [step, time, mean, center, edgeDifference].join(','));
  download('csv', 'text/csv', ['step,model_time,mean_voltage,injury_region_mean,right_minus_left_edge', ...rows].join('\n') + '\n');
});
if (tissue && plots.every(({ ctx }) => ctx)) {
  get('instrument').hidden = false;
  render();
} else {
  const message = document.createElement('p');
  message.textContent = 'The experiment requires Canvas 2D. Methods and references remain available below.';
  get('instrument').before(message);
}
