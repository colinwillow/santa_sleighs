# While something loads

## The rule: the loading picture of a place IS its first shot

Colin's wish (Dec 26). Same camera, same framing (upright and landscape), same light, same pose. When the place has loaded, the picture melts into the living scene from exactly the same eye: nothing shifts, nothing pops, the small things go on moving. He rests there until the tap. Tap = the camera glides down behind Santa in 2 s; a pushed stick counts at once, a second tap is there already. No words. Nobody attacks before he has control. Once you are in the game there are no loading screens: the next place loads while you walk.

- **How:** `pieces/corner/title/first.js`. `SHOTS` has the eye and where Santa stands, `which(q)` says which address begins with which shot. `ready()` waits for everybody who is in the picture and for the far things of the town with time standing still, then gives them one fixed second; the picture is taken in the very same moment by `tools/load_pics.mjs` (`first: 1` in `load_scenes.mjs`), so both are the same by construction. `frame()` in `wait.js` is the window for both.
- **When Santa or the place changes visibly:** `node tools/load_pics.mjs diner diner_town street street_plow garage`.
- **So far:** the diner, `?layout=diner_lot&fight=1` and in the town `?town=1&at=diner` (own picture: another road, the cane in his hand); the street, `?town=2&at=street` (and `&plow=1`, own picture: another tree stands there): he has pulled the sack along the road, really walked, behind him the house across the road and the plow. There the eye is in front of him, so the glide goes round him (`orbit`). His list and the plow's lamp come only when he is the player's, Roger too. The garage, `?garage=1` and `?town=2`: asleep in the chair, his cigar smokes in the ashtray, the clock stands beside him; the tap begins the scene that wakes him (`assets/garage/run.js`), the camera glides to its first picture and the scene waits until it is nearly there (`FIRST.holds`). `late` in `SHOTS`: a place with a camera of its own. Everything else shows the bus stop.
- **The diner round begins outside now:** he walks in by himself, the door falls shut behind him, Mabel pours when he sits down; if he does not sit, it goes on after 20 s (`assets/diner/round.js`).
- `?tap=0`: no waiting (the diner then begins on the stool, as before); `?shot=1` never waits.
- **Measured** (share of the picture that differs visibly, quarter size): diner upright 0.10 %, landscape 0.07 %; in the town 0.10 % and 0.18 %; street 0.04 to 0.08 % and 0.11 %; garage 0.08 % and 0.54 % (the snow on the television), in the town 0.11 % and 0.60 %; no shift. Turning the phone in the first shot, in the glide and after it: tried by resizing the window, nothing is squeezed, it goes on.

**Since Dec 27 the jet car (`images/load/car_t.webp`, `car_w.webp`, `title/film.js`) is what every start without a first shot of its own shows, the start page and `?opening=1` too.** Bus stop, sack and the flat sign only with `?wait=stop | drag | sign`. Before that: every other start of `street.html` but the title showed a still out of the game, the bus stop: `pieces/corner/title/wait.js`, called by `load.js`. No bar, no words but the sign. `?title=1` and `?opening=1` typed as addresses keep the flat neon sign that turns into the real one; the start page has its own picture instead (`start.md`).

- **diner**: from the road, Santa before the door, she inside, the E dying. Colin's measure for the others (Dec 26): one strong building or subject, neon as the light, lots of calm sky.
- **stop**: Santa on the bench of the bus stop, the bottle in a paper bag, the sack beside him. **drag**: he drags the sack home under the sign. After drawings 1 and 4 in `images/feedback/push/loading/`.

## One picture, every screen

"You should be able to change your phone from portrait to landscape and it should be the same loading screen. It should just frame itself differently" (Colin, Dec 26). So there is ONE large picture of each (2240 x 1280) and the screen is a window on it. `see` in `PICS` is the part that has to be visible: it is made as large as fits and put in the middle. Turning moves the window; nothing is loaded or started again. `see` is just as wide as a 390 x 844 phone can show, so the important things stand one above the other in the middle; the sides are for landscape. A narrower screen (an unfolded-shut foldable) loses a little at the edges.

## Only what he has met

A loading picture shows nothing the player has not met yet. `stage()` in `wait.js` is the only place that says how far the story is: 1 Santa alone, 2 the toys are loose (something pushes in the sack, eyes far back), 3 Roger is with him and toys come closer. Nothing is saved yet, so it is 3 unless the address says `?stage=1`.

- `?wait=stop` (or `drag`, `diner`) shows that one, with `&stage=1` to `3`.
- What moves is CSS only, so it goes on while the phone is busy: the dead tube with its spark, cigar smoke, the sack, snow.
- The files: `images/load/<name>.webp`, 170 to 275 KB, and small pieces laid over it (`_f`, `_on` the lit tube, `_sack` the sack pushed out). Only the picture that is shown is fetched. `sleigh_*` and `snowman_*` are the old ones, not used.
- **Shot in the game:** `node tools/load_pics.mjs [names]` with the scenes in `tools/load_scenes.mjs`; bus stop and sack are set up in `tools/load_stage.js`. It prints where the small things are: into `PICS`. When Santa, Roger, the sign, the diner or the street changes visibly: run it again.
- Another one: a scene, a row in `PICS`, done.

Pictures: `images/feedback/push/loading/built_1.jpg`; since Dec 27 `images/feedback/push/start/3_built.jpg`.

## The camera is never straight (Colin, Dec 26)

"I don't like how orthogonal it is. I wish there was a little tilt, more perspective ... that thick stuff ... I don't like how they're both facing perfectly, I want more variety."
- Low eye, wide lens (68 to 90 degrees), tilted (`roll` in load_scenes.mjs, `tilt` in first.js), three-quarter view, nobody looks into the lens. One thin line: `U.uLine = .4` (look.js; santa/body.js and assets/sack/draw.js listen to it), which also switches off the turquoise edge.
- Bus stop: all of it is `SET.stop` in `load_stage.js`, measured from the shelter (along, up, out). `R.foot` wants the turn of the foot BONE in the world, not the turn from its rest: `sole()` there does it.
- Redone: bus stop, sack, both diners. The street before the garage was three-quarter already: only the thin line and a slight tilt. The garage is unchanged.
- **Dark, with warm light** (start, bus stop and sack): `U.uNight = 1` (look.js) makes street, sky and snow a good step darker and lays the neon's red and yellow on the slush; lamps, windows and signs stay as they are. In a shot of first.js it is `night`, it fades during the swing and is 0 in the game. `clearWires` (title/sign.js) leaves out the wires that would cross the sign.

## Buttons and the loading picture (Dec 28)
While any loading picture is on the page, nothing of the game's UI is to be seen or pressed; when it has gone, it fades in over half a second (`UI`, `SOFT` in `pieces/corner/title/film.js`, both pages). A loading picture is `.wait` or `#pic`. Something new that lies on the screen and is not a `.gl` button: put its name into `UI`.
