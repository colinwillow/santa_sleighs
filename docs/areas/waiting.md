# While something loads

Every start of `street.html` but the title shows one of three stills out of the game, never the same twice in a row: `pieces/corner/title/wait.js`, called by `load.js`. No bar, no words. In each one small thing moves (CSS only, so it goes on while the phone is busy): the dying E of the diner, the smoke of Santa's cigar, snow on the snowman. `?title=1` and `?opening=1` keep the flat neon sign that turns into the real one.

- `?wait=sleigh` (or `diner`, `snowman`) shows that one.
- The files: `images/load/<name>_w.webp` (landscape, 2:1) and `_t.webp` (upright, 1:2), 80 to 140 KB, only the one that is needed is fetched. `_on.webp` is the piece with the lit tube, laid over it.
- **Shot in the game:** `node tools/load_pics.mjs [names]` with the scenes in `tools/load_scenes.mjs`. When Santa, the elf, the sleigh, the diner or the street changes visibly: run it again. For the diner it prints where the tube is: into `PICS` in `wait.js`. The end of the cigar (`tip`) is measured by hand.
- Another one: a scene, a row in `PICS`, done. `keep` is the point that stays in sight on a screen of another shape.

Picture: `images/feedback/push/corner/loading.webp`.
