-- ReplicatedStorage.MW.Halcyon (ModuleScript)
-- Mall World · HALCYON-9 annex: the words and numbers for this slice, in one place.
-- Words are placeholders [ph] for Astra to replace. Numbers are Claude's.
-- SEER is real: D. W. Hagelbarger's SEquence Extrapolating Robot (Bell Labs, 1950s), a relay machine that played
-- penny-matching against people. The predictor in ServerScriptService.MallWorld_Halcyon follows Claude Shannon's
-- mind-reading machine from the same lab: it only beats you if you repeat yourself.
local H = {}

H.requirePowered = false      -- true: the annex only wakes once the condo is powered ("good. now the block.")
H.sequence = { 1, 3, 2, 4 }   -- harmonics of Tuning.fundamental, in the order the shutter wants them
H.seer = { window = 3, reveal = 2.5, target = 5 }   -- seconds to choose, seconds to read the result, first to this many

H.copy = {                    -- all [ph]
	closed = "CLOSED",
	noPower = "NO POWER",
	wrong = "OUT OF TUNE",
	open = "RESONANCE MATCHED",
	sayOpen = "The shutter knows those tones. Inside, something has been expecting you.",
	idle = "SEER\nAWAITING SUBJECT",
	sealed = "PREDICTION SEALED\nPINK OR BLUE · %d",
	absent = "NO INPUT\nSEER CAN WAIT",
	hit = "SEER SAID %s · YOU CHOSE %s\nPREDICTED",
	miss = "SEER SAID %s · YOU CHOSE %s\nERROR",
	score = "ERRORS %d/%d · PREDICTED %d/%d",
	lost = "YOU WERE PREDICTABLE\nTHANK YOU FOR YOUR DATA",
	offline = "SEER OFFLINE\nYOU WERE NOT PREDICTABLE",
	sayOffline = "The eye goes dark. The lights come up by themselves. Nobody told them to.",
	mission = { "seer offline", "HALCYON-9 · IT GUESSED WRONG FIVE TIMES" },
	plaque = "THE FOUNDER\nHe disrupted your sleep for your own good.",
}

return H
