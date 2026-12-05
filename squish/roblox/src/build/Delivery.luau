--!strict
-- Plush Delivery: holo pink mini truck, a dark-lilac loop road, six houses with wish bubbles, pine trees.
-- Contract (SPEC.md section 5): House (attribute Index 1-6, PrimaryPart = Step, Attachment Bubble),
-- SquishTruck (Model with VehicleSeat DriveSeat, Chassis, Wheel1-4, Attachment CargoAttach).
-- Returns function(parent: Folder, origin: CFrame): Model. origin = centre of the delivery loop.
-- Ground is y = 0. The road top is y = 0.4 and the truck sits on it.

local CollectionService = game:GetService("CollectionService")

type Props = {
	name: string?,
	shape: Enum.PartType?,
	size: Vector3,
	cf: CFrame,
	color: Color3?,
	material: Enum.Material?,
	transparency: number?,
	collide: boolean?,
	anchored: boolean?,
	massless: boolean?,
	density: number?,
	reflectance: number?,
}

local TAU = math.pi * 2
local PINK = Color3.fromRGB(255, 79, 174) -- truck pink #FF4FAE
local PINK_SOFT = Color3.fromRGB(255, 143, 196)
local LILAC = Color3.fromRGB(201, 140, 245)
local ROAD = Color3.fromRGB(88, 66, 110)
local WHITE = Color3.fromRGB(255, 255, 255)
local RED = Color3.fromRGB(230, 40, 60)
local BULB = Color3.fromRGB(255, 214, 110)
local TYRE = Color3.fromRGB(40, 38, 46)
local GREEN = Color3.fromRGB(46, 125, 79)
local TREE = Color3.fromRGB(38, 96, 72)
local TRUNK = Color3.fromRGB(122, 82, 48)
local HOUSE_COLOURS = {
	Color3.fromRGB(255, 196, 223),
	Color3.fromRGB(185, 245, 216),
	Color3.fromRGB(159, 227, 255),
	Color3.fromRGB(255, 224, 138),
	Color3.fromRGB(227, 204, 250),
	Color3.fromRGB(255, 246, 236),
}
local LIGHTS = { PINK_SOFT, Color3.fromRGB(255, 224, 138), Color3.fromRGB(159, 227, 255) }

local function part(parent: Instance, props: Props): Part
	local p = Instance.new("Part")
	p.Name = props.name or "Part"
	p.Shape = props.shape or Enum.PartType.Block
	p.Size = props.size
	p.CFrame = props.cf
	p.Color = props.color or WHITE
	p.Material = props.material or Enum.Material.SmoothPlastic
	p.Transparency = props.transparency or 0
	p.Reflectance = props.reflectance or 0
	p.CanCollide = props.collide ~= false
	p.Anchored = props.anchored ~= false
	p.Massless = props.massless or false
	if props.density then
		p.CustomPhysicalProperties = PhysicalProperties.new(props.density, 0.3, 0.5)
	end
	p.Parent = parent
	return p
end

local function weld(a: BasePart, b: BasePart)
	local w = Instance.new("WeldConstraint")
	w.Part0 = a
	w.Part1 = b
	w.Parent = b
end

