# THE SACK: what Santa pulls out of his bag

**Handover (Dec 24, game paused): at the end of `hud.md`.** Test scripts: `pieces/sack/_tools/`.

Folder `pieces/sack/`. Pictures `images/feedback/push/sack/`. Not checked on a phone.

## Pieces
Triangles are the present alone, as the game loads it: `make({ demo: false })` leaves out the figures and scenery that only the showroom needs (coal, gingerbread man, banks, crate, snow dummy). Use `quality: 'LOW'` for far away.

| id | what | size | triangles (HIGH with ink / LOW) | draws | moves |
|---|---|---|---|---|---|
| `sack-present-turret` | a 0.5 m present that stands up as a wind-up gun wearing its lid as a hat | 1.15 m | 8.0k / 3.3k | 3 | THROW UNFOLD AIM FIRE FOLD BREAK |
| `sack-bag` | Santa's velvet bag: real springy cloth, gives gifts, carries him, swallows | 1.25 m | 16.0k / 7.1k | 6 (LOW 4) | OPEN, PULL OUT (press three times: present, ornament, a cane far too long), FLOAT, GULP |
| `sack-bag-float` | the same bag carrying the REAL Santa: he hops onto the bar, kicks, sinks slowly, hops off | 4.1 m with the bag above him | the bag's 16.0k / 7.1k + Santa himself | the bag's 6 + Santa | FLOAT |
| `sack-peppermint-mine` | a wrapped sweet that unwraps itself into a trap | 0.75 m | 11.5k / 3.5k | 3 | THROW, ARM, SNAP (an old boot steps on it), BANG |
| `sack-ornament-bombs` | a crate of five baubles, told apart by shape and colour, and a snow dummy that shows what each does | the fir 1.5 m high, 1.2 m wide | 10.0k / 2.9k for all five | 3 | RED: BANG, BLUE: FREEZE, GOLD: DAZZLE, GREEN: FIR TREE, SILVER: BELLS |
| `sack-snow-globe` | a thrown globe that opens like a flower; its little house rides up on a scissor lift and sows a dome of slow heavy snow | 2.4 m dome, the globe 0.65 m | 7.9k / 2.6k | 5 (LOW 4) | THROW, OPEN, SLOW (somebody throws coal through it), FOLD, BREAK |
| `sack-present-wall` | a present that pumps up and pulls open like a concertina into a painted fence, 3.2 m wide, 1.3 m high, with two loopholes | 3 m | 7.2k / 2.2k | 2 | THROW, UNFOLD, BLOCK (coal thrown at it), FOLD, BREAK |
| `sack-present-bridge` | eight planks folded like a ruler tumble across a gap, flap a leaf out to either side, put up posts with lamps; a gingerbread man tries it | 3.8 m with its two banks; deck 3.56 x 1.31 m, flat, no gaps | 5.0k / 1.6k | 3 | THROW, UNFOLD, CROSS, FOLD, BREAK |
| `sack-present-trampoline` | a ring of sixteen crossed pairs of bars: tall and narrow in the box, flat and 1.6 m wide on eight legs; a gingerbread man tries it | 2.2 m | 5.7k / 2.3k | 2 | THROW, UNFOLD, BOUNCE (higher each time, somersaults, bows), FOLD, BREAK |
| `sack-present-decoy` | a jack-in-the-box Santa: five hoops inside each other on a real coil spring, tin arms, crooked painted eyes | 1.8 m with the hat up | 7.8k / 2.5k | 3 | THROW, UNFOLD (knocks three times, then out), TAUNT, BOP (three lumps of coal), FOLD, BREAK |
| `sack-present-snow` | a parcel that climbs onto telescoping legs, slides out a snout, opens eight brass petals into a horn and blows a snow bank; a gingerbread man gets buried | 1.1 m, the bank 2.4 m wide and 0.75 m high, 1.35 m in front | 5.9k / 2.3k | 2 | THROW, UNFOLD (coughs twice first), SNOW, FOLD, BREAK |
| `sack-present-biter` | NAUGHTY: a pretty present whose lid is a jaw; nails flip out of both rims, a ribbon tongue, two sour mint eyes in the dark | 0.55 m, 0.85 m with the jaw open | 4.0k / 1.5k | 3 | LURE (peeks out), WAKE, CHASE (hops and snaps), BITE (a gingerbread man looks too closely), BREAK |

