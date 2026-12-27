# SANTA HAS ONE HAT, AND IT RUNS AFTER HIM (Colin, Dec 27)

Everything older about the hat (springs, flips, plucking it, hovering over him) is gone. Colin: "Right now the hat is always staying right above Santa's head", "it should either be on his head or falling off and drifting and floating and trying to get back. Smooth, graceful, Disney perfect."

## ONE HAT (`pieces/corner/santa/hatoff.js`)
- He is bald under it, always, and the hat is always its own thing, also while it sits. Nothing is ever swapped. Ask `await hatOff(B)`: there is one for each body, whoever asks.
- It is cut out of his model with its bones; only the head it hangs on is its own. THE SEAT is the matrix of his head bone, looked up right before every picture. Measured against the hat in his model: 0.00 mm on all its points that hang on head and hat.
- His skull is fitted under it (`GAP`): before, his forehead was bigger than the hat and looked through it. His hair lies flat under it and stands up when it goes (`O.fluff`). Its brim opens in the air and closes round his head (`O.flare`).
- Its tail hangs on the same string of points as ever (`hat.js`), on his head and off it.
- Whoever wants to hold it: `O.bare(true)`, then write `O.hat.matrix`; `O.bare(false)` = back on its seat.
- The body's geometry has fewer triangles than the file now; the original is `geometry.userData.was`.

## IT RUNS AFTER HIM (`pieces/corner/santa/hatlife.js`)
"let's say the hat has a max velocity of 3 ... he can run at a 4 ... it's always trying to catch up, but it just can't until Santa stops."
- ON: on its seat. Walking (2.3 m/s) and running (5.8): nothing of it moves but its tail.
- OFF: its own place, its own speed. It wants to go to his head at no more than TOP (5.8 m/s, his full run) and changes its speed softly (.35 s). He sprints at 8.7, so it falls back 2.9 m each second. From about 1.5 m on it eases into the furthest it may be, 60 % of the way to the lens, up and to one side.
- It comes off when he is faster than TOP for .25 s (back edge first), when he falls, on a dash or roll, from a shot, a bite, in the barrage. His own blows leave it on.
- A jump: up with him; then he drops away under it and it sails down (1.4 m/s, more the higher it is), one slow sway, brim down. No flip.
- The last .34 s it flies exactly into the seat.
- Numbers: table `LIFE`. Sliders for Colin: the hat on the pause menu or `?hat=1` (top speed, sinking, sway).

## A SHOT
`FIGHT.hat.life.shot(strength, yaw)`, once for each shot: 1 = the shotgun (about 35 cm up, a bit back), a pistol about .4, one round of a fast gun about .1.
