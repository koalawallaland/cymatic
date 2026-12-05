# Squish station

Static browser adaptation of Katie's The Sunny Place originals, supplied as SquishWaxAssets.zip and SquishWaxExport.rbxmx. The included glTF has 21 usable SquishyItems and the original WaxBar. No unavailable models or private audio were substituted.

Open `index.html` through an HTTP server. Three.js 0.170.0 is vendored with its MIT license. The original glTF is gzip-compressed without changing its contents; the browser decompresses it before loading embedded meshes and textures. The exported plastic materials are rendered with metalness 0, and the toys face the viewer.

The original SquishScript's 0.62 squeeze depth, 0.55 lateral expansion, 90 ms press and 1.6 second recovery are adapted for the browser. WaxServer supplies the six wax colors, rainbow palette and 110-piece progression. The first-crack sound and three crackles are now original CC0 sounds (see assets/sound-source/), replacing the uncredited ones from the export. Multipart toys receive a rounded translucent coat. The unavailable splat sound is replaced by a soft synthesized splat, as authorized. Selection is saved locally; no uploads or accounts are involved.

Manual verification: all 21 selections; search; squeeze button and keyboard; dip; first crack; repeated removal and full reveal; reset; color choice; sound toggle; saved selection; original wax-bar preview; desktop and 390px layout. Existing chess and graffiti files were not changed.

Reference refinements: Galaxy Steamer Bao has a pastel mottled glitter finish; Pink Axolotl has a fine pink sparkle surface and smooth smile; Squishy Strawberry has a continuous rounded skin with recessed seed dimples; Strawberry Butter has folded-wrapper details, flatter berry decorations, and readable BUTTER lettering. These are runtime presentation refinements based on Katie's supplied photos. The original compressed glTF stays unchanged.

## SQUISH! Squishy Store (4 Dec 2026)

`sunnymoo/` is now the SQUISH! Squishy Store: a shop game over the three making benches. Sunny the shopkeeper greets
you, customers bring picture orders, the bench sparkles the colour/shape they asked for, and a finished toy is
delivered for 0–3 stars and coins. Stars level the shop up (level 2 opens wax, level 3 slime); coins buy decorations;
every colour of every kind fills an 18-sticker book. Progress lives in `localStorage` (`squish-store-v1`), nothing is
uploaded. Libraries: canvas-confetti 1.9.4 (ISC) and ZzFX 1.4.0 (MIT), see `vendor/THIRD-PARTY-LICENSES.txt`; all
sounds are generated in code and the wax crackles are original (see `assets/sound-source/`). Quiet mode turns off
sound, confetti and animation.

## Trade Corner + code cards (5 Dec 2026)

`sunnymoo/#trade` (🔁 in the store's top bar): customers mark what they **want** and **have** from
`sunnymoo/trade-catalog.json`, see Coco's **trade stars** (tiers, not prices), and show a **swap card** QR at a swap
table or the trade-in counter. Scanning a friend's QR opens `#swap=…` with "you can swap!" matches. No chat, no
accounts, nothing uploaded. **Code cards** that come with real items unlock gold stickers + 50 coins at
`#code=XXXX-XXXX`; only salted SHA-256 hashes live in `sunnymoo/codes.json`, the printable cards are kept privately.
Edit `trade-catalog.json` to match the real shop (items marked `sample` are placeholders). QR: qrcode-generator (MIT).
