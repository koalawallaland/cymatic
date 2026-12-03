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

## Status: written, NOT installed, NOT run
- Written 2 Dec 2026 while the Mac was locked. Nothing here has been run in Studio. Syntax was checked only with a
  plain Lua parser, which does not know Roblox's API.
- **Unverified assumptions** to check in Studio before trusting it:
  - the world's phase attribute is `Phase` with the value `limbo` (only `Step` is confirmed, from the HALCYON-9 source);
  - the main client shows captions for `ToClient:FireClient(player, "say", text, seconds)`;
  - the street door lands in a clear spot 16 studs along the wall from the KOALAWALLALAND sign (`SIDE` in the build).
- **Not carried from the web build:** the ground patch and tuning by ear (so the street door appears in limbo once
  the radio has made contact, instead of when the ground is held); synthesised sound (Roblox cannot synthesise
  tones; this uses one built-in ping); the 8-bit look (a desaturated lavender colour grade stands in for it).
- Progress is per player and is not saved between sessions.
