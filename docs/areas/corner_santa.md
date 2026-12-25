# SANTA IN THE CORNER

## Where it stands (Dec 25, end of the big push; stopped until further notice)
- **Done, on main, not checked on a phone or by ear:** the melee (`pieces/corner/santa/fight.js`: string, charge, slide, launch-up, fists and cane), his hit reactions (`HURT` there), the sack as the first blow (`hurl` in `assets/sack/index.js`). Details below under "The melee"; sheets `images/feedback/push/corner/melee_*.jpg`. Tuning numbers: the tables at the top of fight.js.
- **In the waves (`?horde=1`) he starts with the Gatling:** swipe up shoots there, only slide and launch-up are blows. For the fists: `?hunt=gnome`; for the cane and the sack: `?deliver=1&night=1`.
- **Open, not begun:** side by side with Cyanide (thumb to contact, lunge, hit stop; ours: fists .18 s, sack about .3 s, next blow after .40 s); a try in the parking lot `?lot=1`; blows with the bell; a start page entry of its own (the waves have one).
- **Open, the sack on the roof:** it stays on his back there and he may strike, but that was not played through; the elf throwing it up to him and the landscape run to the star are not built.
- **Open, knees:** measured for Santa's normal walk only; not for mailman, shoveller, kids, nor his special walks (tiptoe, drunk, dragging, belly, with a weapon).
- **Known:** `assets/monsters/hunt.js` bite() still turns him towards the biter first, so real bites nearly always play "from the front"; its yaw, velocity and frollT lines can go. `?santa=old` asks for a missing belt.json (older, harmless).
- **Parked:** the clips hang_float, scoop, spit.

Colin, Dec 24, after walking the street on his phone: "it runs smooth, put Santa in it".

**Goal:** `street.html`, Santa seen from behind, left thumb moves him, right thumb turns the camera, and he looks as if he had been drawn in the same picture. References: `images/feedback/push/vision2/6_old_man.jpg` and `7_first_monster.jpg` (how he stands in this street), `vision2/4_choose.jpg` (his tones).

## What comes over from the game, and what doesn't
- YES: his body and clips (`models/characters/`, the no-coat Santa; read `docs/areas/stocky.md`, HANDOVER, for which file and which stance are live), the movement FEEL with its tuned numbers (speeds, acceleration, turning, blends between clips, jump, slide, camera distance and lag: `src/07_player.js`, `src/10_update.js`, `src/06_audio_input.js`). Take the numbers that are live by default, not old ones behind a switch.
- NO: Cyanide's renderer, post effects, HUD, world, enemies, loader. Never load `src/` as a whole. Write small clean modules in `pieces/corner/santa/`.
- Colin's model files are never edited; ours are copies.

## Look
Hard two-tone cel shading with the street's own light and teal shadow, thin ink lines that move with him, the teal rim light, no glow, no smooth shading. His painted texture is busier than the street: calm it (fewer tones) until he fits. He must stay readable against snow, road and dark walls. He casts a shadow and gets lit by window and lamp as he passes.

## Steps, each pushed and shown
1. He stands in the street in the right look, breathing. Clip: the calm one the game uses now; NEVER Mixamo's Neutral_Idle. Empty, relaxed hands. Sheet: front, back, side, next to the snowman, next to `6_old_man.jpg`.
2. He walks and runs with the thumb, feet do not slide, stops and turns well; camera behind him, never inside a wall or in his back. His hat's bobble swings.
3. Jump, slide and dodge with the game's gestures. Footprints in the snow and small snow kicks.
4. Solid things: cars, snowman, poles, houses, steps up to the porch. The street's worker supplies the boxes.

Budget for him: 15,000 triangles near, 3 draws with outline and shadow, 10 MB of textures; the whole view stays under 170,000 triangles. His speed must not depend on the frame rate (test 15, 30, 60).

Out of scope: weapons, enemies, sleigh, sounds, text on screen. Colin will get a new Santa model later (`images/feedback/push/characters/1_santa.jpg`); make swapping the model easy.

