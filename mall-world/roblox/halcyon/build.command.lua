-- Run once in Studio's command bar (Edit mode) to rebuild Workspace.MallWorld_Halcyon.
-- It refuses to run if the folder exists or the lot is not empty. Lot: east end of Koala Way, x 257..299, z -123..-33.
local CS = game:GetService("CollectionService")
local CH = game:GetService("ChangeHistoryService")
if workspace:FindFirstChild("MallWorld_Halcyon") then return warn("MallWorld_Halcyon already exists, not rebuilding") end
local CX = 278
for _, p in ipairs(workspace:GetPartBoundsInBox(CFrame.new(CX, 30, -78), Vector3.new(43, 80, 90))) do
	if p ~= workspace:FindFirstChild("Baseplate") then return warn("Lot not empty: " .. p:GetFullName()) end
end

local rec = CH:TryBeginRecording("Add HALCYON-9 annex")
local root = Instance.new("Folder"); root.Name = "MallWorld_Halcyon"
local hex = Color3.fromHex
local MINT, TUBE, YEL = hex("#9fffe0"), hex("#2fffb4"), hex("#fff0a0")
local MICH = Font.new("rbxasset://fonts/families/Michroma.json")
local GOTH = Font.new("rbxasset://fonts/families/GothamSSm.json", Enum.FontWeight.Bold)
local V = Vector3.new
local WALL, DARK = hex("#231d2b"), hex("#2a2530")

local function part(name, size, pos, color, mat, parent)
	local p = Instance.new("Part")
	p.Name, p.Size, p.Position, p.Color, p.Material = name, size, pos, color, mat or Enum.Material.SmoothPlastic
	p.Anchored = true; p.TopSurface = Enum.SurfaceType.Smooth; p.BottomSurface = Enum.SurfaceType.Smooth
	p.Parent = parent or root
	return p
end
local function label(p, face, text, color, font, pps)
	local g = Instance.new("SurfaceGui"); g.Name = "Gui"; g.Face = face; g.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud; g.PixelsPerStud = pps or 30; g.LightInfluence = 0; g.Parent = p
	local t = Instance.new("TextLabel"); t.Name = "Text"; t.Size = UDim2.fromScale(1, 1); t.BackgroundTransparency = 1; t.TextScaled = true; t.FontFace = font or GOTH; t.TextColor3 = color; t.Text = text; t.Parent = g
	local pad = Instance.new("UIPadding"); pad.PaddingLeft = UDim.new(.04, 0); pad.PaddingRight = UDim.new(.04, 0); pad.PaddingTop = UDim.new(.08, 0); pad.PaddingBottom = UDim.new(.08, 0); pad.Parent = t
	return t
end
local function zone(inst, on) inst:SetAttribute("Zone", "halcyon"); if on then inst:SetAttribute("On", on) end end

-- shell
local fc = part("Forecourt", V(42, 1, 12), V(CX, .5, -39), hex("#ffffff"), Enum.Material.CeramicTiles); fc.MaterialVariant = "MW_MallTile"
local fl = part("Floor", V(42, 1, 78), V(CX, .5, -84), hex("#1c1a24")); fl.Reflectance = .12
part("Roof", V(42, 1, 78), V(CX, 25.5, -84), DARK, Enum.Material.Concrete)
part("FacadeL", V(14, 24, 1), V(CX - 14, 13, -45.5), DARK, Enum.Material.Concrete)
part("FacadeR", V(14, 24, 1), V(CX + 14, 13, -45.5), DARK, Enum.Material.Concrete)
part("FacadeTop", V(14, 10, 1), V(CX, 20, -45.5), DARK, Enum.Material.Concrete)
part("WallW", V(1, 24, 78), V(CX - 20.5, 13, -84), WALL)
part("WallE", V(1, 24, 78), V(CX + 20.5, 13, -84), WALL)
part("WallN", V(42, 24, 1), V(CX, 13, -122.5), WALL)

-- storefront
local sign = part("Sign", V(34, 5, .4), V(CX, 21.5, -44.8), WALL); label(sign, Enum.NormalId.Back, "H A L C Y O N - 9", MINT, MICH)
local sub = part("SignSub", V(24, 1.8, .4), V(CX, 17.2, -44.8), WALL); label(sub, Enum.NormalId.Back, "WE OPTIMIZE YOU™", hex("#ffffff"))
for _, dx in ipairs({ -7.6, 7.6 }) do
	local t = part("EntranceTube", V(.8, 14, .8), V(CX + dx, 8, -44.7), TUBE, Enum.Material.Neon); CS:AddTag(t, "GridNeon"); zone(t)
