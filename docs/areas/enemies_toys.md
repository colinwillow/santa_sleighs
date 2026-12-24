# WIND-UP ENEMIES (pieces/enemies_toys/)

**Closed Dec 24. ENEMIES BIG has all enemies now: start at HANDOVER, at the end.**

Clockwork toys the Naughty side stole and re-armed. Bar: the soldier and the spider in `images/style/gear.webp`; our own line-up: `images/reference/enemies_toys/lineup.webp`. Mint eyes = Naughty.

## The enemies
| id | size | plan (what he will do) | the tell | weak spot | health feel | cost HIGH / LOW (triangles, shadow pass counted) | state |
|---|---|---|---|---|---|---|---|
| toy-driller | 2.4 m | marches in; LUNGE in a straight line he can't steer, or FLOOR DRILL sends a crack forward; every so often RUNS DOWN until a comrade winds him | drill pulled back and whining .85 s, eyes flare, key races | the spring barrel + key on his back (x3); run down = x2 from anywhere | 10 body hits; sheds epaulette, shako, front plate (gears show), arm, then bursts | 10.7k, 4 draws / 4.9k, 2 draws | done |
| toy-jack | 2.3 m open, 1.3 m shut | hops near on one spring; BITES 3 m in a straight line or WHIPS a low circle (jump it); then hangs dizzy over his box for two seconds; SHUT when shot from afar | shut and cranking 1.15 s, faster and faster, the lid jumps with every click | the head, x2, while it is out | shut = half damage, it rings; 10 hits; walls and lid come off one by one; the head flies highest and lands last | 11.4k, 4 draws / 5.3k, 3 draws | done |
| toy-mice | parade 3.2 x 5 m, mouse .95 m to the ear tips, drummer 1.8 m with his hat | twelve roll in step to the drum; they pour out in a stream and bite from all sides, then fall back in | DRUM ROLL 1 s, every jaw claps | the DRUM MOUSE (5 hits), the only red one, tall hat: without him they drive in circles into each other | each mouse 1 hit | 19.7k for all 13, 3 to 4 draws / 11.9k, 2 to 3 draws | done |
| toy-horse | 3 m long, 2.3 m tall | rocks itself wound, then CHARGES 11 m in a line it cannot leave, digs in and sits there spent; turns like a cupboard; close by it rears and STOMPS a snow ring | rocks higher and higher for 2.5 s, stove brightens, steam at each turn | key on the rump (x3); the patched left runner: gone after 4 hits, then it lies crooked and charges in circles | 14 hits; ram plate, gear, jaw, tail go first; burst: the stove smokes on in the snow | 9.3k, 3 to 4 draws / 4.1k, 3 draws | done |
| toy-train | 5 m of train, ring 4.6 m across | steams round you laying its own track, closes the ring, races round and lobs five burning coals into the middle | the claw closes the last gap; eyes flare, sparks, then .7 s before the first coal | ITS OWN TRACK: any laid rail shot out derails the whole train for 3.4 s (x3 damage while it lies there) | 24 hits, a derailment costs 6; funnel, tail flap, jaw go first; bursts with all the track it had swallowed | 14.3k, 4 draws / 7k, 3 draws | done |
| toy-top | 1.5 m, 2.6 m across with the saws out | stands dead still and screams, then shoots off in straight lines and bounces (saws swing out with the speed); then runs down, wobbles, falls over, pumps itself up again with the rod on its head | 1.1 s bolt upright, saws open, sparks at the tip; the face stays on you while the body whirls | HOW FAST IT SPINS is its armour: above 14 rad/s shots glance off (1/5 damage, but each one slows it); wobbling or lying = x1.5; the rod while it pumps = x3 | 10; two saws go first; burst: the flywheel rolls off on its edge | 5k, 4 draws / 2.4k, 3 draws | done |

