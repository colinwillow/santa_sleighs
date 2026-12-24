# SANTA IN THE CORNER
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

## Next: the new Santa and the mailman (prepared Dec 24, nothing built yet, waits for `santa2_rig.glb` and `mailman_rig.glb`)

**The bodies** (from the producer, not measured yet): Santa is stocky again, 1.75 m with hat, wide, short legs, big boots, flat front with a wide belt, strong bare arms. So the arm distance in `clips.py` (`wide()`) stays, measured anew. The mailman is a normal lanky man.

**Written for the old body only** (to be read from the bones or measured again):
- `make.mjs`: throws away 26 % of the triangles (the new one has only about 5,800: keep them all); the names of the hat bones. `bake.py`: height 1.75, and `eyes.py` paints the old face's eyes (off for him).
- `body.js`: `WHO` (hat, ink .016, beard range), beard only where z > .1, shadow box 1.7 round .8 m. `hat.js`: head ball .25 at .12 above the bone; beard tip and spring.
- `moves.js`: `SIZE` (.32 wide, 1.7 high), flip pivot .8, foot-down heights .12 / .17, start times inside roll, slide, land, fallroll. `drunk.js`: `GO` (ground speed of the clips, which foot is where). `legs.js`: `GAIT` lengths. `tracks.js`: print size.
- `camera.js`: looks at 1.18, head at 1.4, body from .45 to 1.55. `sit/`: clips baked for the old one, also used by the sleigh.

**Santa's clips from the originals** (names as in `tools/rig_santa.sh`): calm Action_Idle_To_Standing_Idle (held first frame, breath from Warrior_Idle), legs_f Standard_Run, legs_b Running_Backward, legs_l / r Left_Strafe / Right_Strafe, jump Rifle_Jump, float Floating, land Fall_A_Land_To_Standing_Idle_01, roll Running_Dive_Roll, drunk ones as before. **walk, jog, slide, fallroll, tuck, flip_open came from Cyanide's own figure, not from the library**: nearest there are Running_Slide and Falling_To_Roll_1 (longer: 1.83 s instead of 1.58); walk, jog, tuck and flip_open have to be picked by eye.

**Mailman** (chosen from stick-figure strips, not yet seen on him): stands Sad_Idle, now and then Sad_Idle_2 (shifts his weight); walks Sad_Walk (head hanging, about .95 m/s on the Mixamo figure; Old_Man_Walk holds its arms up like a frail old man, no); looks around Nervously_Look_Around; startled Surprised; sits Sitting_Rubbing_Arm, on the kerb Sitting_Dazed; hands something over Shaking_Hands_1 held at the reach (the library has no real handing-over clip).

**Milk** (`?milk=1`): the library has no standing swig; only Sitting_Drinking brings the right hand to the mouth, so its upper body on his standing legs.