## In the game (proposed numbers, nothing is wired up)
| thing | does | lasts | counter | recorded sounds we already have |
|---|---|---|---|---|
| Present turret | turns by itself, bursts of 5 at the nearest enemy; the key on its back unwinds as its time runs out, then it folds itself up | 20 s | 7 hits; it cannot shoot while folding; come from behind the hat | land `br_wood_1..4`, tear `br_woodfall_1` quiet, slides `mech_lever` + `pad_latch_1..2`, feet `ld_metal_1..2`, key `gat_spinup`, shots `gat_shot_1..4`, casings `gat_casing_1..3`, bell `pu_bell_1..3`, break `sw_break_metal_1..2` |
| The sack: PULL OUT | the way every power-up arrives | 1.1 s, the long cane 2.3 s | he stands still while it strains | `rs_squeak`, `rs_pop`, bells `sl_bells_loop` short |
| The sack: FLOAT | fills, a fan folds out of its bottom, he hangs on the bar and sinks slowly | about 7 s | shots at the bag push it about | `gat_spinup` low, `gat_spin_loop` quiet, land `br_snow_1..4` |
| The sack: GULP | swallows one small enemy or a loose bomb, chews, burps soot | 5 s, then it is ready again | nothing bigger than a lump of coal fits | `k_swoosh_1..4`, `rs_snap`, chewing `impact_thud_a_1..2`; the burp has NO fitting recording yet |
| Peppermint mine | lies armed; the first foot is clamped for 1 s, then it bursts into eight wedges | until stepped on, 60 s at most | the red ball blinks; a shot sets it off early from a distance; jump over it | foil `sl_metal` short, teeth `gat_casing_1..3` one per tooth, feeler `mech_lever`, bite `metal_clang_01..03`, burst `xboom_1..4` + `ck_crunch_1..4` |
| Red bauble: bang | plain damage and a hard shove, 2 m | at once | it hops once before it goes: step back | glass `br_glass_1..6` under `xboom_1..4` |
| Blue bauble: freeze | ice grows out of the ground around whoever stands there, 1.5 m | 2.5 s | hitting the ice frees a friend at once | `br_glassfall_1..4` |
| Gold bauble: dazzle | no damage; glitter hangs in the air, enemies in it swing at nothing | 3 s | turn away or get out of the cloud | `pu_bell_1..3` over a quiet `br_glass_1..6` |
| Green bauble: fir tree | a fir shoots up out of the ground shut like an umbrella and claps open: cover for one, stops shots | 7 s, then it shuts and sinks | walk round it, lob over it; it stops your shots too | up `br_woodfall_1` short, tiers `rs_snap` x4 rising, snow `br_snow_1..4` |
| Silver bauble: bells | six little bells with holly wings chase one enemy and sting | 4 s | one swat each; they lose you if you roll | `sl_bells_loop` short, per sting `gat_casing_1..3` |
| Snow globe | the slow begins at a ring of blue ice with a crown of ice ribs, 1.2 m from the middle, so everybody sees the edge. Everything inside the dome moves at about a twelfth of its speed in the showpiece; for the game try a third for people, a tenth for shots. Snow collects on whatever is in there | 10 s, then it folds itself up | 5 hits on the lift; stay outside, or shoot over the top; it slows friends too | cap `rs_pop`, petals `br_glass_1..6` very quiet, lift `mech_lever` once per heave, trays `gat_casing_1..3`, snow `br_snow_1..4` quiet, break `br_glassfall_1..4` + `metal_clang_01..03` |
| Present wall | cover for two, stands across the way it was thrown; the two brass flaps are loopholes to shoot through | until broken, 40 s at most | 8 hits; walk round it; anything that lobs goes over | boards `mech_lever` x3, paper `br_woodfall_1` quiet, opening `br_wood_1..4` in a row, hits `br_wood_1..4`, break `br_woodfall_1` |
| Present bridge | a way over a gap up to 2.7 m; one flat solid (`DECKSIZE` in its index.js; the boards lie within 2 cm of it), bends a little where somebody stands | until broken, 40 s at most | 8 hits, best while somebody is on it; the enemy can use it too | planks `br_wood_1..4` one per tumble, rising in pitch, leaves `rs_snap` quiet, landing `impact_thud_a_1..2`, garland `sl_metal` quiet, break `br_woodfall_1` |
| Present trampoline | throws whoever lands on it up 1.5 to 2 m, more if he jumps in time; Santa can slam down from up there | 30 s, then it folds | 6 hits; enemies bounce too, off in the direction they came | ring `mech_lever` + `gat_spinup` short, cloth `rs_snap`, bounce `rs_squeak` + `impact_thud_a_1..2`, break `metal_clang_01..03` + `gat_casing_1..3` |
| Decoy | every enemy within 12 m aims at him instead; whoever stands close when he swings back gets a knock | 12 s, then he folds himself up | 10 hits; bosses fall for it only once | knocks `br_wood_1..4`, out `rs_pop` + `rs_squeak`, swinging `rs_squeak` quiet, hits `impact_thud_a_1..2`, break `rs_snap` |
| Present snow machine | blows a bank of snow: cover up to the chest for a friend, and whoever stands in it is slowed to a third | blows 5 s, the bank stays 20 s | 8 hits; tip it from the side, it only blows forward; run out of the stream in the first second | legs `mech_lever` x2, petals `gat_casing_1..3`, fan `gat_spinup` + `gat_spin_loop` low, snow `br_snow_1..4` |
| Biter (enemy) | sits still among real presents; bites from 0.6 m, holds and chews 1.4 s, then sits still again | until killed | 6 hits; give-aways: it peeks and blinks, its bow is a little too neat; shoot it first and it wakes early; after a bite it is busy chewing | lid `br_wood_1..4`, teeth `metal_clang_01..03` quiet, bite `rs_snap`, chewing `impact_thud_a_1..2`; growl and burp have NO fitting recording yet |

