--!strict
-- Squish Climb: a 20-stage squishy tower obby. Original shapes and colours only.
-- Contract (SPEC.md section 5): SquishPlatform (Squish, Sound), Bouncy (Power), Checkpoint (Stage),
-- ObbyCoin (Value), ObbyFinish. Returns function(parent: Folder, origin: CFrame): Model.
-- origin = ground point at the base of the tower; the tower rises along +Y and spirals round a pillar.

local CollectionService = game:GetService("CollectionService")

local RADIUS = 20 -- spiral ring radius around the central pillar (chord > 8-stud block diagonal)
local STEP_DEG = 40 -- angle between neighbouring steps (9 steps per turn)
local STAGE_RISE = 6 -- height gained per stage, checkpoint to checkpoint
local STEP_RISE = 1.2 -- height gained per platform step inside a stage
local FINISH_STAGE = 20
local FINISH_STEP = FINISH_STAGE * 5 -- each stage uses 5 step slots: 4 platforms + checkpoint

local PINK = Color3.fromRGB(255, 143, 196)
local PINK_LT = Color3.fromRGB(255, 196, 223)
local LILAC = Color3.fromRGB(201, 140, 245)
local CREAM = Color3.fromRGB(255, 246, 236)
local BUTTER = Color3.fromRGB(255, 224, 138)
local MINT = Color3.fromRGB(185, 245, 216)
local SKY = Color3.fromRGB(159, 227, 255)
local GOLD = Color3.fromRGB(255, 204, 64)
local WHITE = Color3.fromRGB(255, 255, 255)

local RZ = CFrame.Angles(0, 0, math.pi / 2) -- turns a Cylinder's length from X to Y
local RY = CFrame.Angles(0, math.pi / 2, 0) -- turns a Cylinder's length from X to Z

local KINDS = { "jelly", "cloud", "butter", "dumpling", "keycap" }
local SOUND_OF: { [string]: string } = { jelly = "jelly", cloud = "cloud", butter = "butter", dumpling = "dough", keycap = "key" }
local SQUISH = { 0.1, 0.2, 0.3, 0.4 }
local JELLY = { PINK, SKY, MINT, PINK_LT, LILAC }
local BALLOONS = { PINK, PINK_LT, LILAC, MINT, SKY, BUTTER, GOLD }

local function part(model: Model, name: string, shape: Enum.PartType, size: Vector3, cf: CFrame, color: Color3, material: Enum.Material): Part
	local p = Instance.new("Part")
	p.Name = name
	p.Shape = shape
	p.Size = size
	p.CFrame = cf
	p.Color = color
	p.Material = material
	p.Anchored = true
	p.TopSurface = Enum.SurfaceType.Smooth
	p.BottomSurface = Enum.SurfaceType.Smooth
	p.Parent = model
	return p
end

local function tag(p: BasePart, name: string, attrs: { [string]: any }?)
	CollectionService:AddTag(p, name)
	for key, value in pairs(attrs or {}) do
		p:SetAttribute(key, value)
	end
end

local function weld(a: BasePart, b: BasePart)
	local w = Instance.new("WeldConstraint")
	w.Part0 = a
	w.Part1 = b
	w.Parent = a
end

local function label(target: BasePart, text: string, faces: { Enum.NormalId })
	for _, face in ipairs(faces) do
		local gui = Instance.new("SurfaceGui")
		gui.Face = face
		gui.Parent = target
		local tl = Instance.new("TextLabel")
		tl.Size = UDim2.fromScale(1, 1)
		tl.BackgroundTransparency = 1
		tl.Text = text
		tl.Font = Enum.Font.FredokaOne
		tl.TextScaled = true
		tl.TextColor3 = WHITE
		tl.Parent = gui
	end
end

-- Position of step i on the spiral ring (x, z relative to origin).
local function xz(i: number): (number, number)
	local a = math.rad(i * STEP_DEG)
	return RADIUS * math.cos(a), RADIUS * math.sin(a)
end