## Where it stands (Dec 24): steps 1 to 4 are in, shipped unverified (not tried on a phone by us)
Sheets: `images/feedback/push/corner/santa_step1.jpg`, `santa_step2.jpg`, `santa_step4.jpg`. All in `pieces/corner/santa/`:
- `body.js` his look and shadow; `moves.js` the feel (the game's numbers), solids, clips; `legs.js` planted feet (`GAIT`: metres per cycle and time on the ground); `camera.js` (`CAM`); `thumbs.js`; `hat.js`; `tracks.js` prints, grooves and flying snow; `index.js` ties them together.
- **Differs from the game on purpose:** shorter, quicker steps (the game's run is played as 3.4 m per cycle, his legs make 2.65), because only then the planted foot stands still. Roll and slide clips lose their own travel when loaded.
- Checks: `shot.mjs` (pictures at any moment, `sim(seconds, hz)`).
- Cost: him 14,838 triangles with ink and shadow in 3 draws, tracks one more draw (520 triangles).

**Now (Dec 24, after Colin played: "his arms and his legs are twitching"): all drunk clips play untouched, whole body, at an even speed (`plain()` in `drunk.js`); no `legs.js`, no arm solver, no bent clock, no stumble. Feet slide at speed: the clips walk .6 and run 2.6 m/s, he runs 6.8, and they play at most 1.8 and 1.7 times as fast. `?fix=legs`, `?fix=arms`, `?fix=1` bring the old parts back to compare; `?drunk=0` is sober. The rest of this paragraph is the older way (`?fix=1`).**

**Where the twitching came from** (measured with `twitch.js`, 60 frames a second, headless; angular acceleration that 98 of 100 frames stay under, rad/s2):

| | upper arm | forearm | thigh | shin |
|---|---|---|---|---|
| standing: first round / `?fix=1` | 31 / 393 | 36 / 501 | 26 / 21 | 42 / 34 |
| walking: now / `?fix=1` | 281 / 737 | 471 / 857 | 199 / 2135 | 434 / 1802 |
| running: now / `?fix=1` | 507 / 852 | 694 / 1047 | 527 / 2456 | 694 / 2154 |

**Arms, second round** (Colin: "some of the twitching was gone, but his arms were still twitching"; the table above is from before this). Three causes, sheet `santa_arms_out.jpg` (rows: standing before, after, running before, after):
- **Arms inside his belly.** The clips are made for a slim man; untouched on him, forearm and hand were inside his body for 66 % (Drunk_Idle), 51, 33, 29 (walk) and 20 % (run) of their points, down to 20 cm, so pieces of arm and glove kept popping in and out. No bone measure can see that. Now both arms hang further out by one constant angle per clip (upper arm 11 to 30 degrees, forearm 6 to 11), baked by `clips.py` (`wide()`, `STAY`): 1 to 3 % inside, 7 cm at worst. The same in every frame, so it adds no movement.
- **A thumb resting near the middle** switched standing and walking 395 times in 10 s (shaky thumb, simulated). Now he only goes back to standing after .15 s without a wish (`off` in `drunk.js`; animation only, the controls are untouched): 1 time. And a clip that is still visible is no longer rewound when it comes back.
- **One-frame jerks in Mixamo's own clips**, mostly fingers and hands (Drunk_Idle_Variation_1 at .67 s, Drunk_Walk right hand at 2.1 s), smoothed once in `clips.py` (`calm()`, `SOFT`): biggest jump of a hand or finger standing 9.5 to 3.8, walking 19.9 to 5.6 rad/s. The run's left forearm keeps its quick swing (15 to 13).
- Ruled out: the transfer from Mixamo's figure to him (every arm joint identical), idle changing to idle, frames of 12 to 40 ms. Skin weights, outline and shading were only looked at in the strips, nothing found.

- Legs: `legs.js`. Arms: the solver in `tools/stocky` (a new answer every frame); keeping only every second frame added a little. The clock bent to the sober steps added nothing measurable. "First round" is close to the clips as they are.
- Nothing was brought back: on the road and the steps his feet sit right without help, on a snow slope one boot sinks in. Do not solve arms or legs per frame again; if hands or feet need help, a small constant offset, measured first.

**Milk-drunk** (Colin, Dec 24: "kinda fun to play with is all the Mixamo drunk animations"): `drunk.js`. `?drunk=0`, `?drunk=0.5`, `?drunk=1` to compare; without it .5 standing and walking, .2 running (`LEVEL`). Only hips and up are drunk; legs, speed and direction stay the same. Sheets: `santa_drunk_clips.jpg` (each clip front and side), `santa_drunk.jpg` (rows: 0, 0.5, 1, then the stumble).
- Good on his short fat body: all three Drunk_Idle (belly out, sways, takes turns), Drunk_Walk, Drunk_Run_Forward, Jogging_Stumble (sometimes when he stops dead from a run).
- Not used: Stumbling and Stumble_Backwards (he falls flat and lies there for seconds: nice for being knocked over later), Drunk_Turn (turns the whole body by itself, that is the thumb's job). Not tried: the backwards and turning walks and runs.
- Clips come from `colinwillow/retarget-anims` through `clips.py` (nine clips took 6 minutes), then `make.mjs`.

**Tired eyes** (`eyes.py`): lids half shut, bags, brows falling to the outside, drawn from the front and laid over the angry painted ones by `bake.py`. Only for this model: another Santa needs its own drawing or that step taken out. Sheet: `santa_eyes.jpg`.

**Never lost from sight** (`camera.js`, `body.js`): what stands between him and the camera turns into a screen of print dots where he is (needs `stencil: true` in `street.html`; two extra draws, only while something is in the way). The camera looks over a car only a little (`LIFT`) and otherwise through it (`LOW`). On the porch it comes in close and low (`CAM.porch`). Back flat to a wall it rises over his head; where a roof stops that (porch, back to the house) it swings round to his side (`SIDE`). `inside` still hides him if the lens ever ends up in his body. The camera moves at most `CAM.fast` m/s, measured from him, unless it would then stand in something solid. Sheets: `santa_camera.jpg`, `santa_porch.jpg`.

**Beard** (`hat.js`, `beard`): one soft spring under his head, bent in the shader, tuned with `BEARD`; which part of the head is beard stands in `WHO` (`beard: [top, bottom]`, model units).

**Another Santa:** `gltf-transform copy` his file, `clips.py` for the drunk clips, `make.mjs`, `bake.py` for the flat texture, a row in `WHO` (`body.js`). He needs Mixamo bone names and the clips listed in `make.mjs`. `bake.py` keeps the painter's own borders and only shifts reds and creams, so it should take another texture with few changes.

**Weakest now:** some pink left in the shirt under his arms; two small brown dabs on top of the moustache; from straight above in tight corners he is mostly hat (between machine and pole, behind a car) hide much of him, no climbing onto roofs planned but a double jump reaches car tops.

**Sitting** (`sit/`): three clips, `sit_booth` (hands on the table, boots on the floor), `sit_stool` (hands on his thighs, feet hang), `sit_sleigh` (fists round the levers). How to use them stands at the top of `sit/sit.js`; `sit(dt)` replaces `M.pose` while he sits and also silences the drunk clips (forget those and they mix into the arms). Another seat height: one line in `sit/bake.mjs`, then run it. Source: `v1/models/anims/Sitting_Idle_3.glb`. Sheet: `images/feedback/push/assets/built/santa_sit.jpg` (coloured boxes stand in for bench, table and stool). There is no getting-up or sitting-down clip yet.

## The new Santa (Dec 24, live; `?santa=old` brings back the first one)
Sheets: `santa2_look`, `santa2_sober`, `santa2_drunk`, `santa2_acts` (.jpg). What belongs to a body stands in one row of `WHO` (`body.js`): files, hat, beard, metres a step, speed of the drunk clips, folder of the sitting clips.
- `models/characters/santa2_rig.glb` -> plain copy without Draco -> `clips.py` -> `make.mjs` (all his 5,802 triangles kept, 3,200 for ink and shadow) -> `PLAIN=1 bake.py` (his own colours, only calmed; the old recolouring turned his braces grey and painted the old eyes on).
- Clips: calm Action_Idle_To_Standing_Idle:hold (first frame, small breath), legs_f Standard_Run, legs_b Running_Backward, legs_l / r Left_Strafe / Right_Strafe, jump Rifle_Jump, float Floating, land Fall_A_Land_To_Standing_Idle_01, roll Running_Dive_Roll:floor, drunk ones as before, all from retarget-anims. walk, jog, slide:floor, fallroll:floor, tuck, flip_open from `cybergirl3.glb` in `colinwillow/jax` (`file#clip`).
- Arms: at most 0 to 1 % of forearm and hand inside him in every clip but the jump (3 %), the arms hang 0 to 18 degrees further out.
- `:floor`: the dive roll drifts 90 cm up in the source, he rolled in the air; now his lowest point lies on the road in every frame.
- **Self-illuminated texture, everybody** (Colin, Dec 24): every WHO has a second texture beside its paint, `<map>_lit.webp`, made by `lit.py`; `body.js` shows it wherever no light falls. Skin, beard, shirt and red keep most of their colour, dark leather is lifted so it never goes black. Not a glow. A new character: `python3 lit.py his.webp`, or it does not load.
- **His paint, closer to the first Santa** (sheet `santa2_paint`: old, before, after; the fourth picture is in shadow): `DRAW=1 PLAIN=1 NOSE=0,1.392,.135,.034,.075,1.40,.04 python3 bake.py santa2.glb <his texture as png> santa2.webp`. Flat tones with clear edges, folds kept, richer red, red nose and cheeks, brown boots, gold buckles. Only our copy; the original is untouched.
- **At the diner's counter** (`sit/`, sheet `santa2_counter`, blue thing = stand-in glass): `sit_counter` (hands on the counter, boots on the foot rail) and `sit_counter_drink` (one swig, 3.8 s, starts and ends as `sit_counter`). How to use them and where the glass sits in his hand: top of `sit/sit.js`. Made for a glass 21 cm high, 11 cm at the rim: at 15 cm his fist hides it. `node sit/bake.mjs <name>` bakes only that one.
- **Feet** (`:step` in `clips.py`, `plant`; sheet `santa2_steps`): the clips let his big boots hover up to 8 cm over the road or dip into it, and they slid by 62 % of his speed drunk, 42 % sober (measured on the soles in the running game). Now each step is solved once in the bake: a carrying boot lies on the road and goes back exactly as fast as the road. Measured again: 1 to 4 % drunk, 4 to 9 % sober at walking and running speeds. Nothing of it runs in the game. Top speed `RUN` 5.8 m/s (was 6.8). Sober he keeps Cyanide's jog clip up to full speed (`long`). Sober he is either in the walk or in the jog, never in a mix: up at .32 of full speed, down at .27, changed over within a step (`TIER.quick`, `TIER.turn` in `moves.js`); at 1.74 m/s the slide went from 48 to 5 %.
- **Blows and throws** (`act/`, sheet `santa2_blows`): `act.js` lays them over whatever he does; `smash` (Heavy_Weapon_Swing, hits at .80 s), `sweep` (Great_Sword_Slash_2, .60 s), `throw` (Throw, lets go at .53 s), `throw_run` (Run_And_Throw_Grenade, .53 s, only his upper body). The other Grenade_Throw clips kneel or walk.
- Sitting clips baked again (`sit/`, the old ones in `sit/old/`); hip heights corrected by the cars lane: `skeleton.pose()` leaves the bone above his hips in the packed file's units.

## The mailman (Dec 24, live; `pieces/corner/mailman/`)
Sheets: `mailman_letter`, `mailman_moves1` (stands, walks, looks about), `mailman_moves2` (startled, letter, sits), rows from the side and the front; `mailman_hands` (open, relaxed, with the letter, a fist; coat walking and sitting).
- He walks up and down between two points on the road (`WAY`), stands, shifts his weight, looks about. Santa close and slow: he turns to him and holds out a letter for about four seconds, once per visit. Santa charging at him: he flinches. Solid, 24 cm round.
- `?mail=0` without him; `?mail=idle`, `idle2`, `walk`, `look`, `startle`, `give`, `sit` holds one clip (`sit` on the concrete block by the snowman). He is left out of the try-out pages (`shot`, `place`, `inside`, `hunt`, `try`, `fly`, `title`) unless `?mail=1`.
- His head: the clips looked 51 (standing) to 67 degrees (walking) down, so the cap hid his face. `LIFT` in his `index.js` raises neck and head, once when he is made (sheet `mailman_face`).
- **Santa takes the letter** (sheet `santa2_letter`): tap it while it is held out (or key E). Santa steps to the spot (`TAKE.spot`), takes it, reads the address, turns it over, pockets it (`act/take.mjs` -> `take.json`, solved once in the bake); the mailman nods and walks on. That tap is not a jump. The stick breaks it off until the letter is in his hand; after that he can walk while the rest plays. The letter: address as scribbles, stamp, red seal on the back. What is in it: Colin's to decide. He offers one again when Santa has been 6 m away.
- Clips: Sad_Idle, Sad_Idle_2, Sad_Walk:step/1.05/1/.62 (0.72 m/s on him), Nervously_Look_Around, Surprised, Shaking_Hands_1 held at the reach, Sitting_Rubbing_Arm. Same way in as Santa (`clips.py`, `make.mjs`, `PLAIN=1 bake.py`), row `mailman` in `WHO`.
- The bag swings by itself, never into his leg; when he sits it moves to his side. His shadow is himself pressed flat onto the road: right on the ground, it does not climb walls or snow banks.
- He comes in after the street has loaded (1.2 MB), so he does not hold up the start. About 9,000 to 12,000 triangles more in view.
- Nobody takes the letter yet: what is in it is Colin's.

## The milk (Dec 24, `?milk=1`, off by default; `pieces/corner/santa/milk/`)
Sheets: `santa2_milk` (close), `santa2_milk_moves` (rows from the side and the front, drunk and sober).
- A big bottle with cow spots, held by the neck in his right hand. After 1.6 s of standing he takes a swig, then one about every 7 s; the moment he moves he stops drinking (arm back in 0.16 s). Nothing about the controls changes.
- The library has no standing swig: right arm, fingers, neck and head come from Sitting_Drinking (7.0 to 12.4 s), the rest of him plays on. `milk/bake.py` brings the opening to his lips and tips the bottle up, baked into `swig.json` (70 KB, only loaded with `?milk=1`).
- Not there yet: the milk does not get less, no sound, no milk in the beard.

## The people of the street (`pieces/corner/people/`)
- `person.js`: what everybody shares (body, clips that melt into each other, turning, walking exactly as fast as the walking clip shows, dark spot, solid). `index.js`: who lives here, and `?who=<name>`: one of them alone in front of the camera (drag turns, tap or Space = next move, `&move=fist` keeps one). `?people=0`: the street without them.
- **The old man** (`oldman.js`, sheet `oldman_1.jpg`): on the porch beside the red door, so the way in stays free. Alone he crosses his arms, puts his hands on his hips, shuffles to the other end, shakes his head at the street. From 9 m he turns to Santa: fist, pointing off the land, dismissive wave; closer than 4.2 m only fist and pointing, with less time between. He is afraid of nothing.
- **The neighbour** (`neighbour.js`, sheet `neighbour_1.jpg`): his is the narrow door beside the old man's house, with the step and the bin. Looks about, looks over his shoulder, wrings his hands, leans out to peek, trips down into the snow and straight back. A monster within 9 m, a shot within 13 m or Santa charging past makes him jump; then he runs home and cowers until 4.5 s of quiet. `S.loud(point, metres)` = "that was a bang": `assets/weapons/arm.js` calls it at every shot, anything else that is loud may too. 5634 triangles.
- Dec 25: the old man packed again from the repaired model, fingers with `HANDS=1` (the waitress too; the mailman's hands were right already).
- Making the old man: `robe.py` (robe hangs from hips and both thighs, no point when a leg lifts; hidden pyjama legs thinner) -> `santa/clips.py` (`cut/from/to/blend` = a loop out of a long clip; a fourth `step` number = how high a foot lifts, 1.2 cm for slippers) -> `gestures.py` (fist, pointing and head shake, which the library does not have: poses in a table, solved once into clips) -> `santa/make.mjs`, `bake.py` (his own colours and the flat redraw mixed 45/55, or the robe goes orange), `lit.py`. Texture 2048 like the others; 5142 triangles.
- Not done: he does not react to blows, monsters or presents yet; no sound.

## Santa 3, the round one (default since Dec 25)
- `?santa=3` = the default; `?santa=2` = the one before, `?santa=old` = the first. Our copy: `santa3.glb` / `santa3.webp` / `santa3_lit.webp`; his row is `three` in `body.js`.
- `three.py bones in out` gives the cigar and the two belt bottles a bone each (`cigar`, `bottle_1`, `bottle_2`); `three.py paint in out` paints the pale patch on his inner thighs red. `WARM=1 bake.py` keeps his cream shirt apart from skin.
- His own versions of the moves lie in `act/three/`, `milk/three/`, `sit/three/` (made with `WHO=3` for `act/take.mjs` and `sit/bake.mjs`, `OWN=three` for `milk/bake.py`); the names stay the same, the loaders pick the folder.
- Small life: `life.js`. The cigar wobbles when he grumbles, smokes, slides to the corner while he drinks. `H.life.bottle()` = one belt bottle is used, back after `BACK` seconds (called when he throws milk, `assets/weapons/arm.js`).
- Looked at in renders: weapon holds, plough, sleigh, stool, booth, counter with glass: no number of theirs had to change.
- `assets/houses/hat.json` lists his hat by face number: after every new model it must be made again. Dec 25: carried over by position (328 of 328 faces at the same place).
- **Hands** (Colin, Dec 25: they were wrong; sheet `santa3_hands_street`): the model had two extra fingers, now gone. `HANDS=1 clips.py`: fingers are hinges, they only close (about their own -X), never backwards, no twist; how far comes from the clip. The thumb's axis is another one than Mixamo's, it follows the fingers (`THUMB`, `SHUT`). Empty hands are half closed (`EASY`, `EASE`), falls and throws keep the clip's. `HELD` = a hand that holds something all through a clip (swig).
- His row in `body.js`: `grip` = how deep a handle lies in his palm, `thumb` = how far it closes round it (both read by `assets/weapons/hold.js`), `letter` = where the envelope lies between thumb and two fingers.
- Check hands with `python3 -B tools/rig/handcheck.py plain.glb out.jpg rest clip:seconds ...`: every finger its own colour, four sides. Do it for every new figure.
- Making him: `HANDS=1 clips.py` -> `three.py bones` -> `make.mjs`; `three.py paint` -> `WARM=1 DRAW=1 PLAIN=1 bake.py` -> `lit.py`; then `act/bake.py`, `milk/bake.py`, `WHO=3 act/take.mjs`, `WHO=3 sit/bake.mjs`.

## The waitress of the diner (`pieces/corner/people/waitress.js`, sheet `waitress_1.jpg`)
- `diner.html` (or `?try=diner/diner_whole...`, `?people=0` without her); `?who=waitress` = her alone, `&move=pour`.
- Alone she wipes the counter (the cloth goes with her hand), stands with a hand on her hip, smokes, looks over her glasses. Her head follows Santa while she stands, not while she works.
- He sits down at the counter: she looks, walks over, takes the jug, pours, pushes the glass, walks back. About 12 s until the glass is before him (diner/waitress.js planned 9.3). If she is smoking she leaves out the second pull. An empty glass that comes back is filled again.
- Places, jug and glass are the diner's (`assets/diner/waitress.js`, `A.serves`); her moves are in `gestures.py` (`MOVES['waitress']`, made from those same numbers: if the diner moves the jug, glass, cloth or ashtray, make her again). Hand kinds 4 = cigarette, 5 = flat. `wisps.py` = takes loose scraps of hair out. `smoke()` in `santa/life.js` = the thin smoke for both.
- `W.duck(true)` = down behind the counter in half a second, a hand on her hair; `W.duck(false)` = up slowly, hair first. While down she serves nobody; what she had begun she does again from the start.
- While she serves, the camera behind him swings a little to the side (`SIDE` in waitress.js: per stool), so one sees her pour between till and pie case; a swipe ends it. The two stools furthest left have no such line, there it stays.
- Making: `wisps.py` -> `santa/clips.py` (`breath=Unarmed_Idle_01:cut/1/6.8/.5 walk=Female_Walk:step/.95/1/.62`) -> `gestures.py` -> `make.mjs`, `bake.py` (own colours and flat redraw mixed 40/60), `lit.py`.
- Not done: coffee pot, booth with the pad, leaning on her elbows, smoking outside; no sound of her own; in the layouts (`?place=`) she is not there yet.
- **Gaps he does not fit into** (`tight()`, `fit()` in `moves.js`): two solids closer together than he is wide (64 cm; the red car at z -31 stands 13 cm from its house) pushed him to and fro and he walked through the car. Now such a gap is a wall. If he is put into one he can walk out. Random runs through street, `?inside=1`, diner and `?deliver=1`: it never held him anywhere else.

## The elf (Dec 25, `people/elf.js`; sheet `elf`)
- 1.15 m, one tooth, pencil behind his ear, bell on his hat (it swings: `hat()` with `skull` = how big his head is). `?who=elf`: he and his present close up, a tap makes him fall; `?who=elf&move=kick` (dwarf, carry, trip, up, dis, sigh, angry, heave, hold, walk): one move. Off with the others: `?people=0`.
- His own business: he carries a present as big as himself down the road (`WAY`) and sees nothing behind it. After 7 to 13 s of carrying (`TRIPS`), or when Santa stands in his way, he falls: the present flies ahead and rolls on its side, he gets up, kicks it, the kick stands it up again, he heaves it up and goes on. At the ends of the road he stops a moment (the wrong house) and turns back.
- `box()` in elf.js = something that flies, turns over by whole sides, bounces twice and lies still; the present is `home/present`, 1.95 times as big. While he holds it, it hangs on the middle between his two wrists.
- `carry`, `hold`, `heave` are made in `gestures.py` (`MOVES['elf']`, `BOX` = where his hands are at the present); `keep` = the clip underneath already goes round. `person.js` gives `shade()`, the dark spot, to things too.
- Played, he is his own man (`santa/elfish.js`, sheet `elf_3`; row `elf: 1` in body.js): guns push him backwards over the snow, two furrows from his heels (`SHOT` per kind of shot), he leans into it; a cane or bell blow that meets nothing swings him round once, then he sways (`ROUND`, `SWAY`). It listens to `ARM.F.fly` and `ARM.F.blow`, nothing in assets/weapons is changed. Left alone 3.5 s with empty hands: arms crossed, foot tapping, belly, pencil, pockets (`i_*` clips in elf_moves.glb, `MOVES['play']` in gestures.py).
- **Down in the snow** (`sit/snow.py` -> `sit/three/sit_snow.json`, `sit/elf/sit_snow.json`; sheets `santa3_snow`, `elf_snow`): one clip, 4.4 s: drops onto his bottom, hand behind him, a swig, up again. `const s = await sitting(H.M, 'sit_snow'); s.go(); s.sit(dt)` until `s.done`; root on the ground, nothing else to lift or bend. `s.marks` = seconds of land, drink, sip, done, up, end; `s.glass` = the bottle (`weapons/milk` at .82) in his right hand. Santa 2 and the old one do not have it.
- His seats (`sit/elf/`, `WHO=elf node pieces/corner/santa/sit/bake.mjs`): sleigh, booth, stool, counter and the swig there, all on the very edge with his feet in the air. Sheet `elf_seats`.
- Beside Santa: `?sleigh=2&fly=1&elf=1` (`people/beside.js`), clips `sit_beside` and `sit_hat`. He hangs on the sleigh's part `body`; rising, falling or banking hard makes him pull his hat over his ears (`FEAR`; `scare(seconds)` does it from outside).
- His head bone stands on its head (y down, z back): whoever hangs something on his head has to turn it (`milk/bake.py`, `OWN=elf`).
- Making: `wisps.py` (also `CUT=triangles`) -> `HANDS=1 santa/clips.py` -> `gestures.py ... elf` -> `make.mjs`, `bake.py` (60 % redrawn), `lit.py`.
- Sheet `elf_2`: he holds the present from below, back bent; now and then he peeks past it (`peek`, `hold`; the present slides to the other side: `OVER`). In between fists in his pockets, a scratch of the belly, a note with the pencil he licks first (`pencil()`). `point` (points something out) is only a clip so far. `e.toss()` = throws the present the way he looks, leaves his hands at .62 s of the clip `toss` (`TOSS`); nothing calls it yet, for the night fight.
- **To play him: `?santa=elf`** (sheet `elf_moves`). All of Santa's moves, same speed and controls, short fast steps (`WHO.play` in `santa/body.js`, `people/elf_moves.glb`), sober. `look` = how high the camera looks. Blows, throws, the swig and the letter are his own (`act/elf`, `milk/elf`; `WHO=elf node act/take.mjs`). Not made yet: his seats (`sit/`: car, sleigh, booth, stool still use Santa 2's), so don't put him behind a wheel.

## Santa's walk and stance in normal play (Colin, Dec 25: "his walk is a little ridiculous because of the drunk walk ... The drunk idle he's just moving too much")
- Normal play is TIRED: clip `trudge` (Swagger_Walk, 1.55 m a cycle, straight), a plain jog above it, and `rest` (`santa/tired.py`: hips and legs still, a quarter of the drunk clip's movement, slowed 2.4 times, breathing, the head sinks once in 9.6 s). After 12 to 20 s of standing one big sway at about half speed, or with the milk a swig, taking turns.
- The first 30 % of the stick is for walking, up to 1.4 m/s (`STICK` in `santa/drunk.js`), a full stick is as fast as before.
- The whole drunk set is for moments in which the story moves him, NEVER while the player steers: `M.D.tipsy(true | seconds | false)`. The opening uses it on the title. A swig changes nothing about his walk. `?drunk=.5..1` always drunk, `?drunk=0` sober.
- Old and new side by side: `images/feedback/push/corner/santa3_tired.jpg`.

## The elf runs for it after the throw (Dec 25)
`people/elf.js` + `people/hide.js`: `toss(x, z)` throws the present there, then he runs with his arms up to the nearest car, on the side away from the danger, pulls his hat over his ears, and peeps out round the end of it; `flee(x, z)` without a throw, `hidden` is true once he is down, `again()` brings him back. He goes round cars, never through them. Sheet: `images/feedback/push/corner/elf_flee.jpg`.

## Reaching in (Dec 25)
`santa/reach/reach.js`: `const R = await reach(H)`, `R.start('high' | 'low', yaw)`, `R.out(fn)`, `R.stop()`. His right arm goes in up to the shoulder, he looks away, rummages as long as you like, tears it out and has to take a step back (.34 m, it moves `P` itself). high: an opening 1.10 m up (dumpster, mailbox, car boot), low: .80 m (bin, sack). `R.stand(kind)` = how far from the near edge he stands. Made by `reach.py` for Santa 3. The elf (`?santa=elf`) uses the same calls and falls in head first, boots kicking in the air (`dive.py`, sheet `elf_dive.jpg`); his hand comes free .56 s after the pull begins, and the thing is then over his head. Sheet: `images/feedback/push/corner/santa3_reach.jpg`.

## The elf rides along (Dec 25)
In sleigh 2 he sits beside Santa unless `?elf=0` (or the player is the elf). `people/beside.js`: `company(S, FLY)`. If the sleigh slept under snow, its coughing throws him out of the trunk onto the bench. The opening fetches him when the first fight begins, not earlier. Sheet: `images/feedback/push/corner/elf_trunk.jpg`.

## A bottle off the belt, a kick (Dec 25)
Both through `santa/act/act.js`, made by `santa/act/moves.py` for Santa 3. `act(M, 'belt')`: .87 s, his hand closes round the bottle at .27, right arm and upper body only, works while he walks and ends where `throw` begins. `act(M, 'kick')`: the flat right boot, on it at .42, .75 m in front of him and .7 m high; then three hops on the other foot, 2.7 s in all. Sheet: `images/feedback/push/corner/santa3_belt_kick.jpg`.

## The old man in the armchair (Dec 25, `people/doze.py`, `people/doze/*.json`; sheet `oldman_doze.jpg`)
Baked clips for the armchair of `assets/home`: `doze` (loop, one breath 4.4 s, head on his shoulder, one hand on his belly, the other limp on the armrest), `stir` (once, 3 s: he jerks, wipes something from his face, sinks back), `glare` (loop: head up a little, for the one open eye), `sit` (loop: awake, both hands on the armrests).
Playing them: `const p = await person(...), M = { mix: p.mix, act: p.A, D: {}, sit: '../../people/doze/' }, d = await sitting(M, 'doze')`, then `d.sit(dt)` every frame instead of `p.step(dt)`; `stir.go()` first, `stir.done` = back to `doze`. His root stands on the floor at the armchair's own place, same turn. Lids, bubble, snoring and what wakes him: `assets/houses/nap.js`.

## Yawn, slap, tug (Dec 25, `santa/act/tired.py`; sheet `santa3_tired_moves.jpg`)
For the clocking-in machine, played like every other move (`act(H.M, 'yawn' | 'slap' | 'tug')`, go, run). `yawn` 5.2 s, the big stretch, arms widest at 2.8 s. `slap` 1.2 s, lands at .46 s: the wrist is then .86 m to his right, 1.18 m high, .10 m in front of his middle, palm outwards, and stays there till .66 s. `tug` 2.6 s: grabs at .45 s, short tugs at .80 and 1.13 s, the big one from 1.42 s, comes free at 1.62 s. All start and end in `rest`, for Santa 3 only. The milk bottle in his hand (`assets/weapons/milk.js`) bends his right arm: put it away first.

## The old man ducks (Dec 25, `people/oldman.js`; sheet `oldman_flinch.jpg`)
A shot within 13 m (`S.loud(at, far)`) makes him duck with his hands at his face for a good half second; then he comes up and shakes his fist. At most once in 6 s. `S.loud` is a chain now: whoever wants to hear shots keeps the old one and calls it first (old man, neighbour, `assets/yard/men.js`).

## The elf comes along on the delivery round (Dec 25, `people/helper.js`; sheets `elf_helper.jpg`, `elf_along.jpg`)
In every round, `?elf=0` without him; one line in `assets/houses/deliver.js` brings him. All numbers are in `HELP`.
- He trots with his too big present at Santa's shoulder, .45 m back and .95 m to the side on an upright phone, 1.2 and 1.35 on a wide one. Two or three metres behind would be behind the camera. He keeps to the way Santa took; far behind and out of the picture he takes a short cut.
- Every 16 to 30 s of trotting he runs into a pole or a bin that is near, falls, fetches the present.
- The big dumpster (only where the weapons are, `ARM.SE`): he is in it first, head down, boots kicking, until Santa has searched it or for 6.5 s. He finds nothing; what is inside stays Santa's.
- A door: puts the present down, up the steps, rings, cowers behind Santa until the light is on.
- A monster within 8 m (`S.foes`): throws the present at it (power .16, a bottle of milk has .5), runs, hides behind a car. After 2.5 s without one within 13 m he comes back; if his present is far away he gets a new one from the sack.
- He is in no list of solids or foes: nobody bumps into him, nothing hits him. While Santa is on a roof he waits below.
- Weight: `far.mjs` makes shorter lists of triangles over the same points (`elf_far.bin` 3600, `elf_far_ink.bin` 1600), used from 2.4 m on; no outline from 11 m, nothing from 32 m. With present about 6,500.
- He shows the way (sheet `elf_there.jpg`): Santa stands 4.5 s and nothing is going on, so the elf puts the present down, goes to a free place in the PICTURE beside Santa (worked out from the camera, on the side the house is on), face to us, and throws his whole arm out at the nearest house still asleep, or at the sack while it lies in the snow; looks along it, then at Santa. Twice, then not again for 14 s; stops as soon as Santa walks. The arm never points straight away from the camera, that shows nothing. Clip `there` = `gestures.py` (`MOVES['helper']`) -> `there.py` -> `elf_there.json`; `there_r` is the same mirrored while loading.
- Testing: a loop of single DRAWN steps piles up pictures in the headless browser until the screenshot times out. Step blind (`CORNER.step(1/60, true)`), draw once.

## The cigar's smoke (Dec 25, Colin: "a little bit more billowy and thick"; sheet `smoke_puffs.jpg`: before, drawn over him, puffs, from behind, walking)
- `smoke(scene, size)` in `santa/life.js`, numbers in `SMOKE`: up to 28 round puffs, one draw, light on top, dark underneath, thicker while he stands or grumbles, a thin trail when he walks, shorter the faster he goes. The nearest is drawn first and written into the depth, so each pixel is painted once. Puffs shrink within 2.1 m of the camera and are gone at 1.1.
- It lay UNDER him once the sharpness had stepped down: `sharp.js` asked where the mesh is, and that was 0,0,0. Anything whose points are written straight into the world names a point: `mesh.userData.at`. Only shows at `?sharp=1.25` on a screen with two dots per point (`DPR=2` for shot.mjs).

## Knees (Dec 25, Colin: "His knees pop when he walks"; sheet `knees.jpg`: before above, after below)
- Not `legs.js` (that only runs with `?fix=legs`): it was baked into the clips. `plant()` in `clips.py` took the knee's side from the clip's own leg, which is nearly straight while it carries him, so the side was chance: in `trudge`, his walk, the left knee was BEHIND the leg in 57 of 169 frames and jumped up to 25 cm between two frames.
- Now a knee points where hip and foot point, the clip has a say only where the leg is well bent; a leg gets no longer than about .97 to .985 of its length (`STRAIGHT`); a heel thrown up stays clear of the hip (`FOLD`, for the elf's short legs). Made again: walk, jog, dwalk, drun, trudge of santa2 and santa3, walk and flee of the elf, walk and jog of the elf when played. Old man, neighbour, waitress were clean.
- Measured in the street with `santa/knee.js`: biggest jolt at a slow walk 123 -> 5.5 degrees a frame, .35 stick 142 -> 9.6, none backwards; feet on the ground slide as before (.02 and .07 cm a frame). The elf when played: 369 -> 41 at a walk, 684 -> 81 at a run, still the least smooth.
- After a new `elf.glb` run `far.mjs` again (helper.js, points must be the same).

## The elf in every round (Dec 25, sheet `elf_along.jpg`)
- Out of the opening (`arrive=1`) he hops off the sleigh a second after Santa (`hop`; when the cloud is gone) and takes a present out of the sack. The elf of the flight is on the page before, so there is only ever one.
- He does not climb. While Santa is on the ladder or the roof he waits below (`below`): at the tower at its foot, looking up (`gaze`); when the lump comes down inside he has his flat hand on the wall (`feel`) and the wall pushes him back through the snow, by exactly as much as `gulp.js` bends it. Anywhere else he stays where he is and looks up. Clips: `gestures.py helper` -> `there.py`.
- With the real monsters he used to stay in his hiding place for the rest of the night: now, when Santa is more than 10.5 m on and nothing is near the elf, he comes after him; and when he runs against a wall he hides right there.
- Test: a whole round played by a stand-in who walks, beats the monsters, climbs and goes down the chimney: five doors to the star without an error, most triangles 146,000, at the arrival 163,000; he himself about 5,000. He hides for about a third of the night.

## The grapple with his whole body (`act/grapple.py`, sheet `images/feedback/push/corner/grapple_moves.jpg`)
Three moves for `act.js`, for Santa and the elf (`act/three`, `act/elf`); not yet used by the game, `assets/weapons/line.js` can take them:
- `fling` (.57 s, upper body only, the hook leaves his hand at .27 s).
- `hang_pull` (goes round every 1.2 s until `stop()`): hauled by his right fist, the left hand keeps his hat on, his legs trail.
- `climb_over` (.87 s): belly over the edge, one leg, up. `P.pos` = where he will stand, the edge .55 m behind him (elf .22).
- From hanging to climbing without a jump: haul him until `P.pos` = that place, `ACTS.climb_over.under` = [.76 m out from the edge, .87 m down] away from it (elf: `.elf`); then in one frame `P.pos` = where he will stand, `hang.stop(true)`, `climb.go(true)`. Measured over that frame: his hips move 6 cm, his right hand 12 cm.
- The elf also has `belt` now (a bottle from his side; before, `?santa=elf` asked for a file that wasn't there).
Rebuild: `python3 -B act/grapple.py <glb with rest or calm, swig> <folder>`.

## The melee (`santa/fight.js`, Dec 25, docs/PLAY.md)
All numbers in tables at the top: `BLOWS`, `STRING`, `MEL`, `STOP`, `CHARGE`, `RISE`, `SLIDE`. `window.FIGHT.info()` says what he is doing. `?fight=0` without it.
- Up, short: the next blow of the string (fists: hook, left, belly bump; cane: sweep, other side, smash; bell: smash), a blow every .4 s, goes on if the last hit was less than 1.05 s ago. Up, held: he winds up and walks slowly, trembles faster the fuller it is (full after 1 s); let go = haymaker / smash. Down, held: crouch, let go = up with 7 to 27 m/s, fist first, whoever stands beside him comes along. The slide knocks over what it meets, each one once.
- Direction: the way he runs, else the way he faces; then towards whoever is there (3.5 m, .9 / 1.05 rad), lunges so that he arrives when the blow does and stops against them.
- Monsters: `foe.hit(power, at, dir, { kind, force, up, stun, big })` (`assets/hit.js`). Things: `S.shove` and the weapons' `F.blow`. The world stands nearly still for .06 s (big: .10 to .14) at most .18 s per second: `H.F.time(dt)` in street.html.
- `P.blow = { yaw, v }` (moves.js) = something takes him along; `P.slow` = so much of his walking is left. `a.whole = true` (act.js) = his legs play the blow too.
- Clips: `hook` (Right_Hook), `left` (Standing_Melee_Punch), `haymaker` (Mutant_Punch) through clips.py + act/bake.py; `belly`, `wound`, `crouch`, `rise` by hand in `act/blows.py`; all for Santa 3 and the elf. The two older Santas have none.
- **Being hit** (`HURT` in fight.js; sheet `melee_hurt`): it reads `S.bite` from the monsters (power, dir, force). Small (power 1): pushed about half a metre on his feet, .16 s without thumbs, then whatever he does next takes over. Big (power 2): thrown, lands on his feet, staggers, .34 s without thumbs. From the front small he doubles over (`hurt_gut`), big he reels back (`hurt_f`), else `hurt_b`, `hurt_l`, `hurt_r` by side; he keeps looking where he looked. Hat, shirt and milk stay in `assets/weapons/hurt.js`. From code: `H.F.hurt({ power, dir, force })`.
- **With the sack** (sheet `melee_sack`): no first swipe is lost. A quick swipe up with the sack on his back or in his hand: the sack itself is the first blow, once round him (`S.sack.hurl`, lands about .3 s after the swipe), then it lies there and the string goes on with fists or cane. Swipe down, hold, or while he is just taking it up or down: he lets go at once. On a roof or ladder it stays on his back. While he fights it is not picked up by itself (`FIGHT.busy` in deliver.js).
- **Dec 25, after Colin played** (sheet `melee_4`: arm before / after, spin, slam). The cane lies over his shoulder (`HOLD.hook` in `assets/weapons/hold.js`; `elf` there = the elf's shorter arms). Strings are four long, the third is `spin` / `spinC` (Mixamo Standing Melee Attack 360 High), hits all round. Winding up: `P.face` in moves.js = the way he looks whatever his legs do, legs from `legs_f/b/l/r`. Slam: table `SLAM`, Cyanide's numbers (hang .16 s, 24 m/s, 2.5 to 16 m of drop from weakest to strongest). The camera shakes only after a slam from more than about 8 m, a little; all other shaking of blows and bites is off (`SHAKE`, `HURT.shake`).
- **Crouch and launches** (`LOW`, `LAUNCH`, `GO` in fight.js): clips `low_f/b/l/r`, `fly`, `butt`, `spin`. `P.tip` in moves.js leans the whole body over for the belly flight. **Air string** (`AIR`): `swat`, `hammer`, cane `sweepA`, `smashA`; `hop` keeps him up, a negative `up` drives a monster down (hitfeel.js).
- **The hat** (sheet `hat_throw`): `hatthrow.js` = whirl, flight, catch, table `HAT`; `hatoff.js` = the hat as a thing of its own and the bald head under it, cut from his own body while the game loads (`act/hatcut.py` writes which triangles into `act/<body>/hat.json`; run it again when a body file changes, else the hat stays on and the hold is the haymaker). Model files untouched. Release clip `flick` (Frisbee_Throw), the whirling arm is reached by `limbs.js`. `H.hand` says his hand is taken: bottle and weapon stay away.
- **Under the sack** (sheets `sack_chute`, `low_launches`): `CHUTE` in fight.js = sinking and steering, `CHUTE` in `assets/sack/index.js` = the hands and the cloth, state `chute` (`S.sack.chute(true / false)`, `up`, `can`). The cloth has a second cut with an open mouth (`AIRY`, `C.gape` in cloth.js), pressed upwards by the air. Clip `hang` (Hanging_Idle). Down held in the air counts for nothing once he is on the ground (`kept`).
- **Slam** (sheet `slam_mutant`): clips `slam` (fists) and `slamC` (cane, bell) from Mixamo's Mutant_Jump_Attack, jump taken off, crouch kept: `clips.py ... mja=Mutant_Jump_Attack`, then `act/slam.py`. Arms up while he falls (`SLAM.up`, `sway`), the last .12 s before the ground are the blow, reckoned every frame from his height, so it fits from 1 m as from 16. `SLAM.free` s later a swipe, a jump or the left stick cuts it short. `P.y = P.pos.y` at the blow: otherwise the smoothing holds him 30 cm up during the pause. `FIGHT.both` = both hands needed, no bottle or bomb in them (`assets/weapons/milk.js`).
- **Turning in the air** (moves.js `AIR`, `FLIP`): Cyanide's AIRFACE, AFLIP, AIRSW. `P.lock` = he can't turn now.
- **The flip is measured out by the fall** (moves.js `turnOver`, `down()` = seconds until his boots touch): whole turns at one speed, `FLIP.last` still to go at the touch. Too low for a whole turn: he rolls on over the ground.
- **Landings** (`landing.js`, clips `land`, `heavy`, `stride` from `act/land.py`; sheet `landings`): by falling speed (`soft`, `high`) and running speed (`run`), begun .12 s before the ground, any move cuts them short, a run loses no speed. Faster than 23 m/s and running = the roll (`FROLL.high`; before, every double jump rolled). At the touch `P.y` = the ground at once.
- **What is drawn while he fights** (assets/fx/strike.js, sheet `strokes`): his blows draw their stroke from `DRAWN.lead` before the contact to `DRAWN.rest` after it (fight.js `stroke`), spins a ring, slam and butt slam `FX.slam`; jumps, flicks in the air, rolls, slides and landings in `strokes.js`, which only watches him. The star at a hit comes from whoever is hit (`S.pow`): never call `FX.hit` for a monster here, or it is there twice.
- **One pause** at the contact: `FIGHT.stop`, `STOP` in fight.js (.06 s a link, .10 to .14 s a big one), at 5 % speed for him, the monsters and the strokes; the star goes on.
- **Sprint** (`sprint.js`, clip `sprint` from `act/sprint.py`, sheet `sprint`): numbers in `SPRINT`; the clip knows its metres a cycle (`len`), so its pace follows from his speed and a boot on the ground goes back at that speed. Off as soon as `ARM.raised` > .5. The lens `CAM.sprint`, the longer slide `SLIDE.sprint`, the blow with a run-up `RUSH` in fight.js.
