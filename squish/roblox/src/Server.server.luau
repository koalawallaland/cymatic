-- SQUISH! Land server: hearts, coins, stickers, Plush Shop, Plush Delivery,
-- Squish Climb and Slurp House. ServerScriptService.SquishLandServer (Script)

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local CollectionService = game:GetService("CollectionService")
local DataStoreService = game:GetService("DataStoreService")
local RunService = game:GetService("RunService")
local TweenService = game:GetService("TweenService")

local Shared = ReplicatedStorage:WaitForChild("SquishLand")
local Config = require(Shared:WaitForChild("Config"))
local Remotes = Shared:WaitForChild("Remotes")
local Notify = Remotes:WaitForChild("Notify") :: RemoteEvent

local store = nil
pcall(function()
	store = DataStoreService:GetDataStore("SquishLand_v1")
end)

------------------------------------------------------------------ player data
type Data = {
	hearts: number, coins: number, adopted: { string }, stickers: { [string]: boolean },
	stage: number, finished: boolean, bites: number, delivered: number,
	menus: { [string]: boolean }, buddy: string?, hugged: boolean,
}

local data: { [Player]: Data } = {}
local dirty: { [Player]: boolean } = {}

local function blank(): Data
	return {
		hearts = Config.START_HEARTS, coins = 0, adopted = {}, stickers = {}, stage = 0,
		finished = false, bites = 0, delivered = 0, menus = {}, buddy = nil, hugged = false,
	}
end

local function publish(player: Player)
	local d = data[player]
	if not d then return end
	player:SetAttribute("Hearts", d.hearts)
	player:SetAttribute("Coins", d.coins)
	player:SetAttribute("Adopted", table.concat(d.adopted, ","))
	local n = 0
	for _ in d.stickers do n += 1 end
	player:SetAttribute("Stickers", n)
	local list = {}
	for id in d.stickers do table.insert(list, id) end
	player:SetAttribute("StickerList", table.concat(list, ","))
	player:SetAttribute("ObbyStage", d.stage)
	player:SetAttribute("Finished", d.finished)
	player:SetAttribute("Bites", d.bites)
	player:SetAttribute("Buddy", d.buddy or "")
	dirty[player] = true
end

local function owns(d: Data, id: string): boolean
	return table.find(d.adopted, id) ~= nil
end

local function tell(player: Player, kind: string, payload: any?)
	Notify:FireClient(player, kind, payload or {})
end

local function award(player: Player, id: string)
	local d = data[player]
	if not d or d.stickers[id] then return end
	for _, s in Config.STICKERS do
		if s.id == id then
			d.stickers[id] = true
			d.hearts += s.hearts
			publish(player)
			tell(player, "sticker", { id = id, name = s.name, emoji = s.emoji, hearts = s.hearts })
			return
		end
	end
end

local function checkStickers(player: Player)
	local d = data[player]
	if not d then return end
	if d.hugged then award(player, "first_hug") end
	local all = true
	for _, p in Config.PLUSH do
		if not owns(d, p.id) then all = false end
	end
	if all then award(player, "adopt_all") end
	if d.delivered >= 12 then award(player, "deliver12") end
	if d.finished then award(player, "climb") end
	if d.bites >= 50 then award(player, "bites50") end
	local tried = true
	for _, cat in Config.MENU do
		if not d.menus[cat.id] then tried = false end
	end
	if tried then award(player, "menus") end
end

local function load(player: Player)
	local d = blank()
	if store then
		local ok, saved = pcall(function()
			return store:GetAsync("p_" .. player.UserId)
		end)
		if ok and type(saved) == "table" then
			for k, v in saved do
				(d :: any)[k] = v
			end
		end
	end
	data[player] = d
	publish(player)
	dirty[player] = false
end

local function save(player: Player)
	local d = data[player]
	if not store or not d then return end
	pcall(function()
		store:SetAsync("p_" .. player.UserId, d)
	end)
	dirty[player] = false
end

task.spawn(function()
	while true do
		task.wait(60)
		for player, isDirty in dirty do
			if isDirty and player.Parent then save(player) end
		end
	end
end)

game:BindToClose(function()
	for player in data do save(player) end
end)

