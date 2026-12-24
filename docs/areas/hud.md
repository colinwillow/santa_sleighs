# HUD: the screen itself (live; Colin said yes to the plan on Dec 24)
Code: `src/12zzs_screen.js` (one part, table `SCR`). Real pictures: `images/feedback/push/hud_live.webp`; the plan: `hud_plan.webp`.
**It costs nothing while nothing changes.** Each part keeps what it last showed and touches the page only when that differs. Sizes are read on a resize only. The old bars, weapon row, reload bar and round map are `display: none` and no longer drawn or measured (`MAP.on`, `WPAIR.on` false); the old layout engine (`pezTick`, 05s) looks round every 20th frame instead of every frame. Keep it so: no `getBoundingClientRect`, `getComputedStyle` or `innerWidth` in a frame.
How the parts are driven: `scStar` per frame (goal chosen 5 times a second), `scGun` per frame (compares one key; 28 ticks made once), `scMilk` + `scDots` 10 times a second, `scLights` 5 times a second, only while a round runs. `JAX.screen.err` holds the first error, if any.
Held houses have a BROKEN green bulb (another shape, for whoever can't tell the colours apart) that flickers three times when it is taken. Hold the gun = reload early, a tap during the reload = the timed try. A gun in his hands but in no pocket gets a pocket at the first tap.
**Pause menu and settings card**: `src/12zzt_pause.js` (pictures: `images/feedback/push/pause_live.webp`). 08 `PMENU` still does the work; `pmShow` is drawn anew and the settings card only gets a new look and order, so every switch, its handler and its saved value are the old ones. CHARACTER is gone from it: it only led to the title, as "Go home" does. **Map** brings the old small map back (`santa.scmap`, off by default) until Colin has said whether he misses it.
`scKeep(x, y, r)` moves a mark out from under the string of lights; the hook star (05zzb) uses it too.
**Riding** (`body.scride`): the present / bomb switch stands where the gun is on foot, sleigh and get-off on the left. The ring to climb on (05q `bikeprompt`) keeps its size, glass and gold. **Fuel** (09 `#fuel`) = a candle beside the milk. **A friend out of sight** (11b) = Santa's hat at the edge with a gold tip; red = down.
**Checked, Dec 24**: seven phone sizes from 375 to 430 wide, both directions, with a notch (nothing cut off, nothing on top of anything); a round from start to end (39 looks, every bulb, the hat and the moon right), out of time, again; the ride (call, climb on, autopilot, pause, get off); two games in one round: `node tools/screen_mp.mjs [folder]`.
**The menu with two or more players** (`pmTick`, 08_select): the world runs on behind it; `PAUSE.menu` = the menu is open, `PAUSE.on` = the world stands still (alone only). His stick, keys and mouse do nothing meanwhile, and he takes no damage for `PMSAFE.max` 10 s; that time fills again at a quarter of a second per second of play, so opening it again is no hiding place. He can still be pushed. A menu open while a friend joins or leaves switches by itself.
Still open: the skates button's drawing (roller skates, not ice skates).
## The plan
Picture: `images/feedback/push/hud_plan.webp` (landscape and portrait at true size, close-ups below). Built as drawn.
- **Health**: a small bottle of milk, top left (20 x 47 px). It empties; under a quarter the milk turns pink and the glass cracks.
- **The street and the night**: a string of fairy lights, top middle, one bulb per house (the state from `RND` in 12pd): gold = served, green = held, gold rim = wants a present, clear = not yet. The little hat = the house he is nearest to, the moon travelling along = time left.
- **In his hand**: a 38 px glass circle at the right edge with a drawing of the gun; the ring of ticks is the ammo, coral under a quarter. Tap = next weapon.
- **What he carries**: a 38 px glass circle under it with the thing itself, dots = how many. Tap throws the last one, hold opens the picker (as now, 12q). The house present is on his back, so the screen does not say it twice.
- **Where to go**: a gold star over the chimney; when that is off the screen, the star at the edge with a small arrow.
- **Sleigh and skates**: 32 to 34 px at the left edge. **Grab, deliver**: only while they can be used. **Pause**: 26 px top right.
- Goes: T+CRT button, POWER / VOLTS bars, stride and combo letters, tech frames, tech minimap, weapon name, all numbers. Already out: helper robot, goggles (build 337).

## HANDOVER (Dec 24: Colin paused the game; read `docs/VISION.md` first)
For four areas: the screen, the pause menu, the sack, the sleigh. Everything is live up to build 396 or stands in the showroom; nothing is half done and nothing is parked as a patch.

| what | where | doc |
|---|---|---|
| The screen (milk, string of lights, gun, sack, star, buttons) | `src/12zzs_screen.js`, table `SCR` | this page |
| Pause menu, settings card | `src/12zzt_pause.js` draws, `PMENU` in `08_select.js` works | this page |
| Menu with two players | `pmTick`, `PMSAFE` in `08_select.js`, `pmLive()` in `10_update.js` | this page |
| What he throws, bag float, powers | `src/12q*.js`, `pieces/sack/` | `sack.md` |
| The sack on his back, gingerbread man in it (showroom `sack-back`) | `pieces/sack/back-sack/` | `sack.md`, last chapter |
| The sleigh | `src/05q_*.js`, `12ph_sleighplace.js` | `vehicles.md` |

**Tests**: `node tools/screen_mp.mjs [folder]` = two games in one round, with the pause. `pieces/sack/_tools/g.sh` = the real game kept open to run scripts in: `sizes.js` (seven phone sizes), `round.js` (a full round, every bulb), `ride.js`, `off_sleigh.js`, `hills.js`. `back_sack.mjs` = pictures of the sack on Santa.

**Open**
- Screen: the crosshair is still cyan, and a round button with a cyan ring and a pink icon (arrow down onto a gate) was seen once on open snow, 6 s after getting off the sleigh (`images/feedback/push/round/problems.jpg`, seen by HANDS ON). I have not looked for its code. The skates button shows roller skates. A gamepad in the pause menu was never tried.
- Co-op pause: he can still be pushed while his menu is open. Nothing on the screen shows when his ten safe seconds are over.
- Sack on his back: never wired in. STOCKY tried it on the live Santa (`images/feedback/push/stocky/back_sack_try.jpg`): the seat .135 just touches, the gun stays free, the swing is within limits, do not move it farther left. Open: roll, landing roll, get-up, melee_02 go into the ground, use `S.flat` or hide it. Seat it after his pose and before the draw, and take the present (`dvBack`, 12w) off.
- Powers: antlers never seen breaking a real wall; the snowball hides too much of the road; meeting a power in the first minute was planned with LAYOUT, not built.
- Sleigh: firs and cottages out on the hills can be flown through; two sleighs in one game and getting off in the narrow old town are untested; roof landings are planned in `vehicles.md`.
- Nothing here has been judged on a real phone except the frame rate, which was too low (7 to 8 a second).

**What I would do first**: ask Colin which parts of this screen he wants in the new direction. Its rule (small, costs nothing while still, no words) fits; the string of lights belongs to the ten-house round, which may go. He does not like the present on Santa's back, so show him the sack before wiring it. Then the crosshair and the last cyan button.
