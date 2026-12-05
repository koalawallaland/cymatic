-- SQUISH! Land client: the HUD, menus, pop-ups and all the juice (sounds, squish,
-- confetti). StarterPlayer.StarterPlayerScripts.SquishLandClient (LocalScript)

local Players = game:GetService("Players")
local ReplicatedStorage = game:GetService("ReplicatedStorage")
local CollectionService = game:GetService("CollectionService")
local TweenService = game:GetService("TweenService")
local RunService = game:GetService("RunService")
local SoundService = game:GetService("SoundService")

local player = Players.LocalPlayer
local Shared = ReplicatedStorage:WaitForChild("SquishLand")
local Config = require(Shared:WaitForChild("Config"))
local Remotes = Shared:WaitForChild("Remotes")
local C = Config.COLORS
local FONT = Enum.Font.FredokaOne

------------------------------------------------------------------ helpers
local function new(class: string, props: { [string]: any }, children: { Instance }?): any
	local o = Instance.new(class)
	for k, v in props do
		if k ~= "Parent" then (o :: any)[k] = v end
	end
	for _, c in children or {} do c.Parent = o end
	if props.Parent then o.Parent = props.Parent end
	return o
end
local function round(o: Instance, r: number?)
	new("UICorner", { CornerRadius = UDim.new(r or 0.3, 0), Parent = o })
end
local function stroke(o: Instance, color: Color3?, t: number?)
	new("UIStroke", { Color = color or Color3.new(1, 1, 1), Thickness = t or 3, ApplyStrokeMode = Enum.ApplyStrokeMode.Border, Parent = o })
end
local function pop(o: GuiObject)
	local s = o:FindFirstChildOfClass("UIScale") or new("UIScale", { Parent = o })
	s.Scale = 0.6
	TweenService:Create(s, TweenInfo.new(0.35, Enum.EasingStyle.Back, Enum.EasingDirection.Out), { Scale = 1 }):Play()
end

local function sound(name: string, at: Vector3?)
	local def = Config.SOUNDS[name]
	if not def then return end
	local s = Instance.new("Sound")
	s.SoundId = def.id
	s.PlaybackSpeed = (def.speed or 1) * (0.94 + math.random() * 0.12)
	s.Volume = def.volume or 0.6
	if at then
		local holder = new("Part", { Anchored = true, CanCollide = false, CanQuery = false, Transparency = 1, Size = Vector3.one, Position = at, Parent = workspace })
		s.RollOffMaxDistance = 60
		s.Parent = holder
		s:Play()
		task.delay(3, function() holder:Destroy() end)
	else
		s.Parent = SoundService
		s:Play()
		task.delay(3, function() s:Destroy() end)
	end
end

local PARTY = { C.pink, C.pink2, C.lilac, C.butter, C.sky, Color3.new(1, 1, 1) }
local function burst(at: Vector3, count: number?, colors: { Color3 }?, big: boolean?)
	local holder = new("Part", { Anchored = true, CanCollide = false, CanQuery = false, Transparency = 1, Size = Vector3.one, Position = at, Parent = workspace })
	for _, col in colors or PARTY do
		local e = new("ParticleEmitter", {
			Texture = "rbxasset://textures/particles/sparkles_main.dds",
			Color = ColorSequence.new(col),
			LightEmission = 0.6,
			Size = NumberSequence.new({ NumberSequenceKeypoint.new(0, big and 0.9 or 0.5), NumberSequenceKeypoint.new(1, 0) }),
			Speed = NumberRange.new(big and 14 or 8, big and 26 or 14),
			SpreadAngle = Vector2.new(180, 180),
			Lifetime = NumberRange.new(0.6, 1.2),
			Acceleration = Vector3.new(0, -14, 0),
			Rate = 0,
			Parent = holder,
		})
		e:Emit(math.floor((count or 24) / #(colors or PARTY)) + 1)
	end
	task.delay(2, function() holder:Destroy() end)
end

local function floatText(at: Vector3, text: string, color: Color3?)
	local holder = new("Part", { Anchored = true, CanCollide = false, CanQuery = false, Transparency = 1, Size = Vector3.one, Position = at, Parent = workspace })
	local gui = new("BillboardGui", { Size = UDim2.fromScale(4, 1.4), AlwaysOnTop = true, LightInfluence = 0, Parent = holder })
	local t = new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromScale(1, 1), Font = FONT, TextScaled = true, Text = text, TextColor3 = color or C.hot, Parent = gui })
	stroke(t, Color3.new(1, 1, 1), 3)
	TweenService:Create(gui, TweenInfo.new(1, Enum.EasingStyle.Quad), { StudsOffsetWorldSpace = Vector3.new(0, 4, 0) }):Play()
	TweenService:Create(t, TweenInfo.new(1, Enum.EasingStyle.Quad, Enum.EasingDirection.In), { TextTransparency = 1 }):Play()
	task.delay(1.1, function() holder:Destroy() end)
