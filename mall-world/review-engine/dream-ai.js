// dream-ai.js — AI that runs in the player's own browser, via transformers.js
// (https://github.com/huggingface/transformers.js, @huggingface/transformers from jsDelivr through the import map).
// Nothing is uploaded: the model downloads once from the Hugging Face Hub and runs on the device.
// First use: "Your photo" in the tag kit cuts a spray stencil from any picture — the AI finds the subject,
// then its darks become paint. If the model can't load (offline, old phone), it falls back to a plain
// threshold of the whole photo, so the stencil still works.
let segmenter = null;
async function removeBackground(img) {
  segmenter ??= import('@huggingface/transformers').then(({ pipeline }) => pipeline('background-removal', 'briaai/RMBG-1.4'));
  const run = await Promise.race([segmenter, new Promise((_, no) => setTimeout(() => no(new Error('model took too long to load')), 45000))]);
  const [out] = await run(img.src);   // RawImage with the subject in its alpha channel
  return out.toCanvas();
}
const loadImage = (file) => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = URL.createObjectURL(file); });

// Returns { dataURL, aspect, ai } — a white-on-transparent stencil texture, 384 px wide.
export async function stencilFromPhoto(file, { width = 384 } = {}) {
  const img = await loadImage(file);
  let src = img, ai = false;
  try { src = await removeBackground(img); ai = true; } catch (e) { console.warn('background removal unavailable, using the whole photo', e); }
  const w = width, h = Math.max(1, Math.round(width * src.height / src.width));
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0, w, h);
  const px = g.getImageData(0, 0, w, h), d = px.data;
  // Threshold at the subject's own mean brightness: its darker half becomes paint.
  let sum = 0, n = 0;
  for (let i = 0; i < d.length; i += 4) if (d[i + 3] > 128) { sum += d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11; n++; }
  const cut = n ? sum / n : 128;
  for (let i = 0; i < d.length; i += 4) {
    const lum = d[i] * .3 + d[i + 1] * .59 + d[i + 2] * .11;
    const paint = d[i + 3] > 128 && lum < cut;
    d[i] = d[i + 1] = d[i + 2] = 255; d[i + 3] = paint ? 255 : 0;
  }
  g.putImageData(px, 0, 0);
  // Soften the cut edge a touch, like spray past a paper stencil.
  const s = document.createElement('canvas'); s.width = w; s.height = h;
  const sg = s.getContext('2d'); sg.filter = 'blur(0.8px)'; sg.drawImage(c, 0, 0);
  URL.revokeObjectURL(img.src);
  return { dataURL: s.toDataURL('image/png'), aspect: h / w, ai };
}
