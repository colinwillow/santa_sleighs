# The trailer's film tool (`tools/trailer/`)
Idea, shot list and rules: `docs/TRAILER.md`.

- **`node tools/trailer/film.mjs <shot>`** films one shot out of the running game: 1920x1080, 30 pictures a second, each exactly 1/30 s of the game further, no buttons, the game's own sound worked out in the same step (not a log mixed afterwards: the game's sound engine itself, with distance and side). About 1 to 3 s a picture on this computer, so 2 s of film take one to two minutes. All options and everything a shot can use: top of the file.
- **A shot** is a small file in `tools/trailer/shots/`: address, how the scene is got to where it begins (`warm`), what his thumbs do (`each`), where the lens is (`cam`). `try=2` rolls the dice anew. Alone, or with a car on its taped drive, the same try comes out the same; **with the army it does not** (single pictures, a small film and the full film of one try differed): look at the full take before it goes into the cut, and keep a good one.
- **First quick, then for real:** `still=0.1,0.8,1.5 size=960x540 out=<folder>` = single pictures in half a minute. Only then the whole shot.
- **Off while filming:** the dots before the lens and the cut walls (`clear.js`), the town's far versions near the lens. The game itself is not changed.
- **The cut:** `python3 tools/trailer/cut.py list.json out.mp4 <folder of the takes>`; music and its beats: `tools/trailer/beats.py`. `mu_brawl`: 118.48 beats a minute, the big entries at 56.35 and 100.95 s.
- **Handing over:** the recipe (the shot file) goes to main, the film does not. Whoever cuts films it again from the recipe.
- Finished takes stay out of the repository (`tools/trailer/out/` is ignored).