## The cloth (`pieces/sack/bag/cloth.js`)
756 points on springs toward drawn profiles (sit, open, float, tall, gape), each pulling its neighbours, so blows run through it as waves. About 0.3 ms per frame on this machine, not measured on a phone. The neck widens by itself for whatever passes (`cloth.swell`); lumps inside are `cloth.bulge`; a blow is `cloth.push(point, speed)`.

## Santa on the bar (`pieces/sack/bag-float/index.js`)
- `hang(santaScene, clips)` builds the pose from clips he has: arms = `hitback` at 0.37 s (both hands up, 58 cm apart), fists = `katana_idle`, legs = `fall`, rest = `idle2`. `bag.bar` is the bone he holds; IK only closes the last bit. A baked hang clip on his rig (owner of the characters) would be better than this mix.
- The mixer skips a bone whose clip value did not change: anything laid over a clip must be taken off again before `mixer.update`, or his arms stay up after landing.
- `make({ rider: true })` in `bag/index.js` = the higher, slower flight. On the ground the fan, bar and ropes are packed away, so an open mouth shows an empty glowing sack.
- Ornaments use the launcher's four colours and rules (`nice-ornament`: red bang, green fir, gold dazzle, blue freeze); silver bells exist only here. This snow globe slows an AREA, open snow without glass; the globe mortar traps ONE enemy under glass.

