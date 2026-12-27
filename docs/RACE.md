# Snow drifting and the race against the neighbor (idea, not built)

Colin, Dec 27, in his words: "a fun like snow drifting section where you're like actually going pretty fast and taking corners … Maybe it's in the jet car maybe it's in like some other little derby car … We built this in cyanide pretty well … some winding roads like maybe you gotta get somewhere in a hurry or you're racing somebody for something maybe you're racing your neighbor that you hate maybe you constantly keep running into him … you guys are just always competing."

## The controls (Colin, Dec 27, decided; as in Cyanide)

"Drifting snowy drag racing thing through the hill mountain side winding roads … maybe there's some jumps maybe there's some stuff to avoid, it's kinda like snowboarding but it's not automatic, you're actually just driving and drifting. In the other game we had flicking up on the right stick as boost and pressing and holding down on the right stick is drift for cars and forward is gas on the left stick, down on the left stick is brake and you steer with the left stick and then you can still turn the camera with the left and right on the right stick."

| Left stick | Right stick |
|---|---|
| up = gas, down = brake, left and right = steer | flick up = boost, hold down = drift, left and right = turn the camera |

This replaces the one-thumb drift that stood here. Step 1 (the small test) is ordered.

The rest below is the producer's proposal, not decided.

- **Who:** Glenn (docs/STORY.md, the one who is too much into Christmas). He turns up again and again and it is always a contest: parking space, last tree on the lot, light contest, sled hill, the race. He takes it for friendly fun, Nick doesn't. He is polite the whole time, that's the annoying part. His car: spotless, wreath on the grille, bells.
- **What for:** something stupid each time (the last tree, the good parking space). Winning gets a car part for the workshop, never a cup.
- **Where:** the winding hill road outside of town, at night, snow banks as soft walls (they slow you, never stop you), hairpins wide enough to hold a drift, a shortcut over the frozen creek, one jump. The town itself stays on its grid.
- **The feel (from Cyanide, docs/RACING.md, NEW_TRACKS.md, src/12z_drive.js):** no corner needs the brake; hairpins are drifts, not corners; no camera shake. Lesson from there: the rubber band was too strong, driving well hardly mattered.
- **The drift pays:** the longer it is held the more the jets glow; let go = a kick forward. The longer the drift, the stronger.
- **Effects:** walls of snow from the outer wheels in the new drawn look, tracks that stay, the hat flutters out of the window and follows, the bag slides over the back seat, cigar sparks.
- **Order:** 1. one hairpin and one long bend as a grey test (`assets/road` has car, camera and snow edge already), only the drift. 2. The hill road. 3. Glenn, once his model is there; until then any car.
