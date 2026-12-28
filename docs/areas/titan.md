# The titan fight (`street.html?titan=1`)

A rough playable test, a page of its own, nothing of the town is loaded. Colin: "flying in the fricking sleigh and shooting a giant toy titan, where you gotta multitask". The drawing: `images/feedback/push/regions/2_titan.jpg`. Two places in the sleigh: `docs/TWO.md`.

## Files (`assets/titan/`)
- `numbers.js` every number: sleigh, camera, giant.
- `model.js` the giant (ten-metre units, 60 or so parts that move and can come off one by one) and the bathtub turret.
- `giant.js` how it walks (one planted foot after the other, both legs and arms worked out from where foot and fist should be), looks, winds up, strikes. It knows only a point it is after. `g.pose` = hook for a sagging arm or a knee on the ground.
- `flight.js` the sleigh and the camera. It never stops; the thumb says where. The camera keeps the giant in the picture by itself, also upright.
- `crew.js` the two places, wheel and turret, and what each is told to do. Nothing asks who sits there.
- `land.js` the town: 114 houses, trees, three water towers, two steeples. Houses go flat under his foot.
- `show.js` snow, planks, wind, bangs. `page.js` puts it together.

## Not the nutcracker
The first idea was `assets/monsters/nutcracker.js` at 40 m. Its legs are one piece without a knee and stand 1.4 m apart at that size: no kneeling, no flying through. So the giant is a model of its own, with the nutcracker's face and colours.

## Step 1: the giant
He walks towards the sleigh, turns with every step, up slowly and down like something dropped. A blow is seen coming for 1.55 s (the fist goes far back, the gear on that shoulder swells, the eyes open, the key stops), then it takes .46 s. Below 11 m in front of him he strikes the ground instead. Where he strikes is fixed .2 s before the blow. Counted with a pilot that circles at 25 m and never dodges: about one blow in five hits, the others push the sleigh with their wind.

Controls: left stick flies; right thumb down = boost, resting still too; flick of the left stick to the side = roll out of the way. Gamepad: left stick, LT, L3. Keys: WASD, V or Shift, Q.

## Step 2: two places (`docs/TWO.md`)
- One button on the left edge (his face on it; d-pad left, E) swaps wheel and turret. Santa and Murray climb past each other, .55 s nobody steers.
- **At the wheel:** right thumb up = the small guns, forward only, with aim help. Murray works the turret: short bursts at the nearest shining thing he can see within 78 m, about a third as strong as a person.
- **In the bathtub:** left or right stick turns it, left stick up and down, right thumb up = twin barrels, down = a rocket, held = the next (four in the rack, one comes back every 1.25 s). Murray flies: circles at 20 to 29 m, changes his mind, sees every blow and dodges late, yells.
- **What shines is what counts:** a shining wheel takes 96, a rocket 13 to 16, a barrel shot 1.25, the small gun 1, Murray .5. Everything else is tin: it rings, loosens and comes off piece by piece (46 each; a rocket nearly takes one).
- Far away (over 30 m) he tears out a house and throws it. It can be dodged or shot to pieces (9).
- Broken wheel: the arm sags or he goes down on one knee for 7.5 s: that is the way up (step 3).
- `shots.js` what flies, `turret.js` guns and aim help, `seats.js` the two bodies, `fight.js` the whole state, `toss.js` the houses.

## Step 3: up the arm, and the three rounds of step 5 (`foot.js`, `fight.js`)
- Second button on the left edge (a jumping man; LB, F). It lights up and beats while an arm is a bridge. He jumps from up to 62 m, lands on the arm (9 s from then on, it trembles before it goes), runs up; right thumb up near the key = he leaps at it with the cane.
- Then he is flung off, Murray comes under him and he drops into his seat. Anybody who falls: Murray tries to catch him; tap in the air = the sack as a parachute; in the snow he whistles after a second and the sleigh comes. The same button outside = whistle at once.
- What one can stand on are plain unseen shapes in the giant's parts, seen by one ray (`walk` in foot.js), so feet go with every movement of his. Santa's moves are those of the street (`moves.js`), 1.4 times as fast.
- Rounds: left shoulder, right knee, the key on his back (one has to get behind him). After each blow on the key he loses big pieces and is .22 faster. Not up there in time: the wheel shines again with half its strength. Third time: 3.6 s wound too tight, then he flies apart over the town; 15 s later the next one falls out of the sky.

## Step 4: the towers (`towers.js`)
- The same jump button finds a water tower's deck (within 46 m) when no arm is down. Up there: rockets at once (8 in the rack instead of 4), and whoever stands still drinks milk: 16 s every shot 1.7 times as strong, thicker strokes. Again after 40 s.
- After 3.2 s he notices, comes twice as fast and knocks it over with his fist or throws a house at it; walking into it does it too. It tips slowly first (about 3 s), the deck becomes a slope, at the end one is thrown off and Murray catches him. They stand again for the next giant.

