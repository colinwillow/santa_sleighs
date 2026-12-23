# WIND-UP ENEMIES (pieces/enemies_toys/)

Clockwork toys the Naughty side stole and re-armed. Bar: the soldier and the spider in `images/style/gear.webp`; our own line-up: `images/reference/enemies_toys/lineup.webp`. Mint eyes = Naughty.

## The enemies
| id | size | plan (what he will do) | the tell | weak spot | health feel | cost HIGH / LOW (triangles, shadow pass counted) | state |
|---|---|---|---|---|---|---|---|
| toy-driller | 2.4 m | marches in; LUNGE in a straight line he can't steer, or FLOOR DRILL sends a crack forward; every so often RUNS DOWN until a comrade winds him | drill pulled back and whining .85 s, eyes flare, key races | the spring barrel + key on his back (x3); run down = x2 from anywhere | 10 body hits; sheds epaulette, shako, front plate (gears show), arm, then bursts | 10.7k, 4 draws / 4.9k, 2 draws | done |
| toy-jack | 2.3 m open, 1.3 m shut | hops near on one spring; BITES 3 m in a straight line or WHIPS a low circle (jump it); then hangs dizzy over his box for two seconds; SHUT when shot from afar | shut and cranking 1.15 s, faster and faster, the lid jumps with every click | the head, x2, while it is out | shut = half damage, it rings; 10 hits; walls and lid come off one by one; the head flies highest and lands last | 11.4k, 4 draws / 5.3k, 3 draws | done |
| toy-mice | parade 2.4 x 4.5 m, mouse .6 m, drummer 1.7 m | twenty roll in step to the drum; they pour out in a stream and bite from all sides, then fall back in | DRUM ROLL 1 s, every jaw claps | the DRUM MOUSE (5 hits): without him they drive in circles into each other | each mouse 1 hit | 26.6k for all 21, 3 draws / 16.2k, 2 draws | done |
| toy-horse | 3 m long, 2.3 m tall | rocks itself wound, then CHARGES 11 m in a line it cannot leave, digs in and sits there spent; turns like a cupboard; close by it rears and STOMPS a snow ring | rocks higher and higher for 2.5 s, stove brightens, steam at each turn | key on the rump (x3); the patched left runner: gone after 4 hits, then it lies crooked and charges in circles | 14 hits; ram plate, gear, jaw, tail go first; burst: the stove smokes on in the snow | 9.3k, 3 to 4 draws / 4.1k, 3 draws | done |
| toy-train | 5 m of train, ring 4.6 m across | steams round you laying its own track, closes the ring, races round and lobs five burning coals into the middle | the claw closes the last gap; eyes flare, sparks, then .7 s before the first coal | ITS OWN TRACK: any laid rail shot out derails the whole train for 3.4 s (x3 damage while it lies there) | 24 hits, a derailment costs 6; funnel, tail flap, jaw go first; bursts with all the track it had swallowed | 14.3k, 4 draws / 7k, 3 draws | done |

## How groups mix
- The train is the arena, not the attacker: mice or a Jack inside the ring with you. Its coals burn 2 s; jump the track to get out (rails .15 m high).
- One horse per fight is enough: it draws the lines, the others fill the space between. A charge that meets other toys should knock them over (the game's part: `stop()` when it meets a wall).
- The mice clear you out of cover, the big ones hit what comes out. Mice never wait for a driller: they cover the time he is run down.
- A Jack in front of drillers: he pins you with the low whip while a driller lines up. He is open only after his own attack.
- Drillers in pairs: while one is run down the other walks over to wind him. Shoot the winder, or the key, before the third click.

## The shared library: `_lib/toy.js`
- `Blueprint`: bones + shapes in, one painted, rigid-skinned geometry out. A toy is 3 draws (body, ink, lights) however many parts move; the shadow is one more. `coil()` = a spring whose wire keeps its thickness while it stretches and bends.
- `Toy`: the bones, `detach(part)`, `shatter()`, `mend()`: parts tumble on their box corners and fall asleep. `Feet`: planted feet + leg bending; read speed from the path, so nothing slides. `Lag` / `Pose`: weight. `Bits`: sparks, chips, snow (one draw).
- `_lib/toys.webp`: one painted sheet, 16 materials, 1024 px, shared by all of them.

## What a port needs (nothing in src/ was changed)
- `src/04_enemies.js` keeps enemies in `golems`: `addGolem`, `hurtGolem(G, dmg, push, at)`, `removeGolem`; `04d_snowman.js` shows how a model is hung on such an enemy (`G.snow`) and how its state drives the pose. A toy would hang on the same way: `G.toy = await make(ctx)`.
- Keep the toy's `root` at the world's origin and call `drive(x, z, yaw)` every frame, then `tick(dt)`; feet plant in world space. `toy.ground = (x, z) => height` for slopes. `play(state)` for the brain's decisions, `hit(point, dir, power)` answers with the part's name, `state` says when a move is over (back to IDLE). `toy.toy.off` holds the loose parts.
- The train steers itself: `ring(x, z)` = whom to circle; `at` = where the engine is; `cut(i)` = rail i is gone. The horse drives its own charge from its last `drive()`; `stop()` when it meets a wall.
- A comrade winds: walk him behind, `b.crank(() => where(a.toy, 'key', [.17, 0, .3]))`, `a.play('WIND UP')`.
- Sounds already in the game are named per piece once ported (`audio/CREDITS.txt`); none added here.

## Choices, dropped things
- Eyes sour mint instead of the amber in the picture (side rule).