local function playerFromPart(part: BasePart): Player?
	local model = part:FindFirstAncestorOfClass("Model")
	while model do
		local p = Players:GetPlayerFromCharacter(model)
		if p then return p end
		model = model:FindFirstAncestorOfClass("Model")
	end
	return nil
end

local function prompt(parent: Instance, action: string, object: string, key: Enum.KeyCode, offset: Vector2?): ProximityPrompt
	local p = Instance.new("ProximityPrompt")
	p.ActionText = action
	p.ObjectText = object
	p.HoldDuration = 0 -- one tap, always (Coco plays on an iPad)
	p.KeyboardKeyCode = key
	p.MaxActivationDistance = 12
	p.RequiresLineOfSight = false
	if offset then p.UIOffset = offset end
	p.Parent = parent
	return p
end

------------------------------------------------------------------ buddy (an adopted plush that floats beside you)
local function applyBuddy(player: Player)
	local d = data[player]
	local char = player.Character
	local root = char and char:FindFirstChild("HumanoidRootPart")
	if not d or not root then return end
	local old = root:FindFirstChild("SquishBuddy")
	if old then old:Destroy() end
	if not d.buddy or d.buddy == "" then return end
	local p = Config.plush(d.buddy)
	if not p then return end
	local att = Instance.new("Attachment")
	att.Name = "SquishBuddy"
	att.Position = Vector3.new(2.4, 1.2, 0)
	att.Parent = root
	local gui = Instance.new("BillboardGui")
	gui.Size = UDim2.fromScale(2.2, 2.8)
	gui.LightInfluence = 0
	gui.MaxDistance = 120
	gui.Parent = att
	if p.image ~= "" then
		local img = Instance.new("ImageLabel")
		img.BackgroundTransparency = 1
		img.Size = UDim2.fromScale(1, 1)
		img.Image = p.image
		img.ScaleType = Enum.ScaleType.Fit
		img.Parent = gui
	else
		local t = Instance.new("TextLabel")
		t.BackgroundTransparency = 1
		t.Size = UDim2.fromScale(1, 1)
		t.Text = p.emoji
		t.TextScaled = true
		t.Parent = gui
	end
end

Remotes.Buddy.OnServerEvent:Connect(function(player, id)
	local d = data[player]
	if not d or type(id) ~= "string" then return end
	if id ~= "" and not owns(d, id) then return end
	d.buddy = id
	publish(player)
	applyBuddy(player)
end)

------------------------------------------------------------------ Plush Shop
local lastHug: { [Player]: number } = {}

local function standee(part: BasePart)
	local id = part:GetAttribute("PlushId")
	local p = Config.plush(id)
	if not p then return end
	local show = part:FindFirstChild("Show") or part
	local gui = Instance.new("BillboardGui")
	gui.Name = "PlushArt"
	gui.Size = UDim2.fromScale(4.2, 5.4)
	gui.LightInfluence = 0
	gui.MaxDistance = 150
	gui.Parent = show
	if p.image ~= "" then
		local img = Instance.new("ImageLabel")
		img.BackgroundTransparency = 1
		img.Size = UDim2.fromScale(1, 1)
		img.Image = p.image
		img.ScaleType = Enum.ScaleType.Fit
		img.Parent = gui
	else
		local t = Instance.new("TextLabel")
		t.BackgroundTransparency = 1
		t.Size = UDim2.fromScale(1, 0.75)
		t.Text = p.emoji
		t.TextScaled = true
		t.Parent = gui
	end
	local tag = Instance.new("TextLabel")
	tag.BackgroundColor3 = Color3.new(1, 1, 1)
	tag.Size = UDim2.fromScale(1, 0.2)
	tag.Position = UDim2.fromScale(0, 0.8)
	tag.Font = Enum.Font.FredokaOne
	tag.TextScaled = true
	tag.TextColor3 = Config.COLORS.ink
	tag.Text = p.name .. "  💗" .. p.price .. (p.credit and ("\n" .. p.credit) or "")
	tag.Parent = gui
	Instance.new("UICorner", tag).CornerRadius = UDim.new(0.3, 0)

	local hug = prompt(show, "Hug 🤗", p.name, Enum.KeyCode.E)
	local adopt = prompt(show, "Adopt 💗" .. p.price, p.name, Enum.KeyCode.F, Vector2.new(0, 72))
	hug.Triggered:Connect(function(player)
		local d = data[player]
		if not d then return end
		local now = os.clock()
		if lastHug[player] and now - lastHug[player] < 0.25 then return end
		lastHug[player] = now
		d.hearts += Config.HUG_HEARTS
		d.hugged = true
		publish(player)
		tell(player, "hug", { id = id, at = part.Position })
		checkStickers(player)
	end)
	adopt.Triggered:Connect(function(player)
		local d = data[player]
		if not d then return end
		if owns(d, id) then
			tell(player, "toast", { text = p.name .. " is already yours ♡" })
			return
		end
		if d.hearts < p.price then
			tell(player, "toast", { text = "Hug more plush to earn 💗 (" .. d.hearts .. "/" .. p.price .. ")" })
			return
		end
		d.hearts -= p.price
		table.insert(d.adopted, id)
		if not d.buddy or d.buddy == "" then d.buddy = id; applyBuddy(player) end
		publish(player)
		tell(player, "adopted", { id = id, at = part.Position })
		checkStickers(player)
	end)
