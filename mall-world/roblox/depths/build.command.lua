-- Run once in Studio's command bar (Edit mode) to build Workspace.MallWorld_Depths and MW.DepthsRemote.
-- It refuses to run if the folder already exists. The rooms sit far from the map (x = 3000); only the street door
-- is on Koala Way, placed beside KT's front door by finding the KOALAWALLALAND sign.
local CH = game:GetService("ChangeHistoryService")
if workspace:FindFirstChild("MallWorld_Depths") then return warn("MWI MallWorld_Depths already exists, not rebuilding") end
local MW = game:GetService("ReplicatedStorage"):FindFirstChild("MW")
if not MW then return warn("MWI ReplicatedStorage.MW not found: this is not the Mall World place") end
local D = require(MW:FindFirstChild("Depths") or error("install MW.Depths first"))

-- find KT's building front from its sign
local sign
for _, t in ipairs(workspace.MallWorld:GetDescendants()) do
	if t:IsA("TextLabel") and t.Text == "KOALAWALLALAND" and t.Parent:IsA("SurfaceGui") then sign = t.Parent; break end
end
if not sign then return warn("MWI KOALAWALLALAND sign not found: cannot place the street door") end
local signPart = sign.Adornee or sign.Parent
local normal = signPart.CFrame:VectorToWorldSpace(Vector3.FromNormalId(sign.Face))
normal = Vector3.new(normal.X, 0, normal.Z).Unit
local right = normal:Cross(Vector3.yAxis)
local SIDE = 16                                   -- studs along the wall from the sign to the elevator door; flip the sign to use the other side
local probe = signPart.Position + normal * 4 + right * SIDE
local hit = workspace:Raycast(probe, Vector3.new(0, -200, 0))
if not hit then return warn("MWI no ground found in front of the building") end
local ground = hit.Position.Y
local wall = signPart.Position + right * SIDE; wall = Vector3.new(wall.X, ground, wall.Z)

local rec = CH:TryBeginRecording("Add Chapter I depths")
local root = Instance.new("Folder"); root.Name = "MallWorld_Depths"
local hex, V = Color3.fromHex, Vector3.new
local SERIF = Font.new("rbxasset://fonts/families/Merriweather.json", Enum.FontWeight.Bold)
local MONO = Font.new("rbxasset://fonts/families/RobotoMono.json", Enum.FontWeight.Bold)
local STEEL, DARK, WOOD, BRASS, CREAM, AMBER = hex("#b9bec6"), hex("#2a2230"), hex("#7a4a2a"), hex("#c9a45a"), hex("#e7d3b3"), hex("#ffb65c")

local function part(name, size, cf, color, mat, parent)
	local p = Instance.new("Part")
	p.Name, p.Size, p.Color, p.Material = name, size, color, mat or Enum.Material.SmoothPlastic
	p.CFrame = typeof(cf) == "Vector3" and CFrame.new(cf) or cf
	p.Anchored = true; p.TopSurface = Enum.SurfaceType.Smooth; p.BottomSurface = Enum.SurfaceType.Smooth
	p.Parent = parent or root
	return p
end
local function spot(name, pos, parent, facing)
	local p = part(name, V(2, 1, 2), facing and CFrame.lookAt(pos, pos + facing) or CFrame.new(pos), DARK, nil, parent)
	p.Transparency = 1; p.CanCollide = false; p:SetAttribute("T0", 1)
	return p
end
local function prompt(p, text, dist)
	local pr = Instance.new("ProximityPrompt"); pr.Name = "Prompt"; pr.ActionText = text; pr.ObjectText = ""; pr.HoldDuration = 0; pr.MaxActivationDistance = dist or 9; pr.RequiresLineOfSight = false; pr.Parent = p
	return pr
end
local function label(p, face, text, color, font, pps)
	local g = Instance.new("SurfaceGui"); g.Name = "Gui"; g.Face = face; g.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud; g.PixelsPerStud = pps or 30; g.LightInfluence = 0; g.Parent = p
	local t = Instance.new("TextLabel"); t.Name = "Text"; t.Size = UDim2.fromScale(1, 1); t.BackgroundTransparency = 1; t.TextScaled = true; t.FontFace = font or SERIF; t.TextColor3 = color; t.Text = text; t.Parent = g
	return t