## How groups mix
- The train is the arena, not the attacker: mice or a Jack inside the ring with you. Its coals burn 2 s; jump the track to get out (rails .15 m high).
- One horse per fight is enough: it draws the lines, the others fill the space between. A charge that meets other toys should knock them over (the game's part: `stop()` when it meets a wall).
- The mice clear you out of cover, the big ones hit what comes out. Mice never wait for a driller: they cover the time he is run down.
- A Jack in front of drillers: he pins you with the low whip while a driller lines up. He is open only after his own attack.
- Drillers in pairs: while one is run down the other walks over to wind him. Shoot the winder, or the key, before the third click.
- The top crosses the floor and makes everybody move; it is spent for about five seconds after. Good beside a Jack, bad beside mice (it would mow them: let it).

## The shared library: `_lib/toy.js`
- `Blueprint`: bones + shapes in, one painted, rigid-skinned geometry out. A toy is 3 draws (body, ink, lights) however many parts move; the shadow is one more. `coil()` = a spring whose wire keeps its thickness while it stretches and bends.
- `Toy`: the bones, `detach(part)`, `shatter()`, `mend()`: parts tumble on their box corners and fall asleep. `Feet`: planted feet + leg bending; read speed from the path, so nothing slides. `Lag` / `Pose`: weight. `Bits`: sparks, chips, snow (one draw).
- `_lib/toys.webp`: one painted sheet, 16 materials, 1024 px, shared by all of them.

## What a port needs (written before the port; what was really done: IN THE LIVE GAME, below)
- `src/04_enemies.js` keeps enemies in `golems`: `addGolem`, `hurtGolem(G, dmg, push, at)`, `removeGolem`; `04d_snowman.js` shows how a model is hung on such an enemy (`G.snow`) and how its state drives the pose. A toy would hang on the same way: `G.toy = await make(ctx)`.
- Keep the toy's `root` at the world's origin and call `drive(x, z, yaw)` every frame, then `tick(dt)`; feet plant in world space. `toy.ground = (x, z) => height` for slopes. `play(state)` for the brain's decisions, `hit(point, dir, power)` answers with the part's name, `state` says when a move is over (back to IDLE). `toy.toy.off` holds the loose parts.
- The train steers itself: `ring(x, z)` = whom to circle; `at` = where the engine is; `cut(i)` = rail i is gone. The horse drives its own charge from its last `drive()`; `stop()` when it meets a wall.
- The top: `bounce(nx, nz)` when it meets a wall (normal of the wall), `spin` / `armoured` to show glancing shots; its dash starts from its last `drive()`.
- A comrade winds: walk him behind, `b.crank(() => where(a.toy, 'key', [.17, 0, .3]))`, `a.play('WIND UP')`.
- Sounds already in the game are named per piece once ported (`audio/CREDITS.txt`); none added here.

## Choices, dropped things
- Eyes sour mint instead of the amber in the picture (side rule).
- Mice: first pass had twenty in seven patterns and read as one carpet. Now one flat coat each (cream, grey, blue-grey), red only for the drummer. Round ears dropped for long nicked ones: too close to somebody else's mouse.
- A bauble spider was planned and dropped: `big-ornament-spider` exists.

## THE BRAIN: making them fight (`pieces/enemies_toys/_lib/brain.js`)
No page, no three.js import, no sounds: people's positions in, moves and hits out. The arena uses it exactly as the game would.

```js
const fight = new Fight({ half: [11, 11], blocks: [{ x, z, r }], max: 2 });
const foe = fight.add(piece, 'toy-driller', { x: 0, z: -8, yaw: 0 }); scene.add(piece.root);
for (const e of fight.tick(dt, [{ id, x, y, z, vx, vz, r, safe, down }])) { /* warn, hit, dodged, open, die */ }
for (const b of fight.bodies()) { /* what a shot can meet: b.x b.y b.z b.r b.foe */ }
fight.hit(b.foe, point, dir, power);
```
- `piece` = `await make({ quality, showroom: false })`. `tick` also ticks the piece: do not tick it twice. `safe` = he is dodging, `down` = out of the fight.
- A `hit` carries `dmg`, `push: [x, z]`, `at`, `move`. The game decides what it does to him (grace time after a hit is the game's: the arena uses .9 s).
- Ground: flat only so far. For uneven ground put the piece's `toy.ground` and lift `root`; the brain works in x, z.
- After `die`: keep ticking until the pieces lie still (about 5 s), then `fight.remove(foe)`, `piece.dispose()`.
- All numbers are in `FOES`, one entry per enemy: health in normal shots, speed, chase, keep (waiting distance), rest, and per move: range, warn, aim, end, open, dmg, push and what hurts.
- **A hit is where the drawn part is**: the drill's tip, Jack's head, the flatiron, the claws, swept from frame to frame. Nothing hurts outside its time window, and every window opens after the warning.

| enemy | shots | moves: warning, damage | open |
|---|---|---|---|
| driller | 36 | lunge .85 s, 2; crack in the snow .98 s, 1 | after each; runs down after 3 or 4 attacks, a comrade winds him up or he comes round after 6.5 s |
| jack | 44 (head x2, shut half) | bite 1.15 s, 2; whip 1.33 s, 1 | hangs out dizzy 1.8 s |
| mice | 1 each, drummer about 17 | swarm 1.05 s, half a point per bite | drummer dead: the rest stop, break after 5 s |
| horse | 60 (key x3) | charge 2.5 s, 3; stomp .78 s, 1 | spent after the charge |
| train | 130 (derailed x3) | ring, then coals .7 s, 1 to 2; the engine itself rams, 2 | shoot a rail |
| top | 32 (spinning: a fifth) | dash 1.1 s, 2, bounces off walls toward him | runs down for 3.4 s, then winds up |
| bauble spider | 40 | pounce .55 s, 1; roll .95 s, 2 | claws stuck |
| stove brute | 90 | slam .85 s, 3; blast .9 s, 1 per half second | door open |
| tree lurker | 64 | spin .95 s, 1; star .8 s, 2 | dizzy |

Group rules: at most two attack at a time (the one who waited longest goes first); the others spread round him and keep their distance; nobody lunges through a comrade; the mice follow the drummer. A foe that has chased for 4.5 s strikes anyway.
Not in yet: `big-bulb-eel`, `big-fort-golem`, `big-walking-house` (no numbers in `FOES`). To add one: an entry with `root: 1`, its move times from `docs/areas/enemies_big.md` and the bone that hurts.

## THE ARENA (`pieces/arena.html`)
https://colinwillow.github.io/santa_sleighs/pieces/arena.html (`?foe=toy-jack&n=2`, `?foe=waves`, `?low=1`). Also from the showroom: FIGHT IT on an enemy. Santa runs 6.8 m/s, has 10 health and all 15 weapons: the button over the dodge takes the next one, the menu (name of the enemy) has the whole list. `?arm=nice-train`. Left thumb moves; right thumb aims and shoots, held still it shoots at the nearest; the round button dodges. A gold life bar = the moment to strike. Keys: WASD, mouse, space, Q (next weapon), R.
Test hook: `?auto=0`, then `ARENA.start(id, n)`, `ARENA.script = (P, input, fight, t) => {}`, `ARENA.step(1 / 60, draw)`.

Checked without a phone, stepped at 60 a second against scripted players who stand, circle, run away and fight back (40 to 60 s each, several seeds): no hit before its warning was up, in groups one may stand up to 2 s behind a comrade until the line is clear, otherwise none stands still while it wants to attack, no jumps, no gliding while standing, never more than two at once. All nine waves run through.
Aim, health and damage are a first guess until somebody has played it.

### Runners (somebody who only runs away)
`far: 1` in `FOES` marks the move for him; after 1.4 s of chasing it is picked four times as often. Where he will be is worked out along his curve (`ahead`), so a circle does not help. All of them show an orange ring with a growing shadow on the snow first.
- Jack `LEAP`: folds up, cranks 1.05 s, the whole box flies 0.7 s (up to 9.5 m) onto the ring. The ring is up 1 s before he lands.
- Spider `WEB`: rears up, throws a net of tinsel 0.65 s ahead of him: 35 % speed for 2.3 s, then it comes for him.
- Brute `COALS`: stokes itself (belly door open = weak), then three hot coals fly out of its top; they lie and burn 1.8 s. Hit it hard enough before 1.6 s and nothing comes.
- For a port: `fight.things` (in the air or lying), `fight.marks()` (the rings), events `slow` and `land`. `yard.js` `Things` draws them.
- Against the running test player: spider and brute now hit 2 to 7 times in 40 s; Jack's leap makes him turn but seldom lands on somebody who keeps changing direction.

### The weapon rack (`_lib/weapons.js`)
All numbers in `ARMS` (damage in pistol shots, reach, push, slow, trap), what each does in `RUN`. The pieces are used as they are, nothing in `pieces/weapons_*` was changed.
- What a weapon can do to an enemy is in the brain: `fight.slow(foe, k, time)`, `trap(foe, time)`, `shove(foe, vx, vz)`, `carry(foe, x, z)`. The train enemy cannot be pushed or carried.
- Gatling, shotgun (slows), bauble kicker (red bang, green fir as cover 6 s, gold dazzle, blue ice in turn), snow globe (one out of the fight 3.5 s), light string (one enemy: tied up; more: a string across their way), hook hammer (far: pulls him over), bell flail (two or more close: SPIN), train set (carries them to the bang).
- Furnace (reach grows with heat, overheats), whip (nobody near: lays a live wire; two or more: sweep), snatcher (takes a present out of him, then shoots it back; else coal), bulb killer (jumps to up to four, a full jar = FLASH), chimney mortar (three courses, then the pot), hobby horse (every third blow bites, shakes, throws).
- Tricks worth keeping for the port: sparks far from the hand go to a second `Fx` in the world (`far`), string, rails and engine are put at world places after the piece's own tick (`put`), clips of the blow start at the right second (`BLOW`).
- Seen from behind, two-hand guns are hidden by his body when he shoots away from the camera.

### The snowman as a foe, and ten of them
Menu: Snowman, TEN SNOWMEN (`?foe=big-snowman&n=10`). `count: 1` in `FOES` = the piece counts its own health (6, head double) and is moved with `move()` / `loosen()`, so lost balls stay lost. SHOVE warns 0.55 s, a thrown ball 1.4 s with a ring where it lands. Just the head left: it only hops and shoves. At most three of ten attack at once. Ten stand at 55k triangles in 26 meshes for the whole arena, all ten share one powder cloud; the frame rate is shown top right. No real frame rate measured, only a phone can tell.

## IN THE LIVE GAME (`src/12pc_toys.js`)
Jack, mice, top and horse walk the streets, one party at a time (Jack, mice, top, horse, Jack + top), a new one about 32 s after the last is gone. Perf ENEMIES & BOTS: WIND-UP TOYS, default ON (`santa.pcToys`). Loader, stand-ins and blows are KIT's (`12p_pieces.js`); this part wraps `hurtGolem`, `removeGolem`, `netMirSpawn`, `pcNetOut`, `pcNetIn` once more and answers only for its own kinds.
- The brain is the arena's file. `fight.fence` is replaced by the city's walls (horse stops, top bounces), `fight.ahead` ends a leap before a wall, `fight.hurt` gets heights counted from the street under the toy. Bodies are thought about at ground 0 and lifted afterwards.
- Nobody within 20 m: they stroll towards the player with pauses (`foe.goto`). More than 3 m higher or lower does not count as seen.
- Health in pistol hits: Jack 13, top 10, horse 18, mice one each and the drummer about 11. The mice bite 1, at most every 1.3 s.
- Co-op: the snapshot sends `[state, x, z]` (x, z = where the leap lands). A mirror plays the same state and hurts only its own phone's player. Tested with a second body fed from the first in one page, not with two phones.
- `renew()` on the four pieces makes a body from the shelf new again. For places: `toyPlace(kind, x, z, y)`.
- Console: `JAX.toys.party(['jack'], x, z, y)`, `JAX.toys.TOYS`.
- Test: `bash tools/check.sh`, `node tools/sbcheck.mjs city`.
- Not in the game yet: train, and whatever only a phone can tell (frame rate, damage, how often they come).

## HANDOVER (Dec 24, to ENEMIES BIG)
**What exists**
- Six toys (table at the top: what each does, its tell, its weak spot). Showroom: all six. Arena: all six, the three big ones, the snowman, TEN SNOWMEN, waves, 15 weapons. Live game: Jack, mice, top, horse (`src/12pc_toys.js`), the driller (`src/12p_pieces.js`, KIT's own simpler brain).
- Files: `<toy>/index.js` body and moves, `_lib/toy.js` bones and parts, `_lib/brain.js` thinking, `_lib/arena.js` the arena, `_lib/weapons.js` its weapon rack, `_lib/yard.js` yard, rings, thrown things.

**Numbers to tune**
- `FOES` in `_lib/brain.js`: speed, distance, warning, reach, damage, pauses. Counts for the arena AND the four live toys.
- `TOYS` in `src/12pc_toys.js`: live only. `every` seconds between parties, `see` / `keep` how far they notice, `gone`, `party` who comes together, `kind.*.hp`, `kind.mice.swarm` and `drum`.
- `DRILL` in `src/12p_pieces.js`: the live driller. `ARMS` in `_lib/weapons.js`: arena weapons only, the live game has its own.

**Fixed last**: a Jack just put down leapt up to 9 m (he took the placing for speed); toys that saw nobody stood still, now they stroll towards the player, turn away from a wall, and a party nobody comes near for 35 s is taken out.

**Left to do**
1. Nobody has played the live toys on a phone: frame rate, damage, how often they come. Co-op was only tried with two bodies in one page, never with two phones.
2. Jack never hit a test player who only runs away; he makes him turn. In co-op a mirrored Jack can stand 1 to 2 m off while he hops.
3. The train is not in the live game: it needs a free circle 5 m across and a way to break its rails (`cut(i)`).
4. The live driller does not use `brain.js`; moving him over would give one table for all.
5. Toys use the driller's voices (`robotSfx`, who `D`); no sounds of their own.
6. Arena: snow globe and light string kill slowly, two-hand guns hide behind Santa's back when he shoots away from the camera.

**The biters in INTERIORS' naughty house**: not done, and never tried in a room. There was no naughty house on main when this was written; the rooms there are `int-living`, `-kitchen`, `-attic`, `-bunkroom`, all Nice. The way in, once it is a row in `PLACES` (`src/12pa_places.js`, KIT's file):
- Give the piece `spots.enemies: [[x, y, z], ...]` in its own coordinates, on open floor.
- Next to `plcFoes` in 12pa, once per visit: `toyPlace('jack', L.O.x + x, L.O.z + z, L.O.y + y + 1)`. Kinds: jack, mice, top, horse. Ask `plcOthers` / `netMineAt` first, as `plcFoes` does, or in co-op every phone makes its own.
- One call at a time: while one is loading (`TOYS.busy`) a second call does nothing. For several, wait for the promise. Two of one kind work, the second body is built new.
- Walls and furniture come from the place's `solids` through `golemBlocked`. Toys above y 500 are taken out once nobody is in a place. The street spawner waits by itself up there.
- Room for them: Jack and mice in 10 x 10 m; Jack's leap goes up to 9.5 m and 2 m high (`LEAP` in `jack/index.js`, `from` in `FOES`), shorten it for low ceilings. The top wants a clear floor. The horse needs 11 m straight: not indoors.
- Whoever stands still for a surprise: `play('SHUT')` on Jack until somebody comes near. The brain has no such mode yet.

**Tried and dropped**: see Choices, dropped things, above.