## Bigger, and fun at the wheel (`tricks.js`, numbers `TRICK`)
- Bigger: houses and trees a fifth smaller, longer and slower steps that come down hard, roofs hop and lose their snow within 46 m of a foot, cloud rags round his crown, near him the eye sinks and looks up along him.
- Close past a shining wheel (9.5 m): tears tin off and hurts it (15, at speed 24). Between his feet: a push, he bends down and looks for the sleigh there for 2.6 s and does not hit. The roll (flick of the left stick) at the last moment: fist or house goes past, he loses his balance.
- Turret, upright: the eye is higher and to the side so that the sleigh does not hide him.

## The ending (`finale.js`, numbers `END`)
- About 0.9 s after the third key the eye goes close and low in front of him (it looks for a place with no house in the way). 3.7 s winding up (trunk and arms turn, ratchet faster and faster, steam from the ears), 0.5 s of silence, the blast: all his parts, the lost ones too, past the lens and onto the roofs, windows light up in a ring, the sleigh is blown past. 2.5 s later: the church, his crown falls on the spire. A thumb put down during it and held 1 s skips.
- On a tower Santa stands to the side of the tank, towards the giant; the eye is beside the tank, never behind it.
- **Roger's scream** (the elf; in the code still murray; `scream.js`): four recorded screams, 1 and 2 as a rule, 3 and 4 when he is scared to death. `snd.go('yell')` picks one, everything else steps back to a third meanwhile (`VOICE`), his jaw follows the loudness (`LOUD`, 20 numbers a second).
- **Paint** (Dec 28, Colin: "a lot of untextured stuff"; yardstick `docs/YARDSTICK.md`): one sheet for town and giant, `paint.webp`, ten squares: boards, shingles under snow, brick, planks, red staves, chased gold, cream, iron, windows and doors, carved locks. Made by `tools/titan_paint.py`, used by `paint.js` (`t: 'tboards'` and so on). What looks down on the giant has its shadow painted on (`LOOKUP`). Everything together 147 MB of textures (limit 150; less on phones that take 16 bits): anything new has to replace something.
- **Houses** (`houses.js`, numbers `HOUSE`): within 62 m of the lens the full one, further away a simple one with the same paint.
- **A house under his foot** (`crush` in paint.js, `sole` in land.js): it is pressed exactly as low as the sole is, ridge first, walls bulge and fold outwards, boards and windows burst out sideways, only low snow dust. It stays there flat. For such a step he lifts the foot over the roof, takes a third longer (`BIG.crush`) and steps beside the chimney.
- **Sounds of the step** (Dec 28, Colin hates the laser that was in it): `ti_lift` (his leg creaks while the foot is up), `ti_step` (blow, planks and snow falling after it, 1.6 s, a step takes 2.2), `ti_panes` (windows rattle, only if a house within 34 m still stands). From recordings, `tools/sfx_titan.py`. Checked by origin: also out of the fight are `goal_boom` (Kenney's sci-fi set) and `k_boom` (Korajin, no source named).

## Explosions (Dec 28, Colin on animatic3: the ring and star explosions "look so 2-D ... horrendous")
- No drawn stars, rings or discs any more. Everything that bursts is `assets/fx/boom.js`, made of the same balls and sparks as the house that blows up: `Z.F.at(point, metres)` a real explosion, `Z.F.small(point, metres)` a shot that hits, `Z.F.trail(...)` smoke behind something that flies, `Z.roofs(x, z, r)` snow swept off the roofs one house after the other.
- Rocket: fire 5.4 m (`ROCKET.big`). A gear breaks: 1.7 times that. The end: eight fires one after another (`END.fires`), eleven large pieces of him with smoke trails, black smoke over the place.
- The glowing gears are red-hot worn iron instead of one flat yellow.
- Lumps and house pieces no longer shrink away: they lie, then sink into the snow. The air still shivers (`ripple.js`), without its drawn line, in the whole game.
- To look at it: `tools/trailer/shots/titan_rocket.mjs`, `titan_burst.mjs`. At most about 620 balls, two triangles each.
- Triangles: the whole fight stood at 200,000 to 238,000, long before the first rocket; the fire is about 1,000 of them. `scene.onBeforeRender` in `land.js` now leaves out the firs and the near houses the lens does not see (the pictures are the same to the pixel). Rocket shot at most 148,000 upright / 170,000 sideways, the end 159,000 / 176,000, up to 73 draws.