end
local function light(p, color, range, bright)
	local l = Instance.new("PointLight"); l.Color = color; l.Range = range; l.Brightness = bright; l.Shadows = false; l.Parent = p
	return l
end
local function folder(name) local f = Instance.new("Folder"); f.Name = name; f.Parent = root; return f end

-- ---- the street door, on KT's own building ----
local door = folder("StreetDoor")
local face = CFrame.lookAt(wall + V(0, 5, 0) + normal * .35, wall + V(0, 5, 0) + normal * 5)
local frame = part("Frame", V(7.4, 10.4, .5), face, hex("#3a3340"), nil, door); frame:SetAttribute("Solid", true)
local leaf = part("Leaf", V(6.2, 9.4, .3), face * CFrame.new(0, -.3, -.25), STEEL, Enum.Material.Metal, door); leaf.Reflectance = .25
part("Seam", V(.12, 9.4, .32), face * CFrame.new(0, -.3, -.27), DARK, nil, door)
local lamp = part("Indicator", V(1.8, .8, .2), face * CFrame.new(0, 5.9, -.3), hex("#120a0a"), nil, door)
label(lamp, Enum.NormalId.Front, "▼ 1", hex("#ff7a3a"), MONO, 40); light(lamp, AMBER, 14, 1.2)
local panel = part("Panel", V(.8, 1.2, .3), face * CFrame.new(4.4, -1, -.3), BRASS, Enum.Material.Metal, door); prompt(panel, D.copy.call, 10)
spot("Spot", wall + normal * 6, door, normal)

-- ---- the cabin ----
local L = V(3000, 100, 0)
local K = L + V(0, 0, 400)
local cab = folder("Cabin")
part("Floor", V(12, 1, 12), K + V(0, -.5, 0), DARK, nil, cab)
part("Ceiling", V(12, 1, 12), K + V(0, 10.9, 0), hex("#d8cfc2"), nil, cab)
for _, w in ipairs({ { 0, -6, 12, .5 }, { 0, 6, 12, .5 }, { -6, 0, .5, 12 }, { 6, 0, .5, 12 } }) do
	part("Wall", V(w[3], 10.4, w[4]), K + V(w[1], 5.2, w[2]), hex("#8a6f58"), Enum.Material.Wood, cab)
end
for _, s in ipairs({ -1, 1 }) do part("Rail", V(.25, .25, 11), K + V(s * 5.6, 4, 0), BRASS, Enum.Material.Metal, cab) end
local display = part("Display", V(2, 1, .2), CFrame.lookAt(K + V(0, 9.2, -5.7), K + V(0, 9.2, 0)), hex("#120a0a"), nil, cab)
label(display, Enum.NormalId.Front, "1", hex("#ff7a3a"), MONO, 40)
local buttons = part("Buttons", V(.3, 2.6, 1), K + V(5.7, 5, -2.8), BRASS, Enum.Material.Metal, cab); prompt(buttons, D.copy.press, 7)
local bulb = part("Bulb", V(1, .3, 1), K + V(0, 10.3, 0), hex("#fff0d8"), Enum.Material.Neon, cab); light(bulb, hex("#ffe2b8"), 20, 1.4)
spot("Spot", K + V(0, 0, 1.6), cab, V(0, 0, -1))

-- ---- the floor between floors ----
local lower = folder("Lower")
part("Floor", V(176, 1, 48), L + V(0, -.5, 0), hex("#2f3f52"), Enum.Material.Fabric, lower)
part("Ceiling", V(176, 1, 48), L + V(0, 14.5, 0), hex("#3a2a20"), Enum.Material.Wood, lower)
part("WallN", V(176, 14, 1), L + V(0, 7, -24.5), CREAM, nil, lower); part("WallS", V(176, 14, 1), L + V(0, 7, 24.5), CREAM, nil, lower)
part("WallW", V(1, 14, 48), L + V(-88.5, 7, 0), CREAM, nil, lower); part("WallE", V(1, 14, 48), L + V(88.5, 7, 0), CREAM, nil, lower)
local CONFETTI = { hex("#e0457f"), hex("#3fc7c0"), hex("#f3c56b"), hex("#8a5fd0") }
for i = 0, 89 do                                   -- the carpet's confetti, the same every time
	local x, z = ((i * 53) % 170) - 85, ((i * 89) % 44) - 22
	if math.abs(z) > 7.5 or math.abs(x) > 62 then
		local c = part("Confetti", V(i % 3 == 0 and 2.4 or 1, .05, i % 3 == 0 and .5 or 1), CFrame.new(L + V(x, .03, z)) * CFrame.Angles(0, i, 0), CONFETTI[i % 4 + 1], nil, lower)
		c.CanCollide = false; c.Shape = (i % 3 == 2) and Enum.PartType.Cylinder or Enum.PartType.Block
		if i % 3 == 2 then c.Size = V(.05, 1.2, 1.2); c.CFrame = CFrame.new(L + V(x, .03, z)) * CFrame.Angles(0, 0, math.pi / 2) end
	end
