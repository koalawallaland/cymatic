--!strict
-- Plush Shop stall: cream open-front stall, striped awning, marquee sign with bulbs, two shelves,
-- six PlushStandee spots, and a LoadPad out front. Original shapes and colours only.
-- Contract (SPEC.md section 5): PlushStandee (attribute PlushId, child Attachment Show), LoadPad.
-- Returns function(parent: Folder, origin: CFrame): Model.
-- origin = ground point at the stall's front centre; the stall stands behind it (along -LookVector).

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
}

local CREAM = Color3.fromRGB(255, 246, 236)
local PINK = Color3.fromRGB(255, 143, 196)
local LILAC = Color3.fromRGB(201, 140, 245)
local WHITE = Color3.fromRGB(255, 255, 255)
local WOOD = Color3.fromRGB(222, 192, 150)
local BULB = Color3.fromRGB(255, 214, 110)
local STRING = Color3.fromRGB(150, 150, 150)

local function part(parent: Instance, props: Props): Part
	local p = Instance.new("Part")
	p.Name = props.name or "Part"
	p.Shape = props.shape or Enum.PartType.Block
	p.Size = props.size
	p.CFrame = props.cf
	p.Color = props.color or WHITE
	p.Material = props.material or Enum.Material.SmoothPlastic
	p.Transparency = props.transparency or 0
	p.CanCollide = props.collide ~= false
	p.Anchored = true
	p.Parent = parent
	return p
end