end

------------------------------------------------------------------ HUD
local gui = new("ScreenGui", { Name = "SquishLandHUD", ResetOnSpawn = false, ZIndexBehavior = Enum.ZIndexBehavior.Sibling, Parent = player:WaitForChild("PlayerGui") })

local bar = new("Frame", { AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 8), Size = UDim2.fromOffset(330, 54), BackgroundColor3 = Color3.new(1, 1, 1), Parent = gui })
round(bar, 1); stroke(bar, C.pink2, 3)
new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, HorizontalAlignment = Enum.HorizontalAlignment.Center, VerticalAlignment = Enum.VerticalAlignment.Center, Padding = UDim.new(0, 14), Parent = bar })
local function stat(emoji: string, color: Color3)
	local l = new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(96, 44), Font = FONT, TextSize = 28, TextColor3 = color, Text = emoji .. " 0", Parent = bar })
	return l
end
local heartsLabel = stat("💗", C.hot)
local coinsLabel = stat("🪙", Color3.fromRGB(214, 150, 20))
local starsLabel = stat("⭐", C.lilac)

local side = new("Frame", { AnchorPoint = Vector2.new(1, 0.5), Position = UDim2.new(1, -10, 0.45, 0), Size = UDim2.fromOffset(76, 330), BackgroundTransparency = 1, Parent = gui })
new("UIListLayout", { Padding = UDim.new(0, 10), HorizontalAlignment = Enum.HorizontalAlignment.Center, Parent = side })
local function sideButton(emoji: string, label: string, color: Color3)
	local b = new("TextButton", { Size = UDim2.fromOffset(72, 72), BackgroundColor3 = color, Text = "", AutoButtonColor = true, Parent = side })
	round(b, 1); stroke(b, Color3.new(1, 1, 1), 4)
	new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.new(1, 0, 0.66, 0), Font = FONT, TextScaled = true, Text = emoji, Parent = b })
	new("TextLabel", { BackgroundTransparency = 1, Position = UDim2.fromScale(0, 0.62), Size = UDim2.new(1, 0, 0.3, 0), Font = FONT, TextScaled = true, TextColor3 = C.ink, Text = label, Parent = b })
	return b
end
local bookBtn = sideButton("📖", "Stickers", C.butter)
local buddyBtn = sideButton("🧸", "Buddy", C.pink2)
local cpBtn = sideButton("⬆️", "Checkpoint", C.mint)
local filmBtn = sideButton("🎬", "Film", C.sky)
cpBtn.Visible = false
filmBtn.Visible = false

local eatBtn = new("TextButton", { AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -26), Size = UDim2.fromOffset(220, 84), BackgroundColor3 = C.hot, Font = FONT, TextSize = 34, TextColor3 = Color3.new(1, 1, 1), Text = "😋 EAT!", Visible = false, Parent = gui })
round(eatBtn, 0.5); stroke(eatBtn, Color3.new(1, 1, 1), 5)

