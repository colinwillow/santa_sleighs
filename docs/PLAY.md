# HOW IT PLAYS (Colin's first long play test, Dec 24 evening). Goes before every new place or machine.

The point: the look, the puzzles and the contraptions stay. But it has to be a really fun SHOOTER and BRAWLER, and that was already
solved and tuned in Cyanide. "I don't necessarily want to reinvent the wheel." So: take Cyanide's controller, guns, throw and hit
**CYANIDE FIRST (Colin, Dec 25: "my answer to everything: take example from Cyanide. I don't know why we are reinventing the wheel").** Before building or changing any control, button, camera, hold, move, hit or feel: open how Cyanide does it (`colinwillow/jax`, its code and its tuned defaults) and start from that, position and numbers included. Only looks, places, contraptions and gags are our own. Anything that differs on purpose is listed here with the reason.
feel with their TUNED DEFAULTS from its current main (github.com/colinwillow/jax, read only; attach it with add_repo, access read).
Not the old copy in this repo's src/, and not from memory. Port the rules and the numbers; the look stays ours.

## The sticks (owner: WEAPONS, pieces/corner/santa/thumbs.js; nobody else edits it)
Left stick: walk. Tap = jump, flick = dodge, as now.
Right stick:
- left / right: turns the camera. Up / down NEVER tilts it. The camera finds its own height (that is what frees up and down).
- UP with a gun in hand: shoots for as long as it is held. He faces away from the camera, a reticle shows in the middle of the screen,
  and the shot goes where the reticle is. Height is found automatically (Cyanide's vertical assist).
- UP, a quick SWIPE with a gun in hand (Colin, Dec 25: "he should just use the weapon to swing and hit shit"): he hits with the gun. Swipe swipe swipe = wide swing, backhand the other way, both hands overhead and down (that one throws them). Same direction and aim assist as with the fists, in the air a string of its own, the slam too. Never a shot during a swipe; the shot starts when the thumb has been up for .17 s, as before. Held right after a swipe = straight on into shooting; swiping while he fires = he breaks off and hits. The start pose comes when the thumb lifts (with fists and cane already when it goes up), because until then it could still be a shot. Heavy guns (gatling, blower, bauble, wreath, crossbow, toaster) are a little slower than the cane and throw farther.
- STEERING THE STRING WITH THE RIGHT THUMB (Colin, Dec 25): only UP begins a string. While it runs (until 1.05 s after the last blow, in the air too) a flick of the right thumb ANY way is the next blow, and he turns there as seen in the picture: left, right, diagonal, back towards the camera. Straight up = as before, the left stick picks, else ahead. The flick wins over the left stick (Cyanide's stick wins there; his own words here: "flick directions with the right stick as well and it will turn the character"). The camera is given back what the flick turned it by; slow sideways drags always turn the camera. DOWN inside a string = a blow towards the camera, outside it is the slide, in the air the slam. The one hit last is kept only when the flick points within 75 degrees of it. `I.flick`, `I.chain` in santa/thumbs.js.
- ONE RULE FOR MELEE (Colin, Dec 25): SWIPE UP = quick blows, HOLD UP = the big thing of whatever is in his hand: fists the hat throw, guns shoot, CANE AND BELL THE SPIN ATTACK ("he should do like the spin attack, right now he just does a stupid little lurch, really weak"). The longer it was held, the more turns (cane 2 to 4, bell 1 to 2, slower and harder) and the further it reaches; it carries him a little ahead, the left stick walks him about while he turns, everything around him flies, the last turn hardest.
- THE WHIRLWIND (let go of down with the stick left or right): he really spins now, 2 to 3 whole turns, low, leaning out, arms or cane flung wide, while he shoots off to that side; then a skid and a dizzy moment that any thumb cuts short. A stroke on a turn trails the fist or the crook, thin and open, never a closed ring before him. Numbers: `SWIRL` in santa/fight.js, poses `whirl_set` in santa/act/arcade.py.
- WRISTS (Colin, Dec 25: "I don't like how his wrist is always bent, it looks awkward and unnatural"): the back of an empty hand is in one line with the forearm, at most 15 degrees, fingers loosely closed, in walk, run, sprint, jump and landing, elf too (santa/index.js). Not where a hand does something: on the ground in a roll or a heavy landing, a blow, crossed arms.
- THE ICICLE is swung like the cane, with its string, air string and spin attack; the star is only thrown.
- HAND GUNS strike as quickly as fists (6 frames from letting go to the contact, big guns 9): `HEAVY.light` in santa/arcade.js. With a gun the start pose begins when the thumb lets go, not when it goes up: up may still become shooting, and the arm would jump 85 cm back and 50 cm forward before every first shot.
- FLIPS OUT OF THE STRAFE (Colin, Dec 25: "if you flick left or right he should do a barrel roll, flick forward a front flip, flick back a backflip"): while the right thumb holds something (a blow wound up, a crouch, a gun firing, a throw pulled back) a flick of the LEFT thumb is a tucked flip that way instead of the roll. He keeps looking where he looked, and what is held goes on: the charge grows, the gun fires along the sight, the ball stays drawn back with its arc. Let go in the air or on the ground = the blow, launch or throw. Another flick in flight = one more turn, two at most. Nothing hurts him for the first .3 s (`P.safe`). Numbers: `EVADE` in santa/moves.js (a little faster and higher than his other game's 5.5 / 6.5 / 6.5, so that it reads from the camera). `P.strafe()` says whether he is held.
- HOW A BLOW LOOKS (Colin, Dec 25: "old arcade style melee where it's very responsive"): start pose at once, a lurch onto the enemy with a smear, contact, everything stands still for a moment, recoil; the next swipe cuts straight in. Fists, cane, bell, guns, ground and air, Santa and elf. The pause menu's fist button goes back to the smooth way (guns always use the poses). Differs from Cyanide on purpose: there a blow is a clip with a hit stop, here it is drawn poses, his wish.
- UP without a gun (fists, cane, any melee weapon): quick swipe = quick hit, swipe swipe swipe = a string, hold = charge, let go = the big one.
- UP held with bare fists (Colin, Dec 25): THE HAT. He takes it by the bobble, whirls it over his bald head and throws it where the camera looks: out in a curve, back in a curve, onto his head. Held longer = farther (6 to 14 m), harder, more hits; it hits on the way out and on the way back and bends to whoever stands there. A wall sends it home early, nothing keeps it away from him. He can punch meanwhile; holding up again before it is back = the haymaker. With cane or bell the hold stays the big blow, with a gun it shoots.
- DOWN swipe: slide tackle. DOWN held (Colin, Dec 25): he crouches, wound up, and steps about with the left stick, always facing where the camera looks. Let go: left stick at rest = straight up, fist first; forward = belly first, flat through the air; left / right = a spin attack to that side; back = the butt slam: backwards onto his backside, on whoever is behind him, he sits there for a beat (the next swipe cuts it short). Held longer = farther and harder.
- **Where a blow goes** (Colin, Dec 25, after playing): a swipe hits where the LEFT stick points, seen from the camera; stick at rest: where he faces; it bends to a near enemy that way, and every swipe of a string can go another way. HOLDING it he turns to where the camera looks and goes sideways and backwards; let go = the big one goes where the camera looks. Fists and cane alike. Slide: where he runs, standing: where he faces. Only guns go to the middle of the screen.
- SPRINT (Colin, Dec 25: "When you hold down your thumb on the right stick he needs to sprint like cyanide"): the right thumb rests in the middle for .25 s while the left stick runs = 1.5 times his run (8.7 m/s; with the sack on his back 1.3). A push to the side then only turns the camera; up or down, or lifting the thumb, ends it. For .4 s after that a jump goes farther, a slide longer, a swipe up hits with a run-up. Key: Shift held; short = dodge. `I.sprint` = the thumb asks for it, `H.P.sprint` 0..1 = how much he does it.
- In the AIR swipes UP are a string of their own, three long: a slap to one side, a backhand to the other, both fists (or the cane) down. Each holds him up for a moment; an enemy sent up by the launch-up can be hit up there.
- LEFT STICK IN THE AIR (Colin, Dec 25, as in Cyanide): it turns him, as fast as on the ground, after every jump, fall, launch-up and air blow, and in the middle of a flip. Not during the slam, the other launches or a hit. Double jump: the stick picks the flip (forward, back, side); circling the stick spins him faster; he always lands on his feet. A FLICK of the left stick in the air = a flip that way with a push, up to three in one jump; the same way again = more spin.
- In the AIR, DOWN held = THE SACK (Colin, Dec 25), if he has it on his back or in his hand: he pulls it over his head with both hands and hangs under it, sinks slowly, the left stick steers. Let go = he falls, the sack is back where it was. No sack: nothing happens. A quick swipe down stays the slam. Works after a jump and after the launch-up. For that he keeps the sack when he jumps, crouches or goes straight up; swipes, slide and dodge still drop it, a bite too.
- AIM ASSIST: he turns onto the enemy the left stick points at (60 degrees to each side, 3.5 m), stick at rest: onto the nearest; keeps the one he just hit; nobody there: a thing in the street. Every swipe counts: up to three made during a blow are remembered.
- In the AIR a swipe DOWN = the slam: a short hang, straight down, stronger the higher he was.
- The third blow of a string is a backhand, once all the way round: it meets everybody round him.
What thumbs.js hands out each frame (fixed names, so that others can build at once):
  I.up       seconds the stick has been held up, 0 = not          I.upEnd    set once on release: seconds held (short = a swipe)
  I.down     seconds held down, 0 = not                           I.downEnd  set once on release after a hold; a swipe sets I.slide as now
Who reads I.up: with a gun in hand assets/weapons, otherwise the melee.
Weapons change only when HE changes them: no automatic swap. Exception, as in Cyanide: sliding through a weapon that lies there takes it.
Grenades (Cyanide 06_audio_input.js "gb" + GTURN, 05_props.js grenadeAim): grab the icon, pull back like Angry Birds; the start of the arc
from his body and the landing spot are shown; pulled to the edge of the screen it goes on turning the camera.
Sticks on the screen: hidden by default, a small glass button turns them on; it is remembered.

## The hand button (owner: YARD, assets/use.js)
One button on the right, in reach of the right thumb, only there while something can be used. PRESS AND HOLD, a ring fills, then it happens:
doors, chimneys, cars in and out, cranks, cookies, talking, reading, presents. Nothing of that starts by itself or by touching it any more.
Automatic stays only: picking up the sack by walking through it (he loves it). Things like dumpsters and doors also open when he hits them.

## Who does what
| who | first | then |
|---|---|---|
| WEAPONS | the sticks above, contract first (20 min) | guns: aim, reticle, no auto swap, slide pickup; the grenade throw |
| SANTA | melee: string, charge, launch-up, slide hits, with fists and cane | his own hit reactions |
| MONSTERS | hit feel: kickback, flash, pieces fly off, small ones in numbers | waves for the lot; the snowman shoves things |
| STREET | things react: cars, dumpsters, ornaments, poles, wires | hit and blast sounds with punch |
| PLACING | the open parking lot, ?lot=1, the place to fight and test | houses popping between near and far; more room to roam |
| DINER | camera: things vanish far too often | two bottles at once in the diner |
| YARD | the hand button and the button for the sticks | every existing use moved over to it |
| HOUSES | the old man's house bigger, chimney where he really comes down | the squeeze itself better |
| HOME | hands that really do it: present out of the sack and set down, cookie picked up and eaten | the garage arms no longer go through his body |
| CARS | no invisible walls for car and sleigh | the elf as a sidekick |
Parked, not cancelled: carolers' fight, order machine, smashing the gingerbread house, laundromat, unfolding presents, Santa's room, tinkerer's yard.

## Done means
Compared side by side with Cyanide, in its numbers (speed, times, damage steps, kickback). Upright 390 x 844, with thumb events, in ?lot=1 once it is there.
Nothing disappears, nothing swaps by itself, no text on the screen. Small pushes to main, one owner per file; ask the owner before touching his.

## Different from Cyanide on purpose: the van in the parking lot (owner: CARS)
Steering, gas, brake and reverse are Cyanide's (12z_drive.js). Different: top speed 9.5 m/s instead of 33, because the lot is 78 m wide; the camera is ours (high and far behind), because it is a tall van and Santa sits on its roof. No boost, no drift, no jump yet.

## Added Dec 25 (Colin)
- **Weapon button:** a tap puts the weapon away (bare fists) or takes it out again; held = all he has and his bare hands (the mitten) to choose from. Put away stays put away until he takes something. `ARM.put`, `ARM.away(v)`.
- **The sack as a parachute in the parking lot:** jump or double jump, then right stick held down. He has it on him folded up (`state: 'pocket'`, assets/sack), both hands stay free on the ground.
- **Tall enemies:** the camera stays high and goes back a little; it never sinks to the ground to get somebody into the picture (assets/monsters/hunt.js `cam`, `tip` >= .15; the fall of a big one in assets/weapons/arm.js FALL).
- **Controller** (pieces/corner/santa/pad.js, buttons as in Cyanide): left stick walks, right stick turns; A jump, X blow, RT held = shoot / big move, LT quick = slide or slam, held = crouch charge, in the air the sack; LB held = throw, right stick up / down = nearer / further; B quick = weapon away / out, held = ring; Y held = use, get in and out; L3 quick = dodge, held = sprint; d-pad down = other thing to throw, right = backpack; START = pause. Driving: RT gas, LT brake. Not yet: the sleigh, the left hand's button, choosing in the pause menu and on the start page.
- **Effects:** outline of star and splinters as thin as Santa's own (tools/strike/sheet.py). See-through: not tried yet.
- **Whoever is hit goes flying** (Colin, Dec 25; `FEEL` in assets/monsters/hitfeel.js): small ones farthest (every second ordinary blow, every heavy one), medium ones on heavy blows, big ones are only shoved back, by heavy blows and every fourth ordinary one. Then they get up and come back. In the air he stays up while he goes on swiping (fight.js, SANTA).
- **Santa talks** (pieces/corner/santa/voice.js, Colin's ElevenLabs voices): grunts when he strikes, jumps, is hit; now and then a line after a kill, a throw, a drink, a hard landing, or when he stands about. `?voice=2` = the second voice, `?voice=0` = off. Talking to people: next.
