-- SQUISH! Land settings: every name, price and number the game uses lives here.
-- ReplicatedStorage.SquishLand.Config (ModuleScript)

local Config = {}

-- Plush on the Plush Shop shelves. `image` is a Roblox image id ("rbxassetid://…"),
-- empty until the art is uploaded: the standee then shows the emoji and name.
Config.PLUSH = {
	{ id = "kt", name = "KT", price = 8, emoji = "😇", image = "" },
	{ id = "koala", name = "Koala", price = 5, emoji = "🐨", image = "" },
	{ id = "boba", name = "Boba", price = 5, emoji = "🐶", image = "" },
	{ id = "sunny", name = "Sunny", price = 6, emoji = "🐮", image = "" },
	{ id = "grimboi", name = "Grimboi", price = 7, emoji = "💀", image = "", credit = "art by Joey" },
	{ id = "coco", name = "Coco", price = 8, emoji = "💗", image = "" },
}

-- Who rides in the pink truck on Plush Delivery.
Config.CREW = { "kt", "coco", "boba", "grimboi" }

Config.START_HEARTS = 3
Config.HUG_HEARTS = 1
Config.DELIVERY_HEARTS = 2
Config.ROUND_BONUS = 5
Config.FINISH_HEARTS = 20

-- Slurp House menu. bites = taps to finish; coins per bite; sound = which eating sound.
-- shape/colour make the food on the plate; emoji floats over it.
Config.MENU = {
	{ id = "mukbang", name = "Mukbang", emoji = "🍗", items = {
		{ id = "chicken", name = "Crispy Chicken", emoji = "🍗", bites = 6, coins = 2, sound = "crunch", shape = "Ball", color = Color3.fromRGB(214, 140, 60) },
		{ id = "dumplings", name = "Giant Dumplings", emoji = "🥟", bites = 8, coins = 2, sound = "chew", shape = "Ball", color = Color3.fromRGB(255, 244, 228) },
		{ id = "noodles", name = "Fire Noodles", emoji = "🌶️", bites = 10, coins = 3, sound = "slurp", shape = "Cylinder", color = Color3.fromRGB(230, 70, 50) },
		{ id = "honeycomb", name = "Honeycomb", emoji = "🍯", bites = 5, coins = 3, sound = "crunch", shape = "Block", color = Color3.fromRGB(255, 196, 60) },
		{ id = "candy_fruit", name = "Candy Fruit Sticks", emoji = "🍓", bites = 6, coins = 3, sound = "crunch", shape = "Ball", color = Color3.fromRGB(255, 70, 110) },
	} },
	{ id = "ramen", name = "Ramen", emoji = "🍜", items = {
		{ id = "pink_ramen", name = "Pink Ramen", emoji = "🍜", bites = 8, coins = 2, sound = "slurp", shape = "Cylinder", color = Color3.fromRGB(255, 170, 200) },
		{ id = "cheesy_ramen", name = "Cheesy Ramen", emoji = "🧀", bites = 8, coins = 2, sound = "slurp", shape = "Cylinder", color = Color3.fromRGB(255, 214, 90) },
		{ id = "miso_ramen", name = "Miso Ramen", emoji = "🥢", bites = 8, coins = 2, sound = "slurp", shape = "Cylinder", color = Color3.fromRGB(214, 160, 100) },
	} },
	{ id = "drinks", name = "Drinks", emoji = "🧋", items = {
		{ id = "boba", name = "Boba Tea", emoji = "🧋", bites = 4, coins = 1, sound = "sip", shape = "Cylinder", color = Color3.fromRGB(200, 160, 120) },
		{ id = "strawberry_milk", name = "Strawberry Milk", emoji = "🍓", bites = 4, coins = 1, sound = "sip", shape = "Cylinder", color = Color3.fromRGB(255, 190, 210) },
		{ id = "melon_soda", name = "Melon Soda", emoji = "🍈", bites = 4, coins = 1, sound = "sip", shape = "Cylinder", color = Color3.fromRGB(140, 230, 150) },
	} },
	{ id = "snacks", name = "Snacks", emoji = "🍿", items = {
		{ id = "chips", name = "Crunchy Chips", emoji = "🥔", bites = 6, coins = 1, sound = "crunch", shape = "Block", color = Color3.fromRGB(255, 220, 120) },
		{ id = "mochi", name = "Mochi", emoji = "🍡", bites = 5, coins = 2, sound = "chew", shape = "Ball", color = Color3.fromRGB(255, 200, 230) },
		{ id = "popcorn", name = "Popcorn", emoji = "🍿", bites = 6, coins = 1, sound = "crunch", shape = "Ball", color = Color3.fromRGB(255, 250, 230) },
	} },
	{ id = "dessert", name = "Dessert", emoji = "🍰", items = {
		{ id = "cake", name = "Strawberry Cake", emoji = "🍰", bites = 6, coins = 2, sound = "chew", shape = "Cylinder", color = Color3.fromRGB(255, 230, 240) },
		{ id = "ice_cream", name = "Ice Cream", emoji = "🍦", bites = 5, coins = 2, sound = "chew", shape = "Ball", color = Color3.fromRGB(200, 230, 255) },
		{ id = "macarons", name = "Macarons", emoji = "🌈", bites = 6, coins = 2, sound = "crunch", shape = "Cylinder", color = Color3.fromRGB(200, 160, 245) },
	} },
}