end
local sh = part("Shutter", V(14, 14, .6), V(CX, 8, -45.5), hex("#8f8a96"), Enum.Material.DiamondPlate)
label(sh, Enum.NormalId.Back, "CLOSED", WALL, MICH, 20)
part("Pylon", V(1.6, 26, 1.6), V(CX + 19, 39, -46), TUBE, Enum.Material.Neon)   -- SEER keeps its own power; visible down the street

-- tone pads on the facade (self-lit: resonance is not on the grid). Matte so the numbers stay readable; they glow when struck.
local dxs, cols = { -17.5, -11.5, 11.5, 17.5 }, { hex("#ff8fd0"), hex("#8fb4ff"), hex("#8ff0c0"), hex("#ffe27a") }
for i = 1, 4 do
	local p = part("Pad" .. i, V(5, 5, .6), V(CX + dxs[i], 6, -44.7), cols[i])
	p:SetAttribute("Harmonic", i); p:SetAttribute("Matte", true)
	label(p, Enum.NormalId.Back, tostring(110 * i), WALL, MICH, 20)
	local cd = Instance.new("ClickDetector"); cd.MaxActivationDistance = 40; cd.Parent = p
	local l = Instance.new("PointLight"); l.Color = cols[i]; l.Range = 12; l.Brightness = 1; l.Parent = p
end

-- showroom
part("TilePink", V(14, .2, 14), V(CX - 11, 1.1, -80), hex("#ff4fae"), Enum.Material.Neon)
part("TileBlue", V(14, .2, 14), V(CX + 11, 1.1, -80), hex("#3f8cff"), Enum.Material.Neon)
local screen = part("Screen", V(34, 9, .4), V(CX, 18.5, -121.8), hex("#08080e")); label(screen, Enum.NormalId.Back, "SEER", hex("#ff5a78"), MICH, 24)
local eye = part("Eye", V(3.2, 3.2, 3.2), V(CX, 11.5, -121), hex("#ff5a78"), Enum.Material.Neon); eye.Shape = Enum.PartType.Ball
local el = Instance.new("PointLight"); el.Name = "Light"; el.Color = hex("#ff5a78"); el.Range = 36; el.Brightness = 1.2; el.Parent = eye

local f = Instance.new("Model"); f.Name = "Founder"; f.Parent = root
local M = hex("#c8c8d2")
part("Pedestal", V(10, 3, 10), V(CX, 2.5, -104), M, Enum.Material.Marble, f)
part("Body", V(4, 9, 3), V(CX, 8.5, -104), M, Enum.Material.Marble, f)
part("Arms", V(13, 1.2, 1.2), V(CX, 11.6, -104), M, Enum.Material.Marble, f)   -- T-pose
local head = part("Head", V(3.4, 3.4, 3.4), V(CX, 14.7, -104), M, Enum.Material.Marble, f); head.Shape = Enum.PartType.Ball
local plq = part("Plaque", V(9, 2.2, .3), V(CX, 2.6, -98.8), WALL, nil, f); label(plq, Enum.NormalId.Back, "THE FOUNDER", YEL)

local s1 = part("SloganW", V(.4, 4, 34), V(CX - 19.7, 13, -84), WALL); label(s1, Enum.NormalId.Right, "YOUR NEXT STEP, DELIVERED BEFORE YOU TAKE IT.", MINT)
local s2 = part("SloganE", V(.4, 4, 34), V(CX + 19.7, 13, -84), WALL); label(s2, Enum.NormalId.Left, "WE ALREADY KNOW. THANK YOU FOR SHARING.", MINT)
for _, dx in ipairs({ -19.6, 19.6 }) do
	local t = part("WallTube", V(.4, .4, 74), V(CX + dx, 20, -84), TUBE, Enum.Material.Neon); CS:AddTag(t, "GridNeon"); zone(t)
end
for _, o in ipairs({ { -11, -65 }, { 11, -65 }, { -11, -100 }, { 11, -100 } }) do
	local lamp = part("Lamp", V(4, .4, 4), V(CX + o[1], 24.8, o[2]), hex("#eafff8"), Enum.Material.Neon); CS:AddTag(lamp, "GridNeon"); zone(lamp)
	local l = Instance.new("PointLight"); l.Name = "Light"; l.Color = hex("#eafff8"); l.Range = 44; l.Brightness = .6; l.Shadows = false; l.Parent = lamp
	CS:AddTag(l, "GridLight"); zone(l, .6)
end

root.Parent = workspace
if rec then CH:FinishRecording(rec, Enum.FinishRecordingOperation.Commit) end
print("built " .. #root:GetDescendants() .. " instances")
