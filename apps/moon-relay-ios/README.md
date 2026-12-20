# Moon Relay (iOS): the shrine with a real AirPod

A browser can't read an AirPod's motion sensors; Apple only gives them to native apps (Core Motion, `CMHeadphoneMotionManager`). This little app opens the Moon Block Relay page (`mall-world/moon-relay.html?airpod=1`) and feeds it your AirPod:

- while you hold the AirPod, the near block on the altar mirrors it live;
- toss it onto something soft, and when it comes to rest the app reads gravity to tell which side is up;
- that side is the block's side. Throw again for the second block. Apple streams motion from one bud at a time, so a pair is two throws of the same AirPod (the same limit yetone's 博杯 hit).

## Before you start
- AirPods with head tracking: AirPods Pro, AirPods (3rd generation or later) or AirPods Max.
- **Turn off Automatic Ear Detection** (Settings → your AirPods). With it on, the motion stream stops the moment a bud leaves your ear.
- Throw onto a bed, cushion or folded towel, not a hard floor.

## Build it (Xcode on the Mac, about 5 minutes)
1. Xcode → File → New → Project → iOS → App. Name: Moon Relay. Interface: SwiftUI. Language: Swift.
2. Delete the generated `ContentView.swift` and `Moon_RelayApp.swift`; drag in `MoonRelayApp.swift` and `AirPodThrow.swift` from this folder.
3. Target → Info → add **Privacy - Motion Usage Description**: "Moon Relay reads your AirPod's motion to tell which side it landed on."
4. Target → General → Minimum Deployments: iOS 17.0.
5. Plug in your iPhone, pick it as the run destination, set Signing to your Apple ID (a free one works for your own phone), press Run. The first time, allow the developer in Settings → General → VPN & Device Management.

## Use it
1. Put one AirPod on the table, still, with the side you'll call "flat" facing up. Tap **Set flat side** (once; it's remembered).
2. Ask your question on the page, pick up the AirPod (the block lifts and follows it), toss it, let it rest. Block 1 lands.
3. Toss again for block 2. The verdict comes after the second landing.

Not yet tested on a real device: written in the sandbox, which has no Xcode. The page side is tested by calling `MoonRelay.linked / holding / attitude / landed` the way the app does.
