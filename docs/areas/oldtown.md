# OLD TOWN: places, one at a time

Look at them: `pieces/oldtown/_town/walk.html?piece=oldtown-market` (eye height; left thumb walks, right thumb looks, a tap uses what is under it, JUMP is the game's 2.4 m; steps up .55 as in the game). In the showroom you see them from outside, with the houses' backs left off like a doll's house.
Thumbs checked headless with `node pieces/oldtown/_town/thumb.mjs out.png`. The showroom's own walk button works too, but does not call `see()` yet and stops at steps higher than .45.
Check them: `node pieces/oldtown/_town/shot.mjs <id> out.jpg [views|all] [MOVE:seconds,...] [WxH] [test.js]`.

| id | size | triangles (LOW: no ink) | draws | moves |
|---|---|---|---|---|
| oldtown-market | 30 x 30 | 138k (about 92k) | 24 | NEXT STRING, WAKE ALL, DARK, GATES, SMASH A STALL |
| oldtown-toy-alley | 18 x 30 | 76k (about 48k) | 9 | SOMEBODY COMES, PULL THE BLIND, TIP THE CART, GATES |
| oldtown-clock-steps | 24 x 24 | 58k (about 39k) | 9 | SET IT RIGHT, WRONG AGAIN, GATES |

## 1. The abandoned Christmas market
- **The idea:** the dead thing in the middle is a giant CHRISTMAS PYRAMID (old folk craft: candle heat turns a fan). So light = warmth = motion, one rule for the whole place. Each relit string makes the fan turn faster; the first throws the snow off its blades. With all four, the candles catch one by one, the windows wake, the decks turn, the core's doors open and a present rides out on a tray.
- **Four strings, four reasons, each seen by following its dead cable:** the chestnut STOVE is cold (east) / the PLUG was pulled out (west) / the TOY STALL is barred shut over its switch, a jack-in-the-box throws it (north) / the ROOF switch on the north-east balcony is off. Any shot or kick within reach works. With none lit the place is DEAD: one lit window in the whole town, no colour (`uDead`), and most windows belong to the string on their side, so each string brings back its quarter. `play('DARK')` puts all out (for a naughty side).
- **Roof route:** crates at the west gate (1.1, 2.0 m), stall roofs at 3.0 all along west and north, plank bridge to the pyramid's gallery (3.6), balcony (3.8). The boot prints in the snow lead there from the south gate. Smashing a stall takes that step away.
- **Fight:** a 4 m lane round the pyramid, counters as low cover, nine breakable stalls (3 hits, the toy stall 5), crates, barrels. The deck between the posts is only 1.5 m high: shoot through it, don't walk on it.
- **Fits beside others:** three 6 m mouths (south x 6, east z -6, west z 6), a pinwheel so nothing sees straight through. Their gates start SHUT; `GATES` toggles all three. Solids with `gone: true` no longer count.
- Extra fields: `use` (switches), `turn` (the moving deck), `views`, `state()`.
- Weak: `HIT` in the showroom aims from outside, so it just does the next thing; 138k triangles on HIGH.
- Sounds: none chosen yet.

## 2. The toy shop's back alley
- **One rule: the shop is shy.** A round brass window in the corner turret watches. Its look is the only strong light, with sharp shadows. While it sees somebody the parcel belt stands still; out of its sight for 6.5 s it dozes, the fairy lights come out and the belt brings parcels down the slide into a cart (6 to a load, 12 in all). Tip the cart: they are yours.
- **Two ways to win:** hide (behind the van, behind the crates at the south mouth, on the dock, anywhere in the north leg) or pull its blind: the red cord left of the eye, a shot is enough, 17 s of peace. A shot in the eye shuts it for 6 s and makes it cross.
- **For the game:** call `see([[x, y, z], ...])` every frame with everybody who counts; it returns whom the light has REACHED (`watching`), else -1. The light swings at 1.5 rad/s, so you see it come over the snow before it has you. Being lit up is also a warning to the other side. `state()` has the cart's count.
- **Heights:** crates (east) to the iron balcony (3.1), a plank across the yard in plain sight (3.3), the belt (3.4 to 4.2), the dock's canopy (4.3), which ends at the cord.
- Dog-leg: no line runs from mouth to mouth (south x -6, north x 6). Gates start shut.
- Weak: the north leg has the least to look at; the slide's end pokes over the cart.

## 3. The clock tower steps
- **The stair is the clock.** Twelve steps slide out of the tower's wall, one per hour, each with its lamp and its lamp on the dial. The clock runs backwards: at the strike all twelve shoot out, stay 1.2 s, then the lowest slides back in, one every 0.45 s, then the wall is bare for 1.4 s. Wait at the foot, run at the strike, don't stop: a runner who starts 0.8 s late makes it, 1.3 s late falls.
- **On the ledge** (7.1 m) a crowbar is jammed in the gears; it can only be hit from up there. Out it flies: the hands swing to twelve, the stair stays out, the bell strikes five times, figures parade over the dial, the windows wake, and the great doors open: a third way out, north, straight through the tower. `WRONG AGAIN` undoes it.
- **In a fight:** a shot at the dial moves the clock one tick, so somebody below can pull a step from under a climber. Two porch roofs on the east side (3.1, up by the crates) look straight at the stair. Frozen fountain as cover in the middle.
- Steps are solids `step1`..`step12` with `gone`. The step height is 0.54, under the game's own step-up (0.55), so nobody has to jump.
- Weak: the parade (14 m up) is easy to miss from close by; the ledge looks onto the backs of roofs.

## The kit in `_town/` (Old Town only)
- `sheet.webp`: one painted sheet of 16 surfaces, tiled by mirroring in the shader, so any beam or wall can use it without seams. `houses.js`: crooked house fronts from a few numbers.
- Bulb light is baked per vertex into six channels and switched by uniforms: no real lamps, any number of bulbs, same cost. `townLook({ beam: true })` adds ONE moving light with shadows from 8 boxes, worked out in the shader (no shadow map).
- Everything that moves or breaks in a place is one mesh; only the changed parts are rewritten.

## Pictures used: 2 of 4 (the market concept, the sheet)
## Next: the snowed-under tram stop, the bridge of shops
