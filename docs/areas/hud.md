# HUD: the screen itself (live; Colin said yes to the plan on Dec 24)
Code: `src/12zzs_screen.js` (one part, table `SCR`). Real pictures: `images/feedback/push/hud_live.webp`; the plan: `hud_plan.webp`.
**It costs nothing while nothing changes.** Each part keeps what it last showed and touches the page only when that differs. Sizes are read on a resize only. The old bars, weapon row, reload bar and round map are `display: none` and no longer drawn or measured (`MAP.on`, `WPAIR.on` false); the old layout engine (`pezTick`, 05s) looks round every 20th frame instead of every frame. Keep it so: no `getBoundingClientRect`, `getComputedStyle` or `innerWidth` in a frame.
How the parts are driven: `scStar` per frame (goal chosen 5 times a second), `scGun` per frame (compares one key; 28 ticks made once), `scMilk` + `scDots` 10 times a second, `scLights` 5 times a second, only while a round runs. `JAX.screen.err` holds the first error, if any.
Held houses have a BROKEN green bulb (another shape, for whoever can't tell the colours apart) that flickers three times when it is taken. Hold the gun = reload early, a tap during the reload = the timed try. A gun in his hands but in no pocket gets a pocket at the first tap.
Still open: the pause menu in the same style; the skates button's drawing.
## The plan
Picture: `images/feedback/push/hud_plan.webp` (landscape and portrait at true size, close-ups below). Built as drawn.
- **Health**: a small bottle of milk, top left (20 x 47 px). It empties; under a quarter the milk turns pink and the glass cracks.
- **The street and the night**: a string of fairy lights, top middle, one bulb per house (the state from `RND` in 12pd): gold = served, green = held, gold rim = wants a present, clear = not yet. The little hat = the house he is nearest to, the moon travelling along = time left.
- **In his hand**: a 38 px glass circle at the right edge with a drawing of the gun; the ring of ticks is the ammo, coral under a quarter. Tap = next weapon.
- **What he carries**: a 38 px glass circle under it with the thing itself, dots = how many. Tap throws the last one, hold opens the picker (as now, 12q). The house present is on his back, so the screen does not say it twice.
- **Where to go**: a gold star over the chimney; when that is off the screen, the star at the edge with a small arrow.
- **Sleigh and skates**: 32 to 34 px at the left edge. **Grab, deliver**: only while they can be used. **Pause**: 26 px top right.
- Goes: T+CRT button, POWER / VOLTS bars, stride and combo letters, tech frames, tech minimap, weapon name, all numbers. Already out: helper robot, goggles (build 337).