return function(parent: Folder, origin: CFrame): Model
	local model = Instance.new("Model")
	model.Name = "SquishClimb"

	local function at(x: number, y: number, z: number): CFrame
		return origin * CFrame.new(x, y, z)
	end

	-- Squishy platform for step i, top surface at height `top`. The tagged part is the main piece.
	local function platform(i: number, top: number, kind: string, squish: number)
		local cx, cz = xz(i)
		local main: Part
		if kind == "jelly" then
			main = part(model, "JellyCube", Enum.PartType.Block, Vector3.new(8, 3, 8), at(cx, top - 1.5, cz), JELLY[(i % #JELLY) + 1], Enum.Material.Glass)
			main.Transparency = 0.25
		elseif kind == "cloud" then
			main = part(model, "CloudMain", Enum.PartType.Ball, Vector3.new(8, 8, 8), at(cx, top - 4, cz), CREAM, Enum.Material.SmoothPlastic)
			local puffA = part(model, "CloudPuffA", Enum.PartType.Ball, Vector3.new(5.5, 5.5, 5.5), at(cx - 2.4, top - 2.8, cz + 1.2), CREAM, Enum.Material.SmoothPlastic)
			local puffB = part(model, "CloudPuffB", Enum.PartType.Ball, Vector3.new(5.5, 5.5, 5.5), at(cx + 2.4, top - 2.8, cz - 1.2), CREAM, Enum.Material.SmoothPlastic)
			weld(main, puffA)
			weld(main, puffB)
		elseif kind == "butter" then
			main = part(model, "ButterSlab", Enum.PartType.Block, Vector3.new(8, 1.4, 8), at(cx, top - 0.7, cz), BUTTER, Enum.Material.SmoothPlastic)
			local rim = part(model, "ButterRim", Enum.PartType.Cylinder, Vector3.new(8, 1.4, 1.4), at(cx + 3.8, top - 0.7, cz) * RY, BUTTER, Enum.Material.SmoothPlastic)
			weld(main, rim)
		elseif kind == "dumpling" then
			main = part(model, "DumplingStone", Enum.PartType.Ball, Vector3.new(7, 3, 7), at(cx, top - 1.5, cz), WHITE, Enum.Material.SmoothPlastic)
			for _, dx in ipairs({ -1.8, 1.8 }) do
				local blush = part(model, "Blush", Enum.PartType.Ball, Vector3.new(1.4, 1.4, 1.4), at(cx + dx, top - 1.4, cz + 3), PINK, Enum.Material.SmoothPlastic)
				blush.CanCollide = false
				blush.Transparency = 0.2
				weld(main, blush)
			end
		else
			-- keycap stair: lilac block with a lighter inset on top (inset is decoration only)
			main = part(model, "KeycapStair", Enum.PartType.Block, Vector3.new(8, 2, 8), at(cx, top - 1, cz), LILAC, Enum.Material.SmoothPlastic)
			local inset = part(model, "KeycapTop", Enum.PartType.Block, Vector3.new(6, 0.3, 6), at(cx, top + 0.15, cz), PINK_LT, Enum.Material.SmoothPlastic)
			inset.CanCollide = false
			weld(main, inset)
		end
		tag(main, "SquishPlatform", { Squish = squish, Sound = SOUND_OF[kind] })
	end

	-- Trampoline (not a squish platform): pink body with a Neon rim underneath.
	local function trampoline(i: number, top: number)
		local cx, cz = xz(i)
		local rim = part(model, "BounceRim", Enum.PartType.Cylinder, Vector3.new(0.4, 8.6, 8.6), at(cx, top - 1, cz) * RZ, PINK, Enum.Material.Neon)
		rim.CanCollide = false
		local pad = part(model, "Trampoline", Enum.PartType.Cylinder, Vector3.new(1.2, 8, 8), at(cx, top - 0.6, cz) * RZ, PINK_LT, Enum.Material.SmoothPlastic)
		tag(pad, "Bouncy", { Power = 70 })
	end

	-- Gold coin floating 2 studs above the platform top, upright (disc faces along X).
	local function coin(i: number, top: number)
		local cx, cz = xz(i)
		local c = part(model, "ObbyCoin", Enum.PartType.Cylinder, Vector3.new(0.4, 2, 2), at(cx, top + 3, cz), GOLD, Enum.Material.Neon)
		c.CanCollide = false
		tag(c, "ObbyCoin", { Value = 1 })
	end

	-- Checkpoint pad at the end of a stage.
	local function checkpoint(stage: number, top: number)
		local cx, cz = xz(stage * 5)
		local pad = part(model, "Checkpoint" .. stage, Enum.PartType.Block, Vector3.new(8, 1, 8), at(cx, top - 0.5, cz), MINT, Enum.Material.Neon)
		tag(pad, "Checkpoint", { Stage = stage })
	end

	-- Stage 0: start pad at the base, with a sign on a post.
	local sx, sz = xz(0)
	part(model, "StartPad", Enum.PartType.Block, Vector3.new(12, 1, 12), at(sx, 0.5, sz), LILAC, Enum.Material.SmoothPlastic)
	part(model, "SignPost", Enum.PartType.Block, Vector3.new(1, 8, 1), at(sx, 4, -5), CREAM, Enum.Material.SmoothPlastic)
	local board = part(model, "SignBoard", Enum.PartType.Block, Vector3.new(10, 3.5, 0.5), at(sx, 8.5, -5), PINK_LT, Enum.Material.SmoothPlastic)
	label(board, "SQUISH CLIMB", { Enum.NormalId.Front, Enum.NormalId.Back })

	-- Central pastel pillar, 60 studs tall, standing on the origin.
	part(model, "CentralPillar", Enum.PartType.Cylinder, Vector3.new(60, 6, 6), at(0, 30, 0) * RZ, PINK_LT, Enum.Material.SmoothPlastic)

	-- Stages 1-20: four platform steps and a checkpoint (stage 20 ends on the finish pad).
	for stage = 1, FINISH_STAGE do
		local baseTop = 1 + STAGE_RISE * (stage - 1)
		for k = 1, 4 do
			local i = (stage - 1) * 5 + k
			local top = baseTop + STEP_RISE * k
			if stage % 4 == 0 and k == 2 then
				trampoline(i, top)
			else
				platform(i, top, KINDS[((i - 1) % #KINDS) + 1], SQUISH[((i - 1) % #SQUISH) + 1])
			end
			if k <= 3 then
				coin(i, top)
			end
		end
		if stage < FINISH_STAGE then
			checkpoint(stage, 1 + STAGE_RISE * stage)
		end
	end

	-- Finish: pastel reward room with an arch at each end and a balloon cluster.
	local fx, fz = xz(FINISH_STEP)
	local ft = 1 + STAGE_RISE * FINISH_STAGE
	local finish = part(model, "FinishPad", Enum.PartType.Block, Vector3.new(12, 1, 12), at(fx, ft - 0.5, fz), LILAC, Enum.Material.SmoothPlastic)
	tag(finish, "ObbyFinish")
	for _, px in ipairs({ -5.5, 5.5 }) do
		for _, pz in ipairs({ -5.5, 5.5 }) do
			part(model, "RoomPillar", Enum.PartType.Block, Vector3.new(1.5, 10, 1.5), at(fx + px, ft + 5, fz + pz), PINK_LT, Enum.Material.SmoothPlastic)
		end
	end
	part(model, "ArchFront", Enum.PartType.Cylinder, Vector3.new(12.5, 1.5, 1.5), at(fx, ft + 10.5, fz + 5.5), PINK, Enum.Material.SmoothPlastic)
	part(model, "ArchBack", Enum.PartType.Cylinder, Vector3.new(12.5, 1.5, 1.5), at(fx, ft + 10.5, fz - 5.5), PINK, Enum.Material.SmoothPlastic)
	for j = 0, 11 do
		local a = math.rad(j * 30)
		local balloon = part(model, "Balloon" .. j, Enum.PartType.Ball, Vector3.new(2.5, 2.5, 2.5), at(fx + 4 * math.cos(a), ft + 12 + (j % 3) * 2, fz + 4 * math.sin(a)), BALLOONS[(j % #BALLOONS) + 1], Enum.Material.SmoothPlastic)
		balloon.CanCollide = false
	end

	model.Parent = parent
	return model
end
