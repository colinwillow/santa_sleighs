# WEAPONS AND FINDS (`assets/weapons`, `assets/finds`, `pieces/corner/santa/thumbs.js`)

## Where it stands (Dec 25, 06:15 UTC; stopped until further notice)
Everything is on main. Checked in a headless browser only, never on a phone, and nobody has judged how it feels in the hand.
- **Done, right stick** (`thumbs.js`): `I.up / upEnd / down / downEnd`; the thumb never tilts the camera. Both thumbs at once, the sleigh and the sack's pull were checked with touch events.
- **Done, guns** (`arm.js`: tables GUNS and AIM): numbers out of Cyanide; heading his own, height by itself, sight in the middle of the picture, fire as long as it is held (Cyanide's rifle and rocket fire on letting go; the producer agreed to ours). Sheet: `images/feedback/push/assets/built/guns_1.jpg`.
- **Done, no swap by itself** (`carry.js`, `loot.js`): hand button, or sliding through it, one weapon per slide. Cookies are still picked up by walking.
- **Done, the throw** (`milk.js`: tables PULL, EDGE, VIEW): slingshot out of the button, the view turns at the edge of the screen. Sheet: `throw_1.jpg` in the same folder.
- **Done, the ornament bomb** (`ornament.js`: BOMB; `bang.js`: BANG; `fx.js`: the drawn bits; `milk.js`: KINDS, PIN, BITE): on the throw button, milk is the second kind, the small button beside it swaps them (`MILK.swap()`, key H). `BOMB.cook` 0 = the fuse starts when he lets go, 1 = it burns while he aims. The ball comes down `BOMB.short` before the ring and rolls into it.
- **Smoke, fire and snow dust like the cigar's** (Dec 26, `cloud()` in `fx.js`, numbers in CLOUD): `X.ball({...})` = one small ball that starts tiny, swells, rolls and shrinks away; many of them make a cloud, one draw, and a second draw behind them is the line round the whole cloud, as thin as Santa's. Fire turns to soot (`heat`). `X.add('puff' or 'fire')` still works and makes a handful of balls. Flying lumps are `clod()` in `snowball.js`. Sheet: `smoke_like_cigar.jpg` (first row = before). Not measured on a phone.
- **Done, the milk made new** (`cream.js`: CREAM): crown, blobs, strings, glass, puddle, steam. Whoever runs through the puddle slips (`foe.fall`) and is slowed to .45 while `foe.milky` > 0 (one factor in `assets/monsters/hunt.js`; monsters with a brain of their own there, `extra`, do not slow down). Golden milk is warm cream and a third bigger.
- **Measured** (`?lot=1`, 17 monsters, three at once): 117,390 triangles before, 128,330 with three milks, 135,899 with three bombs on top; working out three bombs costs one frame about 8 ms on this computer. First night: 169,463. Sheet: `bombs_1.jpg`.
- **Weapons hang on his hand joints** (Colin, Dec 25: "This candy cane is not oriented correctly at all"; the rule is jax `docs/WEAPON_JOINTS.md`). The line of his closed fist is `weapon_root_right` -> `weapon_tip_2` (left: `weapon_root_left` -> `weapon_tip`), pointing to his THUMB. `hold.js` measures it once on the body he has (`seat`), so it fits Santa and the elf.
  - **A new weapon for one hand:** a row in `JOINT` (`a` = the point in the middle of the fist, `b` = a point further up the handle on the thumb's side, `face` = the side that looks out over his knuckles) and a row in `HOLD` (`at` = where the fist is, `line` = where `b` points, `over` = where `face` looks, `elbowR`). From then on it follows the hand alone, carried and in blows.
  - **A new gun for two hands:** as before in `HOLD` (`at`, `rot`, `right`, `left`): the gun rides on his chest so that the muzzle is steady, and both hands are put on its handles with the line of the fist on the bar.
  - Pictures: `hands_cane.jpg` (first row = before), `hands_all.jpg`.
- **For later, not begun (Colin: "maybe later like present mines"):** a present he puts down that goes off when somebody comes near. `bomb.js` and `jack.js` are models that could serve; the bang is `MILK.BA.go(at)`.
- **Weak:** the camera rises 1.35 m while he pulls (`VIEW.up`); close to a house a bulb of the light string can hang right in front of the lens. With a two-handed gun the bottle leaves .72 s after letting go. Peak in the first night 169,463 triangles, limit 170,000.
- **Open, not checked:** throwing while he runs or in a crowd. `?lot=1&arm=<weapon>` leaves out the row of weapons (`found` in `arm.js`); plain `?lot=1` has it.
- **Open, not begun:** `TOAST.power` against the night and the tree lot (`toaster.js`); the cane's longer reach in SANTA's string (`arm.js`, `FIGHT.info()`); the moves fling, hang_pull and climb_over in `line.js` (numbers: `corner_santa.md`); Gatling and snow blower icons as one big shape each (`assets/glass.js`); the old hook and bell combo in `arm.js` no longer runs and can go.
- **Parked by the producer:** presents that unfold.

### Every gun has two holds (Colin, Dec 25)
- **At rest** (standing, walking, sprinting; Colin, Dec 27: "he can just hold it down below his side, like a normal pistol down there, but a long one"): right arm hanging at his side, elbow soft, fist round the pistol grip, palm to the thigh, muzzle DOWN AND AHEAD (30 to 46 degrees standing), never back, never through leg or snow. Never on the shoulder. All guns share `rest()`, their rows are in `RESTS` (`assets/weapons/hold.js`); `HANG` = how it swings with the arm, heavy and a little late; speeds in `RAISE`. Check with `node tools/rest_check.mjs santa=3 shotgun` (angles in his own axes, picture with `PIC=`).
- **Shooting**: `ARM.G.aimed` lifts it in .15 s, both hands on it, and .7 s after the last shot (`AIM.lower`) it goes down again. The first shot leaves on the way up. Table: `TWO` and `HOLD.<id>`.
- **Elbows always hang down**, 25 cm or more under the shoulder (the elf: about 15), never up. If a hand cannot reach a handle, move the handle, not the elbow. The left hand holds an upright handle on a hinged iron (`foregrip` in `bits.js`, spot `second`); it folds forward along the gun while he carries it.
- A new gun: spots `grip`, `second`; `foregrip()`; a row in HOLD with `TWO` and one in `RESTS`. Something may fold away at rest: `low(k, parts, state)` in what the model returns, k = 1 at rest (the bauble cannon lays its tree down).
- `ARM.raised` (0..1) says which hold; `H.P.sprint` (0..1) is read for a wider swing.
- The elf has smaller ones (`HOLD.<id>.elf`), otherwise they drag through the snow.
- Pictures: `images/feedback/push/assets/built/guns_two_holds.jpg`.

### Nothing goes through him, and the gun is seen from behind (Colin, Dec 27)
- At rest: "The butt of the gun is actually kind of going through his arm because it's not angled correctly." Belt gun, rifle and crossbow hang with the elbow bent, rolled a little, so that the butt runs beside his forearm; their wrist stays still while the arm swings (`low.wrist: 0`). `WITH=1 node tools/rest_check.mjs santa=3 <ids>` measures each gun against leg, forearm, upper arm, belly and back, standing, turning, walking, sprinting: `fore`, `upper`, `body` have to be below 0. Deepest before / after in cm: rifle 13 in / 0.5 air, belt gun 10 in / 2 air, crossbow 7 in / 6 air, grapple 4 in the arm and 10 in the belly / 12 air both; all others were free and are.
- The pair of pistols: "he's holding them too wide, his elbows would be bent and his guns would be closer together." Elbows down, both in front of his chest at chin height, 37 cm apart (was 1.10 m), the pair a hand's breadth to his right (`HOLD.pistol.pair`) or his head hides them; the kick comes out of the elbow.
- Aiming: he stands at 27 % of an upright picture, the lens 40 cm higher (`BOOM.aim`, `BOOM.over` in santa/camera.js), the two-handed guns at the outer edge of his body, the rifle at his shoulder. The barrel points away from the lens, so from grip to muzzle there are only about 40 px of the rifle, 50 of the belt gun, 45 of the gatling, 40 to 80 of the shotgun; all of them are seen.
- Sheets: `images/feedback/push/guns4/`.

## The wheel (Colin, Dec 27: "The weapon slot IS the backpack")
- One button. Tap = weapon away / out. Held .25 s, or pulled more than 16 px at once = the wheel (`wheel.js`). Throw button held still = the same wheel with ornament, eggnog and (god mode) the golden bottle; pulled = aiming. Left hand's button = the same, mirrored (a second hand gun: there). The small button that swapped the two throwables is gone.
- Big ring: pictures, inner teeth. A small gear between turns the inner wheel the other way (`TEETH`: 60 / 8 / 44, real ratios). The window is the notch: what lies in it is chosen. No end, about five visible, 30 degrees each.
- Thumb turns the ring 1:1 (a little sticky in every groove, `FEEL.groove`). Let go = nearest groove, his, shut. Flick = spins on. Lifted without turning = stays open: tap a picture, or beside it to shut.
- `WHEEL.time(dt)` in the loop of street.html: the game at 1.5 %, back in .15 s; every other sound turned down meanwhile.
- Clicks: `audio/wh_clack / quick / lock`, a real IBM Model F key (long travel), `tools/sfx_wheel.py`. clack = one groove, quick = spinning fast, lock = the last one.
- Controller: B held, right stick or d-pad left / right; d-pad down held = the throw wheel. Keys: X held, A / D or arrows.
- Order = `PACK` in list.js, always the same, so that the thumb can learn it.

## God mode (Colin, Dec 25)
- Switch: pause menu, the round backpack under the big "go on". Remembered (`santa.god`), off by default; `?god=1` = on for this visit. State: `GOD` in `assets/god.js`.
- On: the wheel (below) holds every weapon there is, not only what he has. No button and no page of its own any more (Colin, Dec 27).
- **One list: `assets/weapons/list.js`.** `GUNS` = what he can hold (`extra: 1` = nobody finds it yet, only god mode has it), `THROWN` = what the round button throws. A new row plus a picture of the same name in `ICON` (`assets/glass.js`) is all it takes.
- With god mode on, a weapon is loaded when he chooses it. On the plain street `arm.js` itself comes with the first one.
- Golden bottles: in the wheel of the throw button, in god mode only, and they never run out.
- Not in it, because nothing uses them in a fight yet: present bomb, jack-in-the-box, cookie tin shield.

## The throw button
- `thumb()` in `assets/glass.js`: Cyanide's place, middle 72 px from the right edge and 259 px above the bottom (390 x 844); sideways 114 px from the right, 126 px from the top. The kind button and the hand button lie relative to it. The weapon button is right above it, where Cyanide has its guns (39 px from the right, 337 px above the bottom; sideways 37 and 125 from the top); the other places of the column go up from there, sideways down.

## Straight wrists (Colin, Dec 25: "I don't like how his wrist is always bent")
- Forearm, wrist and back of the hand are one line: at most 15 degrees at rest and carrying, 25 shooting and loading (`WRIST` in hold.js). The solver `arm()` keeps it for every pose by itself: the fist turns round the handle first, then the handle lies aslant in the fist. A new weapon cannot break it.
- Cane, bell, icicle, star: the arm hangs beside the hip, the weapon points ahead and slightly up. The raised hold is only the wind-up of a blow.
- Guns at rest point down and ahead by how they lie in the fist (`RESTS`), not by the wrist.
- A hand that a clip moves and that holds something: `straight(B, side)` from hold.js (his ball and bottle, milk.js). Empty hands: the clips (santa).
- Blows with a gun (santa/fight.js): `FIGHT.gun` true = no shot, `G.swung`: his arms belong to the clip, the gun stays in his right fist. `ARM.G.front`, `ARM.G.butt` (Vector3 in the space of `weapon_root_right`), `ARM.G.heavy`.
- Sheet: `images/feedback/push/assets/built/wrists.jpg`.

## Hand guns (Colin, Dec 25: "big fat pistols and double pistols")
- One in the right fist. **Taking another one puts it into the left hand**, same kind or mixed (Cyanide's DUAL BY PICKUP). There is no pickup for a pair. A third of another kind changes places with the one that differs. A pair counts as ONE weapon of the two he carries; the button brings both out, any other weapon puts both away.
- `fist: 1` in `GUNS`; a row in HOLD with `fist`, `at`, `throw` (what the shot does to the arm) and `wall`; a row in JOINT. The left one is the same row in a mirror: `hold(H, id, { hand: 'Left' })`. State: `ARM.pair` = { r, l }, `ARM.off` = the left one while it is out.
- Not shooting: no pose at all, his arms swing with the walk, the guns go with the fists. Shooting: arms straight out at the sight. Each hand has its own rhythm, damage, sound and kick; with two each hand is a quarter slower, so both together do 1.6 times as much as one, and never at the same moment.
- They never run empty. A throw: the left gun hangs at his belt meanwhile.
- Blows: `G.front`, `G.butt` for the right (space of `weapon_root_right`) and `ARM.off.G.front / butt` for the left (space of `weapon_root_left`).
- `cannon`, the alarm clock cannon: one walnut a second, power 1.8, throws whoever it hits. Sheet: `images/feedback/push/assets/built/cannon.jpg`.
- `stitch`, the sewing machine: nine coat buttons a second while held, power .6 (counted like the Gatling, in seconds of steady fire: `stream`). Wheel, needle and reel move with every shot. Sheet: `stitch.jpg`.
- Measured on one gnome 3 m away, seconds: Gatling .8, cannon 2.1, two cannons 1.4, sewing machine 1.7, two .9, mixed 1.35.
- Found so far: in the row of `?lot=1` (two of each) and in god mode. Not in presents yet.

## Looking one way, walking another (`stride.js`)
One piece for the guns and for the throw: whoever aims says which way he looks (`stride(H).faces`), his legs step backwards and sideways (`legs_f _b _l _r`). While the thumb holds a bomb or a bottle out of its button he faces the bow (also with the thumb back in the middle), until it has left his hand or the thumb lets go in the middle. With empty hands, cane, guns, and for the elf. `MILK.face` = that way, or null. Sheet: `pull_strafe.jpg`.

## The wind-up of the throw (`milk.js` COCK)
As in Cyanide (THROW.cock): the pin is out, then the throw's own clip is played to .33 s and held there while the thumb pulls; letting go plays it on from exactly there (the ball leaves at .53). A full pull leans him back `COCK.lean`. No fixed pose any more. While one hand throws, the hold of the other hand's weapon leaves his chest to the clip (`G.loose`). Sheet: `throw_windup.jpg`.

## The arm that carries something (`hold.js` CLIP)
Colin, Dec 25: "in the air he should be doing the motion, when he's running it should be doing the motion." A pose only counts while he stands still, aims, loads or strikes. As soon as he moves or is in the air, shoulder, elbow and hand belong to his clip, in and out of it in `CLIP.t` s; the thing goes along in his fist. Big guns: `CLIP.heavy` of the clip's way, a little behind it. Wrist at most 15 degrees. What he carries by one end goes out to the side when it would touch his leg, his belly or the snow (`keepOff`).
Upper arm, radians from furthest forward to furthest back in a run: empty hands 1.94, cane 1.94, bell 1.94, cannon 1.94, tape 1.94, Gatling 1.33 (before: cane .06, Gatling about .6). Left arm 2.39. The elf: empty 1.88, cane 1.86, Gatling 1.01. Sheet: `carry_arm.jpg`.

## The boxing gloves (`gloves.js`, `GUNS.gloves` both: 1)
Colin, Dec 25: "big Santa gloves where he basically just does big punches and melee launches". A pair, each .5 m wide (his size x 1.12, the elf x .6): red leather with cracks and patches, fur, laces; at the wrist a steam piston between two rails, a bed spring, a ratchet, a valve and a gauge that looks back at him. Always both together, one body per hand (`ARM.G`, `ARM.off.G`), one icon. They have no pose of their own: they sit on his fists, whatever the clip does. Hands count as bare fists for `santa/fight.js` (`hands()` = 'fist').
- By themselves: a blow winds up = front drawn back, spring squeezed, ratchet turns, needle climbs; the hit = the glove farthest ahead shoots out .34 m (both when level), steam, then back in five clicks.
- For the moves: `ARM.id === 'gloves'`; `ARM.gloves.cock(0..1, side)`, `ARM.gloves.punch(side)`, `ARM.gloves.reset(side)`, side = 'Right', 'Left' or nothing for both. Whoever calls them has the engines to himself for .7 s.
- The slingshot: the ball lies between thumb and palm of the left glove (spot 'ball').
- Row in ?lot=1, god mode, ?arm=gloves. Sounds: Cyanide's blast higher, ca_hiss, ms_clack, hm_tick. Sheet: `gloves.jpg`.

## The bow of a throw (`milk.js` BOW, MILK.air)
Colin, Dec 25: "it needs to come out of basically his chest ... and a little bit in front of that so it's not intersecting, and then go up from there. It's drawn behind him so that it's not drawn over him." Built like Cyanide's guide (05_props `tarcSet`, 05s `thgDraw`): soft dashes 5 cm wide that flow along the true flight and fade out half way; the start is led out from in front of his chest, height from where he stands, never from his clips. The world and he cover it (depth test, also with the sharp layer of `sharp.js`), nothing of it nearer than half a metre to the camera. Every throw stays in the air at least `MILK.air` (.62 s and .02 s a metre), so a short one goes up as well. The ring shows where it lands. Sheet: `throw_arc.jpg`.

## Two hands, two buttons (docs/HANDS.md step 1)
`arm.js`: `hR`, `hL` = what belongs into each hand, `putR`, `putL` = put away; `arrange()` makes the hands so. Everything that fits in one hand (`fist: 1` or `one: 1` in list.js) has a second, mirrored body (`hold(.., { hand: 'Left' })`). `ARM.id / G` = the leading thing (a gun, if there is one), `ARM.off` = the other. For others to read: `ARM.hands {r, l}`, `ARM.striker {k, side, G}` = what a swipe hits with, `ARM.shoots`, `ARM.grey`; `ARM.pick(k, 'r' | 'l')`.
Left button (`weapon left`, d-pad left): a thumb that slides off it within .26 s walks, and with a big gun in both hands it is gray and only walks. Throwing and drinking: always the right hand; its weapon goes behind his right hip and comes back (`G.tuck`). `?arm=hook&left=bell`. Still SANTA's (fight.js): the left arm's own blows, cane plus gun = the cane strikes. Sheet: `two_hands.jpg`.

## Two guns, two directions (docs/HANDS.md step 3, `arm.js` WAYS)
Off at first; switch in the pause menu (`santa.twoways`), or `?ways=1`. Held up with a hand gun in each hand: running to a side, the arm of that side goes out there (.4 to 1.9 radians from the sight, never across his body) and shoots that way, helped to the nearest enemy within .6 radians of the stick; the other one keeps the sight. Standing, ahead, or towards the camera: both at the sight. `G.out / G.rise` in hold.js turn the raised arm round its shoulder as a whole; it only fires when the arm is there. Sheet: `two_ways.jpg`.

## Snowballs (`snowballs.js`, the ball itself `snowball.js`, the moves `pieces/corner/santa/act/snow.py`)
Always in the weapon ring, both hands, not counted among what he carries. `?arm=snowball`. Colin, Dec 26: "throw snowballs like a fucking maniac ... charge up a snowball and it gets bigger and you throw it." The snowball GUN comes later.
- **Redone after Colin played it** (Dec 26: he liked taking the snow off the ground, the size, the big throw; not that a swipe hit nobody, and not the ball growing over his head by itself). All numbers: STORM, PUSH, CARRY, BALL at the top of snowballs.js.
- **Swipe = a blow**, always: fists, or the cane / bell in the other hand (santa/fight.js, `throws`). Never a ball.
- **Up held = one ball after another**, slowly at first (.42 s apart), quicker and quicker, .075 s after about four seconds (STORM.warm; Colin: "progressively get faster instead of immediately being super rapid fire"); a pause under .7 s keeps the speed; near the top his cap is off his head. A short press = one ball. He runs freely. A ball lands on whoever stands within BALL.help beside the line, small ones in the face.
- **Down held = the big one**: he packs a lump before his feet (PUSH.pack) and rolls it with both hands; it grows with the metres it goes (PUSH.grow), 0.92 m at most after about 7 m; standing he rolls it to and fro, about 4.5 s. The left stick steers, the bigger the slower and the wider the bend. In deep snow a bare furrow stays behind. Whoever is in the way gets hurt (PUSH.hurt). **Let go** = it stays there (rolls out half a metre at most) and is a body of its own (`bigball.js`). In the air down stays the sack.
- **The big ball lies in the world** (Colin, Dec 26: "kind of like a rocket league ball but rolling"; tables SMACK, BODY, MEET in `bigball.js`). Every blow of santa/fight.js meets it (`S.balls`, a target like a monster; a monster in reach comes first): a swipe rolls it, the last of a string and charged blows send it through the air; bare hands shove with belly and shoulder, cane low and far, bell high, gloves farthest; slide, slam and launch too. It rolls down slopes, bounces, grows in deep snow, wears on bare road, bursts straight into a wall from 11.5 to 15 m/s. Small ones roll along on it, big ones throw it back, Roger is knocked over unhurt (`ROGER.throw.knock`). He cannot walk through it, he pushes it slowly. Three at most, the oldest crumbles. Down held before one = he takes it up again.
- **Up held before it = he lifts it, aims, let go = he throws** (Colin, Dec 26: "press and release so you could pick it up and then really aim it"; table CARRY). .4 to .7 s up, then he walks slowly under it, the right thumb turns view and aim, the bow and the ring of the grenades show where it lands, 1.2 s to a full charge (he leans back, it trembles). Let go early = a short toss. A dodge, a jump, a hit or another weapon: it drops in front of him. No big ball at arm's length = the barrage. With a cane or bell in both hands up stays the charged blow, also at the ball.
- **His hat in the storm** (Colin, Dec 26) lifts after about 1.5 s of throwing (trembles from .6 s on) and belongs to the hat's own brain now: `pieces/corner/santa/hatlife.js`, table LIFE.storm. This file only tells it how hot the throwing is and when a ball leaves.
- **Palms on the snow**: `onto()` looks for the nearest snow his arm reaches on the real lumpy surface, `RI.hand` puts the palm there. Measured from .5 to .92 m, standing and walking: 1.2 cm as a rule, 4 at most (the hand that reaches back). Sheet: `bigball.jpg`.
- How his body does it: `sb_push` has one pose for each size of the ball (hands, back), his own walk keeps the legs, `stoop.js` sinks the hips while the feet stay where they are, `hold2` keeps each hand on the turning snow. Nothing turns the shoulders.
- **The throw is a real one** (Colin, Dec 26, on the old one: "absolutely atrocious hyper weird extension"; the elbow bent round a wrong axis and up to 161 degrees). `snow.py` takes the arm from Mixamo's Throw: during the throw at the same angle in space, else against his bent chest; the left one is its mirror, half a round later. `sb_fury` = the same arms from the middle of the speeding up on (STORM.fury) with a quiet body. Every hand-made pose now bends the elbow only round its real axis (`arm()`), the live hands on the big ball come from the one rig (santa/rig.js).
- **Whatever he carries** (arm.js, after all holds): `RI.unroll` of the one rig (santa/rig.js) rolls both upper arms back onto the hinge of the elbow; hand and thing do not move. Measured with `?rig=1` for eleven weapons, resting, aiming, running: the right arm was 79 degrees off with every one of them, now 0 to 5. `?unroll=0` = as before. Sheet: `arms_carry.jpg`.
- **The check**: `python3 -B snow.py ...` prints for every sb_ move, both arms, every frame: fold of the elbow (20 to 130 degrees now), how far off its axis, how far the upper arm is from the nearest pose in 35 recorded clips (Santa 19 degrees at most, elf 34), biggest turn in a frame. The third file, for both bodies: `HANDS=1 python3 pieces/corner/santa/clips.py <body.glb> <retarget-anims/library/clips> out.glb thr=Throw obj=Throw_Object ref0=Pick_Up_Item ...`.
- **The bored snowman in the yard** throws back only after he has been hit (BACK.sulk seconds later), out of the fork of his stick arm.
- **Two hands**: a ball in each (from the ring at once) or one beside the cane / bell (left button: cane): half as fast, up throws, a swipe is the cane's. A hand gun and a snowball never together.
- Not in the game any more: the fan of five, growing over his head. `?slope=1` still throws by flicks (`flicks: true`).
- Under a roof on a bare floor he has six; a refrigerator nearby fills them up; nothing left = he pats his pockets.
- Hits: `how.kind = 'snow'`, power .55: four are one blow. In monsters/hunt.js and hitfeel.js such a small one breaks nothing off and leaves no scar. Face: blot + `foe.blind`. Lumps, powder and blots only, never the milk's splash. Windows: small ones crack, big ones smash. The old man's yard and Walter hear it (`S.loud`, RAGE).
- BACK: gnomes and the snowman throw one now and then, slow; a swipe in time sends it home. `ARM.SB.throwBack(foe)` for tests. Sheet: `snowballs.jpg`.
- **The big ball** (`boulder()` in snowball.js): bulging handfuls, painted blue-green patches, long brush strokes along the bulges; twigs, bottle caps and a gnome's hat stick to it from a certain size on (BITS), in their own size, and turn along. It crumbles while he trembles. While he rolls and heaves it the camera goes back, up and aside (`C.load` 0..1, `CAM.load` in santa/camera.js), so that the sight stays free on the upright phone.
- **People** (`globalThis.FOLK`, filled by people/person.js): a ball bursts on them, in the face too, and they are as loud about it as always: the old man shakes his fist, the neighbour cowers. Walter wakes up and gets madder with each one.
- **In Walter's house** the snowballs are the only weapon that runs (street.html steps ARM there for them); `userData.keep` on a mesh = houses/swap.js leaves it in the picture. Six balls, a refrigerator (a solid with fridge in its name) refills them.
- Triangles / draws at the peak: street upright 209,000 / 116 without snowballs, 223,000 / 128 in the frenzy, 233,000 / 144 with the biggest ball; lot sideways 113,000 / 107, 127,000 / 119, 152,000 / 126. Sheet: `snowballs_2.jpg`.
- After the redo: street sideways 142,000 / 67 standing, 160,000 / 87 rapid fire, 166,000 / 87 rolling; lot upright 54,000 / 49, 76,000 / 59 rolling, 106,000 / 83 heaving. Sheets: `snowballs_3.jpg`, `snowball_throw.jpg`.

## Health and milk (Dec 26, `hurt.js`, `swig.js`)
- No bar: hat off, shirt torn (now also bent, heavy breath, the rim of the picture darkens), third hit = he sits down hard, stars for 2.4 s, gets up with the LAST third (shirt still torn). As in Cyanide only the shield (his hat) comes back by itself, the rest has to be drunk or eaten.
- A swig gives one step back: `ARM.HU.heal()`. `MILK.GL` = the swig: `want()`, `on`, `level`, `drunk`, `wild()` (asked by fight.js `land`). Numbers: SIP, DRUNK, BLUR.
- The double picture: the finished frame is copied once and drawn over itself with five samples, 1 draw, 2 triangles, only while it shows; hung round `SHARP.draw`.
- `bottleGrip.step(e, k, f, lips)`: with `lips { at, up }` the bottle's opening goes to that place, whatever the clip says. Sheet: `images/feedback/push/corner/milk_heal.jpg`.

## THE SNOW CANNON (Dec 27, `snowblower.js` = the gun, `blizzard.js` = what it does, `tools/sfx_snowcannon.py` = its sounds)
Colin on the snow gun before it: "this is just shooting little snowballs. I would never use this. I want to use the shotgun or the double pistols." He wants "wild and fun and tactile and big and dramatic and explosive". The bar: docs/LOOP.md, last part. Row `snowblower` has `tool: 4, storm: 1`: arm.js only aims and holds, everything else is here.
- **Up held** (STORM2): howl .22 s, then heavy balls one by one, .15 s apart, after 1.5 s .07 s. Ball .15 to .215 m. He walks half as fast, boots slide back a little with each, hat, beard and belly shake; the hat lifts. 110 balls, then the auger sucks the hopper full in .85 s; it also fills by itself. Barrels steam afterwards.
- **A hit** (HIT2): burst, thud, `foe.hit(.34, .., { kind: 'snowstorm' })` and `foe.chill(.24)`, whoever stands within 1.15 m gets .45 of it. Lumps stay: 16 s on walls, cars, lamps (they go along with what moves), 3 s on somebody. Three instanced draws, at most 150 lumps.
- **Frozen** (assets/monsters: `foe.chill`, `foe.ice`; agreed Dec 27): the next hit with anything breaks him; `S.frosted`, `S.shattered` here make sound and ice, the pieces hit whoever stands within 2.3 m (BREAK). His aim goes to whoever still moves (`mark` in arm.js). A small one that has stood frozen for .8 s is carried off by the next ball in its lump (CARRIED), knocks others over, sticks to a wall for 1.5 s, breaks.
- **Down held** (ROCK): the snow round him flies into the mouth, a bare patch stays (window.MUSH), a ball swells at the muzzle, 1.35 s to full. Let go = a boulder through `bigball.js` (so it rolls on, takes small ones along, bursts), radius .32 to .93 m. A full one throws him on his backside: `FIGHT.sit(k)` (santa/fight.js, the move he has for down + left stick back).
- Look: `street.html?horde=1&arm=snowblower`. In the console `BLIZZARD` = live, heat, fill, charge.

## THE SHOTGUN: the gun the others are measured by (Dec 26, `shotgun.js`, `buck.js`, row `shotgun` in `list.js`)
Colin: "I want them to feel really really tactile and effective and crazy"; "normal guns like a shotgun and rifle, pistol, and then Santa takes them back to his shop and upgrades them". So: a NORMAL gun first, invented, no real make, honest wood and steel; the workshop makes the crazy one later.
- **In one frame**: paper star, light on him, floor and walls (`X.light`), crack + blast + belly + tail (short inside, long outside), the kick, what the eight pellets met. A pellet does not fly, it is there.
- **Numbers from Cyanide**: 8 pellets, full to 4 m, a fifth from 15 m on. All pellets on one enemy are counted together: from `BUCK.big` (.55 of a full barrel) he is thrown and loses a lot, from `some` he is knocked back, below it stings. Hit kind `lead`.
- **For the next guns**: `BUCKS.kick(dir, strength)` (boots, hat, beard, lens), `BUCKS.thump(seconds)` (the short stop, `FIGHT.halt`), `BUCKS.mark` (holes that stay on things that move). `B.gust` is the wind hat.js blows into hat and beard.
- **Marks**: 11 in `shots.js` = boards shot through, raw torn wood along the boards.
- **Filling**: `REL` in shotgun.js has the stages, `filling()` in buck.js their sounds. A roll or a swipe cuts it short (`BK.cut`): shells already in = full, else what was left, and he starts again afterwards. Empties lie where they fell, `BUCK.lie` of them.
- **Hold**: at rest beside his right leg (`RESTS.shotgun`). With the bag in his left hand: from the hip with one arm (`HOLD.shotgun.one`, `ONE` in arm.js): it throws the gun up and him round, spreads 1.5 times as wide, pushes 1.6 times as hard; he jerks it open and shut with the wrist.
- **Idea, not ordered** (Colin, Dec 27: "could be kind of fun, but maybe later"): after the last hit he spins the shotgun round his finger like in a western.
- The nutcracker with his mouth shut hardly moves when shot: that is his own fight (`nutfight.js`), not the gun.

## A gun he has in his hand already (`ARM.adopt`)
`await ARM.ready(k)`, then `ARM.adopt(k, matrixWorld, side = 'Right')`: it glides from that place into the hold in .3 s and the one that was shown can be hidden in the same frame. False = not now, ask again next frame.

## THE AUTOMATIC RIFLE (Dec 27, `rifle.js`, `round()` in `buck.js`, row `rifle` in `list.js`)
- 10 rounds a second, 30 in the tin, first one where he aims, then it opens (`cone`). Shooting drops the bag (both hands). Counted like the Gatling, in seconds of steady fire: the tree monster took 48 rounds.
- `round()` is for every gun that fires single bullets (`lead: 1`, `heard` = its sound): star, stroke, case that flies out, falls and stays (60), gust in beard and hat, picture jumps a little (`ROUND`). What it does to walls and things is the shotgun's `lands()`, one bullet = 1/11 of a barrel. The echo is heard once, when he lets go.
- Filling 1.7 s: tin out, new one from his bag, bolt pulled over the top (`HOLD.rifle.reload`, `REL` in rifle.js).

## THE BELT GUN (Dec 27, `belt.js`, row `belt`)
- 12 rounds a second, 100 in the lunch box, everything 1.8 times the rifle (`shake`); he walks at half speed while it runs; cases fall below and pile up. `heat`: glows after about 60 rounds in one go and then opens wider (`loose`), cold again in 6 s. Filling 2.4 s: cover, chain, cover, bolt.
## THE FAT PISTOLS (Dec 27, `pistol.js`, row `pistol`)
- `pairs`: whoever has one has both. They fire in turn, each has its own ten rounds and is filled by itself (`fills` on the hold, arm.js), the other one goes on meanwhile. With the bag only the right one; the left hangs at his belt.
- Rifle, belt gun and pistols are `extra`: only by address and from god mode so far, nobody finds them yet.

## THE BURNING EGGNOG (Dec 27, `nog.js`: NOG, LIGHT; the hand and the button are in `milk.js`)
- Replaces the thrown milk everywhere (same button, same swap with the ornament; the kind is still called `milk` inside). Drinking is untouched. Two bottles hang at his belt while it is chosen: yellow, checkered rag, cinnamon. `?throw=nog` starts with it.
- Belt, cigar (`SPARK` in milk.js: rag end at the tip of it), arm back, throw: about .4 s after a tap. Held: he looks at it at 4 and 5 s, throws it by himself at 6 s (`LIGHT.hot`). A shot or a blow in between: it falls and breaks, no bang.
- The bottle lies in his fist by its belly (`bottleGrip.step(1, k, f, 'hand')`), so the rag looks out at his thumb.
- Bang: `near`, full to `middle`, then down to `edge`; ice and snow `twice`. Puddle: `burn` s, dark wet patch `wet` s, `most` at once. One draw for the ground of each, one for all flames.
- Burning (`after` s): soot scars, crumbs of coal. Small ones run (`foe.goal`, `foe.panic`: a gnome forgets that it only moves unseen) and fall apart at the end (`last`). People and animals only hop aside. He himself: the hat flies, the boots smoke.
- Not in: the snowmen's front yard and drifts melt only as far as `MUSH.slam` and the patch go. The bottle of the opening (when the game starts on the porch) is still milk.
- Sounds `ng_*`: `tools/sfx_nog.py`. Sheet: `images/feedback/push/nog/nog.jpg`, film `nog.mp4`.

## Lead always answers (Dec 27)
- A full barrel up close (`kind: 'lead', big`) is never swallowed. The nutcracker with his mouth shut (`LEAD` in `assets/monsters/nutfight.js`): the first shoves him 1 to 2 m, rocks him, a piece flies off (`worn.shed`); a second within 5 s breaks his mouth open for 2.5 s, long enough to load and shoot into it. It costs him little life. Bracing, whirling or changing he is shoved half as far.
- Tough ones that are still getting up, and the three carolers while nothing can hurt them: jolt and splinters (`hunt.js`).
- The shotgun with one shell left: the trigger cuts the swap short and that barrel goes off at once.
- The crossbow rests beside his right leg like all the others (`RESTS.crossbow`).


## Fire, light, tracers (Colin, Dec 27: too tame beside Cyanide, "very, very blaster, dramatic")
- `BUCKS.blaze(mz, d, size)` in `buck.js`: one tongue of fire ahead, two to the sides, sometimes one up, a star in the middle, all torn anew every shot (kind `jet` in `fx.js`), and a lamp that lights him, the snow and the nearest house. All lead guns, the shotgun, the Gatling and the hand guns use it. The first round and every fifth (`ROUND.big`) burn bigger.
- Tracers: `ROUND.line`. They were there before but never seen: `drag: 0` divides by nothing in the shader; `X.add` keeps it at .02 now.
- Under the crack lies a deep blow (`sg_low`), with the first round and every third.
- Belt gun: `shove` pushes him back while he stands, 28 cm in two seconds, his heels leave tracks. No shot moves the camera.

- **Never dark between two rounds** (Dec 27): `EMBER` in buck.js keeps small tongues and a weak lamp at the muzzle while an automatic fires. They sit where the last round left (`mouth`), carried along with him: at that moment of the frame the gun itself is not in its final place yet.
- **The kick in his body**: every shot calls `H.B.jolt?.(k, yaw)` (his belly, braces and belt bottles, pieces/corner/santa/kick.js). Shotgun .8 / 1, belt gun .75, pistols .4, rifle .35, each automatic round times .6 to 1.3 so that it shivers and does not hum. Measured: shotgun 5 cm, belt gun 1 to 5 cm, rifle 1 to 2 cm.
- **All smoke is the drawn sheet of his cigar** (assets/smoke/1_globes.webp), tinted by each puff's own colour, no line round it: `PUFF` in fx.js, also used by cars/drive/coupefire.js. Tongues at a muzzle stay within some 35 degrees of the barrel, wider ones seem to shoot backward when seen from the front.
- **Eggnog flames** (nog.js): the whole part of a flame's number is its shape: 0 slim, 1 low and wide (rim), 2 tall and forked (three in the middle). Tips tear off, the foot is round and stands 3 cm over the ground, or the road cuts it straight.
- **Smoke for everybody: `assets/weapons/puffs.js`.** `puffs(n, colour)` is an InstancedMesh of drawn puffs (his cigar's sheet; set matrix, colour, `age[i]`, then `aged()`), `cardOn(part, age, colour, r, i)` hangs one on a part of a model. Used by soot, ash, the smoke sign, the kettle, the diner's chimney and waffle iron, the flying sleigh (cough, presents, jets, take-off) and the club's grate, the manhole, the far diner, the dust of a breaking house (camper, old sleigh and swan sleigh stay as they are).
- **`F.flock(n, make, 1)`**: the last 1 = he holds, wears or throws it, so it is drawn in his sharp layer on a slow phone (`userData.sharp`). Without it, it goes pale and coarse beside his glove. No smoke out of triangles any more. Crumbs and splashes (light tones in `soot()`) use only the sheet's last pictures.

## How his fingers lie: worked out beforehand
`assets/weapons/grips.js` (made by `node tools/grips.mjs`) holds the finger joints for every pose of every gun. After changing a hold or a handle: run the tool again. Forgotten: nothing breaks, that grip is worked out when the page starts, as before.

## Ideas from Colin, not built yet
- **Burning milk** (Dec 27: "since he has a cigar lit, what if for one of his attacks he lights the milk and it's like a Molotov cocktail … it burns, that could be kind of fun … I don't know that we need to build it"): rag in the bottle neck, he holds it to his cigar, throws, a burning puddle that melts the snow. Producer's note: a hold on the milk throw instead of a tap would be the natural place.
  Dec 27, later, Colin: "if instead of milk he was drinking whiskey then we could throw Molotov cocktails, like a high octane Santa. I love the milk, but it almost doesn't make sense, why would milk hurt anything? But if it's whiskey and you light it on fire with your cigar, it freaking explodes." Decided Dec 27 ("do the burning eggnog"): milk is what he drinks, what he throws is EGGNOG, home-made and far too strong. BUILT, see below.
- **Gun spin** (Dec 27, "maybe later"): he twirls the gun round his finger.
