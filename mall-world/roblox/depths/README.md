# Mall World in Roblox — Chapter I depths

Source for the Chapter I slice in the Roblox place (the elevator, the floor between floors, the escalator, the exit,
the payphone call and the end-of-chapter card). It follows the Roblox rules in `mall-world/STATUS.md`: its own
Workspace folder, its own scripts, its own module for words and numbers, and it never edits another system's script.

| File | Goes to |
|---|---|
| `Depths.module.lua` | `ReplicatedStorage.MW.Depths` — Astra's words, Claude's numbers |
| `MallWorld_Depths.server.lua` | `ServerScriptService.MallWorld_Depths` |
| `MallWorld_DepthsClient.client.lua` | `StarterPlayer.StarterPlayerScripts.MallWorld_DepthsClient` |
| `build.command.lua` | run in the command bar: builds `Workspace.MallWorld_Depths` and `MW.DepthsRemote` |
| `install.command.lua` | generated: all of the above in one paste |

## Status: installed in the "Mall World BETA" place and play-tested by script (2 Dec 2026, 23:26)
- Installed through Studio's command bar into the cloud place open in Studio, titled "Mall World BETA"
  (PlaceId 90392990272468). Each script's text in Studio was checked against these files by length and checksum.
- Play-tested in Studio through Studio-only test hooks (`DepthsRemote:FireServer("debug_awake")` and
  `"debug:<name>"` for call, press, lift, phone, ride, exit). The whole chapter ran: the street door appears, a
  pressed floor loops back to the street, standing still descends to the lower floor, the phone, the escalator to
  the exit hall, three returns through the exit, the phone reads "Answer the phone", the ending card shows, and
  Continue returns the player to the street door. No script errors.
- **Not tested:** pressing the prompts by hand (triggering them from a script did not work, so the test called the
  handlers directly); a phone or tablet; more than one player; the real route into limbo (the test forced the door
  open rather than playing the morning). The test hooks only work inside Studio.
- Confirmed in Studio: the phase attribute is `Phase` and the server uses `"limbo"`; `Step` exists; the main client
  handles `"say"` captions; the place has StreamingEnabled, which is why far rooms are requested before teleporting.
- The street door sits 16 studs along the wall from the KOALAWALLALAND sign, at (0, 0.5, 32.9), facing -Z.
- **Not carried from the web build:** the ground patch and tuning by ear (so the street door appears in limbo once
  the radio has made contact, instead of when the ground is held); synthesised sound (Roblox cannot synthesise
  tones; this uses one built-in ping); the 8-bit look (a desaturated lavender colour grade stands in for it, which
  also takes the amber out of the lower floor).
- Progress is per player and is not saved between sessions.
- Unknown: whether "Mall World BETA" is the same place as "Mall World CRYNET". It has no HALCYON-9 annex.
