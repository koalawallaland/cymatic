-- ServerScriptService.MallWorld_Depths (Script)
-- Mall World · Chapter I: the elevator that loops, the floor between floors, the escalator, the exit, the call.
-- Self-contained. Reads the world's attributes and MW.Depths; never writes the main script's state.
-- Progress is per player and lives only for the session (the main game does not save yet either).
local RS = game:GetService("ReplicatedStorage")
local Players = game:GetService("Players")
local TS = game:GetService("TweenService")
local Debris = game:GetService("Debris")
local Run = game:GetService("RunService")

local MW = RS:WaitForChild("MW")
local D = require(MW:WaitForChild("Depths"))
local toClient = MW:WaitForChild("ToClient")          -- the main client already shows "say" captions
local remote = MW:WaitForChild("DepthsRemote")        -- this system's own channel: look, title card, ending
local root = workspace:WaitForChild("MallWorld_Depths")
local C = D.copy

local door, cab, lower, top = root.StreetDoor, root.Cabin, root.Lower, root.Top
local PING = "rbxasset://sounds/electronicpingshort.wav"
local state = {}   -- [player] = { loops, exits, arrived, ended, where, stillT, chose, falling, riding }

local function S(p)
	local s = state[p]
	if not s then s = { loops = 0, exits = 0, arrived = false, ended = false, where = "", stillT = 0 }; state[p] = s end
	return s
end
Players.PlayerRemoving:Connect(function(p) state[p] = nil end)

local function say(p, text, secs) toClient:FireClient(p, "say", text, secs or 6) end
local function ping(at, speed, vol)
	local s = Instance.new("Sound"); s.SoundId = PING; s.PlaybackSpeed = speed; s.Volume = vol or .5; s.RollOffMaxDistance = 90; s.Parent = at
	s:Play(); Debris:AddItem(s, 3)
end
local function ding(at) ping(at, 1.5, .4); task.delay(.3, function() ping(at, 1.1, .4) end) end
local function place(p, spot, where)
	local ch = p.Character; if not ch then return end
	pcall(function() p:RequestStreamAroundAsync(spot.Position) end)   -- the rooms are far away; make sure they exist for this player first
	ch:PivotTo(spot.CFrame + Vector3.new(0, 3, 0))
	local hrp = ch:FindFirstChild("HumanoidRootPart"); if hrp then hrp.AssemblyLinearVelocity = Vector3.zero end
	local s = S(p); s.where = where; s.stillT = 0
	remote:FireClient(p, "where", where)
end
local forced = false   -- Studio play-tests only: lets a test open the street door without touching the main script's state
local function awake()
	if forced then return true end
	local phase, step = workspace:GetAttribute(D.phaseAttr), workspace:GetAttribute(D.stepAttr)
	return phase == D.limbo and step ~= D.notYet
end
local function showDoor()
	local on = awake()
	for _, part in ipairs(door:GetDescendants()) do
		if part:IsA("BasePart") then part.Transparency = on and (part:GetAttribute("T0") or 0) or 1; part.CanCollide = on and part:GetAttribute("Solid") == true end
		if part:IsA("ProximityPrompt") or part:IsA("PointLight") or part:IsA("SurfaceGui") then part.Enabled = on end
	end
end
workspace:GetAttributeChangedSignal(D.phaseAttr):Connect(showDoor)
workspace:GetAttributeChangedSignal(D.stepAttr):Connect(showDoor)
showDoor()

-- every prompt's handler is kept by name, so a Studio play-test can call one without pressing the key
local H = {}
local function on(name, prompt, fn) H[name] = fn; prompt.Triggered:Connect(fn) end

