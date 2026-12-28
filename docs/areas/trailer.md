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