return function(parent: Folder, origin: CFrame): Model
	local model = Instance.new("Model")
	model.Name = "PlushDelivery"

	-- polar placement: angle a around the loop, radius r, height y. Local +X is the tangent, local -Z points outward.
	local function polar(a: number, r: number, y: number): CFrame
		return origin * CFrame.Angles(0, a, 0) * CFrame.new(0, y, -r)
	end
	local function add(props: Props): Part
		return part(model, props)
	end

	-- loop road: 24 straight segments on a radius-70 ring, 14 wide
	for k = 0, 23 do
		add({ name = "Road", size = Vector3.new(19, 0.4, 14), cf = polar((k + 0.5) * TAU / 24, 70, 0.2), color = ROAD })
	end
	-- snowy white ground patches inside the ring
	for i = 1, 8 do
		add({
			name = "SnowPatch",
			shape = Enum.PartType.Cylinder,
			size = Vector3.new(0.2, 14, 14),
			cf = polar(i * TAU / 8 + 0.3, 24 + (i % 3) * 12, 0.1) * CFrame.Angles(0, 0, math.rad(90)),
			color = WHITE,
		})
	end

	-- houses: each faces the ring centre, with its Step 6 studs in front of the door
	local function house(index: number, angle: number)
		local H = polar(angle, 95, 0) * CFrame.Angles(0, math.pi, 0) -- local -Z now points at the ring centre
		local m = Instance.new("Model")
		m.Name = "House" .. index
		local function hp(x: number, y: number, z: number): CFrame
			return H * CFrame.new(x, y, z)
		end
		local function hpart(props: Props): Part
			return part(m, props)
		end

		hpart({ name = "Body", size = Vector3.new(12, 9, 10), cf = hp(0, 4.5, 0), color = HOUSE_COLOURS[index] })
		-- snowy gable roof: two sloped slabs meeting at a ridge 4 studs above the eave
		local pitch = math.atan2(4, 5.5)
		hpart({ name = "RoofFront", size = Vector3.new(12.6, 0.4, 6.9), cf = hp(0, 11, -2.75) * CFrame.Angles(-pitch, 0, 0), color = WHITE })
		hpart({ name = "RoofBack", size = Vector3.new(12.6, 0.4, 6.9), cf = hp(0, 11, 2.75) * CFrame.Angles(pitch, 0, 0), color = WHITE })
		hpart({ name = "Door", size = Vector3.new(2.2, 4, 0.3), cf = hp(0, 2, -5.15), color = LILAC })
		for _, x in ipairs({ -3.5, 3.5 }) do
			hpart({ name = "Window", size = Vector3.new(2, 2, 0.3), cf = hp(x, 5.5, -5.15), color = BULB, material = Enum.Material.Neon })
		end
		-- wreath: a ring of 8 green balls above the door
		for k = 0, 7 do
			local t = k * math.pi / 4
			hpart({ name = "WreathBall", shape = Enum.PartType.Ball, size = Vector3.new(0.7, 0.7, 0.7), cf = hp(math.cos(t), 6 + math.sin(t), -5.3), color = GREEN })
		end
		-- string lights along the front eave
		for k = 0, 8 do
			hpart({
				name = "EaveLight",
				shape = Enum.PartType.Ball,
				size = Vector3.new(0.7, 0.7, 0.7),
				cf = hp(-5 + k * 1.25, 8.6, -5.6),
				color = LIGHTS[k % 3 + 1],
				material = Enum.Material.Neon,
			})
		end

		local step = hpart({ name = "Step", size = Vector3.new(4, 0.2, 4), cf = hp(0, 0.1, -11), transparency = 1, collide = false })
		local bubble = Instance.new("Attachment")
		bubble.Name = "Bubble"
		bubble.Parent = step
		bubble.WorldCFrame = hp(0, 18, -5) -- 14 studs above the door top (y 4)

		m.PrimaryPart = step
		CollectionService:AddTag(m, "House")
		m:SetAttribute("Index", index)
		m.Parent = model
	end
	for k = 0, 5 do
		house(k + 1, k * TAU / 6)
	end

	-- 20 pine trees outside the houses: a trunk, three flattened boughs and a white tip
	local rng = Random.new(7)
	for i = 0, 19 do
		local a = i * TAU / 20 + 0.15 + rng:NextNumber() * 0.1
		local r = 112 + rng:NextNumber() * 22
		local T = polar(a, r, 0)
		add({ name = "Trunk", shape = Enum.PartType.Cylinder, size = Vector3.new(2, 0.9, 0.9), cf = T * CFrame.new(0, 1, 0) * CFrame.Angles(0, 0, math.rad(90)), color = TRUNK })
		for j, width in ipairs({ 5.4, 4.2, 3.0 }) do
			add({ name = "Bough", shape = Enum.PartType.Ball, size = Vector3.new(width, 1.8, width), cf = T * CFrame.new(0, 2.6 + (j - 1) * 1.5, 0), color = TREE })
		end
		add({ name = "Tip", shape = Enum.PartType.Ball, size = Vector3.new(1.4, 1.4, 1.4), cf = T * CFrame.new(0, 6.4, 0), color = WHITE })
	end

	-- SquishTruck: every part is unanchored and welded to the Chassis root. Body parts are massless.
	local truck = Instance.new("Model")
	truck.Name = "SquishTruck"
	local TRG = polar(math.rad(7.5), 70, 0.4) -- truck x runs along the road (nose at +x), z across it
	local function tc(x: number, y: number, z: number): CFrame
		return TRG * CFrame.new(x, y, z)
	end
	local function tv(x: number, y: number, z: number): Vector3
		return TRG:PointToWorldSpace(Vector3.new(x, y, z))
	end
	local chassis = part(truck, {
		name = "Chassis",
		size = Vector3.new(6.6, 0.6, 4.6),
		cf = tc(0, 1.2, 0),
		transparency = 1,
		anchored = false,
		density = 2,
	})
	local function tpart(props: Props): Part
		props.anchored = false
		props.massless = true
		local p = part(truck, props)
		weld(chassis, p)
		return p
	end
	-- a thin pink bar from point a to point b (world positions from tv)
	local function bar(a: Vector3, b: Vector3)
		tpart({
			name = "RollBar",
			size = Vector3.new(0.22, 0.22, (b - a).Magnitude + 0.1),
			cf = CFrame.lookAt((a + b) / 2, b),
			color = PINK,
			reflectance = 0.15,
		})
	end

	-- open tub: floor, side walls, tailgate, red ribbon across the bed
	tpart({ name = "TubFloor", size = Vector3.new(4, 0.3, 4.2), cf = tc(-1.5, 1.65, 0), color = PINK, reflectance = 0.15 })
	tpart({ name = "TubWallLeft", size = Vector3.new(4, 0.8, 0.25), cf = tc(-1.5, 2.2, -2), color = PINK, reflectance = 0.15 })
	tpart({ name = "TubWallRight", size = Vector3.new(4, 0.8, 0.25), cf = tc(-1.5, 2.2, 2), color = PINK, reflectance = 0.15 })
	tpart({ name = "Tailgate", size = Vector3.new(0.3, 0.9, 4.2), cf = tc(-3.5, 2.25, 0), color = PINK, reflectance = 0.15 })
	tpart({ name = "BedRibbon", size = Vector3.new(0.5, 0.2, 4.2), cf = tc(-1.5, 1.9, 0), color = RED })

	-- wedge hood sloping up from the nose (low, +x) to the cab (high, -x)
	tpart({
		name = "Hood",
		shape = Enum.PartType.Wedge,
		size = Vector3.new(2.8, 0.9, 2.5),
		cf = tc(2.25, 1.95, 0) * CFrame.Angles(0, -math.pi / 2, 0),
		color = PINK,
		reflectance = 0.15,
	})

	-- seat: white back and a VehicleSeat (LookVector points along the nose)
	tpart({ name = "SeatBack", size = Vector3.new(0.35, 0.8, 2.2), cf = tc(-0.4, 2.6, 0), color = WHITE })
	local seat = Instance.new("VehicleSeat")
	seat.Name = "DriveSeat"
	seat.Size = Vector3.new(1.2, 0.4, 1.4)
	seat.CFrame = tc(0.5, 2.05, 0) * CFrame.Angles(0, -math.pi / 2, 0)
	seat.Color = WHITE
	seat.Material = Enum.Material.SmoothPlastic
	seat.Anchored = false
	seat.Massless = true
	seat.MaxSpeed = 40
	seat.Torque = 10
	seat.TurnSpeed = 1.5
	seat.HeadsUpDisplay = false
	seat.Parent = truck
	weld(chassis, seat)
	tpart({ name = "SteeringWheel", shape = Enum.PartType.Cylinder, size = Vector3.new(0.12, 1.1, 1.1), cf = tc(0.85, 2.8, 0), color = LILAC })

	-- iconic triangle roll bars on each side (cowl up to a peak above the seat, then down to the tail) and a top bar
	for _, z in ipairs({ -2, 2 }) do
		bar(tv(1, 2.2, z), tv(0.1, 3, z))
		bar(tv(0.1, 3, z), tv(-3.4, 2.2, z))
	end
	bar(tv(0.1, 3, -2), tv(0.1, 3, 2))

	-- light bars: white across the nose, red across the tail
	tpart({ name = "NoseLight", material = Enum.Material.Neon, color = WHITE, size = Vector3.new(0.3, 0.3, 3), cf = tc(3.55, 1.7, 0) })
	tpart({ name = "TailLight", material = Enum.Material.Neon, color = RED, size = Vector3.new(0.3, 0.3, 3.4), cf = tc(-3.7, 2.5, 0) })

	-- big red bow on the tailgate: knot, two flattened loops angled outward, two ribbon tails
	tpart({ name = "BowKnot", shape = Enum.PartType.Ball, size = Vector3.new(0.8, 0.8, 0.8), cf = tc(-3.85, 2.9, 0), color = RED })
	tpart({ name = "BowLoopL", shape = Enum.PartType.Ball, size = Vector3.new(0.35, 1.3, 1.8), cf = tc(-3.9, 2.9, -0.95) * CFrame.Angles(0, math.rad(30), 0), color = RED })
	tpart({ name = "BowLoopR", shape = Enum.PartType.Ball, size = Vector3.new(0.35, 1.3, 1.8), cf = tc(-3.9, 2.9, 0.95) * CFrame.Angles(0, -math.rad(30), 0), color = RED })
	tpart({ name = "BowTailL", size = Vector3.new(0.15, 1.2, 0.35), cf = tc(-3.95, 1.9, -0.3) * CFrame.Angles(0, 0, math.rad(-10)), color = RED })
	tpart({ name = "BowTailR", size = Vector3.new(0.15, 1.2, 0.35), cf = tc(-3.95, 1.9, 0.3) * CFrame.Angles(0, 0, math.rad(10)), color = RED })

	-- four cosmetic wheels (no collision) with pink hub discs on the outside
	for i, spot in ipairs({ { 2.2, -2.3 }, { 2.2, 2.3 }, { -2.2, -2.3 }, { -2.2, 2.3 } }) do
		local x, z = spot[1], spot[2]
		local side = if z > 0 then 1 else -1
		tpart({
			name = "Wheel" .. i,
			shape = Enum.PartType.Cylinder,
			size = Vector3.new(0.8, 2.2, 2.2),
			cf = tc(x, 1.1, z) * CFrame.Angles(0, math.rad(90), 0),
			color = TYRE,
			collide = false,
		})
		tpart({
			name = "Hub" .. i,
			shape = Enum.PartType.Cylinder,
			size = Vector3.new(0.12, 1.0, 1.0),
			cf = tc(x, 1.1, z + side * 0.46) * CFrame.Angles(0, math.rad(90), 0),
			color = PINK,
			collide = false,
		})
	end

	local cargo = Instance.new("Attachment")
	cargo.Name = "CargoAttach"
	cargo.Parent = chassis
	cargo.WorldCFrame = tc(-1.5, 1.9, 0)

	truck.PrimaryPart = chassis
	CollectionService:AddTag(truck, "SquishTruck")
	truck.Parent = model

	model.Parent = parent
	return model
end
