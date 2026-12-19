-- ServerScriptService.MallWorld_Halcyon (Script)
-- Mall World · HALCYON-9 annex: the resonance shutter and SEER.
-- Self-contained. Reads MW.Tuning and the world's attributes; never writes the main script's state.
-- Words and numbers live in MW.Halcyon.
local RS = game:GetService("ReplicatedStorage")
local CS = game:GetService("CollectionService")
local TS = game:GetService("TweenService")
local Players = game:GetService("Players")
local Debris = game:GetService("Debris")
local Run = game:GetService("RunService")

local MW = RS:WaitForChild("MW")
local T, H = require(MW:WaitForChild("Tuning")), require(MW:WaitForChild("Halcyon"))
local toClient = MW:WaitForChild("ToClient")
local root = workspace:WaitForChild("MallWorld_Halcyon")
local C = H.copy

local shutter, screen, eye, floor = root.Shutter, root.Screen, root.Eye, root.Floor
local doorText, seerText = shutter.Gui.Text, screen.Gui.Text
local tiles = { PINK = root.TilePink, BLUE = root.TileBlue }
local PING = "rbxasset://sounds/electronicpingshort.wav"
local WHITE = Color3.new(1, 1, 1)

local function ping(at, speed, vol)
	local s = Instance.new("Sound")
	s.SoundId = PING; s.PlaybackSpeed = speed; s.Volume = vol or .7; s.RollOffMaxDistance = 120; s.Parent = at
	s:Play(); Debris:AddItem(s, 3)
end
local function flash(part)
	local c = part:GetAttribute("C0") or part.Color
	part:SetAttribute("C0", c); part.Color = WHITE; part.Material = Enum.Material.Neon
	TS:Create(part, TweenInfo.new(.45), { Color = c }):Play()
	if part:GetAttribute("Matte") then task.delay(.45, function() part.Material = Enum.Material.SmoothPlastic end) end   -- pads stay readable, glow when struck
end

-- Same grid convention as the main script: tagged lights and neon in Zone "halcyon".
local DARK = Color3.fromHex("#2a2233")
local function grid(on)
	for _, l in ipairs(CS:GetTagged("GridLight")) do
		if l:GetAttribute("Zone") == "halcyon" then l.Brightness = on and (l:GetAttribute("On") or 1) or 0 end
	end
	for _, p in ipairs(CS:GetTagged("GridNeon")) do
		if p:GetAttribute("Zone") == "halcyon" then
			if not p:GetAttribute("C0") then p:SetAttribute("C0", p.Color) end
			p.Material = on and Enum.Material.Neon or Enum.Material.SmoothPlastic
			p.Color = on and p:GetAttribute("C0") or p:GetAttribute("C0"):Lerp(DARK, .8)
		end
	end
end

-- ---- The shutter: play the harmonics in the order it asks ----
local hint = {}
for _, n in ipairs(H.sequence) do table.insert(hint, tostring(T.fundamental * n)) end
local progress, opened = 0, false
local function awake() return not H.requirePowered or workspace:GetAttribute("Step") == "powered" end
local function closedText() return awake() and (C.closed .. "\n" .. table.concat(hint, " · ")) or C.noPower end

local function open()
	opened = true; doorText.Text = C.open
	workspace:SetAttribute("HalcyonDoor", true)
	task.wait(.6)
	shutter.CanCollide = false
	TS:Create(shutter, TweenInfo.new(1.6, Enum.EasingStyle.Quad), { CFrame = shutter.CFrame + Vector3.new(0, shutter.Size.Y, 0) }):Play()
	toClient:FireAllClients("say", C.sayOpen, 6)
end

local function press(i)
	local pad = root["Pad" .. i]
	ping(pad, i / 2); flash(pad)                       -- 1:2:3:4, the same ratios as the tones in the static
	if opened or not awake() then return end
	if H.sequence[progress + 1] == i then
		progress += 1
		if progress == #H.sequence then open() end
	else
		progress = H.sequence[1] == i and 1 or 0
		doorText.Text = C.wrong
		task.delay(1, function() if not opened then doorText.Text = closedText() end end)
	end
end

for i = 1, 4 do
	local pad = root["Pad" .. i]
	pad.Gui.Text.Text = tostring(T.fundamental * i)
	pad.ClickDetector.MouseClick:Connect(function() press(i) end)