end

------------------------------------------------------------------ Plush Delivery
local truck: Model? = nil
local cargo: { string } = {}
local houses: { { model: Model, want: string?, done: boolean } } = {}

local function setCargo()
	if not truck then return end
	truck:SetAttribute("Cargo", table.concat(cargo, ","))
end

local function bubble(h)
	local att = h.model:FindFirstChild("Bubble", true)
	if not att then return end
	local gui = att:FindFirstChild("Wish")
	if not gui then
		gui = Instance.new("BillboardGui")
		gui.Name = "Wish"
		gui.Size = UDim2.fromScale(6, 6.6)
		gui.LightInfluence = 0
		gui.MaxDistance = 400
		gui.Parent = att
		local f = Instance.new("Frame")
		f.Name = "Card"
		f.Size = UDim2.fromScale(1, 0.85)
		f.BackgroundColor3 = Color3.new(1, 1, 1)
		f.Parent = gui
		Instance.new("UICorner", f).CornerRadius = UDim.new(0.25, 0)
		local stroke = Instance.new("UIStroke", f)
		stroke.Color = Config.COLORS.pink
		stroke.Thickness = 4
		local img = Instance.new("ImageLabel")
		img.Name = "Img"
		img.BackgroundTransparency = 1
		img.Size = UDim2.fromScale(0.9, 0.9)
		img.Position = UDim2.fromScale(0.05, 0.05)
		img.ScaleType = Enum.ScaleType.Fit
		img.Parent = f
		local t = Instance.new("TextLabel")
		t.Name = "Txt"
		t.BackgroundTransparency = 1
		t.Size = UDim2.fromScale(0.9, 0.9)
		t.Position = UDim2.fromScale(0.05, 0.05)
		t.TextScaled = true
		t.Font = Enum.Font.FredokaOne
		t.Parent = f
	end
	local card = gui:FindFirstChild("Card")
	local img = card:FindFirstChild("Img") :: ImageLabel
	local txt = card:FindFirstChild("Txt") :: TextLabel
	if h.done then
		img.Image = ""
		txt.Text = "💗\nthank you!"
		txt.TextColor3 = Config.COLORS.hot
	else
		local p = Config.plush(h.want or "")
		img.Image = p and p.image or ""
		txt.Text = (p and p.image == "") and (p.emoji .. "\n" .. p.name) or ""
		txt.TextColor3 = Config.COLORS.ink
	end
	for _, w in h.model:GetDescendants() do
		if w:IsA("BasePart") and w.Name == "Window" then
			w.Color = h.done and Color3.fromRGB(255, 214, 120) or Color3.fromRGB(255, 236, 190)
			w.Material = Enum.Material.Neon
		end
	end
end

local function newRound()
	local wants = table.clone(Config.CREW)
	while #wants < #houses do table.insert(wants, Config.CREW[math.random(#Config.CREW)]) end
	for i = #wants, 2, -1 do
		local j = math.random(i)
		wants[i], wants[j] = wants[j], wants[i]
	end
	for i, h in houses do
		h.want = wants[i]
		h.done = false
		bubble(h)
	end
end