end
local GOODS = { hex("#e0457f"), hex("#3fc7c0"), hex("#f3c56b"), hex("#8a5fd0"), hex("#ff8a5c"), hex("#7fd66f") }
local SIGNS = { hex("#ff5fa2"), hex("#3fe0d0"), hex("#ffd24a"), hex("#b48cff"), hex("#ff8a5c"), hex("#7fd6ff") }
for i, name in ipairs(D.copy.signs) do
	local k = i - 1
	local side = (k % 2 == 1) and 1 or -1
	local x, z = L.X - 56 + math.floor(k / 2) * 44, side * 23.9
	local inward = V(0, 0, -side)
	part("Shop", V(24, 10.4, .3), V(x, L.Y + 5.2, z), hex("#1f1a24"), nil, lower)
	for b = 0, 12 do local bar = part("Grille", V(24, .12, .12), V(x, L.Y + .6 + b * .8, z - side * .7), STEEL, Enum.Material.Metal, lower); bar.CanCollide = false end
	for b = 0, 5 do local bar = part("Grille", V(.12, 10.2, .12), V(x - 10 + b * 4, L.Y + 5.2, z - side * .7), STEEL, Enum.Material.Metal, lower); bar.CanCollide = false end
	for r = 0, 1 do part("Shelf", V(22, .16, 1), V(x, L.Y + 1.5 + r * 3.2, z - side * .4), WOOD, Enum.Material.Wood, lower).CanCollide = false end
	for g = 0, 13 do
		local item = part("Goods", V(.9 + (g % 3) * .3, .8 + (g % 4) * .35, .7), V(x - 10 + (g % 7) * 3.2, L.Y + 2.1 + math.floor(g / 7) * 3.2, z - side * .4), GOODS[(g + i) % 6 + 1], nil, lower)
		item.CanCollide = false
	end
	local s = part("Sign", V(10.4, 2.4, .2), CFrame.lookAt(V(x, L.Y + 12, z - side * .3), V(x, L.Y + 12, z - side * .3) + inward), hex("#1b1620"), nil, lower)
	label(s, Enum.NormalId.Front, name, SIGNS[i], SERIF, 30)
end
part("Court", V(120, .1, 12.4), L + V(0, .05, 0), hex("#3a2a44"), nil, lower).Reflectance = .15
for _, s in ipairs({ -1, 1 }) do
	part("Rail", V(120, .3, .36), L + V(0, 3.8, s * 6.4), WOOD, Enum.Material.Wood, lower)
	part("RailBrass", V(120, .16, .2), L + V(0, 2, s * 6.4), BRASS, Enum.Material.Metal, lower).CanCollide = false
	for i = 0, 10 do part("Post", V(.3, 3.8, .3), L + V(-60 + i * 12, 1.9, s * 6.4), WOOD, Enum.Material.Wood, lower) end
end
local basin = part("Fountain", V(1.4, 9.6, 9.6), CFrame.new(L + V(0, .7, 0)) * CFrame.Angles(0, 0, math.pi / 2), hex("#cfc6b8"), nil, lower); basin.Shape = Enum.PartType.Cylinder
local dry = part("Dry", V(.2, 8.4, 8.4), CFrame.new(L + V(0, 1.42, 0)) * CFrame.Angles(0, 0, math.pi / 2), hex("#1e2a33"), nil, lower); dry.Shape = Enum.PartType.Cylinder; dry.CanCollide = false
for i = 0, 8 do
	local coin = part("Coin", V(.04, .24, .24), CFrame.new(L + V(math.cos(i * 2.4) * (.8 + i * .36), 1.54, math.sin(i * 2.4) * (.8 + i * .36))) * CFrame.Angles(0, 0, math.pi / 2), BRASS, Enum.Material.Metal, lower)
	coin.Shape = Enum.PartType.Cylinder; coin.CanCollide = false