local toast = new("TextLabel", { AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 74), Size = UDim2.fromOffset(460, 50), BackgroundColor3 = Color3.new(1, 1, 1), Font = FONT, TextSize = 22, TextColor3 = C.ink, TextWrapped = true, Visible = false, Parent = gui })
round(toast, 0.5); stroke(toast, C.pink2, 3)
local toastId = 0
local function say(text: string, secs: number?)
	toastId += 1
	local my = toastId
	toast.Text = text
	toast.Visible = true
	pop(toast)
	task.delay(secs or 2.6, function()
		if toastId == my then toast.Visible = false end
	end)
end

local function refresh()
	heartsLabel.Text = "💗 " .. tostring(player:GetAttribute("Hearts") or 0)
	coinsLabel.Text = "🪙 " .. tostring(player:GetAttribute("Coins") or 0)
	starsLabel.Text = "⭐ " .. tostring(player:GetAttribute("Stickers") or 0)
	cpBtn.Visible = (player:GetAttribute("ObbyStage") or 0) > 0
	eatBtn.Visible = (player:GetAttribute("Meal") or "") ~= ""
	if eatBtn.Visible then
		eatBtn.Text = "😋 EAT! (" .. tostring(player:GetAttribute("MealLeft") or 0) .. ")"
	end
end
player.AttributeChanged:Connect(function(name)
	if name == "Hearts" then
		local l = heartsLabel
		local s = l:FindFirstChildOfClass("UIScale") or new("UIScale", { Parent = l })
		s.Scale = 1.3
		TweenService:Create(s, TweenInfo.new(0.3, Enum.EasingStyle.Back), { Scale = 1 }):Play()
	end
	refresh()
end)
refresh()

------------------------------------------------------------------ panels
local function panel(title: string, color: Color3): (Frame, Frame)
	local shade = new("TextButton", { Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 0.55, Text = "", AutoButtonColor = false, Visible = false, ZIndex = 20, Parent = gui })
	local card = new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.52), Size = UDim2.new(0.86, 0, 0.78, 0), BackgroundColor3 = C.cream, ZIndex = 21, Parent = shade })
	new("UISizeConstraint", { MaxSize = Vector2.new(720, 560), Parent = card })
	round(card, 0.08); stroke(card, color, 6)
	new("TextLabel", { BackgroundTransparency = 1, Position = UDim2.fromOffset(20, 10), Size = UDim2.new(1, -100, 0, 50), Font = FONT, TextScaled = true, TextXAlignment = Enum.TextXAlignment.Left, TextColor3 = C.ink, Text = title, ZIndex = 22, Parent = card })
	local close = new("TextButton", { AnchorPoint = Vector2.new(1, 0), Position = UDim2.new(1, -12, 0, 12), Size = UDim2.fromOffset(56, 56), BackgroundColor3 = Color3.new(1, 1, 1), Font = FONT, TextSize = 28, TextColor3 = C.ink, Text = "✕", ZIndex = 22, Parent = card })
	round(close, 1)
	close.Activated:Connect(function() shade.Visible = false end)
	local body = new("ScrollingFrame", { Position = UDim2.fromOffset(16, 74), Size = UDim2.new(1, -32, 1, -90), BackgroundTransparency = 1, ScrollBarThickness = 8, AutomaticCanvasSize = Enum.AutomaticSize.Y, CanvasSize = UDim2.new(), ZIndex = 22, Parent = card })
	return shade, body
end

