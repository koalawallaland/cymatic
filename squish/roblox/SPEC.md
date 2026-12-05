# SQUISH! Land: Roblox build spec (study → build → check)

Built with Craft Anything's method: study the games Coco plays, write down what makes them
fun, build our own clean-room version, then check ours against the notes and refine.
Nothing is copied: no names, art, sounds or layouts from other games.

Target place: **The Sunny Place (SQUISH!)**, placeId `80754558444473`. Everything new lives
under `Workspace.SquishLand`, `ReplicatedStorage.SquishLand`,
`ServerScriptService.SquishLandServer` and `StarterPlayer.StarterPlayerScripts.SquishLandClient`.
Nothing else in the place is edited. Nothing is published without KT.

Coco plays on an iPad: **every interaction is a single tap** (ProximityPrompt with
`HoldDuration = 0`, or a big on-screen button). No hold-to-activate, no keyboard-only controls.

## 1. Study notes (what makes the originals fun)

**Mukbang game (Coco's favourite).** You sit at any table and order from a tablet with menus
(mukbang plates, ramen, drinks, snacks, dessert). Food appears in front of you; eating plays
crunchy, chewy ASMR sounds, and that sound is the whole draw. Bites earn a currency; some
foods give more bites. Chairs adjust, the camera can be framed for "filming", friends can
eat together, and there are cats.

**Squishy tower obbies.** A tower of stages made of soft things (jelly, clouds, butter,
dumplings, keyboards) that squish under your feet with a satisfying sound on every landing.
Checkpoints, coins along the way, squishy skins to unlock, a special reward at the top.

**Our own games already on the web.** Plush Shop (hug for hearts, adopt, certificate, plush
pile) and Plush Delivery (holo pink mini truck with a Christmas bow, load at the shop, bring
each house the plush in its wish bubble).

## 2. What we build

### Plush Shop (stall)
- Pink-and-white striped awning, marquee "PLUSH SHOP" sign with blinking bulbs, two shelves.
- Plush: KT, Koala, Boba, Sunny, Grimboi (art by Joey, credited on his tag), Coco.
  Each is a flat standee (`BillboardGui` image) that bobs; prompt "Hug" (+1 heart, squish tween,
  heart burst, squeak) and "Adopt · 💗N" (spends hearts, certificate pop-up, saved).
- Adopted plush follow you as a tiny floating buddy (pick one in the HUD).

### Plush Delivery
- Holo hot pink mini open truck: wedge body, triangle roll bars, seat, steering wheel, light
  bars, big red bow on the tailgate, colour shimmer between pinks and lilac.
  `VehicleSeat` + drive script (world-space, flattened forward, no flying; wide low chassis).
  "Drive" prompt so baby-sized avatars can get in.
- Loading pad by the Plush Shop; 6 houses with wish bubbles. Delivery crew: KT, Coco, Boba,
  Grimboi. Deliver = +2 hearts, confetti, chime; all 6 = +5 and new wishes.

### Squish Climb (obby)
- 20 stages up a tower: jelly cubes, marshmallow clouds, butter slabs, dumpling stepping
  stones, giant keycap stairs, a bouncy dough trampoline, a slow-squeeze NeeDoh-style ball
  bridge (original shapes, our colours).
- Every platform squishes (scale down Y, bulge X/Z, spring back) with a soft sound when
  landed on. Checkpoints (glowing pads) save your stage. Coins float along the route.
- Top: a reward room. First finish unlocks the "Sparkle Squish" trail and +20 hearts.
- Easy enough for a young kid: wide platforms, no kill bricks, falling just drops you to
  your last checkpoint.

### Slurp House (mukbang)
- Cosy restaurant: booths and tables, each seat with its own tablet.
- Tap the tablet → big picture menu (Mukbang plates, Ramen, Drinks, Snacks, Dessert).
- Food appears on your plate; tap EAT (or the food) for a bite: crunch/slurp sound, food
  shrinks, crumbs, bite counter. Foods have bite counts and give coins per bite.
- Camera button: "Film" mode frames you across the table; chair height buttons; a cat
  wanders between tables.

### Engagement layer
- HUD pill: 💗 hearts, 🪙 coins, ⭐ stickers.
- Sticker book goals: adopt every plush, deliver to 12 houses, finish Squish Climb, eat 50
  bites, try every menu. Each sticker = confetti + reward.
- Saved with DataStore (`SquishLand_v1`), per player.

## 3. Interfaces (shared by every script)

`ReplicatedStorage.SquishLand`:
- `Config` (ModuleScript): PLUSH list `{id, name, price, image, credit?}`, CREW ids,
  MENU `{category = {{id, name, emoji, bites, coins}}}`, STICKERS.
- `Remotes` (Folder) of RemoteEvents: `Notify` (server→client: kind, data),
  `Hug`, `Adopt`, `Order`, `Bite`, `Film`, `Buddy` (client→server).

Player state lives on the server; the client mirrors it from attributes on the player:
`Hearts`, `Coins`, `Stickers` (count), `Adopted` (comma list), `ObbyStage`, `Bites`.

## 4. Checks (what "done" means)
- Every prompt works by a single tap on a phone/tablet-sized Studio device emulator.
- A baby-sized avatar can drive the truck, climb the obby and sit to eat.
- No script errors in the Output during a full play-test of each area.
- Saving: leave and rejoin keeps hearts, coins, adopted plush, stickers, obby stage.
- Screenshots of each area sent to KT before anything is published.

## 5. Build contract (geometry ↔ scripts)

Geometry is made once by `src/build/*.luau` (run through Studio's MCP) and found by the
scripts through CollectionService tags and attributes. Each build module returns
`function(parent: Folder, origin: CFrame): Model` and only creates parts under `parent`.

| Tag | On | Attributes | Used by |
|---|---|---|---|
| `SquishPlatform` | obby platform Part | `Squish` (0.1–0.4, how much it squashes), `Sound` ("jelly"/"cloud"/"butter"/"dough"/"key") | client: squash tween + sound on landing |
| `Bouncy` | trampoline Part | `Power` (studs/s up) | client: launches the local character |
| `Checkpoint` | glowing pad Part | `Stage` (int) | server: saves stage, respawn there |
| `ObbyCoin` | small coin Part (Anchored, CanCollide false) | `Value` | server: +coins on touch, hides for that player 30 s (client-side) |
| `ObbyFinish` | finish pad | — | server: finish reward |
| `PlushStandee` | Part with an `Attachment` named `Show` | `PlushId` | server: makes the Hug/Adopt prompts and the BillboardGui |
| `LoadPad` | flat neon Part | — | server: fills the truck's cargo |
| `House` | Model (PrimaryPart = door step) | `Index` (1–6) | server: wish bubble + delivery |
| `SquishTruck` | Model with a `VehicleSeat` named `DriveSeat`, a `Chassis` part and `Wheel*` parts | — | server: drive script, cargo |
| `MukbangSeat` | `Seat` | `Table` (int) | server/client: eating |
| `MukbangTablet` | Part with an `Attachment` named `Prompt` | `Table` (int) | server: "Order" prompt |
| `MukbangPlate` | Part (top surface is where food goes) | `Table` (int) | server: puts food here |
| `WanderCat` | Model | — | server: wanders between `CatPoint` parts |
| `CatPoint` | invisible Part | — | server |

Colours: pastel pinks (#FF8FC4, #FFC4DF), lilac (#C98CF5), cream (#FFF6EC), butter
(#FFE08A), mint (#B9F5D8), sky (#9FE3FF). Materials: SmoothPlastic and Neon for glow, no
textures needed. Sizes are in studs; a default avatar is about 5 studs tall, a baby morph 2–3.