- **The first thirteen takes** (Dec 28), four moments each: `images/feedback/push/trailer/takes_1.jpg`, `takes_2.jpg`. Every full take was also searched for jumps between two pictures (the picture's change against its neighbours); looked at as single pictures, not running.
- **Santa's shots** (`santa_*.mjs`, what they share: `tools/trailer/santa.js`): line 1 of each says calm or insane, which way it goes and the best part. `&santa=1` in the address brings his throwing hand (milk, eggnog, Christmas ball), which `shot=1` leaves out; `&afar=0` when a monster blinks in and out before the film's lens. Mouths go by the film's own time (`SAYS.clock` in film.mjs).
- **The first rough cut** (Dec 28, 55 s): `images/feedback/push/trailer/rough1.mp4` (1280x720, for looking), three moments of every shot: `rough1.jpg`. List: `tools/trailer/cuts/rough1.py`, the insane parts counted in beats, so shots can be swapped. All takes: `takes_1.jpg` to `takes_4.jpg`. The cut tool now stops with WRONG when a take is shorter than its shot.
- **The second trailer** (script: `docs/TRAILER2.md`): `python3 tools/trailer/cuts/animatic.py <takes>` writes `animatic.json` (gray cards with a word for what is missing; to replace one, write the take's name in its line), then `cut.py` as always. Counted in beats of `mu_dream`: first .058 s, .4285 s each. `hit=(second in the take, beat)` shifts the TAKE until its hit lies on the beat; the cut never moves. Where the hits of a take are: `tools/trailer/hits.py`.
- **Measure the finished film, don't trust the list:** `python3 tools/trailer/onbeat.py film.mp4 list.json [the same cut without music]` looks in the file where the picture jumps, where the song lies and where the hits sound.
- **The titan's shots** (Dec 28, all with try 1; `images/feedback/push/trailer/titan_shots.mp4` = all in a row, `titan_shots.jpg`). Seconds in the take, for `hit=(second, beat)`:
  - `titan_shadow` 3.4 s: steps heard at .42 and 2.62, snow comes off the eaves with each; his crown's shadow is on the roof from about .8 to 2.6.
  - `titan_foot` 5.4 s: the sole meets the ridge at about 1.25, the house gives way, the foot is down at 1.63; from 2.0 the flat house beside its chimney, from 4.2 the foot goes up again and it lies there.
  - `titan_murray` 5.2 s: his fourth scream ("PULL UP!") from .11 to 4.86, 8 dB over the guns, his jaw goes with it. Do not mute it, and keep the music low under it.
  - `titan_arm` 3.4 s: the run 0 to .9 (the giant's face), the jump .9, the cane hits the key at 1.5; the star fills the picture until 2.1.
  - `titan_house` 2.4 s: the house is over the crown from 1.2 to 1.7, thrown at 1.71, fills the picture at 2.3.
  - `titan_spire` 2.7 s: the crown lands at .60; still from 1.9 on ("Kids"). When filming the ending let F13 go (first line of `each`): a key held for a second skips it.
  - `coupe_open` 2.0 s: slow motion for the first 1.1 s, the engine points down at about .7, the wheels are flat at .9; it rises off the road from there on.
- **Snowboard, second drift, workshop** (Dec 28): `slope_jump` (3 s, best at 0.50, landing 2.3), `drift_town` (2.4 s, best at 1.20), `drift_wheel` (2.9 s, best 1.6 to 2.0), `workshop` (5 s, calm, he drinks at 1.9). Sheet, one row each: `images/feedback/push/trailer/takes_6.jpg`. A shot's `cam` may return `far` (5200 = the lights of the town far below are seen). `?slope=1&sack=fly` = the full sack flies behind him (`BODY.fly`), only for film. `drift_town` ices the pass of the back country over and borrows the drift road's wall of snow: the game itself has no drift out there.

**Gloria's number (Dec 28):** `gloria_shimmy` (3 s, beats at .67, 1.53, 2.43) and `gloria_chair` (6.5 s, the chair gives way at 1.63, on a beat; list from 4.3). Set up by `tools/trailer/gloria.js`: `number(F, beat)` starts at any beat of it.
- **Titan** (Dec 28): `titan_foot_2` (2.2 s, foot down at .888), `titan_murray_2` (2 s, shot at .793), `titan_tub` (2.2 s, shots at .349 and 1.487), `titan_arm_2` (5 s: jump at .92, running up from 1.6, at the key 2.4, the blow 3.62), `titan_burst` (6.4 s, the game's own ending and camera: burst .903, crown on the spire 4.505). The giant throws houses at whoever is further than 30 m off: `F.g.wait = 9` in `F.tick` keeps him walking.
- **The end in one take** (Dec 28): `house_boom_beat` = house_boom with every stage on the seconds of the guide; the lens backs off and gets longer while he walks, so he stays the same size and the house grows behind him. `house_night` = house_light at night.
- **The cut on guide_2** (Dec 28): `images/feedback/push/trailer/animatic2.mp4`, 82.6 s, no card left, first and last picture of every shot in `animatic2.jpg`. Same script (`cuts/animatic.py`), now on `guide_2.json`: `karen('04')` shifts her take until her mouth runs with her voice; every voice is its own file in `SAID`, the song is ducked by itself (`song()`). Measured in the finished file: all 45 cuts within 16 ms of the beat.


## CUT 3 (Dec 28): `images/feedback/push/trailer/animatic3.mp4` (82.6 s, 720p; sheet animatic3.jpg), list `tools/trailer/cuts/animatic.py`
- "There's no start or stop in the cut": movement measured at both ends of all 47 shots. A recipe can carry `move: [right, up, forward]` (metres a second, an even drift that has already begun) and `early: .4` (Karen's gestures begin that much sooner). The `on_*` recipes are takes of others with these two.
- Still on purpose: santa_tired, santa_annoyed, santa_plug, santa_yep. Nearly still, a very slow drift: on_stand, on_sign.
- To be exchanged: slope_jump, as soon as the painted snow is on main.
- Next cut also takes roger_close (21.5 s) and tired_dog (10.3 s). roger_up not used: a strap of his vacuum runs across his open mouth (stills in roger_1.jpg, rows 3 and 4). FAULT IN THE GAME TOO, to be repaired later.

## FIGHTS IN THE PARKING LOT (Dec 28, wanted by Colin: "a great place to record some combat was the parking lot")

- In the cut (producer, Dec 28): crowd, sweep, gloves, jump, bomb. The pistols stay out (too full, his face is lost), the snowman is a spare.
- `lot.js` keeps flying pieces from between the lens and his head (`F.free` = metres round it), in film only.
Sheet: `images/feedback/push/trailer/lot_1.jpg`. Shared: `tools/trailer/lot.js` (the real waves' enemies; only when and where each one comes is decided there). One recipe each in `tools/trailer/shots/`:
`lot_crowd` they all come | `lot_sweep` gatling across a row | `lot_jump` shotgun, spider present | `lot_bomb` one ball, five gone (bang at 1.97) | `lot_gloves` one on every beat while he runs | `lot_pistols` to both sides | `lot_snowman` loses its snow and still comes.
- The new bursts (25115f2e) are in: they can be filmed for good.
- **Every take before Dec 28, 08:15 shows bursts and markers twice as long as the game does** (the page moved them on only in a step that is drawn, the film draws every second one). Put right in `street.html` (`owes` by WEAPONS, `FXS.step` by YARD). Fight takes from before have to be filmed again.

## THE SOUND (Colin, Dec 28, on cut 4): "the audio doesn't cut right on the visual cut"
His words: "What makes cuts feel like cuts instead of seamless is when the audio cuts with them instead of blending ... a woman is talking, the picture cuts, the talking continues a bit into the next clip, then you fade it out." And: "pick an audio clip for some section and play it all the way through. If he's saying something he needs to finish what he's saying."

**The rules, for every cut:**
1. The sound is a track of its own (`tools/trailer/sound.py`), never the clips' sound glued together. One bed (wind, far town) runs under the whole film.
2. Every clip's sound runs on after its picture (tail: .5 s; shots 1.1, explosions 2.4, motors 1.2) and begins before it (lead: .2 s, up to .6).
3. One leading sound for a section, from its first to its last sound; the pictures are cut over it. **Whoever starts a sentence finishes it.** If the face comes back, its mouth is at that place of the same take (`says=(where the voice begins in the take, where it begins in the film)`).
4. Voices are files of their own, always whole, never faded or cut. Everything else goes down 6 dB under them, slowly.
5. One song, no gaps. Hard silence only where it is the joke: the plug is out.
6. It builds: calm at the start, the loudest thing is Karen's house. `build` = how loud what happens may be along the film; every clip is brought to that by itself, `db` = more or less than that for one clip.

**How:** `film.mjs <shot> out=<takes>/../ears sound=2.5` = only the sound of a take, quick (about 20 s), 2.5 s longer, without the street's own wind and hum, without Roger's voice (it is laid by hand). In the list: `lead`, `tail`, `kind`, `db`, `mute`, `whole`; around it `bed`, `build`, `ride` (the song's level), `dips`, `stop`, `events` (single sounds laid by hand: the plug, the sign). `cut.py` does the mix, then measures: falls of more than 9 dB within .1 s of a cut, and the loudness every two seconds.
Before a cut goes out: write down what is heard in the finished sound (speech to text) and look whether every sentence is whole.

**The end, two shots** (Dec 28): `sign_far` (words come on at .6, 1.03, 1.46, 1.89) and `sign_close` (the F pops at 2.0, the board hits at 2.87). Shared: `tools/trailer/signs.js`; `street.html?title=1&loose=1` makes the lowest board a thing of its own.

**The upright film** (Dec 28): `film.mjs <shot> tall=1` takes the shot's `tall: { k, fov, aim, ... }`, or its method `up(t, F)`, a camera of its own taken exactly as it says. Its own folder of takes; `chase_up` stands in it as `chase_side.mp4`. Cut with the same list, then put the WIDE film's sound on it: two sound runs are never the same. Upper 12 % and lower 18 % free of what matters. After new takes of loud shots record their sound again too (`sound=2.5`): every run falls apart differently.
