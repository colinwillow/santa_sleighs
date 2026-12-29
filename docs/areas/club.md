# THE NORTH POLE (the club)
Idea and pictures: `docs/CLUB.md`. Play: `street.html?club=1`, tile "The North Pole" on the start page. Set: `assets/club/`.

| file | what |
|---|---|
| `plan.js` | all measures: room 11 x 10 m, ceiling 2.95 (`TALL0` 3.2 = the house from outside), floor lies .3 high, catwalk `CAT`, back stage `BACK`, armchairs `CHAIRS5`, the bar on the right (`BAR.at(s)` = metres along it), stools, lamps, tables, door, windows, spotlight |
| `shell.js` | walls (each a part of its own, the camera takes away the one it stands behind), floor, ceiling, windows, door |
| `bar.js` | counter, foot rail, six stools, glasses and bottles |
| `floor.js` | catwalk and stage, steps, armchairs, four spot lamps, booth, the two doors, the signs |
| `glow.js` | bulbs that chase (`GLOW.dead` = how many are dead), light in smoke, the picture in the wet boards; three shaders, no lamp |
| `stage.js` | two candy cane poles, microphone, tinsel curtain (8 panels), spotlight, snow machine, sweater pile |
| `things.js` | milk taps with cows, shelves, pianola, light strings, posters, betting board, coats |
| `fill.js` | what fills the room: low lamps and their picture in the counter, ceiling (stains, missing tile, garlands, fan), two tables, chairs, machine with single mittens, mop and leak, floor litter, things on the counter, Roger's place |
| `dive.js` | what makes it a dive: jukebox, claw machine, pinball table, photographs, reindeer, fish, pay phone, heater, pennants, fringed lamps (`lamp0..7`, one that comes between camera and Santa goes away), mirror ball with its moving spots |
| `dusk.js` | the light before the house, painted on when it is built: everything outside goes dark teal, then each triangle near a lamp is lit or not (hard edge); on the big walls and the pavement the pools are shapes of their own. `LAMPS` = the sources. The five real lights in `front.js` only add what falls on people and what flickers with the sign. The sky goes down to 66 % while Santa is near (`U.uSky`, back to 1 every frame) |
| `guests.js` | who is there: `ROW` = the three dancers' stools (taken for Santa), the corner booth and Dale. Loads everybody when Santa is 12 m away. Snowman, Eddie and Walter are gone since "Sad" |
| `elves.js` | corner booth `NOOK`: red bench, Dale behind the menu (built from parts), four laid-off elves: Colin's elf sat down once, merged into two draws, only the heads turn. Fewer triangles: `elf_sit*.bin`; worn clothes: `pieces/corner/people/elf_work.py` |
| `sad.js` | the tube over the bar (`TUBE`): a fit every 5 to 11 s, at most three flashes a second, and the tune slows to 80 % and comes back. `A.club.sad.fit(s)` makes one |
| `light.js` | the light, painted on once (`assets/diner/light.js` does the work, now for any room) |
| `room.js` | puts it together, what moves by itself, camera |
| `play.js` | what one can do: milk, spotlight, pianola, snow machine, the act, breaking things |
| `front.js` | the outside, and `club/club_far` (only the front, for when he is somewhere else) |
| `plates_ask.py`, `plates.py` | the painted surfaces |

Places for Gloria: spots `gloria_mark` (the tape cross) and `gloria_curtain` (behind the curtain).

Places for Roger (`docs/ELF.md`), at the dark right end of the bar, nobody there yet: `roger_seat` = top of the telephone books on the high stool, 1.02 above the floor; `roger_next` = the free stool beside it (`seat7`), Santa can sit there now with the hand button. In front of the high stool: six small glasses, a napkin, a pen (part `litter`).