-- Sticker book: goals with rewards.
Config.STICKERS = {
	{ id = "first_hug", name = "First Hug", emoji = "🤗", goal = "Hug a plush", hearts = 2 },
	{ id = "adopt_all", name = "Plush Parent", emoji = "🧸", goal = "Adopt every plush", hearts = 15 },
	{ id = "deliver12", name = "Super Driver", emoji = "🎀", goal = "Deliver to 12 houses", hearts = 10 },
	{ id = "climb", name = "Squish Champ", emoji = "🏆", goal = "Reach the top of Squish Climb", hearts = 10 },
	{ id = "bites50", name = "Big Appetite", emoji = "😋", goal = "Take 50 bites", hearts = 8 },
	{ id = "menus", name = "Taste Tester", emoji = "🍱", goal = "Eat from every menu", hearts = 8 },
}

-- Sounds. Built-in placeholders so nothing is silent; swap in real ids (crunchy ASMR!)
-- from the Creator Store or KT's own uploads.
Config.SOUNDS = {
	squeak = { id = "rbxasset://sounds/electronicpingshort.wav", speed = 1.8, volume = 0.5 },
	pop = { id = "rbxasset://sounds/button.wav", speed = 1.2, volume = 0.6 },
	chime = { id = "rbxasset://sounds/electronicpingshort.wav", speed = 1.0, volume = 0.7 },
	cheer = { id = "rbxasset://sounds/electronicpingshort.wav", speed = 0.8, volume = 0.8 },
	coin = { id = "rbxasset://sounds/electronicpingshort.wav", speed = 2.2, volume = 0.5 },
	crunch = { id = "rbxasset://sounds/button.wav", speed = 0.7, volume = 0.9 },
	chew = { id = "rbxasset://sounds/action_jump_land.mp3", speed = 1.6, volume = 0.8 },
	slurp = { id = "rbxasset://sounds/swoosh.wav", speed = 0.6, volume = 0.8 },
	sip = { id = "rbxasset://sounds/swoosh.wav", speed = 1.4, volume = 0.6 },
	jelly = { id = "rbxasset://sounds/action_jump_land.mp3", speed = 0.8, volume = 0.7 },
	cloud = { id = "rbxasset://sounds/action_jump_land.mp3", speed = 1.3, volume = 0.5 },
	butter = { id = "rbxasset://sounds/action_jump_land.mp3", speed = 0.6, volume = 0.7 },
	dough = { id = "rbxasset://sounds/action_jump_land.mp3", speed = 0.9, volume = 0.7 },
	key = { id = "rbxasset://sounds/button.wav", speed = 1.0, volume = 0.7 },
	boing = { id = "rbxasset://sounds/swoosh.wav", speed = 1.8, volume = 0.7 },
}

Config.COLORS = {
	pink = Color3.fromRGB(255, 143, 196),
	pink2 = Color3.fromRGB(255, 196, 223),
	hot = Color3.fromRGB(255, 79, 174),
	lilac = Color3.fromRGB(201, 140, 245),
	cream = Color3.fromRGB(255, 246, 236),
	butter = Color3.fromRGB(255, 224, 138),
	mint = Color3.fromRGB(185, 245, 216),
	sky = Color3.fromRGB(159, 227, 255),
	ink = Color3.fromRGB(75, 53, 81),
}

function Config.plush(id: string)
	for _, p in Config.PLUSH do
		if p.id == id then
			return p
		end
	end
	return nil
end

function Config.food(id: string)
	for _, cat in Config.MENU do
		for _, item in cat.items do
			if item.id == id then
				return item, cat
			end
		end
	end
	return nil, nil
end

return Config
