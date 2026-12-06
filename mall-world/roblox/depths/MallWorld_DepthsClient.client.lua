-- StarterPlayer.StarterPlayerScripts.MallWorld_DepthsClient (LocalScript)
-- Mall World · Chapter I, this player's side: the look of each place, the title card, the ringing phone, the ending.
-- Astra's rule: 3D is the world as it exists; the "remembered" grade stands in for 8-bit, which Roblox cannot render.
local RS = game:GetService("ReplicatedStorage")
local TS = game:GetService("TweenService")
local Lighting = game:GetService("Lighting")
local Players = game:GetService("Players")
local Debris = game:GetService("Debris")

local MW = RS:WaitForChild("MW")
local D = require(MW:WaitForChild("Depths"))
local remote = MW:WaitForChild("DepthsRemote")
local root = workspace:WaitForChild("MallWorld_Depths")
local C = D.copy
local player = Players.LocalPlayer
local PING = "rbxasset://sounds/electronicpingshort.wav"
local SERIF = Font.new("rbxasset://fonts/families/Merriweather.json", Enum.FontWeight.Regular, Enum.FontStyle.Italic)
local MONO = Font.new("rbxasset://fonts/families/RobotoMono.json", Enum.FontWeight.Bold)
local HAND = Font.new("rbxasset://fonts/families/IndieFlower.json")

-- ---- the look ----
local grade = Instance.new("ColorCorrectionEffect"); grade.Name = "MW_DepthsGrade"; grade.Enabled = false; grade.Parent = Lighting
local REMEMBERED = { Saturation = -.55, Contrast = .18, Brightness = -.03, TintColor = Color3.fromHex("#d9c8f2") }
local REAL = { Saturation = 0, Contrast = 0, Brightness = 0, TintColor = Color3.new(1, 1, 1) }
local CRISP = { Saturation = .12, Contrast = .12, Brightness = .04, TintColor = Color3.new(1, 1, 1) }
local function look(target, secs)
	grade.Enabled = true
	local tw = TS:Create(grade, TweenInfo.new(secs or 0), target); tw:Play()
	if target == REAL then tw.Completed:Once(function() if grade.Saturation == 0 then grade.Enabled = false end end) end
end

-- ---- the screen ----
local gui = Instance.new("ScreenGui"); gui.Name = "MW_Depths"; gui.ResetOnSpawn = false; gui.IgnoreGuiInset = true; gui.DisplayOrder = 50; gui.Parent = player:WaitForChild("PlayerGui")
local function label(props)
	local t = Instance.new("TextLabel"); t.BackgroundTransparency = 1; t.TextWrapped = true; t.TextTransparency = 1
	for k, v in pairs(props) do t[k] = v end
	t.Parent = props.Parent or gui; return t
end
local veil = Instance.new("Frame"); veil.Size = UDim2.fromScale(1, 1); veil.BackgroundColor3 = Color3.new(0, 0, 0); veil.BackgroundTransparency = 1; veil.BorderSizePixel = 0; veil.ZIndex = 5; veil.Parent = gui
local zone = label({ AnchorPoint = Vector2.new(.5, 1), Position = UDim2.new(.5, 0, 1, -18), Size = UDim2.new(.8, 0, 0, 22), FontFace = MONO, TextSize = 13, TextColor3 = Color3.fromHex("#fff6ee"), Text = "" })
local function fade(obj, prop, to, secs) local tw = TS:Create(obj, TweenInfo.new(secs or .6), { [prop] = to }); tw:Play(); return tw end
local function flash()
	veil.BackgroundColor3 = Color3.new(1, 1, 1); veil.BackgroundTransparency = 0
	fade(veil, "BackgroundTransparency", 1, 1.1).Completed:Once(function() veil.BackgroundColor3 = Color3.new(0, 0, 0) end)
end

-- the one title card, once per session, during the descent
local carded = false
local function card()
	if carded then return end; carded = true
	local title = label({ AnchorPoint = Vector2.new(.5, .5), Position = UDim2.fromScale(.5, .42), Size = UDim2.new(.9, 0, 0, 60), FontFace = MONO, TextSize = 30, TextColor3 = Color3.fromHex("#f4ecfb"), Text = "", ZIndex = 6 })
	title.TextTransparency = 0
	for i = 1, #C.card[1] do title.Text = string.sub(C.card[1], 1, i); task.wait(.055) end
	task.wait(1.4)
	for i = 2, #C.card do
		local line = label({ AnchorPoint = Vector2.new(.5, .5), Position = UDim2.new(.5, 0, .42, 22 + i * 26), Size = UDim2.new(.9, 0, 0, 24), FontFace = SERIF, TextSize = 18, TextColor3 = Color3.fromHex("#e7dcf2"), Text = C.card[i], ZIndex = 6 })
		fade(line, "TextTransparency", 0, .8); Debris:AddItem(line, 9 - i); task.wait(1.5)
	end
	task.wait(1.6); fade(title, "TextTransparency", 1, .8); Debris:AddItem(title, 1)
end

-- the payphone: this player's prompt and this player's ringing
local ringing = false
local function ring(on)
	ringing = on; local phone = root.Lower:FindFirstChild("Phone"); if not phone then return end   -- far rooms stream in; it may not exist yet
	phone.Prompt.ActionText = on and C.answer or C.phone
	if not on then return end
	task.spawn(function()
		while ringing do
			for k = 0, 1 do for i = 0, 15 do
				if not ringing then break end
				local s = Instance.new("Sound"); s.SoundId = PING; s.PlaybackSpeed = (i % 2 == 0) and 1.9 or 2.3; s.Volume = .35; s.RollOffMaxDistance = 160; s.Parent = phone
				s:Play(); Debris:AddItem(s, 1); task.wait(.045)
			end task.wait(.4) end
			task.wait(2.6)
		end
	end)