## To do in there
- **Bar stools and booths** (diner too): he climbs, `assets/diner/climb.js`; each hand and foot that carries him stays where it is. While he sits the camera goes round to his right (`VIEW` in `play.js`), during the act so that the stage stands free.
- **Milk:** hand button on the stool = he slaps the bar, the machine pours, the glass slides, he catches it. The second of every three goes past him and breaks, a new one comes by itself. Every glass: more swaying, a hiccup, `CAM.swim`; after every third he nearly falls off. It wears off, and on his feet he is always sober.
- **THE BARKEEP** (`barkeep.js`, Dec 29; Colin's own model, `pieces/corner/people/barkeep.py`): behind the bar at s 1.8. No clips, everything is set per frame: wipes his mug, holds it up to the lamp, both fists on the bar, brows only when Santa comes. Since he is there the milk is his: Santa sits down on stool 0 or 1, a bottle is put down unasked and shoved, it stops in front of him (`VIEW.serve` = the lens looks past Santa at him meanwhile, then turns to the room as before); the empty one goes back and under the bar. No slap, no miss any more; if he fails to load, the old way with the pouring cow is still there. Shot or a monster IN the room = down, then skull and eyes, then he wipes on. Numbers: `KEEP`. Silent: his eight drawn mouths wait under `talk` in `WHO` (santa/body.js), rename it to `mouths` when he has a voice (12 MB).
- Far houses and kerbs outside are not drawn while Santa and the lens are deep in the room (`outside` in `guests.js`): what one sees through the panes is painted. 13,600 triangles.
- Measured upright, Dec 29: standing 158,000 to 169,000 triangles, 75 to 90 draws, seated 169,000; 139 MB of pictures at the highest moment (`tools/mem/gpu.mjs`).
- **Spotlight:** hold the hand button under it. **Snow machine:** kick it, then four flakes. **Pianola:** on and off; it starts the act, too.
- Glasses, bottles, jug, hat and the four chairs fly, glass breaks; they are back when he has gone out.

- **Pinball:** hit it, or the hand button: it rings, flashes, a ball runs. **Claw machine:** hand button, one try: it grabs, lifts, drops.
- **Guests:** when he comes in the talk stops and they look up; they drink, nod off, duck when he fights, clap tiredly after the act (`A.club.clap()`).

## The act, and Gloria
`A.club.show()` starts it: curtain, light, cough, one strand falls. When her model is there: `A.club.star = { come(A, mark, curtain), step(dt, t), gone(), time }`: come = the curtain is open, with her two places, step = every frame, gone = the end, time = how long she stays; then no strand falls. `A.club.pile(n)` = how many sweaters lie there, 1 to 5. She stands on spot `gloria_mark`, waits on `gloria_curtain`.

### Her body (step 1 of 4, Dec 26): `pieces/corner/people/gloria.js`, `?who=gloria`
- Made by `gloria.py` out of `models/raw/gloria_open.glb` (Colin's, never changed), clips in `gloria_clips.txt`, commands at the top of the file. In his own pose she looks exactly as he made her; only what moves is ours: bone axes like our other people, the trunk bends evenly, bangles, bows, buckle stay whole.
- `const p = await gloria(S, { at, yaw })`, then `p.go('walk')`, `p.walk(x, z, dt)`, `p.face`, `p.step(dt)` as with everybody (person.js). Clips: stand, walk, shuffle, twist, swing, yawn, bored, sit. The dances of her number are a file of their own (next chapters: THE NUMBER).
- `HANG`: belly, seat, hat, earrings, a spring each. Her chest and hair are firm on purpose.
- She can be hit like everybody (struck.js) and has the two lighter lists of triangles (`far.bin`).
- Next: the act (`A.club.star`), then knitting at the bar. She is in the club since step 3.

### Her number (step 3 of 4, Dec 26): `pieces/corner/people/gloria_act.js`
- `assets/club/guests.js` loads it when somebody comes near and hangs it in as `A.club.star`. Everything is a table at the top: `WAY` (where she stands), `CLIP`, `PULLS` (the four sweaters, faster and faster), `SAY`, `SHOTS` (what the seat sees), `TT`. 50 seconds.
- Feet: only the long walk is a clip. Everything else is planted feet that step when she has moved on from them (`STEP`), so nothing slides.
- The sweaters: `gloria_sweater.py` makes the shape (`gloria_sweater.json`) and knits the four patterns (`gloria_knit.webp`), `gloria_sweater.js` puts them on, pulls them over her head (`pull(i, k)`) and lets them fly to the pile. What lies under wool is not drawn at all, so nothing can poke through; meanwhile `B.kit.trim` tells `afar.js` to leave her alone.
- Seat view: when the curtain opens and no thumb has moved for .8 s, he sits at the front, a glass comes, his cigar stops smoking. Any push of a stick or a button gives the camera back at once. One close shot, her face.
- She goes home dressed: the first sweater goes on again before she turns her back to the room.
- Cost: 10,000 to 14,000 triangles and 5 to 7 draws while she is on (about 183,000 in the seat view, over the 169,000 of this page); nothing when she is off.

### Sad, not glamorous (round 2, Dec 26)
- Three dancers from one model: Gloria, Noel, Holly (files still say ivy, joy). They share net and clips; `gloria_girls.py` makes hair, skin and costume colours and the three things thrown over (bathrobe with slippers, moth-eaten fur, cardigan). What they wear since round 3: next chapter.
- `gloria_girls.js` = who does what when (`SIT`, `DAY`, `WHO`); never two at work at once. They sit in a row at the bar: cigarette, crossword, sore foot.
- `gloria_beat.js` = the shoulder dance, all numbers in `SHOULDERS`; the beat comes from the running tune itself, so when the tune limps, they limp.
- `gloria_floor.js` = being up: `BACK` = the spring (he pushes: a step forward; he stays: she settles back; he leaves: two beats alone, then home), `CHAIR` = dance in front of the armchair, then sideways on his knee, then the cookie. `gloria_body.js` = tools, `gloria_robe.js` = the cloth on her bones.
- The line: upper backs, shoulders, faces. No hand on a body, no hips.
- Coming in, the picture turns towards the bar once (`ENTRY` in `play.js`), only if he walked straight in.
- The sweater and `gloria_act.js` are only for Gloria's number. Not used any more: `gloria_bar.js`, `gloria_work.*`.

### Round 3 (Dec 26): it has to say "show place" from the door
- **Clothes** (Colin: "none of the dancers.. have their bikinis on.. that's the whole point"; the picture `club/13_sad.jpg` is the rule): under the open coat a sturdy Christmas two-piece, big bare belly, fishnets. It is the costume of Colin's own model, painted over by `granny()` in `gloria_girls.py`: high granny bottoms down to the thighs, a top that closes higher, white fur at every edge; Gloria red (`gloria_granny.webp`), Ivy green, Joy faded gold. The joke is the belly and that nobody cares: camera never close on bodies, nobody undresses. On his knee the coat is held shut (`wear.shut(0..1)`, a second set of positions, with a dark lid below); back to back the coat's back is between them. The cloth over the shoulders hangs on the shoulder bones (`lift`), or one does not see the dance.
- **Gloria's weight** (Colin: "I kinda like the fat bodies"): the model's own belly on its `belly` bone, `SOFT.big` times as big at the bar and on the boards. Spring: `HANG` in `gloria.js`; the dance pushes it (`SOFT`), the soft of her upper arms has its own spring (`wear.flab`). When she stops, it goes on for a moment.
- **Making way**: when Gloria is wanted behind the curtain, whoever comes towards her steps aside and lets her past (`aside()`); while one is still on the stage, Gloria waits on her stool.
- **Another body for Noel or Holly** (tall thin one, tiny ancient one, Colin's own models): put `own: () => import('./her.js')` into her row of `WHO`; the comment there says what that file gives. Seat, foot ring, hands, steps and the gap back to back follow from her own bones (`size()` in `gloria_body.js`, Gloria's = 1). Tried with stand-ins 1.22 and 0.72 times as tall. Not covered: hair, a clip of her own for sitting if her bones differ much, his knee under a very tall one.
- **Faces**: painted from the front in the same script and laid back onto the net: Noel one brow up, Holly mouth corners down and eyes elsewhere, Gloria as she was. Blinks (`lids`, in the skin's shader) and a sigh now and then: `BLINK`, `SIGH` in `gloria_girls.js`.
- **The bar stands 1.6 m nearer to the door** (`plan.js`: BZ, L1; everything on it is measured along it). The stools of the three have their backs to the bar.
- **The first look**: `FIRST` in `play.js` with `CAM.first` in `santa/camera.js` (longer lens, lower, he at the edge; his cigar does not smoke). Goes when he walks on, the thumb turns the picture, or he sits down; once a visit.
- **Outlines through things** (`assets/use.js`): only when Santa himself hides the thing and nobody else stands in the line of sight.
- **Dance**: shoulders `up` .50 (was .34), drift `wide` .34 m (was .17), the head cancels chest and neck and stays level.

### Before that (round 1, replaced by the chapter above; smack, bump, cigar and cookie still hold): `pieces/corner/people/gloria_floor.js`
- No act by itself any more. She is at work from the moment he comes in: end of the catwalk, back, pole, front, down the steps, between the chairs, 24 s of knitting at the bar (`BAR.rest`), the other chairs, up again. `WAYS` = the places she knows (a tree, so she never walks through a chair), `ROUND` = where, how long, which way, `WORK` = all other numbers. The dance: planted feet, weight from one to the other, shoulders for a second, watch.
- He comes near: she looks, chews, two shakes, keeps looking (9 s, then she goes on). He runs into her: his speed is turned round, she stays. Hand button: he reaches for her earrings, smack; again within 14 s: harder, the cigar flies, 5.5 s later he has another one. Armchair (`CHAIRS5` in `plan.js`): `visit(i)` brings her, five seconds, hand, cookie, she eats it and goes. The picture turns behind his back (`LAP` in `play.js`), so that her face stands over his hat; no smoke meanwhile.
- The line of `docs/CLUB.md` holds: whole clothes, she is never touched, the camera has her face.
- At work she has trousers and boots: `gloria_work.webp`, painted over her legs by `gloria_work.py`, her model is untouched. The old costume is only in her number.
- Her number (above) is rare now: only when somebody starts the pianola, once a visit.
- Free places in `plan.js` for later: `HOLLY`, `CAROL`, `BEADS` (curtain to the lap room). Booth: `booth`, `toupee` in `floor.js`, no voice yet.
- Music (Colin's choice, Dec 27): `mu_club`, "The North Pole, Tuesday Night", tired blues with a sax, two minutes, then from the beginning on the next bar. It comes out of a bad ceiling speaker (`SONG` in `play.js`: loudness and tone), from outside only a dull thump through the shut door, more when it opens. Loaded only when he is at the club, forgotten 90 s after he has left. The band is not a clock: `TUNE` in `gloria_beat.js` has every single beat of the recording; a new song needs a new list. `cl_floor_loop` is no longer used.

### At the bar: `idle()` in `gloria_act.js`, wool in `gloria_bar.js`
- Stool `GLORIA` (`guests.js`), feet on the rail, the next sweater grows. Santa can take the stool beside her. What she carries and wears is `userData.alive`: the holes for Santa (`clear.js`) leave it alone.
- From 2.8 m away from him (back at 2.4) she has fewer triangles: `gloria_far.bin`, `gloria_far_ink.bin`.

## In the town
`pieces/town/z_club.js`, not joined. It says at the top what has to be added where. Tried on free ground behind the street: asleep, dozing, awake and back, eight times, nothing grows.

## Numbers (a computer without a graphics card, no phone)
Dec 26, the dive: from eight places with his own camera, the chairs and the door, upright: 134,000 to 168,000 triangles, at most 70 draws. The limit is 170,000: something new in here needs something else to go.

## The ground in front (Dec 26)
Colin: "it needs much better ground like image two has" (the lot). `assets/club/ground.js` lays the street's own living snow (`pieces/corner/mush.js`) from the wall over pavement and kerb onto the road: deep at the wall, a trodden path to the door, a plough ridge, four wheel tracks, bare places where cars stood and people walk. Numbers: table `SNOW`. The asphalt in the bare places is the street's own wet road, turned to run along the front, and only there do the lights stand on their heads (`uR` in look.js); red and amber lie painted and torn on the snow. The old black sheet, its diamonds and teal stripes are gone.
It comes with the asset: `place()` in `assets/kit.js` calls `lay(S, A, x, z, yaw)` where an asset has one, and it raises `S.ground` too. Inside the room it is not drawn. With `street: 0` (town) it covers only the pavement up to the kerb: NOT tried yet, the club stands in no layout. The mirror works only when the front faces along z.
Worst view upright: 115,600 triangles / 50 draws outside, 169,855 inside. Before / after: `images/feedback/push/club/ground_1.jpg`.

## Smoking and THE NUMBER (Dec 27)
- **She always smokes** (`gloria_smoke.js`): cigarette between two real fingers of the right hand, slow drags in `PAUSES` (half beats of mu_club where the band stops), smoke from the corner of her mouth, ash that grows and never falls. While both hands are needed it waits in the corner of her mouth. Ivy (left hand, over the ash tray `TRAY` in `assets/club/bar.js`) or Joy now and then, never both (`TURNS` in `gloria_girls.js`). A new song needs new `TUNE` (`gloria_beat.js`) and new `PAUSES`.
- **THE NUMBER** (Colin: "the performance dance could be an actual number ... you could even string a few"): `gloria_dance.js`, `NUMBER` = one list of dances and beats for each of the three, `STEPS` = how many beats one round of a clip takes. Side step, jazz square, rumba, arms up and once round, shoulders, salsa, a turn, low chorus kicks, both arms out. The clip's time comes from the song's beat, so she can never drift off it. He comes near on the catwalk = she stops and shimmies at him, then goes on where the music is.
- Clips: `gloria_dance.py` (library, legs of the kicks softened, hips' own way put back, the lower foot on the boards), then `gloria_dance.mjs`, then `tools/small.py`. `plant` keeps the toes of the foot that carries her on one spot (it slid up to 25 cm a step, now 0 to 1; the script prints it per dance). One file for all three, 269 KB packed.
- **At him** (`BACK` in `gloria_floor.js`, beats): `hello` shoulders to his face, `rub` back against his belly, `round` to his face again, `times` rounds. Coat back between them, nobody's hands on anybody.
- What Colin wants: the dance that was on HIS upload of the model. `models/raw/gloria*.glb` came without clips; when that file turns up its dance goes into `NUMBER` first.
- **Light on the three** (`LIGHT5` in `gloria_girls.js`): the room lamps hang left and right and drew one straight line down the middle of face and belly. `front` brings every lamp round to the front for them, `glow` lifts their shadow side, warm.
- **THE EVENING** (Colin, Dec 27: "it still goes on whether you're watching or not. And sometimes the girls switch"). `assets/club/evening.js` is one clock for the room: Gloria (`mu_gloria`), Noel (second half of `mu_club`), Gloria (`mu_gloria_2`), Holly (`mu_lounge`), ten seconds between two, round and round from the moment the room exists. He may come in at any second: song, dancer, light and curtain are where they should be. No trigger, no scene, no locked picture; the old sweater number is gone (git has it). The clock follows the sound when there is sound (`A.playing`), and the sound starts at the clock's second (`A.hum(..., at)`).
  - Who does what: `gloria_girls.js` (`DAY.lead` = so long before the end the next one leaves her stool; she waits on the bar side of the steps (M0), so she never crosses in front of the stage, they pass each other with a look). Gloria comes through the tinsel, the others up the steps. Whoever has time still goes to him with the shoulders, or to his armchair, never the one whose turn is next. When a number ends the others clap twice without looking.
  - The numbers: `NUMBERS` in `gloria_dance.js`, one table per song, marks in seconds of the file: steps, light going down to her face (`close`), smoke (`drag`), the places where she speaks (`hush`: hand before her mouth, eyes down), a look at him (`look`), wink, sigh. Every step begins on the strong beat next to its mark. The beats of all four tunes are in `gloria_beat.js` (`TUNES`).
  - **Gloria's mouth moves** (`gloria_mouth.js`): the model has painted lips only, so the paint itself opens: the skin under the line between the lips slides down, dark, teeth and tongue behind it. `VOICE` = how loud the voice is, 20 numbers a second, only where words are sung; a new song needs new ones. Noel's yawn and Holly out of breath use it too.
  - In the quiet end of her song (`quiet` in `NUMBERS`) nobody walks past the stage: whoever is on her way is back at the bar before (`DAY.clear`). Smoke on the stage is small and drifts away from her face (`thin`, `puff`, `aside` in `gloria_girls.js`).
  - **While he watches a number** (the lens looks at the stage, `STRIP` in `gloria_girls.js`) the strip between lens and stage is closed: nobody sets out through it, whoever is on her way waits at its edge or turns back. When he looks elsewhere, or she can reach him from her own side, she still comes with the shoulders.
  - **Through the door**: `CAM.small.box.near` keeps the lens a few metres from him while he walks out (`DOORWAY` in `assets/club/room.js`); before, he walked right into it.
  - **Noel** does the least possible, exactly on the beat: one shoulder, one finger, the watch, quarter turns like a shop window doll; where the band stops for four seconds (94.6) so does she; she listens whether the watch still runs, yawns, one arm for a finale, and goes before the tune is over (`leave`). **Holly** gives everything half a beat late (`late`), turns too far and waves to the wall, and the last bang (107.4) finds her with her hands on her knees. Their gestures are `bits` in `NUMBERS`, carried out in `gloria_floor.js` (`lean`, `hands9`); `turns` = quarter turns.
  - To look at it: `CORNER`'s `A.club.evening.jump(i, second)`; without a second = the break before number i.
  - The pianola triggers nothing: its keys go along with the songs, and its roll plays in the breaks if somebody set it going.
- **Nothing comes through the robe, nothing stands off** (Colin, Dec 27): from the bust up the lapels are her own surface, 13 mm further out, on the same bones (`lie`, `drape` in `gloria_girls.py`; only the cloth again: third word `net`). What of her lies further round than the coat's edge is cut off along that line when the net is loaded (`CUT`, `slice` in `gloria_robe.js`). `ROUND5` in `gloria_floor.js` keeps her arms out of her own chest while she dances. Careful: in the base pose her arms are stretched out sideways, so everything beyond .40 m is arm and hand.
- **The steps to the stage** (`gloria_steps.js`, `PACE5`, `FEET`): one foot after the other on its tread, up quicker, down both feet on every tread, toes first. Heights and treads come from `plan.js` (`SH`, `STEPS`, `CAT`), the rail too (`RAIL`), her legs are measured. Trunk going up = Mixamo's Ascending Stairs (`gloria_steps.glb`).
- **A bang** (Colin, Dec 27: "they duck and take cover if you throw grenades or shoot, and then they get back up"): everything loud in the room comes through `S.loud` (snowballs do not count) to `assets/club/bang.js`. It says who is how far down (`duck(late, up)`), what the one on the stage does (`star`), scratches the record and holds the evening clock (`E.hold`), so the song goes on from the same second. `TIMES`: the first, the second, every further time; after 90 quiet seconds it is the first time again. Her body: `gloria_duck.js`. The booth: `DUCK` in `elves.js` (a second frozen pose, corners go from one to the other); the second elf drinks on; Dale is behind his menu (`guests.js`).
- **They can be shoved** ("You're not able to kill them, but you can affect them"): the three through the same `struck.js` as the people in the street; it shakes them, `SHOVE` in `gloria_duck.js` makes them stagger, find their feet and glare, a hard one gets them off the stool. None of the three falls down. The elves and Dale have a stand-in in `FOLK` (`struckable`, `elves.js`): light = shaken, hard = under the table and up again (`BLOW`).

## Gloria's number for him (Dec 28)
`pieces/corner/people/gloria_lap.js`, only in the armchair on the right (`?club=1`, sit down there while she is not on the stage). All times in beats of the song (`BEATS`), all distances in `SIZE`.
- He puts his hat on for it (in rooms it hangs at his belt: `H.keephat`, hatbelt.js), holds his milk. Boa and shimmy, the boa flies round his neck and sheds, he picks tinsel out of the glass, she takes his hat, drops on his knee, the chair gives way on beat 16, the milk stays level, her list unrolls (scribbles until the texts are approved). About 33 s with everything, she walks off without a word.
- Behind them: three elves hold up 4, 3 and 9 (`JURY` in assets/club/elves.js), Noel files her nails, Holly counts along with one finger. If one of the two is dancing, that one dances.
- **Her stage coat** (Dec 28, instead of the pink bathrobe): red velvet, fur at edges, hem and cuffs, belt with a brass buckle, a patch, sequins only where they still hold. Painted by `gloria_coat.py` (first quarter of `gloria_robe.webp`; run it again after `gloria_girls.py`). Slippers stay. Seated, the skirt is its own cloth over her real knees (`LAP`, `fall` in `gloria_robe.js`); it flies up a little when the chair goes.
- **Nick lives** (Dec 28): `LOOK` (where he looks), `FACE5` (brows, lids), `BLOW5` (he blows the tinsel off his nose), `SIP`, all by beat in `gloria_lap.js`; `live()` = breath, leaning back, sinking, a nod he could deny. Never a smile. The glass: thumb up, hand from the side (`keep` in clasp.js), out of the way before she sits.
- **The line** for this number: the coat stays on and shut on his knee, no dance on his lap, nothing in the two-piece.
- He can get up at any moment: his hat is back at once, she goes home. The chair stays broken until he has left the room.
- When she stands before him the picture comes round to the stage side (`LAP.number` in play.js).
- Pictures: `images/feedback/push/club/13_number_upright.jpg`, `13_number_takes.jpg`, films `13_number_upright.mp4`, `13_number_takes.mp4` (12_ = with the bathrobe).

## The stage number for the trailer (Dec 28)
- **`gloria_front.mjs`** (Colin: "What if she's just doing a dance in front of him, not on his lap"): both whole figures in one picture, from the side; same timing. The other angle:
- Takes: `tools/trailer/shots/gloria_stage.mjs` (arm up and hold at 1.4 s, he nods at 1.9) and `gloria_nick.mjs` (his face, 1.36 s). Set up in `tools/trailer/gloria.js`: `stage`, `milk` (he breathes, drinks, nods), `strand` (tinsel, her shadow).
- Costume: `gloria_show.webp`, painted by `gloria_show.py` after picture 6_gloria_showgirl: closed sequin suit, belt, fur, gloves, tights. No coat, no robe. It is NOT the two-piece of Colin's model: the club worker does not do her number in that. Only the two takes use it; in the game she still wears the robe until Colin has chosen.
- **USED IN THE TRAILER: `gloria_front_own.mjs`** (from the side, both in one picture, 20_front_own.mp4); `gloria_own.mjs` (same take, `stage(F, t, 0, true)`): her two-piece as it is in the game, without the painted suit. That is Colin's choice; the suit take stays as a spare. Film: images/feedback/push/club/19_stage_own.mp4.

**The lens on the two stools beside the barkeep** (`VIEW.serve`, `pan`, `by` in `assets/club/play.js`): along the bar, so that upright Nick's head, his bottle and the barkeep's face are all in the picture, for as long as he sits. It turns to the stage when a new number begins, and comes back with the next bottle. `assets/club/guests.js` hides the ground and the snow banks outside while the door is shut and he and the lens are deep in the room. Upright without monsters: 163,000 to 169,000 triangles, about 172,000 while the door stands open.
