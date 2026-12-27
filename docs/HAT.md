# THE HAT HAS A LIFE OF ITS OWN (Colin, Dec 26)
His words: "I think we should spend a ton of time making the hat a life of its own, where it's almost a character. If you run too fast or you punch, it'll fly off or flap in the air, and it's always trying to get back to his head, but it's done really gracefully, like a seeking behavior. We spend a bunch of time adding a bunch of different behaviors, it acts different in a bunch of situations." And: "The hat should come off more often. He looks great without the hat because he doesn't look so Santa."

**Who it is.** A loyal, slightly offended little animal that happens to be a hat. It never gives up on him and never quite forgives him. No face, no eyes, no voice: all of it told by the bobble (its head), the brim (its skirt) and how it flies. It is never lost, never picked up by a button, never a job for the player.

**How it moves.** Seeking, not sliding along a drawn path: speed of its own, top speed, limited force; arrives softly, overshoots, turns round, comes from behind and above. Tail and bobble trail. The last half metre is the joke: it lines up, drops, sits crooked, he or it straightens it. It avoids walls and people, never flies between the lens and his face, never through anything. It must stay readable at arm's length on a phone.

**When it comes off** (each with its own way of leaving and coming back; often, not always; not twice within a few seconds)
| what happens | the hat |
|---|---|
| sprinting for a while | flaps, lifts at the front, holds on by the back, is gone; flies after him like a kite, catches up when he slows down |
| snowball barrage | rises off his head with the speed of the throws, hangs over him, can be outrun, settles when he stops |
| a big punch, last of a string | stays where his head was, looks about, hurries after |
| jump, double jump, flip | lags above him, he lands under it, it lands on him; in a flip he turns under it |
| belly bump, slam, butt slam | pops straight up, turns once, comes down late |
| parachute under the sack | hangs beside him like a second little parachute |
| he is hit | knocked off, lies in the snow for a moment, shakes itself, comes hopping |
| explosion near him | blown away tumbling, comes back sooty |
| standing about | slides over his eyes, he pushes it up; asleep: rises and falls with his snoring |
| door, car, chimney too low | brushed off outside, squeezes in after him |
| near a fire, a dog, a child, Gloria | small acts of its own, later |

**In a fight.** Sometimes, as the third or fourth blow of a bare-handed string, he grabs the hat (off his head, or out of the air when it is just coming by) and slaps it off somebody's face, short and close, and it comes straight back into his hand or onto his head. Only when it is within reach: too far away = the usual blow, no waiting, no other timing. Not a shot across the map. The long throw stays for the time being, but nothing new is built on it (Colin: "I almost feel like I don't know about that anymore... don't take it out").

**Without the hat** he is a bald man with a white crown of hair and goggles. That is worth seeing: off for three to eight seconds at a time, in a fight perhaps a third of the time.

**Rules.** It never changes what a button does. It costs nothing the player notices: one body, one line hull, no more than now. No sound but cloth, a small flap, a soft landing (recorded). Cutscenes, shop, garage: it sits where the scene needs it.

**Built so far** (Dec 26, unverified): sprinting, barrage, big punch, jump / flip, being hit, the crooked landing, the slap. All numbers: `LIFE` at the top of `pieces/corner/santa/hatlife.js`. Still to come: the rest of the table.

## A FLYING JELLYFISH, AND NEVER GONE (Colin, Dec 26, after playing it)
**Colin:** "Sometimes it comes off, but then it's just not there, and then he takes it out of nowhere and puts it on his head. I love the idea of him grabbing it out of the air and putting it on his head, but the hat needs to never disappear. It needs to be treated as its own kind of character, almost like the elf, but he can grab it, he can throw it. It comes off if he runs too fast, if he punches, or jumps and flips: it goes up in the air and lags a little behind and then lays back on his head a lot of the time, but sometimes it lags and he has to grab it, or it just floats back. Think of it almost like a jellyfish, a flying jellyfish that floats around, and he's always trying to get back to his head. Sometimes it stays on and sometimes it doesn't. That behavior is not working the way it should. I wanna spend a lot of time on it."