local function driverOf(): Player?
	if not truck then return nil end
	local seat = truck:FindFirstChild("DriveSeat", true) :: VehicleSeat?
	local hum = seat and seat.Occupant
	return hum and Players:GetPlayerFromCharacter(hum.Parent) or nil
end

local function loadUp()
	if #cargo >= 4 then return end
	local need = {}
	local counts = {}
	for _, id in cargo do counts[id] = (counts[id] or 0) + 1 end
	for _, h in houses do
		if not h.done and h.want then
			if (counts[h.want] or 0) > 0 then
				counts[h.want] -= 1
			else
				table.insert(need, h.want)
			end
		end
	end
	while #cargo < 4 do
		table.insert(cargo, table.remove(need, 1) or Config.CREW[math.random(#Config.CREW)])
	end
	setCargo()
	local driver = driverOf()
	if driver then tell(driver, "loaded", { cargo = cargo }) end
end

local function deliver(h, driver: Player?)
	local i = table.find(cargo, h.want)
	if not i then return end
	table.remove(cargo, i)
	setCargo()
	h.done = true
	bubble(h)
	local step = h.model.PrimaryPart
	if driver and data[driver] then
		local d = data[driver]
		d.hearts += Config.DELIVERY_HEARTS
		d.delivered += 1
		publish(driver)
		tell(driver, "delivered", { id = h.want, at = step and step.Position })
		checkStickers(driver)
	end
	local left = 0
	for _, x in houses do if not x.done then left += 1 end end
	if left == 0 then
		if driver and data[driver] then
			data[driver].hearts += Config.ROUND_BONUS
			publish(driver)
			tell(driver, "round", { bonus = Config.ROUND_BONUS })
		end
		task.delay(4, newRound)
	end
end

local function driveTruck(model: Model)
	truck = model
	local chassis = model:FindFirstChild("Chassis") :: BasePart
	local seat = model:FindFirstChild("DriveSeat", true) :: VehicleSeat
	if not chassis or not seat then
		warn("SquishLand: truck needs Chassis and DriveSeat")
		return
	end
	-- drive in world space with flattened forward and zero vertical force (no flying, no tipping)
	local att = Instance.new("Attachment")
	att.Name = "DriveAtt"
	att.Parent = chassis
	local lv = Instance.new("LinearVelocity")
	lv.Attachment0 = att
	lv.ForceLimitMode = Enum.ForceLimitMode.PerAxis
	lv.MaxAxesForce = Vector3.new(60000, 0, 60000)
	lv.VelocityConstraintMode = Enum.VelocityConstraintMode.Vector
	lv.RelativeTo = Enum.ActuatorRelativeTo.World
	lv.VectorVelocity = Vector3.zero
	lv.Parent = chassis
	local av = Instance.new("AngularVelocity")
	av.Attachment0 = att
	av.MaxTorque = 80000
	av.RelativeTo = Enum.ActuatorRelativeTo.World
	av.AngularVelocity = Vector3.zero
	av.Parent = chassis
	local upright = Instance.new("AlignOrientation")
	upright.Mode = Enum.OrientationAlignmentMode.OneAttachment
	upright.Attachment0 = att
	upright.AlignType = Enum.AlignType.PrimaryAxisParallel
	upright.PrimaryAxis = Vector3.yAxis
	upright.MaxTorque = 200000
	upright.Responsiveness = 30
	upright.Parent = chassis

	local drive = prompt(seat, "Drive 🚗", "Pink truck", Enum.KeyCode.E)
	drive.MaxActivationDistance = 14
	drive.Triggered:Connect(function(player)
		local hum = player.Character and player.Character:FindFirstChildOfClass("Humanoid")
		if hum and not seat.Occupant then seat:Sit(hum) end
	end)
	seat:GetPropertyChangedSignal("Occupant"):Connect(function()
		drive.Enabled = seat.Occupant == nil
		local driver = driverOf()
		if driver then
			pcall(function() chassis:SetNetworkOwner(driver) end)
			tell(driver, "driving", {})
		end
	end)

	local speed = 0
	RunService.Heartbeat:Connect(function(dt)
		local throttle = seat.Occupant and seat.ThrottleFloat or 0
		local steer = seat.Occupant and seat.SteerFloat or 0
		local target = throttle * seat.MaxSpeed
		speed += math.clamp(target - speed, -60 * dt, 30 * dt)
		local look = seat.CFrame.LookVector -- the seat faces the nose
		local flat = Vector3.new(look.X, 0, look.Z)
		if flat.Magnitude > 0.01 then flat = flat.Unit end
		lv.VectorVelocity = flat * speed
		local turn = -steer * 1.8 * math.clamp(math.abs(speed) / 12, 0.35, 1) * (speed < -0.5 and -1 or 1)
		av.AngularVelocity = Vector3.new(0, turn, 0)
	end)

	-- loading and deliveries
	local pad = CollectionService:GetTagged("LoadPad")[1] :: BasePart?
	task.spawn(function()
		while true do
			task.wait(0.25)
			local pos = chassis.Position
			if pad and (Vector3.new(pos.X, pad.Position.Y, pos.Z) - pad.Position).Magnitude < math.max(pad.Size.X, pad.Size.Y, pad.Size.Z) / 2 + 3 then
				loadUp()
			end
			for _, h in houses do
				local step = h.model.PrimaryPart
				if not h.done and step and (pos - step.Position).Magnitude < 12 then
					if table.find(cargo, h.want) then
						deliver(h, driverOf())
					end
				end
			end
		end
	end)
end

------------------------------------------------------------------ Squish Climb
local checkpoints: { [number]: BasePart } = {}
local coinSeen: { [Player]: { [BasePart]: number } } = {}
local towerBase: Vector3? = nil

local function giveTrail(player: Player)
	local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart")
	if not root or root:FindFirstChild("SparkleTrail") then return end
	local a0 = Instance.new("Attachment"); a0.Name = "TrailA"; a0.Position = Vector3.new(0, 1, 0); a0.Parent = root
	local a1 = Instance.new("Attachment"); a1.Name = "TrailB"; a1.Position = Vector3.new(0, -1, 0); a1.Parent = root
	local trail = Instance.new("Trail")
	trail.Name = "SparkleTrail"
	trail.Attachment0 = a0
	trail.Attachment1 = a1
	trail.Lifetime = 0.6
	trail.LightEmission = 0.6
	trail.Color = ColorSequence.new({
		ColorSequenceKeypoint.new(0, Config.COLORS.pink),
		ColorSequenceKeypoint.new(0.5, Config.COLORS.lilac),
		ColorSequenceKeypoint.new(1, Config.COLORS.sky),
	})
	trail.Transparency = NumberSequence.new(0.2, 1)
	trail.Parent = root
end

local function toCheckpoint(player: Player)
	local d = data[player]
	local cp = d and checkpoints[d.stage]
	local char = player.Character
	if cp and char then
		char:PivotTo(cp.CFrame + Vector3.new(0, 4, 0))
	end
end

Remotes.ToCheckpoint.OnServerEvent:Connect(toCheckpoint)

local function setupObby()
	for _, cp in CollectionService:GetTagged("Checkpoint") do
		local stage = cp:GetAttribute("Stage") or 0
		checkpoints[stage] = cp
		if stage == 0 then towerBase = cp.Position end
		cp.Touched:Connect(function(hit)
			local player = playerFromPart(hit)
			local d = player and data[player]
			if d and stage > d.stage then
				d.stage = stage
				publish(player :: Player)
				tell(player :: Player, "checkpoint", { stage = stage })
			end
		end)
	end
	for _, coin in CollectionService:GetTagged("ObbyCoin") do
		coin.Touched:Connect(function(hit)
			local player = playerFromPart(hit)
			local d = player and data[player]
			if not d then return end
			local seen = coinSeen[player :: Player]
			if not seen then seen = {}; coinSeen[player :: Player] = seen end
			if seen[coin] and os.clock() - seen[coin] < 30 then return end
			seen[coin] = os.clock()
			d.coins += coin:GetAttribute("Value") or 1
			publish(player :: Player)
			tell(player :: Player, "coin", { coin = coin })
		end)
	end
	for _, finish in CollectionService:GetTagged("ObbyFinish") do
		finish.Touched:Connect(function(hit)
			local player = playerFromPart(hit)
			local d = player and data[player]
			if not d or d.finished then return end
			d.finished = true
			d.hearts += Config.FINISH_HEARTS
			publish(player :: Player)
			giveTrail(player :: Player)
			tell(player :: Player, "finish", { hearts = Config.FINISH_HEARTS })
			checkStickers(player :: Player)
		end)
	end
	if not towerBase and checkpoints[1] then towerBase = checkpoints[1].Position end
	-- fell off? back to your checkpoint (no kill bricks anywhere)
	task.spawn(function()
		while true do
			task.wait(0.5)
			for player, d in data do
				local cp = checkpoints[d.stage]
				local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
				if d.stage > 0 and cp and root and towerBase then
					local flat = Vector3.new(root.Position.X - towerBase.X, 0, root.Position.Z - towerBase.Z)
					if flat.Magnitude < 90 and root.Position.Y < cp.Position.Y - 30 then
						toCheckpoint(player)
						tell(player, "toast", { text = "Whoops! Back to stage " .. d.stage .. " ✨" })
					end
				end
			end
		end
	end)
end

------------------------------------------------------------------ Slurp House
local meals: { [Player]: { model: Model, item: any, left: number, cat: string } } = {}
local bite: (Player) -> () -- defined below; the food's prompt and the EAT button both call it

local function plateFor(player: Player, tableNo: number): BasePart?
	local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
	local best, dist = nil, math.huge
	for _, plate in CollectionService:GetTagged("MukbangPlate") do
		if plate:GetAttribute("Table") == tableNo and root then
			local d = (plate.Position - root.Position).Magnitude
			if d < dist then best, dist = plate, d end
		end
	end
	return best
end

local function clearMeal(player: Player)
	local m = meals[player]
	if m then m.model:Destroy() end
	meals[player] = nil
	player:SetAttribute("Meal", "")
end

local function serve(player: Player, itemId: string, tableNo: number)
	local item, cat = Config.food(itemId)
	local plate = plateFor(player, tableNo)
	if not item or not plate then return end
	clearMeal(player)
	local model = Instance.new("Model")
	model.Name = "Meal_" .. player.Name
	local food = Instance.new("Part")
	food.Name = "Food"
	food.Anchored = true
	food.CanCollide = false
	food.Material = Enum.Material.SmoothPlastic
	food.Color = item.color
	if item.shape == "Ball" then
		food.Shape = Enum.PartType.Ball
		food.Size = Vector3.new(2, 2, 2)
	elseif item.shape == "Cylinder" then
		food.Shape = Enum.PartType.Cylinder
		food.Size = Vector3.new(1.4, 2.4, 2.4)
	else
		food.Size = Vector3.new(2.2, 0.8, 2.2)
	end
	local top = plate.Position + Vector3.new(0, plate.Size.Y / 2 + food.Size.Y / 2, 0)
	food.CFrame = item.shape == "Cylinder" and (CFrame.new(top) * CFrame.Angles(0, 0, math.rad(90))) or CFrame.new(top)
	food.Parent = model
	local gui = Instance.new("BillboardGui")
	gui.Size = UDim2.fromScale(2.6, 2.6)
	gui.StudsOffsetWorldSpace = Vector3.new(0, 2.2, 0)
	gui.LightInfluence = 0
	gui.Parent = food
	local e = Instance.new("TextLabel")
	e.BackgroundTransparency = 1
	e.Size = UDim2.fromScale(1, 1)
	e.Text = item.emoji
	e.TextScaled = true
	e.Parent = gui
	local eat = prompt(food, "Eat 😋", item.name, Enum.KeyCode.E)
	eat.MaxActivationDistance = 10
	eat.Triggered:Connect(function(who)
		if who == player then
			bite(player)
		end
	end)
	model.Parent = workspace:FindFirstChild("SquishLand") or workspace
	meals[player] = { model = model, item = item, left = item.bites, cat = cat.id }
	player:SetAttribute("Meal", item.name)
	player:SetAttribute("MealLeft", item.bites)
	tell(player, "served", { name = item.name, emoji = item.emoji, bites = item.bites })
end

function bite(player: Player)
	local m = meals[player]
	local d = data[player]
	if not m or not d then return end
	m.left -= 1
	d.bites += 1
	d.coins += m.item.coins
	d.menus[m.cat] = true
	publish(player)
	local food = m.model:FindFirstChild("Food") :: BasePart
	if food then
		-- each bite makes the food a little smaller
		TweenService:Create(food, TweenInfo.new(0.15, Enum.EasingStyle.Back), { Size = food.Size * 0.9 }):Play()
	end
	-- everyone nearby hears the ASMR
	for _, other in Players:GetPlayers() do
		Notify:FireClient(other, "bite", { at = food and food.Position, sound = m.item.sound, who = player.UserId })
	end
	player:SetAttribute("MealLeft", m.left)
	if m.left <= 0 then
		tell(player, "ate", { name = m.item.name })
		clearMeal(player)
	end
	checkStickers(player)
end

local biteRemote = Remotes.Bite :: RemoteEvent
local lastBite: { [Player]: number } = {}
biteRemote.OnServerEvent:Connect(function(player)
	local now = os.clock()
	if lastBite[player] and now - lastBite[player] < 0.2 then return end
	lastBite[player] = now
	bite(player)
end)
local function setupSlurp()
	for _, tablet in CollectionService:GetTagged("MukbangTablet") do
		local tableNo = tablet:GetAttribute("Table") or 0
		local att = tablet:FindFirstChild("Prompt") or tablet
		local p = prompt(att, "Order 🍜", "Tablet", Enum.KeyCode.E)
		p.MaxActivationDistance = 10
		p.Triggered:Connect(function(player)
			tell(player, "menu", { table = tableNo })
		end)
	end
	for _, seat in CollectionService:GetTagged("MukbangSeat") do
		seat:GetPropertyChangedSignal("Occupant"):Connect(function()
			local hum = (seat :: Seat).Occupant
			local player = hum and Players:GetPlayerFromCharacter(hum.Parent)
			if player then tell(player, "seated", { table = seat:GetAttribute("Table") or 0 }) end
		end)
	end
	-- the cat wanders between its points
	local points = CollectionService:GetTagged("CatPoint")
	for _, cat in CollectionService:GetTagged("WanderCat") do
		local primary = (cat :: Model).PrimaryPart
		if primary and #points > 1 then
			task.spawn(function()
				while cat.Parent do
					local target = points[math.random(#points)] :: BasePart
					local from = primary.Position
					local to = Vector3.new(target.Position.X, from.Y, target.Position.Z)
					if (to - from).Magnitude > 1 then
						local cf = CFrame.lookAt(from, to)
						primary.CFrame = cf
						local t = TweenService:Create(primary, TweenInfo.new((to - from).Magnitude / 4, Enum.EasingStyle.Linear), { CFrame = CFrame.lookAt(to, to + cf.LookVector) })
						t:Play()
						t.Completed:Wait()
					end
					task.wait(2 + math.random() * 4)
				end
			end)
		end
	end
end

Remotes.Order.OnServerEvent:Connect(function(player, itemId, tableNo)
	if type(itemId) ~= "string" or type(tableNo) ~= "number" then return end
	serve(player, itemId, tableNo)
end)

------------------------------------------------------------------ players
Players.PlayerAdded:Connect(function(player)
	player.CharacterAdded:Connect(function(char)
		char:WaitForChild("HumanoidRootPart", 10)
		task.wait(0.3)
		while player.Parent and not data[player] do task.wait(0.2) end
		local d = data[player]
		if d and d.finished then giveTrail(player) end
		applyBuddy(player)
	end)
	load(player)
end)
for _, player in Players:GetPlayers() do
	task.spawn(function()
		load(player)
		applyBuddy(player)
	end)
end
Players.PlayerRemoving:Connect(function(player)
	save(player)
	clearMeal(player)
	data[player] = nil
	dirty[player] = nil
	coinSeen[player] = nil
	lastHug[player] = nil
	lastBite[player] = nil
end)

------------------------------------------------------------------ wire up the world
local function setupAll()
	for _, part in CollectionService:GetTagged("PlushStandee") do
		standee(part)
	end
	for _, model in CollectionService:GetTagged("House") do
		table.insert(houses, { model = model, want = nil, done = false })
	end
	table.sort(houses, function(a, b)
		return (a.model:GetAttribute("Index") or 0) < (b.model:GetAttribute("Index") or 0)
	end)
	local t = CollectionService:GetTagged("SquishTruck")[1]
	if t then driveTruck(t) end
	newRound()
	setCargo()
	setupObby()
	setupSlurp()
end

setupAll()