-- Slurp House menu
local menuShade, menuBody = panel("🍜 Slurp House menu", C.pink)
local menuTable = 0
local tabs = new("Frame", { Size = UDim2.new(1, 0, 0, 64), BackgroundTransparency = 1, ZIndex = 22, Parent = menuBody })
new("UIListLayout", { FillDirection = Enum.FillDirection.Horizontal, Padding = UDim.new(0, 8), Parent = tabs })
local grid = new("Frame", { Position = UDim2.fromOffset(0, 74), Size = UDim2.new(1, 0, 0, 0), AutomaticSize = Enum.AutomaticSize.Y, BackgroundTransparency = 1, ZIndex = 22, Parent = menuBody })
new("UIGridLayout", { CellSize = UDim2.fromOffset(150, 150), CellPadding = UDim2.fromOffset(12, 12), Parent = grid })
local function showCategory(cat)
	for _, c in grid:GetChildren() do
		if c:IsA("GuiObject") then c:Destroy() end
	end
	for _, item in cat.items do
		local b = new("TextButton", { BackgroundColor3 = Color3.new(1, 1, 1), Text = "", ZIndex = 23, Parent = grid })
		round(b, 0.15); stroke(b, C.pink2, 3)
		new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.new(1, 0, 0.55, 0), Font = FONT, TextScaled = true, Text = item.emoji, ZIndex = 24, Parent = b })
		new("TextLabel", { BackgroundTransparency = 1, Position = UDim2.fromScale(0.05, 0.55), Size = UDim2.new(0.9, 0, 0.25, 0), Font = FONT, TextScaled = true, TextColor3 = C.ink, Text = item.name, ZIndex = 24, Parent = b })
		new("TextLabel", { BackgroundTransparency = 1, Position = UDim2.fromScale(0.05, 0.8), Size = UDim2.new(0.9, 0, 0.16, 0), Font = FONT, TextScaled = true, TextColor3 = C.lilac, Text = item.bites .. " bites · 🪙" .. item.coins .. " each", ZIndex = 24, Parent = b })
		b.Activated:Connect(function()
			Remotes.Order:FireServer(item.id, menuTable)
			menuShade.Visible = false
			sound("pop")
		end)
	end
end
for i, cat in Config.MENU do
	local t = new("TextButton", { Size = UDim2.fromOffset(118, 58), BackgroundColor3 = i == 1 and C.pink or Color3.new(1, 1, 1), Font = FONT, TextSize = 20, TextColor3 = C.ink, Text = cat.emoji .. " " .. cat.name, ZIndex = 23, Parent = tabs })
	round(t, 0.4)
	t.Activated:Connect(function()
		for _, o in tabs:GetChildren() do
			if o:IsA("TextButton") then o.BackgroundColor3 = Color3.new(1, 1, 1) end
		end
		t.BackgroundColor3 = C.pink
		showCategory(cat)
		sound("pop")
	end)
end
showCategory(Config.MENU[1])

