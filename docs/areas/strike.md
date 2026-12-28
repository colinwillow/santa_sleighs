# The drawn effects of the fight: `assets/fx/strike.js`

Flat brush strokes and thrown snow with an ink edge, few frames, no glow. One sheet (`assets/fx/strike.webp`, 1024 x 1280), drawn by code: `python3 tools/strike/sheet.py` (needs numpy, opencv-python-headless, Pillow; `LOOK=<file>` also writes a coloured picture). One mesh and one draw for everything, a second one for the craters. It only draws: hits, reach and timing stay in `fight.js` and with the monsters.

`window.FX` is there as soon as `window.STRIKES` is done (`street.html`), so call `window.FX?.hit(...)`. All points in the world's metres, `pos` = his feet, `k` 0..1 = how hard.

| call | when |
|---|---|
| `const s = FX.slash(kind, FX.tip('Right'))`, then `s.stop()` | as a blow begins, stop when it is over or cut short. `kind`: `hook left swat hammer belly haymaker sweep sweepL smash rise launch sack claw`. `FX.tip(hand)` gives the end of the cane or bell while it is in his fist, else his knuckles; any `v => v.set(...)` works too |
| `FX.slash(kind, from, to, up)` | the same without bones: an arc, for monsters' claws |
| `FX.spin(() => waist, r, side, k)` | the turn all the way round |
| `FX.hit(point, dir, power, what)` | at the contact. `what`: `flesh wood tin stone snow`; `power` as in `assets/hit.js`. The star goes on during the pause of the hit |
| `FX.slam(pos, k)` | slam, butt slam |
| `FX.land(pos, k)` | landing; from .35 snow goes up, from .7 it leaves a hole |
| `FX.jump(pos)`, `FX.jump2(pos)` | first jump, jump in the air |
| `FX.dash(pos, dir)`, `FX.roll(pos, dir)` | once, as it begins |
| `FX.slide(pos, dir)` | every frame while he slides |
| `const t = FX.throwTrail(object)` | something that flies; ends when it lies still, or `t.stop()` |

Sizes and tails of the strokes: `SLASH` at the top of the file. The strokes run a little farther out than the hand (1.5 x, cane 1.18 x), so they are seen past his back; a hit he hides himself is lifted to over his shoulder.

## Snow off his heels when he sprints (Dec 27)
`FX.stride(pos, k, vel)`: two or three crumbs a step (`STEP`), no two alike, they tumble, flatten where they fall and are gone within .85 s. Before, every step threw five upright puffs of one drawing: they stood on the road like mushrooms. The puffs of jump and landing (`puffs`) are now flatter, tilted and of mixed size too.

## No star and no ring where something explodes (Dec 28)
- **No drawn star at all any more** (Colin, Dec 28: no flat stars or rings anywhere). `FX.hit` = `S.fire.blow` (`assets/fx/boom.js`): a white and warm torn burst that stands during the pause, sparks, splinters of what is hit in the direction of the blow, pale dust. It waits for his pose of that picture and stands at the fist or foot that is farthest out (`strikes()` in `assets/fx/strike.js`). Bullets, blasts and deaths: `S.fire` (`assets/fx/boom.js`). `slam` and a hard landing have no drawn ring, snow rolls outwards instead (`S.fire.sweep`).
- `assets/weapons/fx.js`: `ring` draws nothing any more; a `flash` is a gulp of white fire (bluish: of snow).
- Guns: a tongue of the same fire out of the mouth, the way the shot goes (`F.flash(at, size, seconds, dir)` in `assets/weapons/shots.js`, `tongue()` in `assets/fx/boom.js`); where a shot lands a small one, pale dust for a blow with something held. The torn paper stars are gone.

## Muzzle fire for every gun: `assets/fx/muzzle.js` (Dec 28)
`const M = muzzle(X, { under })`, `M.shot(mouth, size, {...})` once a shot, `M.step(dt)` once a picture before `X.step(dt)`; all of it is written at the top of the file. `size` = metres of the long tongue (pistol .7, shotgun 1.9, minigun 2.6). Rolling white core, long torn tongue, ragged crown, sparks, smoke, light, snow blown away under the mouth. No extra draw: it uses the page's own `fx`. Seen along the barrel the torn tongues stand behind the core.
- **Fire of a fast big gun** (Dec 28, Colin: "much much more dramatic", outwards, only a little forward): `bloom: 1` in `assets/fx/muzzle.js`, numbers in `BLOOM`: a torn flower of fat flat balls, big and small in turn, nothing for one picture every third shot, about 30 % of an upright picture's width. The truck's gun and the Gatling by hand use it. The fire sits a little towards the lens (`MOUTH.lift`), so nobody right before the mouth swallows it.
- **ONE drawing for every ball of fire, near or far, big or small** (Dec 28): round, flat, bright yellow, orange, dark red, the one Colin called good twice (`main()` in `assets/weapons/fx.js`, colours `paint()` in `assets/fx/boom.js`). Lumps and cracks for near ones were tried and looked like rock: never again. Near the lens: more and smaller balls, the same drawing. Dark smoke only at the end.
- **No rings, no red and white swing** (Dec 28): `FX.spin`, `FX.jump2` = snow thrown outwards; `assets/fx/ripple.js` is off (`RIPPLE.on`); behind a swing one pale thin torn streak for three pictures (`STREAK`, colour `pale`).