end

-- the ending: the handwritten entry, the chapter, and a choice
local ending
local function showEnding(again)
	if ending then ending:Destroy() end
	ending = Instance.new("Frame"); ending.Size = UDim2.fromScale(1, 1); ending.BackgroundColor3 = Color3.new(0, 0, 0); ending.BackgroundTransparency = 1; ending.BorderSizePixel = 0; ending.ZIndex = 20; ending.Active = true; ending.Parent = gui
	fade(ending, "BackgroundTransparency", 0, again and .5 or 2.4)
	local page = Instance.new("Frame"); page.AnchorPoint = Vector2.new(.5, .5); page.Position = UDim2.fromScale(.5, .36); page.Size = UDim2.new(0, 420, 0, 150); page.BackgroundColor3 = Color3.fromHex("#f3ead8"); page.BackgroundTransparency = 1; page.BorderSizePixel = 0; page.Rotation = -1.2; page.ZIndex = 21; page.Parent = ending
	local limit = Instance.new("UISizeConstraint"); limit.MaxSize = Vector2.new(420, 170); limit.Parent = page
	local entry = label({ Parent = page, Size = UDim2.new(1, -40, 1, -30), Position = UDim2.fromOffset(20, 15), FontFace = HAND, TextSize = 26, TextColor3 = Color3.fromHex("#2a2219"), Text = C.entry, ZIndex = 22 })
	local ch1 = label({ Parent = ending, AnchorPoint = Vector2.new(.5, 0), Position = UDim2.new(.5, 0, .36, 110), Size = UDim2.new(.9, 0, 0, 20), FontFace = MONO, TextSize = 13, TextColor3 = Color3.fromHex("#fff6ee"), Text = C.chapter[1], ZIndex = 21 })
	local ch2 = label({ Parent = ending, AnchorPoint = Vector2.new(.5, 0), Position = UDim2.new(.5, 0, .36, 136), Size = UDim2.new(.9, 0, 0, 34), FontFace = SERIF, TextSize = 26, TextColor3 = Color3.fromHex("#fff6ee"), Text = C.chapter[2], ZIndex = 21 })
	local function button(text, x, primary)
		local b = Instance.new("TextButton"); b.AnchorPoint = Vector2.new(.5, 0); b.Position = UDim2.new(.5, x, .36, 196); b.Size = UDim2.fromOffset(120, 44); b.Text = text; b.FontFace = SERIF; b.TextSize = 16
		b.BackgroundColor3 = primary and Color3.fromHex("#fff6ee") or Color3.new(0, 0, 0); b.TextColor3 = primary and Color3.fromHex("#17121f") or Color3.fromHex("#fff6ee"); b.BackgroundTransparency = 1; b.TextTransparency = 1; b.ZIndex = 22; b.Parent = ending
		local c = Instance.new("UICorner"); c.CornerRadius = UDim.new(1, 0); c.Parent = b
		local st = Instance.new("UIStroke"); st.Color = Color3.fromHex("#fff6ee"); st.Transparency = .6; st.ApplyStrokeMode = Enum.ApplyStrokeMode.Border; st.Parent = b
		return b
	end
	local go, stay = button(C.go, -68, true), button(C.stay, 68, false)
	local function close(continue)
		if continue then remote:FireServer("continue") end
		local e = ending; ending = nil
		for _, o in ipairs(e:GetDescendants()) do if o:IsA("GuiObject") then o.Visible = false end end
		fade(e, "BackgroundTransparency", 1, .9); Debris:AddItem(e, 1)
	end
	go.Activated:Connect(function() close(true) end); stay.Activated:Connect(function() close(false) end)
	task.delay(again and .4 or 2.6, function() if ending then fade(page, "BackgroundTransparency", 0, 1.6); fade(entry, "TextTransparency", 0, 1.6) end end)
	task.delay(again and 1.2 or 8.2, function() if ending then fade(ch1, "TextTransparency", .2, 1.6); fade(ch2, "TextTransparency", 0, 1.6) end end)
	task.delay(again and 1.6 or 11, function() if ending then for _, b in ipairs({ go, stay }) do fade(b, "TextTransparency", 0, 1.2) end fade(go, "BackgroundTransparency", 0, 1.2) end end)
end

remote.OnClientEvent:Connect(function(what, a)
	if what == "where" then
		zone.Text = C.zone[a] or ""; zone.TextTransparency = (a ~= "" and .35 or 1)
		if a == "lower" then look(REMEMBERED, 0) elseif a == "top" then look(CRISP, 0) else look(REAL, 0) end
	elseif what == "floor" then
		local d = root.Cabin:FindFirstChild("Display"); if d then d.Gui.Text.Text = a end
	elseif what == "descent" then
		local d = root.Cabin:FindFirstChild("Display"); if d then d.Gui.Text.Text = "·" end; look(REMEMBERED, a - 1); task.spawn(card)
	elseif what == "cut" then
		flash()
	elseif what == "ring" then
		ring(a)
	elseif what == "ending" then
		ring(false); showEnding(a)
	end
end)
