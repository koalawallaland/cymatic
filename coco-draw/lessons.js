// Coco Draw School lessons. Every drawing is original, made for this page.
// Each step adds a few strokes (SVG paths on a 600×600 page) and says what to draw in kid words.
const E = (cx, cy, rx, ry) => `M${cx - rx},${cy} a${rx},${ry} 0 1,0 ${2 * rx},0 a${rx},${ry} 0 1,0 ${-2 * rx},0`;

export const LESSONS = [
  // ---------------- cats ----------------
  { id: 'kawaii-face', shelf: 'cats', name: 'Kawaii kitty face', level: 1, steps: [
    { say: 'Draw a big round face, like a squishy mochi.', paths: ['M150,330 C150,205 220,170 300,170 C380,170 450,205 450,330 C450,435 380,465 300,465 C220,465 150,435 150,330'] },
    { say: 'Add two pointy ears on top.', paths: ['M165,248 L182,118 L262,176', 'M338,176 L418,118 L435,248'] },
    { say: 'Draw two big shiny eyes.', paths: [E(235, 315, 30, 36), E(365, 315, 30, 36)] },
    { say: 'Put little sparkles in the eyes.', paths: [E(226, 302, 10, 11), E(356, 302, 10, 11), E(246, 330, 4, 4), E(376, 330, 4, 4)] },
    { say: 'A tiny nose, and a "w" mouth.', paths: ['M290,360 L310,360 L300,371 Z', 'M300,371 Q288,392 272,378', 'M300,371 Q312,392 328,378'] },
    { say: 'Rosy cheeks!', paths: [E(195, 375, 22, 12), E(405, 375, 22, 12)] },
    { say: 'Three whiskers on each side.', paths: ['M150,338 L95,322', 'M150,356 L92,358', 'M155,374 L98,394', 'M450,338 L505,322', 'M450,356 L508,358', 'M445,374 L502,394'] },
  ] },
  { id: 'sitting-kitty', shelf: 'cats', name: 'Sitting kitty', level: 1, steps: [
    { say: 'Start with a round head near the top.', paths: [E(300, 200, 105, 92)] },
    { say: 'Two triangle ears.', paths: ['M212,152 L220,72 L268,118', 'M332,118 L380,72 L388,152'] },
    { say: 'Two oval eyes.', paths: [E(258, 200, 13, 19), E(342, 200, 13, 19)] },
    { say: 'Nose and mouth.', paths: ['M291,232 L309,232 L300,243 Z', 'M300,243 Q290,262 276,250', 'M300,243 Q310,262 324,250'] },
    { say: 'Whiskers!', paths: ['M215,232 L150,222', 'M215,248 L150,256', 'M385,232 L450,222', 'M385,248 L450,256'] },
    { say: 'A big pear-shaped body under the head.', paths: ['M222,282 C186,350 178,470 214,520 L386,520 C422,470 414,350 378,282'] },
    { say: 'Two front paws at the bottom.', paths: ['M248,520 Q248,478 273,478 Q298,478 298,520', 'M302,520 Q302,478 327,478 Q352,478 352,520'] },
    { say: 'A curly tail on the side.', paths: ['M392,500 C470,500 500,430 470,382 C456,358 430,372 440,392'] },
  ] },
  { id: 'loaf-cat', shelf: 'cats', name: 'Sleepy loaf cat', level: 2, steps: [
    { say: 'Draw a loaf of bread shape. That is the body!', paths: ['M120,440 C120,350 165,310 212,302', 'M388,302 C435,310 480,350 480,440', 'M120,440 L480,440'] },
    { say: 'Now the head on top, a wide rounded shape.', paths: ['M205,325 C190,245 235,200 300,200 C365,200 410,245 395,325 C380,360 220,360 205,325'] },
    { say: 'Two ears.', paths: ['M220,252 L222,178 L270,212', 'M330,212 L378,178 L380,252'] },
    { say: 'Sleepy closed eyes, like little smiles.', paths: ['M242,280 Q258,294 274,280', 'M326,280 Q342,294 358,280'] },
    { say: 'Tiny nose and mouth.', paths: ['M293,300 L307,300 L300,308 Z', 'M300,308 Q292,322 282,314', 'M300,308 Q308,322 318,314'] },
    { say: 'A tail wrapped around the front.', paths: ['M478,412 C508,432 494,458 444,456 L330,452'] },
    { say: 'Some stripes on the back.', paths: ['M150,380 Q165,370 170,350', 'M440,350 Q445,370 455,380', 'M180,330 Q190,322 195,306'] },
    { say: 'Zzz… she is napping!', paths: ['M430,170 L462,170 L430,202 L462,202', 'M480,110 L502,110 L480,132 L502,132'] },
  ] },
  { id: 'walking-cat', shelf: 'cats', name: 'Cat from the side', level: 3, steps: [
    { say: 'A long bean for the body.', paths: ['M190,300 C190,250 260,240 340,245 C420,250 450,280 440,330 C430,380 360,385 280,380 C210,375 190,350 190,300'] },
    { say: 'A round head at the front.', paths: [E(165, 250, 70, 62)] },
    { say: 'Two ears on the head.', paths: ['M118,208 L112,150 L155,190', 'M175,188 L205,140 L222,200'] },
    { say: 'An eye, a nose and a smile.', paths: [E(140, 245, 9, 13), 'M98,262 L110,270', 'M110,270 Q122,284 138,276'] },
    { say: 'Four legs with round paws.', paths: ['M225,370 L222,455 Q236,465 250,455 L252,378', 'M285,380 L290,460 Q304,470 318,460 L314,382', 'M370,382 L372,458 Q386,468 400,458 L398,374', 'M410,360 L428,446 Q442,454 454,444 L432,345'] },
    { say: 'A long tail curving up.', paths: ['M440,300 C500,280 530,220 505,170 C495,150 470,160 480,180'] },
    { say: 'Whiskers to finish!', paths: ['M110,272 L60,262', 'M112,280 L62,292'] },
  ] },
  // ---------------- anime ----------------
  { id: 'anime-eye', shelf: 'anime', name: 'Sparkly anime eye', level: 1, steps: [
    { say: 'A thick curved line for the top of the eye.', paths: ['M140,270 C200,195 370,180 460,245', 'M460,245 L490,225'] },
    { say: 'A gentle curve for the bottom.', paths: ['M185,300 C250,380 380,375 430,300'] },
    { say: 'A big tall oval in the middle. That is the iris!', paths: [E(300, 292, 64, 66)] },
    { say: 'A smaller dark oval inside: the pupil.', paths: [E(300, 300, 28, 36)] },
    { say: 'Big round sparkles. They make the eye shine!', paths: [E(270, 262, 18, 18), E(332, 335, 8, 8), E(322, 255, 5, 5)] },
    { say: 'A soft eyebrow above.', paths: ['M170,175 C245,135 345,130 420,160'] },
    { say: 'Little lashes.', paths: ['M150,262 L120,250', 'M165,245 L140,225', 'M440,232 L470,205'] },
  ] },
  { id: 'chibi-face', shelf: 'anime', name: 'Chibi girl face', level: 2, steps: [
    { say: 'A big round head. Chibis have giant heads!', paths: ['M165,280 C165,150 230,100 300,100 C370,100 435,150 435,280 C435,410 375,470 300,470 C225,470 165,410 165,280'] },
    { say: 'Bangs: bumpy hair across the forehead.', paths: ['M168,260 C185,190 220,185 238,262 C250,195 285,185 300,262 C315,185 350,195 362,262 C380,185 415,190 432,260'] },
    { say: 'Hair down the sides.', paths: ['M168,250 C150,330 150,420 185,470', 'M432,250 C450,330 450,420 415,470'] },
    { say: 'Big eyes, low on the face.', paths: [E(245, 350, 30, 40), E(355, 350, 30, 40)] },
    { say: 'Sparkles in the eyes.', paths: [E(236, 334, 11, 12), E(346, 334, 11, 12), E(255, 368, 5, 5), E(365, 368, 5, 5)] },
    { say: 'A tiny mouth and rosy cheeks.', paths: ['M288,412 Q300,424 312,412', E(205, 400, 18, 9), E(395, 400, 18, 9)] },
    { say: 'A cute bow on top!', paths: ['M300,108 L250,70 L252,140 Z', 'M300,108 L350,70 L348,140 Z', E(300, 108, 14, 14)] },
  ] },
  { id: 'chibi-catgirl', shelf: 'anime', name: 'Chibi cat girl', level: 3, steps: [
    { say: 'A big round head.', paths: [E(300, 190, 115, 105)] },
    { say: 'Cat ears on top!', paths: ['M205,130 L200,45 L262,95', 'M338,95 L400,45 L395,130'] },
    { say: 'Bangs and side hair.', paths: ['M188,175 C205,125 235,125 250,180 C265,125 300,120 300,180 C300,120 335,125 350,180 C365,125 395,125 412,175', 'M187,185 C178,240 185,285 210,300', 'M413,185 C422,240 415,285 390,300'] },
    { say: 'Big eyes and a happy mouth.', paths: [E(255, 215, 22, 30), E(345, 215, 22, 30), 'M288,262 Q300,274 312,262'] },
    { say: 'A small dress body, like a triangle.', paths: ['M268,292 L215,440 L385,440 L332,292'] },
    { say: 'Little arms.', paths: ['M262,310 C235,340 225,370 232,395', 'M338,310 C365,340 375,370 368,395', E(232, 402, 12, 12), E(368, 402, 12, 12)] },
    { say: 'Two short legs with shoes.', paths: ['M260,440 L258,500', 'M340,440 L342,500', E(250, 508, 22, 12), E(350, 508, 22, 12)] },
    { say: 'And a kitty tail!', paths: ['M385,420 C450,420 470,350 440,320 C430,310 415,320 422,332'] },
  ] },
];
export const SHELVES = [{ id: 'cats', name: '🐱 Cats' }, { id: 'anime', name: '✨ Anime' }];
