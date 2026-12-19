-- ReplicatedStorage.MW.Depths (ModuleScript)
-- Mall World · Chapter I "After Closing": the elevator, the floor between floors, the escalator, the exit, the call.
-- Words are Astra's (2 Dec 2026) and final, except lines marked [ph], which are Claude's placeholders for her.
-- Numbers are Claude's and match the web build (mall-world/review-engine/dream-depths.js).
local D = {}

-- When the street door exists. The web build shows it once the ground outside is held; that system is not in
-- Roblox yet, so here it appears in limbo once the radio has made contact. NOT VERIFIED against the main script's
-- attribute names: check `phaseAttr` / `stepAttr` in Studio before trusting it.
D.phaseAttr, D.limbo = "Phase", "limbo"
D.stepAttr, D.notYet = "Step", "contact"       -- the door stays hidden while Step is this value

D.still = 4.5        -- seconds standing still in the cabin before it moves
D.silence = 2        -- seconds standing still before everything goes quiet
D.fall = 6.5         -- seconds the descent takes
D.loop = 2.3         -- seconds a "floor" takes before the doors open where you started
D.ride = 11          -- seconds on the escalator
D.ringAfter = 3      -- the payphone rings after this many returns through the exit

D.copy = {
	call = "Call the elevator", press = "Press a floor", phone = "Pick up the phone", answer = "Answer the phone",
	ride = "Ride the escalator", exit = "Push through the exit",
	loop = { "I don't think we went anywhere.", "The number changed. The carpet didn't.", "Maybe it isn't waiting for a number." },
	still = "It was waiting for me to stop asking.",
	arrive = "Everything is the color of old honey. The stores are closed, but nothing has been put away. It smells like elementary school.",
	riding = "I've been going up for longer than the building is tall.",
	top = "Oh. An exit.",
	out = { "I'm inside again.", "Maybe this is what outside looks like now.", "The door works. The world doesn't." },
	breath = { "Someone takes a breath on the other end. I wait for my name.", "There isn't a cord." },
	voice = "“You can stop looking for the way out now.”",
	entry = "I thought I was trying to leave. I think I was being brought somewhere.",
	chapter = { "END OF CHAPTER I", "AFTER CLOSING" },
	go = "Continue", stay = "Not yet",
	card = { "THE THINGS WE KEEP", "I remember this place.", "I don't remember being here.", "There is a difference." },
	signs = { "CASSETTES", "PHOTO · 1 HR", "SOFT WARES", "PRETZEL TIME?", "SHOES SHOES", "THE GLOBE ROOM" },
	zone = { cab = "ELEVATOR", lower = "LOWER LEVEL · NOT LISTED", top = "EXIT" },
}

return D
