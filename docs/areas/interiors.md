# INTERIORS (`pieces/interiors/`)

| id | size | triangles HIGH / LOW | draws | moves |
|---|---|---|---|---|
| `int-living` THE LIVING ROOM | 16 x 13 m, 4.4 m at the eaves, 7.6 m ridge | 139k (89k + ink) / 81k | 5 / 4 | DELIVER, CREAK, WAKE THEM, TRAIN, SMASH, TIDY UP |
| `int-wingchair`, `-moonclock`, `-sidetable`, `-dogbasket`, `-bookcase`, `-settee`, `-lamp`, `-presents`, `-toytrain` | 0.9 to 3.4 m | 2k to 8k | 3 | BREAK, MEND (clock WAKE / SLEEP, train RUN / STOP) |
| `int-crookedtree` | 6.2 m | 22k | 3 | BREAK, MEND |
| `int-kitchen` THE KITCHEN | 12 x 10 m, 4.4 m high | 92k (50k + ink) | 5 | OVEN, DOUGH, GINGERBREAD, PANS, WAKE THEM, SMASH, TIDY UP |
| `int-dough`, `-pans`, `-owljar`, `-cake`, `-dresser`, `-range` | 0.7 to 3.6 m | 2k to 8k | 3 | BREAK, MEND + own (POKE, WAKE, OPEN ...) |
| `int-attic` THE ATTIC PARADE | 12 x 11 m, eaves 1.3 m, ridge 6 m | 120k (63k + ink) / 60k | 5 / 4 | PARADE, JACK, REINDEER, DOLLHOUSE, WAKE THEM, SMASH, TIDY UP |
| `int-bunkroom` THE STAR ROOM | 12 x 10 m, 4.4 m high | 80k (45k + ink) / 45k | 4 / 3 | SET SAIL, UNDER THE BED, STARS, FORT, DUCK, WAKE THEM, SMASH, TIDY UP |
| `int-chimney` DOWN THE CHIMNEY | the stack is 2.6 m over the roof line; the room is `int-living` | 180k with the room (stack + roof 25k) | 11 with the room | DOWN, UP, SNOW DOWN, LIGHT THE FIRE, TIDY UP |
| `int-soldiers`, `-jack`, `-rockingdeer`, `-dollhouse`, `-drumbear`, `-trunks` | 1 to 1.9 m | 6k to 10k | 3 | BREAK, MEND + own |

## HANDOVER (Dec 24, the game is paused; read `docs/VISION.md` first)
**In the live game**
- Three houses one can enter by the chimney: `src/05zz_chimhouse.js` (table `CHHT`), built from `pieces/interiors/chimney`, `living`, `dinner`. They stand ONLY on LAYOUT's lots beside the road (`chimneys` in `pieces/layout/roads/suburb.js`): cosy x -98, naughty x -53, dinner x 67. No lot, no house. `CHHT.street = false` takes all three away.
- The hook on the arm: `src/05zzb_grapple.js`. The workshop: `src/05zzc_workshop.js`.
- The loading screen: 34.2 s before, about 21 s as pushed (15.9 s before the last merges), on a computer behaving like an iPhone. Everything about it, also what is left: `docs/areas/loading.md`.
- The speed test on the phone: open `index.html?speedtest=1`, wait about 90 s, send the result picture. How it works and how to read it: `docs/areas/speedtest.md`. No result from Colin's phone yet.

