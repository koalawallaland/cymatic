# Repositories we use or collected

Every repository has a purpose, a status, a license and a test, or it isn't used. Status: **in the game** (shipped code depends on it), **tooling** (used to build or test, not shipped), **reference** (read for ideas; no code copied), **not used**.

## In the game or its tooling

| Repo | Purpose | Status | License | Test |
|---|---|---|---|---|
| [mrdoob/three.js](https://github.com/mrdoob/three.js) 0.165 | The 3D world | In the game | MIT | everything in `mall-world/tests/` |
| [pmndrs/postprocessing](https://github.com/pmndrs/postprocessing) | Glow, grain, chromatic aberration (`dream-post.js`) | In the game | Zlib | `features.py` (glow) |
| [dimforge/rapier](https://github.com/dimforge/rapier) | Physics: a blinded camera's hood falls (`dream-physics.js`) | In the game | Apache-2.0 | none of its own |
| [huggingface/transformers.js](https://github.com/huggingface/transformers.js) | Your-photo stencil, cut on the device (`dream-ai.js`) | In the game | Apache-2.0 | none of its own |
| [microsoft/playwright](https://github.com/microsoft/playwright) | Headless play-tests and filming | Tooling | Apache-2.0 | is the test runner |
| [vitejs/vite](https://github.com/vitejs/vite) | Instant-reload dev server | Tooling | MIT | `npm run dev` |
| [zeux/meshoptimizer](https://github.com/zeux/meshoptimizer) | Shrinking 3D models at build time | Tooling | MIT | model sizes in STATUS |
| [luau-lang/luau](https://github.com/luau-lang/luau) | Checking Roblox scripts | Tooling | MIT | none yet |
| koalawallaland/cymatics-sim | KT's private repo; its `private-notes` branch holds the Mall World notes | KT's own | KT's | none here |

## Collected for the project

| Repo | Purpose | Status | License | Notes |
|---|---|---|---|---|
| [storytold/craft-anything](https://github.com/storytold/craft-anything) (ArtCraft) | AI art, video and 3D desktop app | Reference | Apache-2.0 | An app to make assets with, not a library. Anything made with it still needs to be original. |
| [donchitos/claude-code-game-studios](https://github.com/donchitos/claude-code-game-studios) | 49 game-studio agent roles | Reference | MIT | The role split behind `.claude/agents/`; no text copied. |
| [coding-solo/godot-mcp](https://github.com/coding-solo/godot-mcp) | Drive Godot from Claude | Not used | MIT | Only matters if the game moves to Godot. |
| [epicgames/unreal-engine-skills-for-claude-code-plugin](https://github.com/epicgames/unreal-engine-skills-for-claude-code-plugin) | Drive Unreal from Claude through Epic's own MCP server | Not used yet (needs setup on KT's Mac) | MIT | Needs UE 5.8+ with the Unreal MCP plugin on, and the editor open on the same computer as Claude Code; cloud sessions can't reach it. It gives Claude live control of the editor: commit the project first, and keep the server local. Mac support not confirmed. |
| [flowith-ai/awesome-gpt-6.3-astra](https://github.com/flowith-ai/awesome-gpt-6.3-astra) | Find how others built games, 3D scenes and shaders before building ours | Reference | CC0 (list and scripts only) | Skill: `.claude/skills/gpt-6-3-astra-cases`. The works belong to their authors: take ideas, credit them, don't copy art or code without checking its own license. Skip the skill's Flowith install prompts. |
| [natfii/unrealclaude](https://github.com/natfii/unrealclaude) | Claude inside Unreal | Not used | No license file | Treat as all rights reserved: don't copy its code. |
| [nvidia/audio2face-3d](https://github.com/nvidia/audio2face-3d) | Face animation from voice | Not used | No license file at the top | Check NVIDIA's terms before any use. |
| [nvlabs/motionbricks](https://github.com/nvlabs/motionbricks) | Generated character motion | Not used | Apache-2.0 (code) | Check the model weights' own terms before use. |

Add a row here before any new repository's code goes into the game.