end
for _, dx in ipairs({ -56, 0, 56 }) do
	local globe = part("Lamp", V(2.2, 2.2, 2.2), L + V(dx, 12.6, 0), hex("#fff0d8"), Enum.Material.Neon, lower); globe.Shape = Enum.PartType.Ball; globe.CanCollide = false
	light(globe, AMBER, 60, 2.2)
end
local lift = part("Lift", V(.4, 9.2, 6), L + V(-87.8, 4.6, 0), STEEL, Enum.Material.Metal, lower); lift.Reflectance = .25; prompt(lift, D.copy.call, 10)
local phone = part("Phone", V(2, 7.2, 1.6), L + V(-32, 3.6, -22.6), hex("#3a4a6a"), nil, lower); prompt(phone, D.copy.phone, 8)
part("Handset", V(.5, 1.2, .4), L + V(-32, 4.8, -21.7), DARK, nil, lower).CanCollide = false
spot("Arrive", L + V(-80, 0, 0), lower, V(1, 0, 0)); spot("Return", L + V(-48, 0, 13.6), lower, V(1, 0, 0))
-- the escalator: too steep, going up into the dark
local esc = part("Escalator", V(4, 1, 6), L + V(68, .5, 0), DARK, nil, lower); esc.Transparency = 1; esc.CanCollide = false; prompt(esc, D.copy.ride, 10)
for i = 0, 22 do part("Step", V(2, .3, 5.6), L + V(70 + i * .8, .4 + i * 1.04, 0), hex("#5c5f66"), Enum.Material.Metal, lower) end
for _, s in ipairs({ -1, 1 }) do
	part("EscRail", V(31, 3.6, .2), CFrame.new(L + V(79, 13.5, s * 3)) * CFrame.Angles(0, 0, math.atan(1.3)), hex("#8f949c"), Enum.Material.Metal, lower)
end
part("Shaft", V(18, .1, 6.8), L + V(79.5, 13.95, 0), hex("#050308"), nil, lower).CanCollide = false
local foot = spot("Foot", L + V(70, .7, 0), esc, V(1, 0, 0)); local head = spot("Head", L + V(83, 17, 0), esc, V(1, 0, 0))

-- ---- the exit hall ----
local T0 = L + V(400, 0, 0)
local top = folder("Top")
part("Floor", V(32, 1, 24), T0 + V(0, -.5, 0), hex("#cfc6b8"), nil, top)
part("Ceiling", V(32, 1, 24), T0 + V(0, 12.5, 0), hex("#efe6da"), nil, top)
part("WallN", V(32, 12, 1), T0 + V(0, 6, -12.5), CREAM, nil, top); part("WallS", V(32, 12, 1), T0 + V(0, 6, 12.5), CREAM, nil, top)
part("WallW", V(1, 12, 24), T0 + V(-16.5, 6, 0), CREAM, nil, top); part("WallE", V(1, 12, 24), T0 + V(16.5, 6, 0), CREAM, nil, top)
local exit = part("Exit", V(.3, 10, 12.8), T0 + V(15.8, 5, 0), hex("#ffffff"), Enum.Material.Neon, top); prompt(exit, D.copy.exit, 10); light(exit, hex("#ffffff"), 40, 2.4)
local es = part("ExitSign", V(.2, 1.6, 5), CFrame.lookAt(T0 + V(15.6, 11, 0), T0 + V(0, 11, 0)), hex("#06140a"), nil, top); label(es, Enum.NormalId.Front, "EXIT", hex("#5cff8a"), MONO, 40)
spot("Arrive", T0 + V(-10, 0, 0), top, V(1, 0, 0))

for _, p in ipairs(root:GetDescendants()) do if p:IsA("BasePart") and p:GetAttribute("T0") == nil then p:SetAttribute("T0", p.Transparency) end end
root.Parent = workspace
if not MW:FindFirstChild("DepthsRemote") then local r = Instance.new("RemoteEvent"); r.Name = "DepthsRemote"; r.Parent = MW end
if rec then CH:FinishRecording(rec, Enum.FinishRecordingOperation.Commit) end
print(("MWI MallWorld_Depths built: %d parts. Street door at %s, facing %s. Ground y = %.1f"):format(#root:GetDescendants(), tostring(wall), tostring(normal), ground))
