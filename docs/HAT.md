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
- He turns over in the air (`LIFE.fling`): the hat stays on through the whole turn and is thrown straight up by the swing at its end, 4 to 5 m over him, clearly higher than in a jump; then it sails down and is on again about 1.1 s after his boots. A double jump is one turn that ends .46 s before he lands (`FLIP` in moves.js). Rolls and slides on the ground: it stays on and rocks. (Colin, Dec 27: "flip, launch, then come down and land")
- The last .34 s it flies exactly into the seat.
- Numbers: table `LIFE`. Sliders for Colin: the hat on the pause menu or `?hat=1` (top speed, sinking, sway).

## TWO LOOKS (Colin, Dec 27: "it looked the best on him before we altered it, but it didn't look good in the air")
- WORN: the hat, goggles and neck of his model, untouched. IN THE AIR, on his belt, in his hand: the whole hat below. `O.look` = true while it is his model's.
- They change places once each way: when it lets go, and coming home at the moment his goggles snap down (`looksBy` in hatoff.js). `HAT.fit` lays the whole hat onto the cloth of the old one, so both have the same outline then; the white trim is folded in under the strap and comes out as it rises.
- His body has both kinds of forehead and neck in one list of triangles; each look draws its stretch of it, so it costs nothing extra.
- Same paint: `act/hatsame.py` lays the paint of his model's hat onto the whole one, point for point (run `hatpaint.py` first: trim, lining, bobble). No patch any more. Same highlight in the shader. Colin, Dec 27, through the producer: match them, so the change is not seen even in slow motion.
- Triangles with outline: worn 717, in the air 2,140.
- The lens: in a fall it stays at most `CAM.behind` (.85 m) above where it belongs, so his boots stay in the picture.
- THE TAIL IS A WINDSOCK in the air (`santa/hatsock.js`, table `SOCK`; Colin, Dec 27: "when it falls, the peak ... would go straight up ... like those things that go in the wind and show you which way the wind is going"). A third shape, straight (`HAT.sock` in hatmesh.js), and seven links that the air moves: falling = straight up, rising = it whips over, chasing him = streams out behind, slow = goes soft and tips over. Straight from .30 m off his head on, falls over to its side over the last .40 m (`LIFE.shape.tail`). Thrown too (`O.flies`); in his hand and on his belt it is as before.
- The WHOLE hat turns into the wind, not only its tail (`LIFE.wind`): sprinting the opening leans forward and down, up to 50 degrees, upright again as it arrives; thrown too (`HAT.lean` in hatthrow.js).
- `?hat=dec27b` = the crooked tail of before, to compare.
- `?hat=old` = the old one everywhere, `?hat=dec27` = the whole one on his head too.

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
- In other people's rooms (North Pole, diner, gun shop, Walter's), a step or two in: right hand, off, into the belt at the front of the hip (left hand and left hip when the right one is full); it swings there, the tail hangs limp. Outside: back on. At home and in his workshop it stays on.
- He keeps walking all the while. Is the right hand busy (something in it, hitting, drinking, both hands at the sack), it waits; is it never free, the hat stays on.
- The first woman he comes close to on each visit gets one nod, hand on his chest; has he the hat still on, he takes it off there and holds it to his chest.
- HIS ARM STAYS IN FRONT (Colin, Dec 27: "his arm goes behind his shoulder instead of in front of his body"), and THE HAND LEADS, THE HAT HANGS ON IT (Colin, Dec 27: "The hat doesn't truly look like it's fitting perfectly in between his fingers and following the same arc"; left: "twitchy, glitchy, jumpy"). One move, table `WAY` in hatbelt.js: he takes the trim beside the goggles, thumb inside, fingers outside, forwards off his head, down past chest and belly, the hand turning in one direction all the way, opening up, into the belt. The hat is put where the hand really is, after the arm is solved. Back on = the same backwards; left = its mirror, no numbers of its own; the hat at his chest for a lady = the same, stopped on the way. Never let the hat fly a curve of its own with the hand after it.
- Any other hand that goes to his own head: `own: true` with a `pole` in rig.js, or the elbow swings behind him; `own: 'exact'` + `turn` for a move that is written down.
- In the belt nothing blows it away. A new room: its asset name into `MANNERS.rooms`. A new woman: her name into `MANNERS.lady.who`.