-- adoption certificate
local certShade = new("TextButton", { Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.new(0, 0, 0), BackgroundTransparency = 0.5, Text = "", AutoButtonColor = false, Visible = false, ZIndex = 30, Parent = gui })
local cert = new("Frame", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.5), Size = UDim2.fromOffset(340, 400), BackgroundColor3 = Color3.fromRGB(255, 253, 246), ZIndex = 31, Parent = certShade })
round(cert, 0.08); stroke(cert, C.pink, 5)
new("TextLabel", { BackgroundTransparency = 1, Position = UDim2.fromOffset(0, 16), Size = UDim2.new(1, 0, 0, 26), Font = FONT, TextScaled = true, TextColor3 = Color3.fromRGB(231, 154, 60), Text = "ADOPTION CERTIFICATE", ZIndex = 32, Parent = cert })
local certImg = new("ImageLabel", { BackgroundTransparency = 1, Position = UDim2.new(0.5, -80, 0, 56), Size = UDim2.fromOffset(160, 170), ScaleType = Enum.ScaleType.Fit, ZIndex = 32, Parent = cert })
local certEmoji = new("TextLabel", { BackgroundTransparency = 1, Position = UDim2.new(0.5, -80, 0, 56), Size = UDim2.fromOffset(160, 170), Font = FONT, TextScaled = true, ZIndex = 32, Parent = cert })
local certName = new("TextLabel", { BackgroundTransparency = 1, Position = UDim2.fromOffset(0, 232), Size = UDim2.new(1, 0, 0, 52), Font = FONT, TextScaled = true, TextColor3 = C.ink, ZIndex = 32, Parent = cert })
new("TextLabel", { BackgroundTransparency = 1, Position = UDim2.fromOffset(0, 286), Size = UDim2.new(1, 0, 0, 26), Font = FONT, TextScaled = true, TextColor3 = C.lilac, Text = "is yours forever ♡", ZIndex = 32, Parent = cert })
local stamp = new("TextLabel", { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromOffset(270, 90), Size = UDim2.fromOffset(130, 44), Rotation = 14, BackgroundTransparency = 1, Font = FONT, TextScaled = true, TextColor3 = C.hot, Text = "ADOPTED", ZIndex = 33, Parent = cert })
stroke(stamp, C.hot, 3)
local yay = new("TextButton", { AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -16), Size = UDim2.fromOffset(170, 58), BackgroundColor3 = C.hot, Font = FONT, TextSize = 28, TextColor3 = Color3.new(1, 1, 1), Text = "Yay!", ZIndex = 32, Parent = cert })
round(yay, 0.5)
yay.Activated:Connect(function() certShade.Visible = false end)

-- sticker book
local bookShade, bookBody = panel("📖 Sticker book", C.butter)
new("UIGridLayout", { CellSize = UDim2.fromOffset(200, 130), CellPadding = UDim2.fromOffset(12, 12), Parent = bookBody })
local function drawBook()
	for _, c in bookBody:GetChildren() do
		if c:IsA("GuiObject") then c:Destroy() end
	end
	local got = string.split(player:GetAttribute("StickerList") or "", ",")
	for _, s in Config.STICKERS do
		local have = table.find(got, s.id) ~= nil
		local f = new("Frame", { BackgroundColor3 = have and Color3.fromRGB(255, 247, 214) or Color3.new(1, 1, 1), ZIndex = 23, Parent = bookBody })
		round(f, 0.15); stroke(f, have and C.butter or C.pink2, 3)
		new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.new(1, 0, 0.5, 0), Font = FONT, TextScaled = true, TextTransparency = have and 0 or 0.7, Text = s.emoji, ZIndex = 24, Parent = f })
		new("TextLabel", { BackgroundTransparency = 1, Position = UDim2.fromScale(0.05, 0.5), Size = UDim2.new(0.9, 0, 0.25, 0), Font = FONT, TextScaled = true, TextColor3 = C.ink, Text = s.name, ZIndex = 24, Parent = f })
		new("TextLabel", { BackgroundTransparency = 1, Position = UDim2.fromScale(0.05, 0.74), Size = UDim2.new(0.9, 0, 0.2, 0), Font = FONT, TextScaled = true, TextColor3 = C.lilac, Text = have and "✓ done" or (s.goal .. " · 💗" .. s.hearts), ZIndex = 24, Parent = f })
	end
end
bookBtn.Activated:Connect(function() drawBook(); bookShade.Visible = true; sound("pop") end)