-- ---- the elevator ----
on("call", door.Panel.Prompt, function(p)
	if not awake() then return end
	local s = S(p); s.chose = false; s.falling = nil
	ding(door.Panel); place(p, cab.Spot, "cab")
end)
on("press", cab.Buttons.Prompt, function(p)
	local s = S(p); if s.where ~= "cab" or s.chose or s.falling then return end
	s.chose = true; s.loops = s.loops + 1; s.stillT = 0
	remote:FireClient(p, "floor", ({ "3", "2", "1" })[math.min(3, s.loops)])
	task.delay(D.loop, function()
		if state[p] ~= s or s.where ~= "cab" then return end
		s.chose = false; ding(door.Panel)
		say(p, C.loop[math.min(#C.loop, s.loops)])
		place(p, door.Spot, "")
	end)
end)
on("lift", lower.Lift.Prompt, function(p) if S(p).where == "lower" then ding(lower.Lift); place(p, door.Spot, "") end end)

-- standing still in the cabin: first the silence, then it goes down
Run.Heartbeat:Connect(function(dt)
	for p, s in pairs(state) do
		if s.where == "cab" and not s.chose and not s.riding then
			local hrp = p.Character and p.Character:FindFirstChild("HumanoidRootPart")
			if hrp and not s.falling then
				local v = hrp.AssemblyLinearVelocity
				local before = s.stillT
				s.stillT = (Vector3.new(v.X, 0, v.Z).Magnitude < 1) and s.stillT + dt or 0
				if before <= D.silence and s.stillT > D.silence then remote:FireClient(p, "silence", true) end
				if before > D.silence and s.stillT == 0 then remote:FireClient(p, "silence", false) end
				if s.stillT > D.still then
					s.falling = 0; say(p, C.still); remote:FireClient(p, "descent", D.fall)
				end
			elseif s.falling then
				s.falling = s.falling + dt
				if s.falling > D.fall then
					s.falling = nil; s.arrived = true
					place(p, lower.Arrive, "lower"); say(p, C.arrive, 9)
				end
			end
		end
	end
end)

-- ---- the floor between floors ----
on("phone", lower.Phone.Prompt, function(p)
	local s = S(p); if s.where ~= "lower" then return end
	if s.exits >= D.ringAfter and not s.ended then
		s.ended = true; remote:FireClient(p, "ring", false)
		ping(lower.Phone, 2, .3); say(p, C.voice, 6)
		task.delay(6.4, function() if state[p] == s then remote:FireClient(p, "ending", false) end end)
	elseif s.ended then
		remote:FireClient(p, "ending", true)
	else
		ping(lower.Phone, .7, .25)
		task.delay(1.5, function() if state[p] == s then say(p, C.breath[1], 5) end end)
		task.delay(7, function() if state[p] == s then say(p, C.breath[2], 5) end end)
	end
end)
on("ride", lower.Escalator.Prompt, function(p)
	local s = S(p); if s.where ~= "lower" or s.riding then return end
	local ch = p.Character; local hrp = ch and ch:FindFirstChild("HumanoidRootPart"); if not hrp then return end
	s.riding = true; hrp.Anchored = true
	local from, to = lower.Escalator.Foot.CFrame + Vector3.new(0, 3, 0), lower.Escalator.Head.CFrame + Vector3.new(0, 3, 0)
	ch:PivotTo(from)
	TS:Create(hrp, TweenInfo.new(D.ride, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), { CFrame = to }):Play()
	task.delay(4.5, function() if state[p] == s and s.riding then say(p, C.riding) end end)
	task.delay(D.ride, function()
		if state[p] ~= s then return end
		hrp.Anchored = false; s.riding = nil
		place(p, top.Arrive, "top"); say(p, C.top, 5)
	end)
end)

-- ---- the exit that lets you back in ----
on("exit", top.Exit.Prompt, function(p)
	local s = S(p); if s.where ~= "top" then return end
	s.exits = s.exits + 1
	remote:FireClient(p, "cut")                       -- white flash; the music breaks mid-note
	place(p, lower.Return, "lower"); say(p, C.out[math.min(#C.out, s.exits)], 7)
	if s.exits >= D.ringAfter and not s.ended then remote:FireClient(p, "ring", true) end
end)

-- ---- the ending: continuing is a choice ----
remote.OnServerEvent:Connect(function(p, what)
	local s = S(p)
	if what == "continue" and s.ended then place(p, door.Spot, "") end
	if what == "debug_awake" and Run:IsStudio() then forced = true; showDoor() end
	if Run:IsStudio() and type(what) == "string" and what:sub(1, 6) == "debug:" and H[what:sub(7)] then H[what:sub(7)](p) end
end)