**Why it was not there** (counted with `node tools/hat.mjs`, 4 x 60 s of running, blows, jumps, flips, throws, on an upright phone picture): it was drawn all the time, but outside the picture (lying in the snow beside him, left behind after a blow, above the top edge) or behind him, a pole or a roof. And four rules put it back on his head without any flight: a lunge of more than 1.7 m in one frame, a door, a car, more than 16 m away; the thrown hat jumped the last metre.
**Now:** it lives in a room round his head (1.35 m, `LIFE.room`) that is also inside the picture, chooses a free spot there, comes to him when something stands before it, and is drawn a little nearer to the lens than it is, so that a pole does not hide it. It goes back onto his head only by flying or by his hand (exceptions: he himself is not drawn, or he wears another one). Bald and no hat in the picture: 5.0 s of 4 minutes before, 1.1 s after, most of that the thrown hat. The count differs a little from run to run.
**How it swims:** pulses (`LIFE.jelly`): the brim closes and pushes, it glides, sinks and opens again; tail and bobble trail on two springs (`O.shape` in hatoff.js). In a hurry the pulses come faster. **How a jump ends** (`LIFE.fate`): 70 % settles as he lands, 18 % late, 12 % he plucks it out of the air, only when it has floated in the picture for .3 s and the hand is free. Knocked off it no longer lies in the snow (that was out of the picture): it tumbles and catches itself. It ducks when he is hit and starts back from a bang (both not looked at yet).
Sheet `images/feedback/push/corner/hat_jelly.jpg`, film `hat_jelly.mp4`. Shipped unverified.

## ONE MOVEMENT, ALWAYS CATCHING UP (Colin, Dec 27)
His words: "if he runs or if he jumps or if he moves ... the hat just lags behind me and then tries to get to my head ... seeking behaviors ... gusts of wind doing nice little varied swirls as though there's some 3-D noise in the air ... little twirls and rotations, and the hat will do a perfect little flip and settle on my head ... if you jump up, it goes up with me and then when I fall down it stays up, it floats back down onto my head ... It's not ever staying perfect with my motion, it comes off and then it catches up and it's very graceful ... and it's just perfectly landing on my head."

**This replaces the dice.** No chances for jump, flip, dash, sprint any more, no flapping, no crooked landing. The hat is always one light body on a soft spring to his head, in moving air. How far it falls behind comes only from how he moves.

| he | the hat (measured in the game, 60 a second) |
|---|---|
| stands | sits still, 0 cm |
| walks | sways, lifts at the back edge, up to 8 cm |
| runs | floats 12 to 17 cm over his head, rippling; stops: settles in a fifth of a second |
| sprints | loose, a third of a metre over him, swirling; settles .6 s after he stops |
| turns hard | swings out 45 cm |
| dashes, rolls | off, trails in an arc, 1.25 m, home 1.5 s later |
| jumps | goes up with him, stays at the top, sinks like a leaf, 1.4 m over him as his boots touch, on his head 1.1 s after them |
| fights | waits beside him, over his shoulder on the free side, not before the enemy; comes home when he is quiet for .32 s, or tries after 2.2 s |

- **Spring** `LIFE.seek`: soft in the air, firm on the head, brakes at the end so it does not shoot past. `tear`: how many metres until the hold gives way.
- **Air** `LIFE.air`: smooth curl noise, so it swirls and never jitters; leans into its way, turns slowly.
- **Flip** `LIFE.flip`: one, only when it was really off, on the way down.
- **Landing** `LIFE.land`: exact (under 1 mm), small dip, brim spreads, bobble follows.
- After a blow the spring is slack for `LIFE.slack` seconds, or it swallows the push.
- It steps 120 times a second whatever the picture does: 30, 60 and 120 pictures a second give the same flight (to about 10 cm at the farthest point).

**The three numbers that matter**: `FEEL` in `pieces/corner/santa/hattune.js`: lag, wind, landing (1 each). Sliders for them: the hat on the pause menu, or `?hat=1`. They stay on that phone (`santa.hat.*`), a tap on the picture sets one back. What Colin likes becomes the default there.

**Checks.** `node tools/hat.mjs "hunt=gnome" 60 1` plays by itself and counts. "Bald" there means the loose hat is drawn, even a centimetre over his head; "farther than a hand" and "farther than .35 m" are what the eye sees.
Film `images/feedback/push/corner/hat_seek.mp4` (stand, walk, run, sharp turns, dash, jump, running jump, double jump, roll, fight), paths `hat_seek.jpg`.

## THE KICK OF A SHOT (Colin, Dec 27: with the shot the hat "goes up, shoots back a little bit, and then comes down")
`FIGHT.hat.life.shot(strength, yaw)`, once for each shot (weapons call it). Strength 1 = the shotgun, a pistol about .4, one round of a fast gun about .1; yaw = where he shoots, if not where he stands. The shotgun: 33 cm up, 13 cm back, hangs .4 s, sits again after .8 s. The next shot throws it up again and higher, `near` keeps it close; quick small rounds add up until it floats. Numbers: `LIFE.shot`.