-- buddy picker
local buddyShade, buddyBody = panel("🧸 Pick a buddy to follow you", C.pink)
new("UIGridLayout", { CellSize = UDim2.fromOffset(140, 160), CellPadding = UDim2.fromOffset(12, 12), Parent = buddyBody })
local function drawBuddies()
	for _, c in buddyBody:GetChildren() do
		if c:IsA("GuiObject") then c:Destroy() end
	end
	local mine = string.split(player:GetAttribute("Adopted") or "", ",")
	local any = false
	for _, p in Config.PLUSH do
		if table.find(mine, p.id) then
			any = true
			local b = new("TextButton", { BackgroundColor3 = Color3.new(1, 1, 1), Text = "", ZIndex = 23, Parent = buddyBody })
			round(b, 0.15); stroke(b, (player:GetAttribute("Buddy") == p.id) and C.hot or C.pink2, 4)
			if p.image ~= "" then
				new("ImageLabel", { BackgroundTransparency = 1, Size = UDim2.new(1, 0, 0.72, 0), Image = p.image, ScaleType = Enum.ScaleType.Fit, ZIndex = 24, Parent = b })
			else
				new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.new(1, 0, 0.72, 0), Font = FONT, TextScaled = true, Text = p.emoji, ZIndex = 24, Parent = b })
			end
			new("TextLabel", { BackgroundTransparency = 1, Position = UDim2.fromScale(0, 0.74), Size = UDim2.new(1, 0, 0.22, 0), Font = FONT, TextScaled = true, TextColor3 = C.ink, Text = p.name, ZIndex = 24, Parent = b })
			b.Activated:Connect(function()
				Remotes.Buddy:FireServer(p.id)
				buddyShade.Visible = false
				sound("squeak")
			end)
		end
	end
	if not any then
		new("TextLabel", { BackgroundTransparency = 1, Size = UDim2.fromOffset(300, 60), Font = FONT, TextScaled = true, TextColor3 = C.ink, Text = "Adopt a plush at the Plush Shop first! 🧸", ZIndex = 24, Parent = buddyBody })
	end
end
buddyBtn.Activated:Connect(function() drawBuddies(); buddyShade.Visible = true; sound("pop") end)

cpBtn.Activated:Connect(function() Remotes.ToCheckpoint:FireServer(); sound("pop") end)
eatBtn.Activated:Connect(function()
	Remotes.Bite:FireServer()
	local s = eatBtn:FindFirstChildOfClass("UIScale") or new("UIScale", { Parent = eatBtn })
	s.Scale = 0.88
	TweenService:Create(s, TweenInfo.new(0.25, Enum.EasingStyle.Back), { Scale = 1 }):Play()
end)

------------------------------------------------------------------ film camera at the Slurp House
local seatedTable = 0
local filmMode = 0
local camera = workspace.CurrentCamera
local function setFilm(mode: number)
	filmMode = mode
	if mode == 0 then
		camera.CameraType = Enum.CameraType.Custom
		filmBtn:FindFirstChildOfClass("TextLabel").Text = "🎬"
	else
		camera.CameraType = Enum.CameraType.Scriptable
		filmBtn:FindFirstChildOfClass("TextLabel").Text = mode == 1 and "📷" or "🎥"
	end
end
filmBtn.Activated:Connect(function() setFilm((filmMode + 1) % 3); sound("pop") end)
RunService.RenderStepped:Connect(function()
	if filmMode == 0 then return end
	local head = player.Character and player.Character:FindFirstChild("Head") :: BasePart?
	if not head then return end
	local cf = head.CFrame
	if filmMode == 1 then -- across the table, like a phone on a stand
		local eye = cf.Position + cf.LookVector * 5 + Vector3.new(0, -0.4, 0)
		camera.CFrame = CFrame.lookAt(eye, cf.Position + Vector3.new(0, -0.6, 0))
	else -- side angle
		local eye = cf.Position + cf.LookVector * 3.5 + cf.RightVector * 3 + Vector3.new(0, 0.6, 0)
		camera.CFrame = CFrame.lookAt(eye, cf.Position + cf.LookVector * 1.2 + Vector3.new(0, -0.8, 0))
	end
end)

