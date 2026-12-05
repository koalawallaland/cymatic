--!strict
-- Slurp House: a cosy mukbang restaurant. Original shapes and colours only.
-- Contract (SPEC.md section 5): MukbangSeat (Table), MukbangPlate (Table, Seat), MukbangTablet (Table)
-- with an Attachment "Prompt", CatPoint, WanderCat (Model with PrimaryPart).
-- Returns function(parent: Folder, origin: CFrame): Model. origin = ground point at the centre of the room.

local CollectionService = game:GetService("CollectionService")

local CREAM = Color3.fromRGB(255, 246, 236)
local PINK = Color3.fromRGB(255, 143, 196)
local PINK_LT = Color3.fromRGB(255, 196, 223)
local LILAC = Color3.fromRGB(201, 140, 245)
local BUTTER = Color3.fromRGB(255, 224, 138)
local WHITE = Color3.fromRGB(255, 255, 255)
local DARK = Color3.fromRGB(44, 34, 56)
local SOUP = Color3.fromRGB(255, 184, 112)
local BOBA = Color3.fromRGB(120, 78, 46)
local CAT = Color3.fromRGB(255, 190, 120)
local CAT_EAR = Color3.fromRGB(255, 150, 180)
local LAMP = Color3.fromRGB(255, 214, 160)

local RZ = CFrame.Angles(0, 0, math.pi / 2) -- turns a Cylinder's length from X to Y
local RY = CFrame.Angles(0, math.pi / 2, 0) -- turns a Cylinder's length from X to Z

-- Table centres (x, z). Tables 1-3 are the back row, 4-6 the front row.
local TABLES: { { number } } = { { -22, -6 }, { 0, -6 }, { 22, -6 }, { -22, 8 }, { 0, 8 }, { 22, 8 } }
local PENDANTS: { { number } } = { { -22, -6 }, { 22, -6 }, { -22, 8 }, { 22, 8 } }
local CAT_POINTS: { { number } } = { { -11, -1 }, { 11, -1 }, { -30, 2 }, { 30, 2 }, { 0, 14 } }

local function part(model: Instance, name: string, shape: Enum.PartType, size: Vector3, cf: CFrame, color: Color3, material: Enum.Material): Part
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

local function label(target: BasePart, text: string, faces: { Enum.NormalId }, color: Color3)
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
		tl.TextColor3 = color
		tl.Parent = gui
	end
end