## How the folding works (`pieces/sack/shared/rig.js`)
- Every hinge and slide is a bone; the whole machine is ONE skinned mesh + one for ink + one for what glows, so 100+ moving parts cost 3 draws.
- Parts are BUILT IN THE FOLDED POSE at true size. Opening only turns and slides bones. No part of the machine is scaled; only loose bits (snow, scraps, casings, sparks), the muzzle flash and the broken gun's coil spring change size.
- `rig.fit` holds each part's folded bounds. Turret: everything is inside the box; the lid's hinge bar sits 5 mm up in the lid itself. This checks part against box, not part against part.
- The snow globe is the same trick as the box: 7 scissor stages, 12 sliding trays and the hub all lie folded inside the ball and its foot. The weather (flakes, snow bank) is grown from outside, it is not stored in there.
- `pieces/sack/shared/present.js` = the box itself (floor, torn paper, lid, bow, ribbons, landing, hopping), for every present after the turret. Room inside 0.45 x 0.45 x 0.36 m.
- `Score` = named numbers on a timeline; every move starts from where the last one stopped. `Spring` = everything that wobbles after.
- `sheet.webp`: 16 painted swatches in one 1024 texture, shared by all sack pieces (source `images/reference/sack/sheet_raw.webp`; 2 of my 4 pictures used, the other is the bag's cloth).

## Choices
- The lid stays on as a hat and the ribbon ends curl up: it still reads as a present from far away.
- The biter keeps its walls up and has no legs: the longer it looks like a present, the better the joke. Its teeth lie flat in the rims until it wakes; no light on it except the eyes.
- The snow machine and the bridge stand off-centre in the showroom; with `demo: false` the snow machine stands at the origin.
- The decoy is a toy, not Santa: hoops, tin arms and a badly painted face, so nobody takes him for the player up close.
- The green ribbon holds the torn wall halves together; the rising lid pulls it off, then the paper falls.
- Budget per present: about 8k near, 3k far. `rig.js` cuts detail by SIZE of the part (nobody counts the corners of a 2 cm knob), thin sheets have no rims and a flat outline, tiny parts have no ink. Still over: bag 16k, of which 4.3k is cloth (one per player), mine 11.5k, ornaments 10k (five kinds at once).
- `HID` must be imported: browsers have a global of that name (WebHID), so forgetting it gives NaN bones and no error.

## Next
All pieces of the brief are built. Open: wiring into the game (needs the owner of `src/`), a look on a phone, sounds, part-against-part clipping, bag and mine and ornaments under 8k, turret LOW from 3.3k under 3k.

## In the live game (Dec 24), `src/12q_sack.js`
- Hold the grenade button still for .45 s: THE WHEEL (glass grid, pictures in `images/ui/sack_icons.webp`). Slide onto one and let go, or let go and tap one. Tap / drag throw as before; a pull down while it is up shuts it and aims. Keyboard H, pad D-pad up: next one. Jugs are the default and untouched.
- In: the five baubles, WALL, TRAMPOLINE, BRIDGE, DECOY, TURRET, SNOW GLOBE, SNOW MACHINE, PEPPERMINT MINE. The biting present is no weapon: it lies between the pick-ups (`SKPK.trap`), peeks now and then, wakes at 1.7 m. A tap tosses a standing thing 6 m ahead (a jug's tap goes to the crosshair, 24 m). Max 4 standing, the oldest folds.
- One row per thing in `SKK`, the rest in `SACK`. Bodies come from `pieces/sack/` through `PCS.make` the first time one is picked, never at boot; used ones go back on a shelf.
- Solid = a row of upright STATIC boxes along the turned wall, put in only where nobody stands. Own shots stop in it but do not count; enemy bolts, snowballs, fists and blasts do.
- Frozen / dazzled enemies: `G.skFz` / `G.skDz` (until `clock`); the hold uses 05's DORM flag. Bots: the same marks, read in a botThink wrap.
- BRIDGE: runs 6.3 m from where it landed the way it was thrown, up to the ground at its far end (at most 29 degrees), flat over a gap. Thrown INTO a gap it starts at the edge. Feet use 03's `jkH` (exact slope), its grid of boxes is `jk:1` for shots and heads.
- DECOY: enemies within 12 m run at it (updateGolems gets the player moved for those few), bots take it as a target. Flyers, robots and piece enemies ignore it. GLOBE: they get a third of the time, their shots a tenth. SNOW MACHINE: pushes for 5 s, then its bank is cover. TURRET: 10 m, only what it can see.
- PICK-UPS: `SKPK` (6 at most, 14 to 36 m away, 14 % of killed enemies leave one), each phone its own. They count even while SACK OF EVERYTHING is on. BOTS: `SKBT`, a bauble every 9 to 20 s at somebody they see, a wall when hurt.
- Net: event `sk` (t thrown, l stands, h hit, g gone); the thrower's phone decides. NOT tried on two phones.
- SACK OF EVERYTHING: settings card + perf PLAYER & MOVES, `santa.sackall`, ON for now.
- Debug: `JAX.sack` (`land(kind, pos, yaw)`, `throw(kind, pos, vel)`, `hurt(L, n)`).
- Checked headless: thrown on flat street, on a jump ramp (tilts with it), against a building (bounces off, stands in front), fold, break, the 4 limit. Also: snowmen break the wall with their fists (8 to 4 in 5 s by two), decoy, turret, globe, snow bank, mine, bridge over a 4.6 m gap and up a ramp, two bites from the biter, a pick-up taken, counting with the switch off, a bot's blue bauble freezing two. NOT checked: two phones, versus against a real player, sound by ear, frame rate on a phone, the exact feel of any number.
- Later the same night: bots threw six baubles by themselves in a street fight; the `sk` events were fed in by hand (`JAX.sack.net({ id, a, n, k, p, v, q })`) and flew, stood, broke, folded. Cost standing (LOW): 1500 to 3500 triangles, 1 to 3 draws each.
- Open: flyers and robots do not fall for the decoy; the globe's patch of snow is a bit bright; the biter has no counterpart on the other phones.

## Bigger, clearer (Dec 24, `src/12qb_sackfx.js`, sheet `images/feedback/push/sack/ingame_3.webp`)
- `skBoom(kind, at, power)`: one clear colour AND one clear shape each. red = spiked fire star + crimson cloud, blue = ring of ice spikes taller than Santa, gold = carousel of stars, green = green cloud + a fir twice as big, silver = a man-high bell that swings while it rings, mint (mine) = red and white. Numbers in `SKFX`. Debug `JAX.boom('red', x, z)`; `JAX.SKFX.stop = .3` freezes the sack .3 s after the next burst, for a picture.
- Clouds and bits come from the shared pool `pieces/fx/_fx/burst.js` (2 draws, none while nothing flies). New there: clouds in one colour (`RED_ BLUE_ GOLD_ GREEN_ SILVER_`), and its bounds are huge on purpose: the game's FAR CULL hid the whole pool because its group stands at the world's origin.
- Standing things a third bigger (row `size`). The decoy has a big head and a bull's eye on a pole, the turret a fat candy-striped barrel (`SKSIGN`).
- The decoy also draws the wind-up toys (one more person in `tsPeople`) and the tin drillers (`drillThink` with him standing there); both hurt it.
- The wheel has two groups, THROW and BUILD (`skGrp`, or `grp` in a row). Another part adds its own thing with `skAdd(key, { name, say, img, lim, throw(p, v) {} })`; `HANDS.carrying` keeps the wheel shut.
- North Pole beacon: among the presents to pick up; a draped, ragged patch of amber lamplight shows how far it heals (`PBCIR` in 12qa).


## Four more things (src/12qc_sackmore.js)
Present bomb, ornament cluster, wreath net, snowman kit: pieces in `pieces/sack/`, rows added to `SKK`, all numbers in the rows, own icon files `images/ui/sack_{pbomb,cluster,net,guard}.webp`.
- **pbomb**: turns to the nearest enemy, three punches (cone, 3 damage, throws them back), then the box blows up (`skBoom('gift')`).
- **cluster**: spits 12 small baubles, each its own small coloured bang (`api.onpop`), 2 damage in 1.7 m.
- **net**: holds whoever is under it in the first .4 s until it folds (6 s). Uses `skFz` like the ice; `skNt` keeps the ice mark off. A player caught by a hostile one is held 2.5 s.
- **guard**: a bodyguard with an ice shield and a gold star over his hat (so he is not taken for an enemy), 25 s or 16 hits, stays by his owner, punches what comes near.
Checked in the game headless: each one opens, hurts or holds, and goes away; pictures in `images/feedback/push/sack/ingame_4.webp` (last pictures: look PAINTED), models in `four_more.webp`.
Not checked: a real phone, sound by ear, two phones, frame rate. Triangles HIGH 8.6k to 12.8k (over the 8k guide), LOW 2.5k to 4k (snowman over the 3k guide).

## The bag float, live (src/12qd_bagfloat.js)
Jump, keep jump held: once his rise slows and he is 1.1 m up, the bag fills over his head and carries him: 1.7 to 1.9 m/s down, steered with the stick, as long as the hold lasts. His left fist holds the bar (IK over the hanging clip), the right hand keeps the gun. It replaces the jet-feet hover on the same hold (wrap of `bootTick`); skates, jetpack, grapple, cracker and vehicles come first. Perf PLAYER & MOVES: BAG FLOAT (`santa.bagfloat`), default ON; OFF = the jet feet. Numbers in `BGF`, debug `JAX.bag`. Others online see the bag over him (event `bgf`).
Checked in the game headless: slow fall, steering, letting go, landing, OFF. Picture: `images/feedback/push/sack/bag_float_live.webp`. Not checked: phone thumb hold, two phones, jumping off the sleigh, sound by ear.

## The picker (12q_sack.js, replaces the wheel of all things)
Hold the grenade button: what he CARRIES comes up, at most 8 kinds (jug included), each cell 58 px. Lying phone: two arcs left of the button; upright: two rows under it. Last used first. Slide to one and let go; a quick tap throws the current one. Numbers in `SACK` (cell, show, ring, n = what he starts with: 2 red, a wall, a trampoline).
Street presents fill it. With 7 kinds beside the jug a present gives more of something he has. The whole list for testing is in the settings card (a tap = a full stock in his hand). ENDLESS SACK (`santa.sackall2`) is OFF by default now; the old key `santa.sackall` is no longer read. Dragging down in the picker no longer opens the old bomb options.

## Body power ups, live (`src/12qe_powers.js`)
They come out of BIG presents with a turning gold star (`PWB.share` of the street's presents, never two at once, `PWB.wait` s after one ended). Walk into one: it starts at once, no button, not stocked, not in the picker.
A row in `SKPOWER` = one power (`go()` returns false when he cannot now: in a vehicle, knocked down, on the cube). Switch: perf PLAYER & MOVES, BODY POWER UPS (`santa.powers`, default ON) and a TRY button. Debug: `JAX.powers.go('snowball')`, table `JAX.powers.SNBT`.
1. **ROLLING SNOWBALL** (`pieces/sack/power-snowball`), 17 s. The stick steers a heavy ball, 9 to 14 m/s, .85 to 2 m radius over 70 m, more per enemy (never over 2.35). Enemies it kills leave hats, carrots, twigs and presents stuck in it. Houses: `frxImpact` 8 times a second ahead of it, so he rolls in at the front and out at the back.
   Low things (ramps, kerbs, cars) it hops up on; anything else gets a small bang and it bounces off. Nothing hurts him inside. Ends in a burst like a bomb with a wide launch and he lands standing. Camera steps back through `DBG.camHook` and gives the hook back. Net event `pwb`: others see the ball round him (not tried with two phones).
Picture: `images/feedback/push/sack/snowball_live.webp`.
2. **THE GINGERBREAD SUIT** (`pieces/sack/power-gingerbread`, `src/12qf_ginger.js`, table `GINS`), 18 s. He is drawn 1.8 times his size in a cookie body, his face in its open mouth. The suit is laid over his joints each frame, so every clip he has moves it; his own arms and legs are shrunk away inside, his guns and the see-through-walls twin are off. Everything is given back at the end.
   Fire (either way of aiming) and the swipe throw cookie punches (FISTS clips): bodies fly, walls get a hole. Landing from a jump stomps, walking into someone kicks them away. 8 bites go out of it as the time runs down, then it crumbles.
How a new power is made: a row in `SKPOWER` (see `pwGo` in 12qe) with `piece, name, odds, dur, go, pre, vel?, tick, put, fin, back, them`; `guns: true` keeps the Gatling in view. Sheet of both: `images/feedback/push/sack/powers_1_2.webp`.
3. **THE BIG ANTLERS** (`pieces/sack/power-antlers`, `src/12qg_antlers.js`, table `ANTL`), 18 s. Hold fire = a charge head down (21 m/s, at most 1.35 s, .3 s between), the stick bends it. Up to 3 small enemies hang on the points and are tossed about 4 m up over his head when it ends; big ones and bots are rammed, walls get a hole. Nothing hurts him DURING a charge only. No gun meanwhile. Picture: `images/feedback/push/sack/antlers_live.webp`.

## The sack on Santa's back (Dec 24, showroom only: `sack-back`)
`pieces/sack/back-sack/index.js`, picture `images/feedback/push/back_sack.webp`. 1,324 triangles HIGH, 768 LOW, one draw. Not in the game yet (freeze).
- To wire it: `const S = backSack({ low })`, `scene.add(S.root)`, each frame `seat(S.root, bonesOf(model))` then `S.tick(dt)`; `S.flat` to 1 while `player.rollT > 0`, `player.frollT > 0` or `player.kd` (STOCKY measured rolls and get-ups: a full sack goes 0.5 m into the ground); `S.shot()` per shot; `S.duck` 0..1 pulls the rim down. It measures its own movement, so nothing has to be told to it. A jump of more than 30 m/s (a teleport) is ignored.
- It takes the place of the present (12w `dvBack`). Put it away whenever the bag, the snowball, the antlers or the gingerbread suit is on.
- The gingerbread man's `G.root` goes into `S.home` (82 % size, lifted), his own small sack hidden with `G.parts.pose(G.parts.named('sack')[0], null, null, .0001)` after his tick. `S.rim` = `sack_rim`.
- Numbers: `BSK` (seat, how far it may lean, spring, how far the gingerbread man leans away from the hat's bobble). It stays on his back with a gun up: the drop to the hip is what looked wrong to Colin (STOCKY).
Where an arm comes near it (STOCKY, by boxes): melee_01, 03, 05, sweep, float, katana_360h, combo3, up_belly, slide, the plain run (left elbow). Not checked: slides, get-ups, the nice guns in his hands, elves.

## Drag or shoulder (Dec 27, the bag itself: `assets/sack/index.js`)

Colin: "if he just grabs it and he's walking slow, he just drags it. The minute that you go to run he's gotta sling it onto his shoulder."

- Picked up = the drag grip, in passing. Left hand, left shoulder: he never changes hands.
- Stick beyond 60 % for .35 s (or sprint) = state `sling`, .5 to .6 s, on top of the running. The same cloth all the way.
- Slow again: stays on his shoulder. Standing 4 s, nobody awake near, outdoors, room on the ground at his left: state `slip`, it slides down beside him, then `drag`.
- Who asks for `back` or `drag` elsewhere should expect `sling` and `slip` too. A wish in the middle of either ends it where it was going (`settle`).
- Numbers and sliders: `assets/sack/tune.js` (the bag on the pause menu, or `?bag=1`). `K.auto = false` in the opening: there he only drags.
- Still the old standing heave (`swing`): inside houses (kitchen, chimney, Walter).
- The blow: his fist goes at once, the bag rolls off his back after it in .2 s (`QUICK.fall`, `QUICK.out`).
- After the opening's hand-over and at the bottom of the lift the bag on the ground counts as lost (`pickup(..., { all })`): he takes it up by standing there or walking over it.
