// Tiny original pixel sprites for Mall World's pixel-dream UI and wall portraits.
// Each sprite is rows of single characters; PAL maps a character to a colour.
export const PAL = {
  o: '#2a2233', // outline
  g: '#cfc6dc', // fur
  w: '#f6f0fb', // highlight
  p: '#eba9d0', // pink
  n: '#3a2f45', // nose / eyes
  e: '#3a2f45',
  c: '#f7e3f1', // crown
};

export const KOALA = [
  '..ooo......ooo..',
  '.oggwo....owggo.',
  '.ogwpwoooowpwgo.',
  '.ogwpwggggwpwgo.',
  '..oggggggggggo..',
  '.oggggggggggggo.',
  '.oggeeggggeeggo.',
  '.oggeeggggeeggo.',
  '.ogpggnnnnggpgo.',
  '.ogggggnngggggo.',
  '..oggggggggggo..',
  '...oggggggggo...',
  '....oooooooo....',
];

// Same koala, wearing a small crown in the gap between the ears.
export const KOALA_CROWN = KOALA.map((row, i) => {
  const swap = (s) => row.slice(0, 6) + s + row.slice(10);
  if (i === 0) return swap('o..o');
  if (i === 1) return swap('occo');
  return row;
});

export const HEART = [
  '.oo.oo.',
  'opwpppo',
  'opppppo',
  '.opppo.',
  '..opo..',
  '...o...',
];

export const ICONS = {
  diary: [
    '.ooooooo.',
    'opppppppo',
    'opwwwwwpo',
    'opppppppo',
    'opwwwwwpo',
    'opppppppo',
    'opwwwwwpo',
    'opppppppo',
    '.ooooooo.',
  ],
  phone: [
    '.ooooo.',
    'opppppo',
    'opwwwpo',
    'opwwwpo',
    'opwwwpo',
    'opwwwpo',
    'opppppo',
    '.ooooo.',
  ],
  cam: [
    '..ooo....',
    'ooooooooo',
    'opppppppo',
    'oppwwwppo',
    'oppwwwppo',
    'opppppppo',
    '.ooooooo.',
  ],
  jam: [
    '....ooo',
    '...oppo',
    '..oppo.',
    '.opppo.',
    'oppppo.',
    '.oppppo',
    '..oppo.',
    '...opo.',
    '....o..',
  ],
  drone: [
    'o..ooo..o',
    'ooooppooo',
    '..opppo..',
    '...ooo...',
  ],
  map: [
    '..ooo..',
    '.opppo.',
    'opppwpo',
    'opppppo',
    '.opppo.',
    '..opo..',
    '...o...',
  ],
};

// Draw rows onto a context at (ox, oy) with integer scale s. `swap` remaps palette keys.
export function paint(ctx, rows, pal = PAL, ox = 0, oy = 0, s = 1, swap = {}) {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const key = row[x];
      if (key === '.') continue;
      const color = swap[key] || pal[key];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(ox + x * s, oy + y * s, s, s);
    }
  });
}

// 1:1 canvas, scaled up by CSS with image-rendering: pixelated.
export function spriteCanvas(rows, swap = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = rows[0].length;
  canvas.height = rows.length;
  canvas.className = 'px';
  paint(canvas.getContext('2d'), rows, PAL, 0, 0, 1, swap);
  return canvas;
}
