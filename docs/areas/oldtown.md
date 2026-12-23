# OLD TOWN: places, one at a time

Look at them: `pieces/oldtown/_town/walk.html?piece=oldtown-market` (eye height; left half walks, right half looks, a tap shoots). In the showroom you see them from outside, with the houses' backs left off like a doll's house.
Check them: `node pieces/oldtown/_town/shot.mjs <id> out.jpg [views|all] [MOVE:seconds,...] [WxH] [test.js]`.

| id | size | triangles (LOW: no ink) | draws | moves |
|---|---|---|---|---|
| oldtown-market | 30 x 30 | 122k (about 75k) | 24 | NEXT STRING, WAKE ALL, DARK, GATES, SMASH A STALL |

## 1. The abandoned Christmas market
- **The idea:** the dead thing in the middle is a giant CHRISTMAS PYRAMID (old folk craft: candle heat turns a fan). So light = warmth = motion, one rule for the whole place. Each relit string makes the fan turn faster; the first throws the snow off its blades. With all four, the candles catch one by one, the windows wake, the decks turn, the core's doors open and a present rides out on a tray.
- **Four strings, four reasons, each seen by following its dead cable:** the chestnut STOVE is cold (east) / the PLUG was pulled out (west) / the TOY STALL is barred shut over its switch, a jack-in-the-box throws it (north) / the ROOF switch on the north-east balcony is off. Any shot or kick within reach works. `play('DARK')` puts all out (for a naughty side).
- **Roof route:** crates at the west gate (1.1, 2.0 m), stall roofs at 3.0 all along west and north, plank bridge to the pyramid's gallery (3.6), balcony (3.8). The boot prints in the snow lead there from the south gate. Smashing a stall takes that step away.
- **Fight:** a 4 m lane round the pyramid, counters as low cover, nine breakable stalls (3 hits, the toy stall 5), crates, barrels. The deck between the posts is only 1.5 m high: shoot through it, don't walk on it.
- **Fits beside others:** three 6 m mouths (south x 6, east z -6, west z 6), a pinwheel so nothing sees straight through. Their gates start SHUT; `GATES` toggles all three. Solids with `gone: true` no longer count.
- Extra fields: `use` (switches), `turn` (the moving deck), `views`, `state()`.
- Weak: snow edges are coarse close up; the bulbs are flat at arm's length; `HIT` in the showroom aims from outside, so it just does the next thing; 2k triangles over the 120k budget on HIGH.
- Sounds: none chosen yet.

## The kit in `_town/` (Old Town only)
- `sheet.webp`: one painted sheet of 16 surfaces, tiled by mirroring in the shader, so any beam or wall can use it without seams. `houses.js`: crooked house fronts from a few numbers.
- Bulb light is baked per vertex into six channels and switched by uniforms: no real lamps, any number of bulbs, same cost.
- Everything that moves or breaks in a place is one mesh; only the changed parts are rewritten.

## Pictures used: 2 of 4 (the market concept, the sheet)
## Next: the toy shop's back alley, the clock tower steps, the snowed-under tram stop, the bridge of shops