local function watchSeat()
	local hum = player.Character and player.Character:WaitForChild("Humanoid", 10) :: Humanoid?
	if not hum then return end
	hum.Seated:Connect(function(active, seat)
		local isMukbang = active and seat and CollectionService:HasTag(seat, "MukbangSeat")
		filmBtn.Visible = isMukbang == true
		if isMukbang then
			seatedTable = seat:GetAttribute("Table") or 0
		elseif filmMode ~= 0 then
			setFilm(0)
		end
	end)
	-- squishy landings and bouncy dough
	hum.StateChanged:Connect(function(_, state)
		if state ~= Enum.HumanoidStateType.Landed then return end
		local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if not root then return end
		local params = RaycastParams.new()
		params.FilterDescendantsInstances = { player.Character }
		local hit = workspace:Raycast(root.Position, Vector3.new(0, -8, 0), params)
		local part = hit and hit.Instance
		if not part then return end
		if CollectionService:HasTag(part, "Bouncy") then
			root.AssemblyLinearVelocity = Vector3.new(root.AssemblyLinearVelocity.X, part:GetAttribute("Power") or 70, root.AssemblyLinearVelocity.Z)
			sound("boing", hit.Position)
			burst(hit.Position, 10)
		end
		if CollectionService:HasTag(part, "SquishPlatform") and not part:GetAttribute("Squishing") then
			part:SetAttribute("Squishing", true)
			local q = part:GetAttribute("Squish") or 0.2
			local size, cf = part.Size, part.CFrame
			local squashed = Vector3.new(size.X * (1 + q * 0.5), size.Y * (1 - q), size.Z * (1 + q * 0.5))
			local down = cf * CFrame.new(0, -size.Y * q / 2, 0)
			TweenService:Create(part, TweenInfo.new(0.08, Enum.EasingStyle.Quad), { Size = squashed, CFrame = down }):Play()
			task.delay(0.09, function()
				local back = TweenService:Create(part, TweenInfo.new(0.5, Enum.EasingStyle.Elastic, Enum.EasingDirection.Out), { Size = size, CFrame = cf })
				back:Play()
				back.Completed:Wait()
				part:SetAttribute("Squishing", nil)
			end)
			sound(part:GetAttribute("Sound") or "jelly", hit.Position)
		end
	end)
end
player.CharacterAdded:Connect(function() task.defer(watchSeat) end)
if player.Character then task.defer(watchSeat) end

------------------------------------------------------------------ world juice
-- plush bob on their shelves, bulbs blink, the truck shimmers holo pink
-- the place streams far-away parts, so look for the truck and bulbs again every few seconds
local truckParts: { BasePart } = {}
local bulbs: { BasePart } = {}
local HOLO = { C.hot, Color3.fromRGB(255, 110, 200), Color3.fromRGB(220, 120, 255), Color3.fromRGB(255, 130, 170) }
local function isHot(c: Color3): boolean
	return math.abs(c.R - C.hot.R) < 0.08 and math.abs(c.G - C.hot.G) < 0.08 and math.abs(c.B - C.hot.B) < 0.08
