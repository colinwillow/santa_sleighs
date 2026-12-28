# STYLE TEST: the porch picture, built again in the game (Dec 28)
**Beside each other: `images/feedback/push/style/porch.jpg`** (left the original, right the game). The game alone, large: `porch_game.jpg`.
Made with: `node tools/trailer/film.mjs style_porch still=.03 size=1536x1024` (`tools/trailer/shots/style_porch.mjs`, things in `tools/trailer/stylekit.js`). **Nothing of it is in the game**; the tube is a finished piece that can hang there (below).
**Colin on the original:** "Look at that light, those shitty lights like that under a roof in that kind of green gray. I love the Santa Claus too, that bigger one, he's just looking real haggard."

**What is real and what is a film trick.** Real: Walter's house, Nick and Walter as modelled (only their bones are moved), the shaders with their outlines, a car from the kit. Built for the picture: fuse box, milk machine, rail, shovel, flat snowman with blower, pot, pickets, snow on the edges, neighbour's house, works, big glasses. Tricks: whatever stood in the way is cut out, the light is painted over in the shaders for this one picture, Walter's neck is 3.4 times as long and his head 1.22 times as large, Nick's head is 8 cm higher. Painted onto Nick for the picture by the shader: bags under his eyes, the half of his face in shadow, the bare skin where shirt and trousers have parted. Real on him: half shut lids, lowered brows, the lean, belly out, hanging arm.
Nick holds the milk in the hand that is away from us, as in the original: that is his LEFT one.

## What still separates the two
1. **Pose.** Nick leans back, but his legs are too short and too close together for the weight to lie on one hip; in the original they are half of him. His face is turned to us but the eyes are hidden under the brows: the sideways look is missing. His arm hangs beside him, not behind. Walter is close; his back could be flatter.
2. **Shape.** The original draws Nick out of FEW large shapes: one sleeve, one wedge of a beard, one belt. Our beard and sleeve are many small tufts and folds. No belt with a snowflake; two bottles hang in front, not at the hip. Walter's chin and mouth are half as long as they should be: that is the new head.
3. **Line.** Original: thick and thin, folds are drawn lines. Ours: one even outline, folds are only painted soft in the texture.
4. **Shadow.** The light is the closest part: hard edge under the tube, green gray below, dark street. Original: skin and cloth have two tones with a hard edge, and the shadow stays readable. Ours are blotchy (painted folds under computed light), and Nick's brown apron nearly drowns. **There it fails the freeze frame test:** apron and trousers are too large in one colour.
5. **Detail and colour.** Original: snow is almost white, broken, with dark ground between, so everybody stands out from it. Ours is a wide green surface. Its house is calm; ours is full of flaking paint, which competes with Walter. A lighter patch of the game's painted sky stands odd behind the chimneys.

## What could go into the whole game cheaply (guessed, not measured)
| | what | cost | who |
|---|---|---|---|
| 1 | **Poses with a lean** for standing still, talking, being shouted at. Did the most here | none per frame, some work per pose | SANTA, people |
| 2 | **One lamp per place**: near a tube or a door bright and cold, two metres on dark; bodies take their light from THAT lamp. Here one distance in the shader | next to nothing | whoever owns `look.js` |
| 3 | **Calmer house walls** behind people: less contrast in the paint flakes, darker | none | houses |
| 4 | **Whiter snow with dark ground showing through**, near lamps | none (texture) | street |
| 5 | **Nick's sheet painted in two tones** with drawn fold lines, lighter apron, instead of soft folds | none | Colin / SANTA |
| 6 | Things that tell something: fuse box, milk machine, flat snowman on its blower | a few thousand triangles per house | houses |
| not cheap | lines that swell and thin, longer legs, the wedge of a beard, Walter's chin | new models | Colin |

## The tube: `assets/yard/tube.js`, `make('yard/tube')`
Picture in the game's normal light: `images/feedback/push/style/tube.jpg`. Dented tin tray, two bare tubes, one end burnt dark, cable. 653 triangles, 3 draws. It trembles a little and stutters now and then (dark about 3 % of the time), `acts.out` = burnt out. Numbers in the table `TUBE`.
- **Light:** one of the six painted patches of the street like any porch lamp (`P.light`), greenish white. All six were taken when I tried it, so it takes the PLACE of a house's lantern, it does not come on top. After `A.step` call `A.lit?.()`, or the stutter shows in the glass only. In a room: a lamp of `roomlook` with the same colour.
- **Hum:** `A.hum('bd_tube', .3)`, the recorded tube of the street. Not listened to on this piece.
- **It alone does not make the mood.** A patch only makes things brighter. The picture lives from the rest being dark (`docs/LIGHT.md`, rule 1), and the street around Walter's house is bright today. The hard shadow edge under the tray is in the film shot only.
- It hangs nowhere yet.

## What Nick's model would need to look like the one in the picture (Colin's)
1. LEGS: longer and thicker, wide trousers with a few big folds, so the weight can sit on one hip. Today the belly begins right above the boots.
2. BELLY AND SHIRT: shirt and trousers as two pieces with a gap where the skin comes out; heavy belly hanging over a wide belt with the round snowflake buckle; loops for two bottles at the hip.
3. SHOULDERS: a broad sloping back, head smaller and set low in front of it.
4. FACE: bags modelled, deep lids that can hang at half, eyes that can look sideways (ours sit under the brows and do not move), long nose, corners of the mouth down.
5. BEARD: one big wedge with a clear edge, not tufts.
6. PAINT: skin and cloth in two tones with drawn folds; a cream shirt instead of so much brown apron.

Not measured: triangles, speed, phone. One camera, one still: from another side the cut-away parts and the stretched neck would show.

## TRIAL IN THE GAME: `?town=3&look=tube` (Dec 28)
The picture's light for real, at Walter's porch and yard, as one walks through them; without the address nothing changes. File: `pieces/corner/tubelook.js`, all numbers in its table `LOOKS`. Stills `images/feedback/push/style/walk_{a,b}_{before,after}.jpg`, film `walk_tube.mp4`, shot `tools/trailer/shots/walter_tube.mjs` (`LOOK=tube node tools/trailer/film.mjs walter_tube`).
- ONE LAMP: the tube over his door lights wall, floor, steps, snow and whoever stands there, with a broken hard edge; posts, rail and floor edge throw shadows into the yard; everything else round the house a good step darker, fading out 6.5 to 12 m away. The lantern is out, the string of bulbs weak, windows and door glass stay warm. It flickers and hums; when Walter puts his porch light out, the tube goes out.
- NO real-time lamp: every pixel near the house works out its distance to the tube, with a few lookups in the noise. Nothing at his address costs more triangles (+800, the tube) or draws (+3).
- WALL: calm gray, the flaking paint nearly gone. SNOW: near white with dark worn stone between, thinning out to the street.
- Counted in the yard, looking at the house: upright 82,300 triangles / 78 draws (before 81,600 / 75), sideways 116,300 / 108 (before 115,300 / 105). Drawing time in software here: from no difference to about 10 % more. Not on a phone.
- Still wrong: the old edge between lit and dark half of the gable stays (the street lamp's shadow); beyond 12 m the street is as bright as ever, so the hill beside the house glows; the wreath's and string's own small lights do not light anything; by day the tube hangs there but changes nothing.
- For another house: the same file with a second place; each place costs its own few lines per pixel, so better the whole street darker once (docs/LIGHT.md) and small tubes on top.