**Only in the showroom**: kitchen, attic, star room, all single furniture, the gingerbread man (`docs/areas/interiors_helper.md`, not wired into play; he would live in SACK's back-sack, wiring at the end of `docs/areas/sack.md`).

**Open**
- Nothing of this was seen on a phone since build 362: loader, rooms, speed test.
- First time he takes out the shotgun the picture stops for .6 s, the uzi .37 s.
- The first drawings under the loader (about 7 s) are the biggest wait left. Fewer kinds of material on the street is the only real cure.
- Colin's vision asks for real, ordinary houses and calls the crooked Christmas houses "gross": the chimney cottage outside is one of those. The rooms, the ride down the flue and the quiet game do not depend on it; `ctx.house` in `pieces/interiors/chimney/index.js` takes any other house.

**First things to do**: 1. his speed test picture, then cut what it names. 2. Ask him which of the rooms fit his direction before any more work on them. 3. Put the chimney on one real house in place of the cottage.

## How it is built (`_lib/`)
- `core.js`: one room = ONE geometry of many PARTS. Each part has a matrix (3 texels in a small float texture), so every board, cushion, wheel and book moves and breaks alone, in one draw + one for ink. `Parts`: `prop()` starts a breakable thing, `part()` a piece of it, `add/box()` a shape with a cell of the painted sheet.
- `light.js`: the room carries its own light and adds NO scene light. One fire with real shadows (a depth map drawn in plain JS at load, again 0.9 s after something breaks; the lookup sways, so shadows dance), six small lamps, the moon through the window bars. Unlit parts turn plum, never black. Also flames, the night outside a window, sparks / soot / dust.
- **Light on characters**: the room adds no scene light, so whoever enters must be given its light once: `const undo = piece.light(model)`; call `undo()` when they leave. Their own materials then get the fire, the lamps, the hall light, a soft fill and a warm rim (nobody goes black from behind). One shader build per material the first time: do it behind a fade, or for all heroes at load. No cast shadow from the character yet.
- **Too dark?** One number per room: `L.lift` (living 1.7, kitchen 1.9). `L.door: { x }` = the hall door: when it opens a hard-edged sheet of light cuts across the floor and the rest dims by 42 %.
- `shell.js`: floors with loose boards, walls, roof, windows, doors, the boarded wall. A wall between camera and room is not drawn (third-person cameras fit; the showroom looks in like a doll's house).
- `furniture.js`: every thing as one function. `single.js` turns one into its own PROPS piece, lit by the scene.
- `runtime.js`: what every room after the first shares (noise, hall door, boards, hits, breaking, tidying). The living room still has its own copy.
- `kitchenware.js`: range, dough, pans, owl, gingerbread, dresser, cake ...
- `toys.js`: everything in the attic. `part.castN` = only the first shapes throw the moving shadow.
- Moving shadows: parts with `.move = true` are laid over the still shadow map again every .06 s (LOW .09). About 2.4 ms each time on the test machine: the thing to cut first if a phone stutters (fewer `move` parts, or a longer interval in `runtime.js`).
- `sheet.webp` (1536 x 2048): six tintable surfaces, 24 patterns. Several are for rooms to come (tiles, checker floor, quilt, bricks).
- `look.mjs`: pictures from INSIDE, with Santa: `node pieces/interiors/_lib/look.mjs living out.jpg [eyes] [MOVE] [seconds] [q=LOW] [tris]`.

## What a room returns, besides the contract
- `walk(x, z, speed, dt)` every frame for a walker: loose boards creak, the train toots when touched. `noise(k, at)`, `wake` 0..1, `awake`, `onEvent(name, at)` ('creak', 'toot', 'woke', 'chimney', 'present', 'hit', 'break:cloth' ...).
- `mouths` (chimney, door, wall `oldDoor`), `solids`, `spots` (dog, chair, settee, deliver, cookies, peek, hide), `noisy` (centre, half size, loudness), `quiet` (the silent path), `inside` (hero, eyes).

## THE LIVING ROOM, the idea
Pale boards with raised nails creak; rugs, hearth and dark boards don't. Straight from hearth to tree = two creaks; hearth, rug, wait for the train, step over the rail = silence. No meter on screen: the moon on the clock sleeps, opens an eye as it gets loud; at full noise the hall lights up and the door opens. (The door is where a parent would stand: Colin's.)

## THE KITCHEN, the idea
The oven stands open with a burnt tray in it and is the only big light; shut it (OVEN) and the room falls into moonlight. The dough got out of its bowl: it breathes, and when poked it swells and burps. Four towers of pans fall when bumped (or run past). Five gingerbread men flee over the stool, through the flour and into a mouse hole when you come near. Tipped tiles clack. The owl jar's eyes are the noise meter. The way in is the oven.
Not built: the wall round the mouse hole is marked as a `mouth` but does not break yet.

## CHRISTMAS EVE DINNER, the idea (live: the third house)
Kitchen and dining room under one roof, 16 x 13 m, the living room's shell and hearth so the chimney trip fits it (`_lib/hearth.js` is shared by both). 114k triangles with 85k of them outlined, 4 draws, about 2.5 MB of textures of its own on LOW.
- FILL: one small parcel hops out of the fire onto every plate. Take the long table or the worktable and everything on it comes down.
- **The secret**: the low cupboard beside the front door has a light in the crack. Stand near it slowly while the house is quiet: its doors open, the mice have Christmas too (+25 cookies, once). Noise shuts it. Table `MOUSE`.
- **The cook** (`_lib/cook.js`, tables `COOK` there and `EAR` in the room): a gingerbread man asleep in front of the cooling cookies, a bubble at his nose. TAKE = one cookie (+4 cookies, a crunch). He has an ear of his own, only for noise close to him; at .62 one look, at 1 he jumps down and bangs a pan three times, which wakes the house unless he is hit first (crumbs). About four quick bites are safe, his ear calms by .09 a second. Alarm, cook and cookies are per phone; only the house waking is shared.
- Frost ferns on every window of every room (`nightPane` in light.js, no texture).
- **Life**: the cat clock (`catclock`, also the piece `int-catclock`; its tail is the pendulum and ticks faster as the house stirs), steam from the oven and the kettle, and all the china chatters when he runs faster than 2.2 (`JIG`).
- `spots.seats` = seven seats (height, turn) for Colin's family. Alarm: 10 s to get out, as in the living room.
- Game (`05zz_chimhouse.js`): `CHHT.dinner`, `chhDinner`, house `CHH.A[2]` (`own: true`), room 30 m over the other one; `JAX.chh.dinner()` = onto its roof. Heroes are lit once and follow `CHH.light.u` = the room they are in (`actorLight` `share.room`). Another room under a chimney: `make({ room: itsMake })` in chimney/index.js.
- `_lib/tableware.js`: table, chairs, high chair, places, goose, pudding, pie, candelabra, cooling cookies, kettle, candle wheel, pantry, pegs, shelf, mousehouse. Props: int-feasttable, -mousehouse, -coolingrack, -cartwheel, -pantry.

## THE ATTIC, the idea
One storm lantern stands on the floor at the back. Nine wooden soldiers march round a drumming bear, and their shadows walk as giants across the far gable. Stand in their way or make a noise: they stop, turn their heads and salute. When the house wakes, everybody falls down and plays dead until the hatch shuts again. Jack is the alarm: he pops when you pass faster than 1.2 m/s, creep and he stays shut. Run into a soldier and he falls over. The way in is the soot door in the chimney stack.

## THE STAR ROOM, the idea
A pierced night-light turns on its stool and throws stars and moons over walls, floor, beds and Santa's path. **The stars are the noise meter**: drifting = quiet, trembling = it creaked, racing and orange = nearly awake, out = somebody is coming. One bunk is a sleigh-ship on runners with a quilt for a sail (SET SAIL: she rocks, the sail fills, the wheel turns). Something with two eyes lives under the other bunk: walk near the sock on the floor and an arm takes it. Floor hazards: duck (squeak), marbles, one roller skate that rolls off. All four beds are empty, `spots.sleep` gives pillow end and length for Colin's children.
Stars are maths in the room shader (`light.js`: `L.stars`, uniforms `uStar` = strength, turn, tremble; `uStarC`), no texture, no extra draw. They fall on characters too, through `light(model)`. The wall landscape is flat shapes (`mural()` in `_lib/bunkware.js`).
Weak: broken fort panels stay standing instead of folding; the ship's neck piece is blunt from below. Props: int-sleighship, -blanketfort, -starlight, -monsterbunk, -sleepydragon, -squeakduck.

## THE CHIMNEY, the idea
He hops on the lip, drops in to the belly and sticks, flaps his arms, POP. The snow ring jumps, soot shoots out, and a bulge runs down the bricks: each course is its own part and swells as he passes. It sticks once more at the roof line, then the room's own stone breast swells row by row, mantel and stockings jump, and he lands in the fireplace in a ball of soot.
- **Fire out**: he crawls out black, shakes himself like a dog. Nearly silent (.08 noise).
- **Fire lit**: he comes out hopping, four bounces with a smoking seat (`singed`: the game takes a little health). Loud (wake goes to .65). Going up over a lit fire is twice as fast and he leaves the top with a tongue of flame.
- **Putting it out**: SNOW DOWN pushes the snow off the lip, a small bulge runs down, hiss, steam, embers. `room.fire.douse()` / `.light()` do the same for a snowball.
- Times: down 5.8 s (hot 6.3, `quick` 3.8 for later visits), up 3.7 s (hot 3.0).

### THE CHIMNEY HOUSE, in the real game (Dec 24)
`src/05zz_chimhouse.js` (one part; no hook in any other file: it wraps `chimPre`, `bodyCull`, `animate`, `bulletHit`, `explode`, `gbMapMarks`, `netEvent3` and `renderer.render` in place). OPTIONS > CHIMNEY HOUSE, default ON (`santa.chimhouse`); OFF removes the house, its colliders and the old gingerbread chimney. Perf panel, CHIMNEY: TAKE ME TO THE ROOF. Debug: `JAX.chh`.
- **The house**: `_lib/cottage.js`, unbreakable, built into the stack's own two draws (29k triangles + 26k ink with the stack). It takes the first free lot of `CHHT.lots`, else the nearest free one; the door faces the start; on every phone the same lot. Bulbs, warm windows, smoke, a gold star on the map (green once delivered). The way up: three big presents on the right side (.95, 1.75, 2.45 m), then the roof.
- **The room** stands 480 m over the house and is built when somebody is within 46 m, in eight slices of 5 to 180 ms (headless). 119k triangles, one toon draw and one ink draw. Inside, `chhDraw` hides every street object around the render, the far plane is 60 m, the street's sun and sky are at 30 %, and the picture's exposure x .87 and colour x .84 (the game's TOON + CRT filter turned the warm room red).
- **Button** (small glass disc, right side; key H): DOWN, FILL (the stockings), UP, OUT.
- **The squeeze**: he drops in, sticks for 1.9 s, looks about and heaves three times, each harder; his cheeks puff out (`ride.cheeks` 0..1, the game scales the head bone, `CHHT.cheek`), the camera moves in (his hi-res picture is not cropped during a trip: `heroBoxCalc`); on landing a ring of soot rolls out over the floor.
- **Somebody at home** (living room, `WAKE`): too loud = the tin mouse in the dog's basket goes off, light comes on under the front door, eight steps come along behind the front wall (dust falls, the furniture there shakes), two feet stand in the light, the handle rattles, and after 10 s the door opens (`seen`). `room.left` = seconds until then; events `ring, step, rattle, seen`. The game's meter counts down OUT! 9, 8 ...
- **Reward** when he leaves with full stockings (once per game): nobody woke 40 cookies, out in time 12, seen 0 (`CHHT.cookies`).
- **THE NAUGHTY TWIN** (`_lib/naughty.js`, numbers in `NAUGHTY`; the game's side `chhTwin, chhUse, chhMode, chhFoes, chhHurt`, `CHHT.bad`): a second cottage 24 to 76 m from the start, the same house with green light in the windows (`cottage(P, { bad: true })`). It SHARES the one living room (`ctx.share`): no second room, no new pictures. `room.naughty(true)` = green fire and lamps, everything back in place, 7 (LOW 5) of the presents and the tree wake up. Showroom: button NAUGHTY on int-living.
  - Presents: look like presents until he comes within 3.4 m (or it gets loud), then peek, hop after him (three at a time), crouch wide open .5 s, leap 2.3 m and bite (1). 3 hits kill one.
  - Tree: wakes after three presents, on coal, or when shot. Near: leans back .95 s over a green strip, falls on it (2, flung aside), lies dizzy 1.35 s and takes double. Far: three baubles, each with a ring where it lands (1). 34 hits.
  - The button says COAL instead of FILL. On leaving, once per game: coal 20, tree 40, 2 per present. In again after a win = a new fight, no cookies.
  - Each enemy has a stand-in in `golems` (`G.chh`), so aim assist, bullets, blows and blasts work. Online every phone fights its own copies (not synced); players in the other house's room do not see each other.
  - The room is tidied when he goes into the other house: broken furniture is whole again.
- **Safe**: no damage from the hop until he is out again; bullets, blows and blasts smash the furniture and wake the house; a broken chair stops blocking.
- **Helpers** go down after him one by one and leave with him; their landings make no noise.
- **Online**: `chh` on the pose stream; the others play the same trip. Stockings filled and house awake are shared, broken furniture is not.
- **Numbers** in `CHHT` (lots, reach, exposure, light on him, helpers' delay) and `CHHS` (event -> recorded sounds).

### THE CHIMNEY, for the game
`const c = await make({ quality, time })` from `pieces/interiors/chimney/index.js`, once, while the player is still on the street: building the room takes part of a second.
1. **Place it.** `c.stack` is a group whose 0, 0, 0 is the middle of the flue on the roof line: put it on any house, any turn. Pass `ctx.roofY = x => height` for your own roof (then no roof patch is built; x = 1.72 is where he stands). `c.room.root` may be anywhere the city can't be seen, at full size, visible only while a trip or a visitor needs it. Same scene, so there is no loading.
2. **Start.** Player within 2 m of the stack and the button: `const ride = c.down({ quick })`. At the hearth: `c.up({ from: [x, y, z, ry], quick })` in room metres.
3. **Each frame** call `c.tick(dt)`, then for each ride: parent (or transform) the hero by `ride.space` ('roof' = `c.stack`, 'room' = `c.room.root`), set `pos`, rotation `rx, ry`, `scale` (three numbers), visible = `!ride.hidden`, play `ride.clip` (`clipAt` 0..1 = hold that point of the clip, else `rate`). Clips used: jump, float, fall, tuck, land, flip, jog, idle2; all are in santa_nocoat.glb. `drive()` in the piece is this, in ten lines.
4. **Lock** the sticks, weapons and damage while `ride.lock`; at `ride.done` give them back at `ride.pos`.
5. **Camera**: `c.camera(ride)` = `{ at, look, fov, cut }` when stack and room keep their showroom places; else turn `ride.cam` (its own `space`) by the right group. Glide with exp damping, but jump when `cut`; draw soot over the screen with `ride.wipe` (1 at the cut, gone in .5 s): that hides the change of place.
6. **Light and soot**: `undo = c.room.light(hero)` on entering, `undo.soot(ride.soot)` blackens him in patches; fade it over 20 s or until snow hits him.
7. **Co-op**: one ride per player, any number at once, both ways; the bulges add up. Send only `{ house, up, hot, quick, start time }`: a ride is pure maths, so the other phones play the same trip. Hide a friend who is in a room you are not in.
8. Events through `c.onEvent(name, space, at, ride)`: hop, stuck, pop, tight, inside, land, singed, shake, launch, cork, roof. Existing sounds that fit: `k_pop` (pop, cork), `rs_squeak` (stuck, tight), `impact_thud_a` (land), `br_snowwet_*` (snow ring, snow down).
Other houses: swap `living` for any room with `swell`, `fire`, `bits`, `puffs`, `light` (only the living room has them today).
Showroom: the stack stands over the room's own breast, so a trip is one unbroken move. The showroom camera does not follow yet; use the two look-outs. Strip: `images/feedback/push/interiors/int-chimney.jpg`.

## Checked / not checked
Checked by script: the quiet path makes no noise, the straight one creaks twice; chair and old wall break after 4 hits; all broken parts come to rest; TIDY UP restores all; the same in the kitchen (quiet way silent, tiles clack, pans clang). NOT checked: a phone, the game's own post effects, float textures on iOS.

## Sounds (already in the game)
Not picked yet: see `audio/CREDITS.txt`; the old room uses `rs_squeak` and `imp_wood`.

## Pictures
`images/reference/interiors/`: living_room (the target), sheet_a, sheet_b. 3 of 4 paid pictures used.

## Next
The cellar, the shop window.

## THE LIGHT GRAPPLE (Dec 24, live + showroom `int-grapple`)
Colin: "a grappling hook where the line is Christmas lights". The thing: `pieces/interiors/_lib/grapple.js` (gun, hook, up to 4 strings; no textures of its own, 3 to 4 draws). The game: `src/05zzb_grapple.js` (table `GRPT`).
- INPUT: no button. A small glass star hangs over the roof edge he could reach; tap it (T on a keyboard). Jump lets go in mid-air, his speed stays.
- The finder feels the ground outwards along seven bearings, one a frame (about 0.4 ms headless): first edge 2.1 to 13 m up, or level with a gap between = a swing. Needs free sight and room to stand.
- Off while he carries something (`HANDS.carrying`), rides, is down, or is indoors. The string hangs for 9 s; online the others see it (`grp` event).
- LESSON: anything drawn in world metres from a root at 0, 0, 0 is hidden by the far cull (12f) unless its geometry carries city-sized bounds.
- ENEMIES (`GRPT.foe`): one straight ahead, nearer than the roof, 4 to 15 m off gets the star instead (red), never while he looks up. Small = reeled to his feet, wrapped in the lit string and dazed for 2.2 s (`G.dorm`, so he can grab it). Big (over 2.3 m or wide), or moved by another phone = Santa flies to it and kicks. The star's touch area is 68 px, drawn 46.
- NOT there yet: allies riding the hanging string, trees and chimneys as their own targets.

## THE CRACKER JUMP (Dec 24, live + showroom move CRACKER in `int-grapple`)
`_lib/cracker.js` (two torn halves, four paper crowns, a twist of streamers, confetti), in the game a thing of THE SACK's wheel (`skAdd('cracker')`, 12q; also lies in the streets, odds 2). Numbers: `CRKT` in 05zzb_grapple.
- With a roof edge in view (the same finder as the grapple) the leap is worked out so that he lands on it; else 6.2 m up and a little forwards. Jump, or the stick when there is no roof, gives him back his own air control.
- The stocking glider was dropped: holding jump in the air belongs to THE SACK's bag float.

## THE END OF THE NASTY TREE (Dec 24, live)
Table `NAUGHTY.cure`. He falls, 16 baubles (LOW 9) burst off and roll about, the presents that are left shut their mouths, a gold star climbs round him while he stands up, and the light goes from green to warm (`tone(k)` in living/index.js). `warmWindows(parts)` in `_lib/cottage.js` repaints the green window and lantern colours of a built house; from then on that house is an ordinary nice one (`CHH.A[i].cured`, map star gold).
- GREEN / WARM WINDOWS, for anybody: `GLOW` in `_lib/cottage.js` = warm 0xffb455, bad 0x8dff5a, lanterns 0xffb040 / 0x86ff48. Flat panes of plaster texture, lit .75 (they shine by themselves, no lamp, no glow disc); nothing else on the house changes.
- TEXTURE MEMORY on LOW: 18.4 MB before, 6.4 MB now, room and both houses together (`sheet_low.webp`, half size). Render targets not counted. The texture keeper (12pb_texkeep) was on in the test, nothing of ours went black.

Hook + HANDS ON (checked in the headless game): the enemy lands 1.12 m in front of him, cannot strike while he is on the hook, stays where he fell while he is tied up, and HANDS ON can pull an arm off him.

## NEXT: SANTA'S OWN WORKSHOP (plan only, Dec 24)
Picture: `images/reference/interiors/workshop.webp`, with the floor plan in `images/feedback/push/interiors/int-workshop-plan.jpg`. 18 x 12 m. Spots, each with one glass button when he stands there: GUN WALL (owned guns on pegs, the others as painted outlines), MAP TABLE (the valley as a model with three markers: THE ROUND, SLED RACE, LIGHTS OUT), SLEIGH on rails before the big doors (GO), TROPHY SHELF (12 places), fire + chair, letters, bunk. A room first; whether it ever replaces the hero screen is Colin's decision.
Memory: inside a chimney room the texture keeper lets the street's pictures go after 4 s (`CHHT.idle`): 126 MB on entering, 99 after about 25 s, 117 back outside (headless, LOW).

## SANTA'S OWN WORKSHOP, first playable (Dec 24, ~04:00)
Piece `int-workshop`, in the game a place behind the arch (first row of `PLACES`), its buttons in `src/05zzc_workshop.js`. 58k triangles + 36k ink on HIGH, 9 draws.
- Works: big doors on the snowy valley (`_lib/valley.js`, 2 draws, no picture), map table with three medals (`_lib/workware.js`): stand at one, the glass button names it, the model plays a little scene, the game starts.
  present = THE ROUND, sledge = the race page, moon = Lights Out page. The war sleigh waits on rails: GO opens the doors and it runs out, then he stands in THE ROUND's street.
- Seen in the headless game: ROUND, and GO's run; RACE and LIGHTS only up to the event that opens their page. Not checked: a phone, sound, two players.
- Gun wall (`_lib/gunwall.js`, table SLOTS): the real models frozen, 45k triangles, ~21 draws, a chalk outline behind each. Hangs there once he has held it (`santa.found`) and while he does not carry it; ARM takes it down, the old gun goes back up.
- Trophies (`_lib/trophies.js`): twelve, each a test on `santa.count`, kept once a second in `05zzc_workshop.js`. LIGHTS OUT saves no result, so its bulb only means "played". A new one drops into place on the next visit.
- Letters (`workshop/letters.json`, `_lib/letter.js`): add news of the build there, max ~25 words. Handwriting = the phone's own font (Bradley Hand on iOS).
- Seen in the headless game: ARM, READ, the shelf with five earned. 108 MB on entering, 99 after.
- Chimney ride: while he is on the way down, pictures unused for .6 s go (`CHHT.rideIdle`), looked at every .3 s. Not measured yet.

## The houses move into the street (Dec 24, ~04:15)
- `chhSites([{ x, y, z, k, for: 'cosy' | 'naughty' | 'dinner' }])` (`src/05zz_chimhouse.js`), world metres, k = quarter turns. Houses that stand move over with their walls, new ones are built there; one without a lot is put away. Never called = they look for ground in the old city as before.
- LAYOUT clears three lots and gives them as `api.chimneys`; until then nothing calls it in the game. Tried in the headless game on stand-in lots on the suburb street: down, room, door out, THE ROUND's clock waits for him alone and goes on with friends.
- Pictures: 105 MB in the street, 100 in the room, 107 back outside (LOW). Peak in between not caught.
- Cosy and naughty share one room, which turns to whichever he stands at. Set all three turns, not only y: something rewrites a half turn as -pi, 0, -pi.
- The grapple works in the streets behind the arch (roofs). Trees not yet.
- **No words, no bar** (Colin): how awake they are = the light under the hall door grows, the snoring stops, steps, the door opens. The helper: `docs/areas/interiors_helper.md`.
- Gun wall, second pass: a green chalkboard of 9.2 x 2.5 m, one place per gun; walls in warm plaster between dark posts instead of loud planks.

## Swinging down the street (05zzb_grapple, table GRPF)
The hook also bites lamp posts (`api.hooks = [{ at, side }]`, made in LAYOUT's ends.js from W.lamps) and firs beside the road (their trunk solids carry `tree` = size, dress.js). He passes beside the post and flies on over the road; the next star can be tapped in the air. A roof wins unless the lamp is much nearer to where he looks. Seen in the headless game: one swing at a lamp. Not seen: two in a row, a fir, a phone.


## Speed pass (Dec 24, Colin measured 7 to 8 frames per second on his phone)
All numbers from a headless browser, LOW; the phone itself is not measured.
- One chimney house: 28,804 -> 12,340 triangles (`chunk.lite` in `_lib/core.js`: every plank and stone without its cut corners on LOW). Three houses: 94k -> 45k with smoke and bulbs, 3 draws each; past `CHHT.see` (105 m) not drawn, smoke only within `fx` (34 m), its clock only within `live` (40 m).
- The room is built only when he stands on the roof by the chimney (`near` 7 m; it was 46 m). Price: DOWN appears a moment later the first time. After that it stays built, hidden.
- Its walls and furniture (39 to 44 boxes) are in STATIC only while he is inside or on a trip.
- Room sounds: none outside (`chhRoomEvent` stops when he isn't in; a hidden room doesn't tick; no loops).
- Grapple: one of 5 bearings every .13 s (was one of 7 every frame), none while he shoots or hits. One look costs about 1.9 ms on average in the street.
- Parked: the three houses on the street's lots (`CHHT.street`, off), the gingerbread helper (`pieces/interiors/helper/part_12za_helper.js.txt`, not in the game).
- Second round: a house is 9,195 triangles near and 5,219 beyond 30 m (`detail(false)`: the same vertices with a shorter index; shapes added with `fine: true` are left out; painted bricks stand behind the real ones). Back to full nearer than 27 m.
- The wait at the chimney: the work itself is only about .4 to .5 s here, the rest was waiting for frames between steps, and single steps took up to 210 ms. Now every build runs in slices (`pace`, `finishLater`, `bakeLight` in `_lib`): `CHHT.slice` = 12 % of a frame, 25 % while he stands at the chimney, 4 ms at least. It starts when he runs straight at the house within 30 m (`CHHT.head`). In the headless game the living room was ready 2.2 s after the start (it was 20 to 25 s).

## No hitch when a room is finished (Dec 24)
- Measured headless (software drawing): getting ready, hopping in and landing had stops of 690 to 920 ms. Compiling ahead changed nothing: the chip only finishes a shader at its first real drawing.
- `chhWarm`: a finished room uploads its pictures one a frame, builds its shaders one material at a time, then draws each thing once, alone, into a 16 x 16 picture. The room is ready about 8 s after the start instead of 2.3 s; it starts when he heads for the house.
- The three long stops were Santa's and the helpers' own materials learning the room's light. `chhLit` now does that under the loading screen (wrapped around `wuRoomHeroes`), with a dark stand-in for the lamps until a room is there. Afterwards the slowest frame from street to hearth was 297 ms (a usual one: 100 to 200).
- `CHHT.lost` 5 s (was 14) and `CHHT.next` 26 m: helpers still inside come out to him sooner, at once when he is near another house. Dinner house offered DOWN after 2.9 s with three helpers left behind.
