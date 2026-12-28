# The trailer's film tool (`tools/trailer/`)
Idea, shot list and rules: `docs/TRAILER.md`.

- **`node tools/trailer/film.mjs <shot>`** films one shot out of the running game: 1920x1080, 30 pictures a second, each exactly 1/30 s of the game further, no buttons, the game's own sound worked out in the same step (not a log mixed afterwards: the game's sound engine itself, with distance and side). About 1 to 3 s a picture on this computer, so 2 s of film take one to two minutes. All options and everything a shot can use: top of the file.
- **A shot** is a small file in `tools/trailer/shots/`: address, how the scene is got to where it begins (`warm`), what his thumbs do (`each`), where the lens is (`cam`). The same try is the same film every time; `try=2` rolls the dice anew.
- **First quick, then for real:** `still=0.1,0.8,1.5 size=960x540 out=<folder>` = single pictures in half a minute. Only then the whole shot.
- **Off while filming:** the dots before the lens and the cut walls (`clear.js`), the town's far versions near the lens. The game itself is not changed.
- **The cut:** `python3 tools/trailer/cut.py list.json out.mp4 <folder of the takes>`; music and its beats: `tools/trailer/beats.py`. `mu_brawl`: 118.48 beats a minute, the big entries at 56.35 and 100.95 s.
- **Handing over:** the recipe (the shot file) goes to main, the film does not. Whoever cuts films it again from the recipe.
- Finished takes stay out of the repository (`tools/trailer/out/` is ignored).
- **Santa's shots** (`santa_*.mjs`, what they share: `tools/trailer/santa.js`): line 1 of each says calm or insane, which way it goes and the best part. `&santa=1` in the address brings his throwing hand (milk, eggnog, Christmas ball), which `shot=1` leaves out; `&afar=0` when a monster blinks in and out before the film's lens. Mouths go by the film's own time (`SAYS.clock` in film.mjs).
