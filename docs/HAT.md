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
- OFF: its own place, its own speed. It wants to go to his head at no more than FLY (7.4 m/s) and changes its speed softly (.35 s). He sprints at 8.7, so it falls back 1.3 m each second. From about 1.5 m on it eases into the furthest it may be, 60 % of the way to the lens, up and to one side.
- It comes off when he is faster than TOP (5.8 m/s) for .25 s (back edge first), when he falls, on a dash or roll, from a shot, a bite, in the barrage. His own blows leave it on.
- A jump: up with him; then he drops away under it and it sails down (1.4 m/s, more the higher it is), one slow sway, brim down. No flip.
- He turns over in the air (double jump, flicked flips, dodging flips off the ground, belly and butt launch; `LIFE.fling`): at a quarter of the turn it is flung off the way his head goes, 1.5 m or so, leans over once and never turns over with him; then it falls after him faster than a leaf and is on again about .8 s after his boots. If it was off already it gets a second, smaller gust. Rolls and slides on the ground: it stays on and rocks. (Colin, Dec 27: "that should fling it off")
- The last .34 s it flies exactly into the seat.
- Numbers: table `LIFE`. Sliders for Colin: the hat on the pause menu or `?hat=1` (top speed, sinking, sway).

## THE WHOLE HAT, for everybody since Dec 27, `?hat=old` = the piece cut out of his model, to compare (`hatmesh.js`, `goggles.js`)
- One mesh, closed all round, two shapes: ON (pressed to his head) and AIR (round, level). It changes from one to the other in the last 25 cm (`O.air`); landing presses it flat once (`O.thump`). Trim thin and calm: Colin, "thinner and a little less of that ruffled ridges look".
- HIS GOGGLES are a part of their own in his body, with a strap that goes all the way round, and have two seats (`GOG` in goggles.js): over the trim with the hat on, on his forehead with it off. It comes down: they hop 4 cm, stretch over the trim and snap down in .12 s (`ht_snap`). It leaves: the trim slips out, they are back on his forehead in .09 s.
- The roll at the back of his neck is pulled in and has hair over it (`NECK`). Colin's model file is not touched.
- THE SPRING (`LIFE.spring`): only when something happens (slide, jump, landing, roll, hard turn, his big blows, a small hit, a far explosion) the hat rocks round the edge of its brim, 2.5 swings a second, gone after 2 to 3. Walking and running: nothing. His goggles go with it. In a roll and a slide it stays on.
- EXPLOSION (`LIFE.blast`, `S.blown` from assets/react.js): nearer than 6.5 m it is blown off, away from it, one calm turn, and comes back; up to 15 m it only rocks.
- Slider `spring` in the hat menu, 0 to 1.8.

## A SHOT
`FIGHT.hat.life.shot(strength, yaw)`, once for each shot: 1 = the shotgun (about 35 cm up, a bit back), a pistol about .4, one round of a fast gun about .1.
- HE STANDS STILL (`LIFE.calm`): after .7 s nothing is in its way any more, after 1.35 s it lies down on him from wherever it is, so it is on within 2 s, anywhere. Colin's picture from the club: it had climbed over a wall and lay on top of it for ever, 1.8 m above him. It no longer climbs what is more than 1.4 m higher than his head, and nothing at all in a room.

## Manners (Dec 27, `pieces/corner/santa/hatbelt.js`)
His: "he takes off his hat when he goes inside, maybe he just tucks it in the side of his belt, or maybe he takes it off when he walks up to a lady."
- In other people's rooms (North Pole, diner, gun shop, Walter's), a step or two in: right hand, off, into the belt at the right hip towards the back; it swings there, the tail hangs limp. Outside: back on, a small tug. At home and in his workshop it stays on.
- He keeps walking all the while. Is the right hand busy (something in it, hitting, drinking, both hands at the sack), it waits; is it never free, the hat stays on.
- The first woman he comes close to on each visit gets one nod, hand on his chest; has he the hat still on, he takes it off there and holds it to his chest.
- In the belt nothing blows it away. A new room: its asset name into `MANNERS.rooms`. A new woman: her name into `MANNERS.lady.who`.