end
task.spawn(function()
	while true do
		local parts = {}
		for _, t in CollectionService:GetTagged("SquishTruck") do
			for _, p in t:GetDescendants() do
				if p:IsA("BasePart") and p.Name ~= "Chassis" and (p:GetAttribute("Holo") or isHot(p.Color)) then
					p:SetAttribute("Holo", true)
					table.insert(parts, p)
				end
			end
		end
		truckParts = parts
		local found = {}
		local land = workspace:FindFirstChild("SquishLand")
		if land then
			for _, b in land:GetDescendants() do
				if b:IsA("BasePart") and b.Name == "Bulb" then table.insert(found, b) end
			end
		end
		bulbs = found
		task.wait(3)
	end
end)
local clock = 0
RunService.Heartbeat:Connect(function(dt)
	clock += dt
	for _, part in CollectionService:GetTagged("PlushStandee") do
		local att = part:FindFirstChild("Show")
		local art = att and att:FindFirstChild("PlushArt") :: BillboardGui?
		if art then
			art.StudsOffset = Vector3.new(0, math.sin(clock * 2.4 + part.Position.X) * 0.18, 0)
		end
	end
	for i, p in truckParts do
		local k = (math.sin(clock * 1.6 + i * 0.5) + 1) / 2
		local a = HOLO[(math.floor(clock * 0.5 + i * 0.13) % #HOLO) + 1]
		p.Color = C.hot:Lerp(a, k * 0.7)
	end
	local on = math.floor(clock * 2.5) % 2
	for i, b in bulbs do
		b.Color = (i % 2 == on) and Color3.fromRGB(255, 220, 120) or Color3.fromRGB(255, 170, 210)
	end
end)

------------------------------------------------------------------ messages from the server
Remotes.Notify.OnClientEvent:Connect(function(kind: string, d)
	if kind == "hug" then
		sound("squeak", d.at)
		burst(d.at, 18, { C.pink, C.pink2, C.hot })
		floatText(d.at + Vector3.new(0, 2, 0), "+1 💗")
	elseif kind == "adopted" then
		local p = Config.plush(d.id)
		if p then
			certImg.Image = p.image
			certEmoji.Text = p.image == "" and p.emoji or ""
			certName.Text = p.name
			certShade.Visible = true
			pop(cert)
			sound("cheer")
			burst(d.at, 60, nil, true)
		end
	elseif kind == "toast" then
		say(d.text)
	elseif kind == "sticker" then
		say(d.emoji .. " Sticker! " .. d.name .. "  +" .. d.hearts .. " 💗", 3.5)
		sound("cheer")
		local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if root then burst(root.Position + Vector3.new(0, 3, 0), 50, nil, true) end
	elseif kind == "menu" then
		menuTable = d.table
		menuShade.Visible = true
		pop(menuShade:FindFirstChildOfClass("Frame") :: Frame)
		sound("pop")
	elseif kind == "served" then
		say(d.emoji .. " " .. d.name .. " is served! Tap EAT 😋")
		sound("chime")
	elseif kind == "bite" then
		if d.at then
			sound(d.sound, d.at)
			if d.who == player.UserId then
				burst(d.at, 8, { C.butter, Color3.new(1, 1, 1) })
				floatText(d.at + Vector3.new(0, 1.5, 0), "+🪙", Color3.fromRGB(214, 150, 20))
			end
		end
	elseif kind == "ate" then
		say("All gone! Yummy 😋 Order more from the tablet")
		sound("cheer")
	elseif kind == "seated" then
		say("Tap the tablet to order 🍜  ·  🎬 to film")
	elseif kind == "coin" then
		local coin = d.coin :: BasePart?
		if coin then
			coin.LocalTransparencyModifier = 1
			sound("coin", coin.Position)
			floatText(coin.Position, "+1 🪙", Color3.fromRGB(214, 150, 20))
			task.delay(30, function() coin.LocalTransparencyModifier = 0 end)
		end
	elseif kind == "checkpoint" then
		say("⭐ Stage " .. d.stage .. " saved!")
		sound("chime")
	elseif kind == "finish" then
		say("🏆 You squished to the top! +" .. d.hearts .. " 💗 and a sparkle trail!", 4)
		sound("cheer")
		local root = player.Character and player.Character:FindFirstChild("HumanoidRootPart") :: BasePart?
		if root then burst(root.Position + Vector3.new(0, 3, 0), 90, nil, true) end
	elseif kind == "driving" then
		say("🎀 Drive onto the pink circle at the Plush Shop to load up!", 3.5)
	elseif kind == "loaded" then
		say("Loaded up! 🎁 Find the houses with wish bubbles")
		sound("chime")
	elseif kind == "delivered" then
		local p = Config.plush(d.id)
		say(((p and p.name) or "Plush") .. " found a new home! +2 💗")
		sound("cheer", d.at)
		if d.at then burst(d.at + Vector3.new(0, 3, 0), 60, nil, true) end
	elseif kind == "round" then
		say("Every house is happy! ⭐ +" .. d.bonus .. " 💗  New wishes coming…", 4)
		sound("cheer")
	end
end)
