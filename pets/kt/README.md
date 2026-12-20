# KT · Codex pet

KT's own 3D avatar (the KT Live model, slightly chibi head) rendered into the Codex pet format:
an 8×9 atlas of 192×208 cells, `spritesheet.webp` + `pet.json`.

Rows: idle · walking right · walking left · waving · jumping · something failed · waiting on you ·
working (her crystal orb glows) · thinking.

## Codex app (where Pico lives)
1. Unzip so you have a folder called `kt` with `pet.json` and `spritesheet.webp` inside.
2. Move it to `~/.codex/pets/kt/` (Finder: Go ▸ Go to Folder… ▸ `~/.codex/pets`; make the `pets` folder if it isn't there).
3. In Codex: Settings ▸ Appearance ▸ Pets ▸ Refresh, pick **KT**, then Wake.

## Other apps that read the Codex pet format
OpenPets, Petdex and Petty load the same two files, so KT can float over Claude Code too.
