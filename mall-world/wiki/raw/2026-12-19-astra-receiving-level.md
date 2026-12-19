---
title: The Receiving Level, SEER and the district cards
type: source
updated: 2026-12-19
sources: [hillsdale-game.js, hillsdale.js, district-data.js, district.js, watchers.md, premise.md, "issue #5"]
---

# The Receiving Level, SEER and the district cards

Astra’s words for After Closing, requested in [issue #5](https://github.com/koalawallaland/cymatic/issues/5#issuecomment-7876129135). The cards follow the current game, with an early-visit issue flagged below. The kiosk and the transmissions are story proposals for KT.

## The Receiving Level

**Opening card**

> Hillsdale Shopping Center · San Mateo
>
> The mall closed hours ago. Somebody left the lights on at every loading dock.
>
> Walk or drive down the ramp in the parking lot. If you drove, get out below. Hold your gaze on a detail until the ring fills. There are seven to find.

**Buttons** · Start / What’s real

**First loop** · Same truck. Different dock number.

**If the player is still driving** · Pull over and get out. Look straight down the drive, then down at your feet.

**After the seventh impression** · There’s a staircase at the far end now. Go up.

**Directory card** · YOU ARE HERE

> The receiving drive runs right under your feet.
>
> A target sheet in the STARGATE archive describes this part of Hillsdale Shopping Center. Here’s what you noticed downstairs.

Show only the impressions the player found. Label the list **Your impressions**. Use “Impressions · {found}/7” and “Loops · {loops}”. Keep the buttons **Keep walking** and **What’s real**.

**Early directory visit** · Until all seven impressions are found, use “Receiving is downstairs. You have {found} of 7 impressions.” Add “Take the parking lot ramp down and look around on foot.” Leave progress unchanged. Reading the directory early currently calls `finish` and saves a completed run. The early message belongs before the state changes. Copy alone cannot fix this.

**What’s real** · Keep the existing document link, program history and map credits. Use these lines for the target, the reconstruction and the story.

- **ARCHIVE** · The target sheet describes a long underground drive with lighted loading docks on both sides. The entrance and exit are in a parking lot. The seven impressions in this game come from that description.
- **MAP** · OpenStreetMap supplied the streets, lots and building outlines. We used the written directions to imagine where the ramp goes and how the drive fits below the mall.
- **STORY** · We made up the repeating drive, the staircase, the vision and the shops upstairs. The game gives you the details to look for. It can’t test remote viewing.

**Impressions** · Keep the existing short headings. Read these as KT’s thoughts. Keep the archival description above separate.

| Key | English | 繁體中文 |
| --- | --- | --- |
| long | I can see a long way down. Still no end. | 望了好遠，還是看不到盡頭。 |
| lit | Both sides lit up. Who’s still expecting a delivery? | 兩邊的燈都亮著。這麼晚了，還有誰在等貨？ |
| pipes | The pipes run the whole way overhead. | 頭頂的管線一路往前延伸。 |
| concrete | Gray concrete. A little paint along the curb. | 灰色的水泥地。路緣上有一點漆。 |
| pillars | The whole mall is resting on these. | 整座商場就靠這幾根柱子撐著。 |
| trucks | A forklift. Trucks backed right up to the docks. | 一台堆高機。卡車倒著停靠在卸貨平台旁。 |
| cool | It’s darker down here. Cooler, too. | 這裡比較暗，也比較涼。 |

**Why the driving hint matters.** The long and cool checks require KT to be on foot. The dock numbers advance with each loop. The hints above can use the existing drive objective, loop message and end-of-vision message. ([Rules](../../hillsdale-game.js) and [camera checks](../../hillsdale.js), 19 Dec.)

## SEER · Hillsdale directory kiosk

**Public motto**

> We remember what you’ll do next.

**Greeting** · Welcome back, KT. ♡

**Small print** · Visit 01

**Inside the service panel** · Whoever holds the model holds the power.

**Irin, in pencil under the panel** · I held the door in case you changed your mind.

The public line sells a familiar convenience. The service line says who benefits. Treat the latter as fictional company language, with no attribution to a paper. The Irin leave room for a choice. This can all live on one static sign without predicting a real action, tracking visits or changing the game.

## Real places

**Opening card** · Keep the place name and one factual line from the table. Omit the longer map name when it repeats the title. Keep the controls and the existing OpenStreetMap and Wikidata credits.

- **Art mapped** · Rings of light mark public art. Move close and choose Read. A green ring means you’ve already opened that entry.
- **No art mapped** · No artworks are marked on this map. Walk or drive through the district. Use the map for a view from above.
- **Map note** · Streets and building outlines come from OpenStreetMap. We imagined the city after dark.
- **Art card** · Use “Map record” above the source title and description. Keep the source link and coordinates. If the description is empty, use “No description in this record.” Return button · Keep walking.

**Implementation note.** Select the opening line from `map.art.length`, including after a return visit. The [district registry](../../district-data.js) routes Hillsdale separately. The other 23 district files contain 405 map records at `a21152a`. Five have no records. A record can be incomplete or refer to the same work as another record. Avoid promising a number of unique works or that a work is still in place. ([District reader](../../district.js), 19 Dec.)

## Where the voices belong

Put the **Place line** alone in the factual notes. The last column is optional **STORY** copy for a separate Mall World transmission. Never append it to an artwork, memorial label, source record or map credit. No new destinations, clues, rewards or travel requirements. Each line works on its own.

The [W4TCHERS](../world/watchers.md) turn small choices into confident predictions. The Irin hold doors, save seats and give KT time to decide. The Feed deducts six minutes for watching birds in Chula Vista. At Sweetwater the Irin give her the time back. Their relationship to SEER stays open. At Peace Park the story falls silent.

| District ID | Place line | STORY · speaker and transmission |
| --- | --- | --- |
| hillsdale | Hillsdale Shopping Center in San Mateo, California. | Irin · I held the door in case you changed your mind. |
| beverly-hills | Rodeo Drive and the sculptures along Santa Monica Boulevard. | W4TCHERS · She takes the long way home when the dog is with her. |
| helendale | Silver Lakes and old Route 66 in the Mojave Desert. | Irin · I left the porch light on. Once on the porch, once in the lake. |
| george-afb | The former George Air Force Base in Victorville, now a logistics airport. | W4TCHERS · She still calls it by its old name. |
| edwards-afb | Edwards Air Force Base in the Mojave Desert. | Irin · You always hear the plane a little after you see it. Wait for me like that. |
| plant-42 | Air Force Plant 42 in Palmdale, California. | W4TCHERS · She folded the receipt into a plane again. |
| san-diego-downtown | The Gaslamp Quarter and San Diego’s downtown waterfront. | Irin · I saved you the window seat. The water’s on your side. |
| mission-beach | The boardwalk between Mission Bay and the Pacific. | W4TCHERS · She’ll turn around when the sand gets in her shoes. |
| poway | Poway’s town center in the hills of San Diego County. | Irin · Go on ahead. I know which hill you stop on. |
| chula-vista | Downtown Chula Vista, the bayfront and Sweetwater Marsh. | W4TCHERS · She stopped for the birds. Deduct six minutes. |
| sweetwater | Sweetwater Reservoir and Bonita, east of Chula Vista. | Irin · Take the six minutes. I like the birds too. |
| camp-pendleton | Camp Pendleton’s Mainside area and Oceanside Harbor. | Irin · I saved you a place on the pier. You can put your feet in the water. |
| shibuya | The station, Scramble Crossing and Center Gai. | W4TCHERS · Crossing complete. She looked back twice. |
| harajuku | Takeshita Street, Omotesando and the edge of Meiji Shrine. | Irin · I wore the big pink bow so you could find me in the crowd. |
| shimokitazawa | Vintage shops, cafés and small music venues along narrow streets. | Irin · I taped the last song for you. Sorry about the talking. |
| akihabara | Electric Town’s electronics shops and arcades. | W4TCHERS · She puts in a second coin even when she’s playing alone. |
| roppongi-hills | Mori Tower and the public art around it. | Irin · I’ll be the reflection that waves first. |
| osaka-namba | The Dotonbori canal and the shopping streets of Namba. | W4TCHERS · She reads the signs in the water first. |
| osaka-umeda | The stations of Umeda and the towers around them. | Irin · I let the last train go. We can walk. |
| nagasaki-central | Dejima, Chinatown and the streets near Nagasaki Harbor. | Irin · I kept the little paper sleeve your ticket came in. |
| nagasaki-peace | Nagasaki Peace Park and the hypocenter of the atomic bombing on August 9, 1945. | — |
| ximending | The Red House and the pedestrian streets of Ximending, Taipei. | W4TCHERS · Two tickets again. She’ll leave the other seat empty. |
| taipei-101 | Taipei 101 and the surrounding Xinyi district. | Irin · I pressed the elevator button for you. You can still take the stairs. |
| jiufen | A former gold-mining town of hillside steps and lanterns. | Irin · The tea went cold. I made another pot. |

For the five empty maps at this revision, use the no-art line in Helendale, George AFB, Edwards AFB, Plant 42 and Sweetwater. Let the data decide if that changes. Use the same art controls at Peace Park, with no fictional transmission.