return function(parent: Folder, origin: CFrame): Model
	local model = Instance.new("Model")
	model.Name = "SlurpHouse"

	local function at(x: number, y: number, z: number): CFrame
		return origin * CFrame.new(x, y, z)
	end

	-- Shell: 70 x 40 footprint, walls 16 high, 14-wide doorway in the front (+Z) wall.
	part(model, "WallBack", Enum.PartType.Block, Vector3.new(70, 16, 1), at(0, 8, -20), CREAM, Enum.Material.SmoothPlastic)
	part(model, "WallLeft", Enum.PartType.Block, Vector3.new(1, 16, 40), at(-35, 8, 0), CREAM, Enum.Material.SmoothPlastic)
	part(model, "WallRight", Enum.PartType.Block, Vector3.new(1, 16, 40), at(35, 8, 0), CREAM, Enum.Material.SmoothPlastic)
	part(model, "WallFrontLeft", Enum.PartType.Block, Vector3.new(28, 16, 1), at(-21, 8, 20), CREAM, Enum.Material.SmoothPlastic)
	part(model, "WallFrontRight", Enum.PartType.Block, Vector3.new(28, 16, 1), at(21, 8, 20), CREAM, Enum.Material.SmoothPlastic)
	part(model, "DoorLintel", Enum.PartType.Block, Vector3.new(14, 2, 1), at(0, 15, 20), CREAM, Enum.Material.SmoothPlastic)
	part(model, "Roof", Enum.PartType.Block, Vector3.new(71, 1, 41), at(0, 16.5, 0), PINK_LT, Enum.Material.SmoothPlastic)

	-- Neon "SLURP HOUSE" sign over the doorway (readable from outside and inside).
	local sign = part(model, "SlurpSign", Enum.PartType.Block, Vector3.new(12, 2, 0.4), at(0, 15, 20.6), PINK, Enum.Material.Neon)
	label(sign, "SLURP HOUSE", { Enum.NormalId.Back, Enum.NormalId.Front }, WHITE)

	-- Checker floor: 10 x 8 tiles of 7 x 5 studs (80 tiles), top surface at y = 0.
	for ix = 0, 9 do
		for iz = 0, 7 do
			local color = if (ix + iz) % 2 == 0 then PINK else PINK_LT
			part(model, "Tile", Enum.PartType.Block, Vector3.new(7, 0.5, 5), at(-31.5 + 7 * ix, -0.25, -17.5 + 5 * iz), color, Enum.Material.SmoothPlastic)
		end
	end

	-- Kitchen pass along the back wall with giant food decorations.
	part(model, "KitchenPass", Enum.PartType.Block, Vector3.new(50, 4, 4), at(0, 2, -16.5), CREAM, Enum.Material.SmoothPlastic)
	-- Giant ramen bowl: white bowl, soup disc, egg.
	part(model, "RamenBowl", Enum.PartType.Cylinder, Vector3.new(4, 8, 8), at(-14, 6, -16.5) * RZ, WHITE, Enum.Material.SmoothPlastic)
	part(model, "RamenSoup", Enum.PartType.Cylinder, Vector3.new(0.4, 7.2, 7.2), at(-14, 7.8, -16.5) * RZ, SOUP, Enum.Material.SmoothPlastic)
	part(model, "RamenEgg", Enum.PartType.Ball, Vector3.new(2.2, 2.2, 2.2), at(-13, 8.6, -16.1), BUTTER, Enum.Material.SmoothPlastic)
	-- Dumpling stack: three base dumplings and one on top.
	part(model, "Dumpling1", Enum.PartType.Ball, Vector3.new(3.2, 3.2, 3.2), at(-1.6, 5.6, -16.5), WHITE, Enum.Material.SmoothPlastic)
	part(model, "Dumpling2", Enum.PartType.Ball, Vector3.new(3.2, 3.2, 3.2), at(1.6, 5.6, -16.5), WHITE, Enum.Material.SmoothPlastic)
	part(model, "Dumpling3", Enum.PartType.Ball, Vector3.new(3.2, 3.2, 3.2), at(0, 7, -16.5), WHITE, Enum.Material.SmoothPlastic)
	-- Giant boba cup: glass cup, pearls, lid, straw.
	part(model, "BobaCup", Enum.PartType.Cylinder, Vector3.new(6, 4, 4), at(14, 7, -16.5) * RZ, BOBA, Enum.Material.Glass).Transparency = 0.4
	part(model, "BobaPearl1", Enum.PartType.Ball, Vector3.new(0.9, 0.9, 0.9), at(13.2, 4.45, -16.5), BOBA, Enum.Material.SmoothPlastic)
	part(model, "BobaPearl2", Enum.PartType.Ball, Vector3.new(0.9, 0.9, 0.9), at(14.6, 4.45, -16), BOBA, Enum.Material.SmoothPlastic)
	part(model, "BobaPearl3", Enum.PartType.Ball, Vector3.new(0.9, 0.9, 0.9), at(14, 4.45, -17.2), BOBA, Enum.Material.SmoothPlastic)
	part(model, "BobaLid", Enum.PartType.Cylinder, Vector3.new(0.5, 4.4, 4.4), at(14, 10.25, -16.5) * RZ, CREAM, Enum.Material.SmoothPlastic)
	part(model, "BobaStraw", Enum.PartType.Cylinder, Vector3.new(5, 0.4, 0.4), at(14.6, 12.5, -16.5) * RZ, PINK, Enum.Material.SmoothPlastic)

	-- Six tables: pedestal, round top, two seats, a plate per seat, and a tablet with a screen.
	for n, spot in ipairs(TABLES) do
		local tx, tz = spot[1], spot[2]
		part(model, "TableBase" .. n, Enum.PartType.Cylinder, Vector3.new(0.3, 3, 3), at(tx, 0.15, tz) * RZ, CREAM, Enum.Material.SmoothPlastic)
		part(model, "TablePedestal" .. n, Enum.PartType.Cylinder, Vector3.new(2.4, 1, 1), at(tx, 1.2, tz) * RZ, CREAM, Enum.Material.SmoothPlastic)
		part(model, "TableTop" .. n, Enum.PartType.Cylinder, Vector3.new(0.4, 4.8, 4.8), at(tx, 2.6, tz) * RZ, PINK_LT, Enum.Material.SmoothPlastic)

		for side = -1, 1, 2 do
			local seatNo = if side < 0 then 1 else 2
			local seatPos = Vector3.new(tx + side * 3.6, 1.2, tz)
			local seat = Instance.new("Seat")
			seat.Name = "MukbangSeat" .. n .. "_" .. seatNo
			seat.Size = Vector3.new(2.2, 0.8, 2.2) -- top surface at 1.6 studs
			seat.CFrame = CFrame.lookAt(seatPos, Vector3.new(tx, 1.2, tz)) -- faces the table
			seat.Color = LILAC
			seat.Material = Enum.Material.SmoothPlastic
			seat.Anchored = true
			seat.TopSurface = Enum.SurfaceType.Smooth
			seat.BottomSurface = Enum.SurfaceType.Smooth
			seat.Parent = model
			tag(seat, "MukbangSeat", { Table = n })
			local back = part(model, "SeatBack" .. n .. "_" .. seatNo, Enum.PartType.Block, Vector3.new(2.2, 1.8, 0.3), seat.CFrame * CFrame.new(0, 0.9, 1.05), LILAC, Enum.Material.SmoothPlastic)
			weld(seat, back)

			local plate = part(model, "MukbangPlate" .. n .. "_" .. seatNo, Enum.PartType.Cylinder, Vector3.new(0.15, 1.8, 1.8), at(tx + side * 1.6, 2.875, tz) * RZ, WHITE, Enum.Material.SmoothPlastic)
			tag(plate, "MukbangPlate", { Table = n, Seat = seatNo })
		end

		-- Tablet in the middle of the table: dark slab, pink screen, and the "Prompt" attachment.
		local tablet = part(model, "MukbangTablet" .. n, Enum.PartType.Block, Vector3.new(1.2, 0.15, 0.8), at(tx, 2.875, tz), DARK, Enum.Material.SmoothPlastic)
		tag(tablet, "MukbangTablet", { Table = n })
		local prompt = Instance.new("Attachment")
		prompt.Name = "Prompt"
		prompt.Position = Vector3.new(0, 0.1, 0)
		prompt.Parent = tablet
		local screen = part(model, "TabletScreen" .. n, Enum.PartType.Block, Vector3.new(1, 0.05, 0.6), at(tx, 2.975, tz), PINK, Enum.Material.Neon)
		weld(tablet, screen)
	end

	-- Pendant lamps: cord, pastel shade, warm glowing bulb with a PointLight.
	for n, spot in ipairs(PENDANTS) do
		local x, z = spot[1], spot[2]
		part(model, "PendantCord" .. n, Enum.PartType.Block, Vector3.new(0.15, 3, 0.15), at(x, 14.5, z), DARK, Enum.Material.SmoothPlastic)
		part(model, "PendantShade" .. n, Enum.PartType.Cylinder, Vector3.new(1.6, 3.2, 3.2), at(x, 12.6, z) * RZ, PINK_LT, Enum.Material.SmoothPlastic)
		local bulb = part(model, "PendantBulb" .. n, Enum.PartType.Ball, Vector3.new(1, 1, 1), at(x, 11.4, z), BUTTER, Enum.Material.Neon)
		local light = Instance.new("PointLight")
		light.Color = LAMP
		light.Range = 16
		light.Brightness = 1.2
		light.Parent = bulb
	end

	-- Cat wander points: invisible, non-colliding, anchored.
	for _, spot in ipairs(CAT_POINTS) do
		local cp = part(model, "CatPoint", Enum.PartType.Block, Vector3.new(1, 1, 1), at(spot[1], 0.5, spot[2]), WHITE, Enum.Material.SmoothPlastic)
		cp.Transparency = 1
		cp.CanCollide = false
		tag(cp, "CatPoint")
	end

	-- The cat: body is the PrimaryPart and stays anchored; the rest are welded to it.
	local cat = Instance.new("Model")
	cat.Name = "WanderCat"
	local catCF = at(CAT_POINTS[1][1], 0.6, CAT_POINTS[1][2])
	local body = part(cat, "CatBody", Enum.PartType.Block, Vector3.new(1.6, 1.2, 2.6), catCF, CAT, Enum.Material.SmoothPlastic)
	local others: { Part } = {
		part(cat, "CatHead", Enum.PartType.Ball, Vector3.new(1.4, 1.4, 1.4), catCF * CFrame.new(0, 0.55, -1.5), CAT, Enum.Material.SmoothPlastic),
		part(cat, "CatEarLeft", Enum.PartType.Block, Vector3.new(0.4, 0.5, 0.2), catCF * CFrame.new(-0.4, 1.4, -1.5), CAT_EAR, Enum.Material.SmoothPlastic),
		part(cat, "CatEarRight", Enum.PartType.Block, Vector3.new(0.4, 0.5, 0.2), catCF * CFrame.new(0.4, 1.4, -1.5), CAT_EAR, Enum.Material.SmoothPlastic),
		part(cat, "CatTail", Enum.PartType.Cylinder, Vector3.new(2, 0.3, 0.3), catCF * CFrame.new(0, 0.3, 2.1) * RY, CAT, Enum.Material.SmoothPlastic),
		part(cat, "CatEyeLeft", Enum.PartType.Ball, Vector3.new(0.22, 0.22, 0.22), catCF * CFrame.new(-0.3, 0.7, -2.15), DARK, Enum.Material.SmoothPlastic),
		part(cat, "CatEyeRight", Enum.PartType.Ball, Vector3.new(0.22, 0.22, 0.22), catCF * CFrame.new(0.3, 0.7, -2.15), DARK, Enum.Material.SmoothPlastic),
	}
	body.CanCollide = false
	for _, p in ipairs(others) do
		p.CanCollide = false
		p.Anchored = false
		weld(body, p)
	end
	cat.PrimaryPart = body
	CollectionService:AddTag(cat, "WanderCat")
	cat.Parent = model

	model.Parent = parent
	return model
end