return function(parent: Folder, origin: CFrame): Model
	local model = Instance.new("Model")
	model.Name = "PlushShop"

	-- x = across the stall (+x is the customer's right), y = up, f = distance out front (+f is toward the customers)
	local function W(x: number, y: number, f: number): CFrame
		return origin * CFrame.new(x, y, -f)
	end
	local function add(props: Props): Part
		return part(model, props)
	end

	-- shell: 26 wide, 12 deep, 14 tall, open at the front
	add({ name = "BackWall", size = Vector3.new(26, 13.2, 0.8), cf = W(0, 6.6, -11.6), color = CREAM })
	add({ name = "WallLeft", size = Vector3.new(0.8, 13.2, 12), cf = W(-12.6, 6.6, -6), color = CREAM })
	add({ name = "WallRight", size = Vector3.new(0.8, 13.2, 12), cf = W(12.6, 6.6, -6), color = CREAM })
	add({ name = "Roof", size = Vector3.new(26, 0.8, 12.4), cf = W(0, 13.6, -6), color = CREAM })

	-- striped awning: 9 stripes alternating pink and white, back edge high, front edge dropping 8 degrees
	local TILT = CFrame.Angles(-math.rad(8), 0, 0)
	for i = 0, 8 do
		add({
			name = "Awning" .. i,
			size = Vector3.new(26 / 9, 0.3, 14.6),
			cf = W(-13 + (i + 0.5) * 26 / 9, 11.2, -4.75) * TILT,
			color = if i % 2 == 0 then PINK else WHITE,
		})
	end
	-- scalloped edge: 10 balls sitting half-sunk along the awning's front edge
	for i = 0, 9 do
		add({
			name = "Scallop",
			shape = Enum.PartType.Ball,
			size = Vector3.new(2.6, 2.6, 2.6),
			cf = W(-11.7 + i * 2.6, 10.2, 2.5),
			color = if i % 2 == 0 then PINK else WHITE,
		})
	end

	-- marquee: white rounded board (box plus two end discs), gradient text, 16 bulbs
	local SIGN_Y = 15.4
	local board = add({ name = "SignBoard", size = Vector3.new(12.6, 3.2, 0.4), cf = W(0, SIGN_Y, 0), color = WHITE })
	for _, x in ipairs({ -6.3, 6.3 }) do
		add({
			name = "SignEnd",
			shape = Enum.PartType.Cylinder,
			size = Vector3.new(0.4, 3.2, 3.2),
			cf = W(x, SIGN_Y, 0) * CFrame.Angles(0, math.rad(90), 0),
			color = WHITE,
		})
	end
	local gui = Instance.new("SurfaceGui")
	gui.Face = Enum.NormalId.Front
	gui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	gui.PixelsPerStud = 40
	gui.Parent = board
	local label = Instance.new("TextLabel")
	label.Size = UDim2.fromScale(1, 1)
	label.BackgroundTransparency = 1
	label.Font = Enum.Font.FredokaOne
	label.Text = "PLUSH SHOP"
	label.TextScaled = true
	label.TextColor3 = WHITE
	label.Parent = gui
	local grad = Instance.new("UIGradient")
	grad.Color = ColorSequence.new(PINK, LILAC)
	grad.Parent = label

	local function bulb(x: number, dy: number)
		add({
			name = "Bulb",
			shape = Enum.PartType.Ball,
			size = Vector3.new(0.9, 0.9, 0.9),
			cf = W(x, SIGN_Y + dy, 0.25),
			color = BULB,
			material = Enum.Material.Neon,
		})
	end
	for i = 0, 5 do
		bulb(-5.5 + i * 2.2, 1.85)
		bulb(-5.5 + i * 2.2, -1.85)
	end
	bulb(-8.3, 0.6)
	bulb(-8.3, -0.6)
	bulb(8.3, 0.6)
	bulb(8.3, -0.6)

	-- two pale wood shelves against the back wall (slab centres at y 2 and 7)
	for _, y in ipairs({ 2.0, 7.0 }) do
		add({ name = "Shelf", size = Vector3.new(22, 0.5, 2.2), cf = W(0, y, -10.5), color = WOOD })
	end

	-- six standee spots: top shelf then bottom shelf, each with a hanging price tag
	local SPOTS = {
		{ id = "kt", x = -8, shelfY = 7.0 },
		{ id = "koala", x = 0, shelfY = 7.0 },
		{ id = "boba", x = 8, shelfY = 7.0 },
		{ id = "sunny", x = -8, shelfY = 2.0 },
		{ id = "grimboi", x = 0, shelfY = 2.0 },
		{ id = "coco", x = 8, shelfY = 2.0 },
	}
	for _, spot in ipairs(SPOTS) do
		local x, shelfY = spot.x, spot.shelfY
		local standee = add({
			name = "Standee_" .. spot.id,
			size = Vector3.new(3, 4, 0.2),
			cf = W(x, shelfY + 2.25, -10.5),
			transparency = 1,
			collide = false,
		})
		local show = Instance.new("Attachment")
		show.Name = "Show"
		show.Parent = standee
		standee:SetAttribute("PlushId", spot.id)
		CollectionService:AddTag(standee, "PlushStandee")
		add({ name = "PriceString", size = Vector3.new(0.08, 1.0, 0.08), cf = W(x, shelfY - 0.75, -9.3), color = STRING })
		add({ name = "PriceTag", size = Vector3.new(1.2, 0.6, 0.1), cf = W(x, shelfY - 1.55, -9.3), color = WHITE })
	end

	-- loading pad 16 studs forward and 10 studs to the right, with a sign post beside it
	local pad = add({
		name = "LoadPad",
		shape = Enum.PartType.Cylinder,
		size = Vector3.new(0.2, 10, 10),
		cf = W(10, 0.1, 16) * CFrame.Angles(0, 0, math.rad(90)),
		color = PINK,
		material = Enum.Material.Neon,
	})
	CollectionService:AddTag(pad, "LoadPad")
	add({ name = "SignPost", size = Vector3.new(0.5, 5, 0.5), cf = W(16.5, 2.5, 16), color = WOOD })
	local loadSign = add({ name = "LoadSign", size = Vector3.new(4, 2.4, 0.3), cf = W(16.5, 5.2, 16), color = WHITE })
	local loadGui = Instance.new("SurfaceGui")
	loadGui.Face = Enum.NormalId.Front
	loadGui.SizingMode = Enum.SurfaceGuiSizingMode.PixelsPerStud
	loadGui.PixelsPerStud = 40
	loadGui.Parent = loadSign
	local loadLabel = Instance.new("TextLabel")
	loadLabel.Size = UDim2.fromScale(1, 1)
	loadLabel.BackgroundTransparency = 1
	loadLabel.Font = Enum.Font.FredokaOne
	loadLabel.Text = "LOAD UP 🎀"
	loadLabel.TextScaled = true
	loadLabel.TextColor3 = PINK
	loadLabel.Parent = loadGui

	model.Parent = parent
	return model
end