end
workspace:GetAttributeChangedSignal("Step"):Connect(function() if not opened then doorText.Text = closedText() end end)

-- ---- SEER: it seals a guess, you pick a tile, it shows its guess. Repeat yourself and it has you. ----
local seer = { hits = 0, misses = 0, memory = {}, last = nil, prevWon = false, prevSwitched = false, lastWon = false, online = true }
local function other(n) return n == "PINK" and "BLUE" or "PINK" end
local function over(hrp, part)
	local d = hrp.Position - part.Position
	return math.abs(d.X) <= part.Size.X / 2 and math.abs(d.Z) <= part.Size.Z / 2
end
local function subject()
	for _, plr in ipairs(Players:GetPlayers()) do
		local hrp = plr.Character and plr.Character:FindFirstChild("HumanoidRootPart")
		if hrp and over(hrp, floor) then return hrp end
	end
end
local function standingOn(hrp)
	for name, tile in pairs(tiles) do if over(hrp, tile) then return name end end
end

-- Shannon's situations: did you win the round before, did you then change, did you win again. What did you do next?
local function key() return (seer.prevWon and "W" or "L") .. (seer.prevSwitched and "D" or "S") .. (seer.lastWon and "W" or "L") end
local function predict()
	if seer.last then
		local m = seer.memory[key()]
		if m and m.twice then return m.act == "stay" and seer.last or other(seer.last) end   -- seen twice running: bet on it
	end
	return math.random() < .5 and "PINK" or "BLUE"                                           -- otherwise it has nothing, and flips a coin
end
local function learn(choice, won)
	if seer.last then
		local act = choice == seer.last and "stay" or "switch"
		local k = key()
		local m = seer.memory[k]
		if m and m.act == act then m.twice = true else seer.memory[k] = { act = act, twice = false } end
		seer.prevSwitched = act == "switch"
	end
	seer.prevWon, seer.lastWon, seer.last = seer.lastWon, won, choice
end

local function offline()
	seer.online = false
	seerText.Text = C.offline; seerText.TextColor3 = Color3.fromHex("#9fffe0")
	eye.Material = Enum.Material.SmoothPlastic; eye.Color = DARK; eye.Light.Enabled = false
	grid(true)
	for _, p in ipairs(root.Founder:GetChildren()) do
		if p.Name ~= "Plaque" then TS:Create(p, TweenInfo.new(3), { Color = Color3.fromHex("#ffa0dc") }):Play() end
	end
	workspace:SetAttribute("HalcyonGrid", 1)
	toClient:FireAllClients("say", C.sayOffline, 8)
	toClient:FireAllClients("mission", C.mission[1], C.mission[2])
end

local function round(hrp)
	local S = H.seer
	local guess = predict()
	for n = S.window, 1, -1 do seerText.Text = C.sealed:format(n); ping(screen, 1, .2); task.wait(1) end
	local choice = hrp.Parent and standingOn(hrp)
	if not choice then seerText.Text = C.absent; task.wait(S.reveal); return end
	local won = choice ~= guess
	learn(choice, won)
	if won then seer.misses += 1 else seer.hits += 1 end
	seerText.Text = (won and C.miss or C.hit):format(guess, choice) .. "\n" .. C.score:format(seer.misses, S.target, seer.hits, S.target)
	ping(screen, won and 2 or .5, .6); flash(tiles[guess])
	task.wait(S.reveal)
	if seer.misses >= S.target then offline()
	elseif seer.hits >= S.target then seerText.Text = C.lost; seer.hits, seer.misses = 0, 0; task.wait(S.reveal) end   -- it keeps what it learned
end

-- Studio-only hook, same idea as MW.Debug: lets the loop be play-tested without tapping.
if Run:IsStudio() then
	local dbg = Instance.new("BindableEvent"); dbg.Name = "HalcyonDebug"; dbg.Parent = MW
	dbg.Event:Connect(function(kind, n) if kind == "pad" then press(n) end end)
end

root.Founder.Plaque.Gui.Text.Text = C.plaque
doorText.Text = closedText()
seerText.Text = C.idle
grid(false)

while seer.online do
	local hrp = opened and subject()
	if hrp then round(hrp) else seerText.Text = C.idle; task.wait(1) end
end
