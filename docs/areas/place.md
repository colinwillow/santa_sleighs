# PLACING: arranging the town with a thumb

## Where it stands (Dec 25, end of the big push)
- **Done, the parking lot:** `street.html?lot=1`, 78 x 78 m, cars, lamp light, wires, heaps he runs over, a snowbank all round (`place/rim.js`, by the cars worker), ten weapons on the ground (slide), waves by the monsters worker (`&horde=0` without). Things: `layouts/lot.json`; snow, light, weapons row: `pieces/corner/place/lot.js`.
- **Done, houses popping:** the whole and the simple version are now chosen by Santa's distance to the nearest wall, not by the camera (`WHOLE` in `assets/houses/deliver.js`, `swap()` in `place/index.js`, `NEAR` and `choose()` in `place/town.js`).
- **Done, doors in the town:** toy shop and diner, walk in and out without loading.
- **Done, weapons in the town and in every layout:** they had stopped loading since the fists took the name `window.FIGHT`; the page's own switch is now `window.STAGED`.
- **Open:** nothing of this was tried on a phone. The shop's fight behind the town's door was not played through.
- **By the cars worker:** no invisible walls at the edge of a place any more, a high bank 9 m further out (`place/rim.js`).
- **Not started:** a lot for the gingerbread house, the parade float, the tinkerer's car, the hand-cranked traffic light and the snow machine.
`street.html?place=1` = in the real street; `street.html?place=1&empty=1` = free ground, about an alley, for new areas. All in `pieces/corner/place/`, loaded only then.

**With the fingers:** the shelf below: small pictures = sets, big ones = things; a tap stands one on the ground. One finger on a thing drags it (big ones are tapped first), one finger on the ground moves the view. Two fingers on the picked thing turn it (it catches at every 45 degrees), two fingers elsewhere turn and zoom the view. Buttons for the picked thing: turn, smaller, bigger, other variant, copy, delete. Above: layouts, share, weight, undo, Santa (walk through it) and back.
**Weight** = the heaviest view from any spot in the place (an estimate, corrected upwards by what is really drawn while Santa walks), triangles against 170,000 with Santa and draws against 200 (that second number is a guess until a phone says otherwise; `LIMIT` in `index.js`). While he walks, things beyond 25 m are swapped for `<word>_far` where a set has one. A tap on something close opens or moves it.

**Layouts** save themselves on the phone (`santa.place`). Share copies a link that holds everything: `...#layout=1~name~e~street.bench,120,-340,90,100~...` (x and z in centimetres, turn in degrees, size in percent).
**For workers:** `layouts/<name>.json`, opened with `?place=1&empty=1&layout=<name>`: `["street/bench", x, z, degrees, percent]`. From a link to a file: `node pieces/corner/place/text.mjs '<link>' name`; back: `node pieces/corner/place/text.mjs name`. `layout.js` reads and writes all three forms without three.js.
**The pile** (left button above): his own layouts on top, below the line the ones from `layouts/`. A tap opens one as a copy of his own; the file is never changed. Every layout opens with all of it in view, looking at the house fronts.
**Ground:** `"ground"` in the file is `"empty"` (road, kerbs, a few soft drifts), `"bare"` (the same without kerbs and drifts, for a pond or a square; in a link `b` in place of `e`) or `"street"` (the real one).
**Straight into walking:** add `&walk=1` to a link, it stays there on reload. The button above right still leads to the view from above.
**What is picked** has a ring on the ground and a thin gold line round itself (`outline()`). From above the wires of the real street are left out.
**Rooms** (`A.see`) are open like a doll's house while arranging. While he walks, `among()` from kit.js makes the walls give way and takes snow and street away inside.
**Pictures come by themselves:** `tools/ship.sh` redraws the shelf of every set in `assets/` and every layout a push touches (about 10 s per set; it never stops a push). By hand: `node pieces/corner/place/thumbs.mjs [set ...] [layouts]`. Without a picture the phone draws one itself. If `thumbs/` ever conflicts: take either side and run that line. Ids that share their first word are variants of each other (`ALONE` in `index.js` lists the exceptions); `<id>_far` never shows on the shelf.

## Places as pieces: a town
Sheet: `images/feedback/push/place/sheet_4.jpg`. `street.html?town=1` = the first town (`layouts/town.json`: play_street, diner_lot, feud and park round one crossing), Santa walks through it. The first row of the shelf holds whole places: four road pieces (straight, bend, crossing, end), every layout from `layouts/`, his own ones. A tap puts one down beside the others, turned so that its road meets theirs; dragged it catches on the next free square, the turn button turns it by a quarter. In a file: `["places/feud", x, z, degrees, 100]`, x and z = the middle of the square. A town holds places, not copies: change `feud.json` and the town changes too. A link carries his own places along.
**Measures for a layout that wants to be a piece:** one square = 26 x 26 m, x -13.5 to 12.5, z -22 to 4, the road in the middle (x -.5) from edge to edge along z, no thing across it at the two ends. A yard (everything on one side of the road, less than 11 m along it) is a half piece, 13 m of road, and gets a straight road under it. What stands outside the square, and firs along its border, is backdrop: left out where another place lies. A thing that closes a place when it stands alone (trees, a road block) gets a second version `<id>_town` without them (`diner/ground_town`).
**What it costs:** `town.js`: near Santa the real things, the next ones as plain merged meshes without small ink, far ones simpler still, never more than `NEAR` allows; drawn one mesh per place. The merged versions are worked out beforehand: `light/<layout>.bin`, written by `thumbs.mjs` whenever the layout changes. After a big change to a set used in many layouts: `node pieces/corner/place/thumbs.mjs light <set>`. Without the file the phone works it out itself, only slower.
**Playing in a layout** (`play.js`): while Santa walks, two pictures beside the way back. Weapon = take them or put them away (which one: the striped picture on the right). Monster = a row of all nine, a tap puts one down asleep a few steps ahead. Monsters from the shelf are harmless things from above and live ones when he walks: they sleep in that spot and wake when he comes near, so a layout can hold a whole round. Back above, everything stands as before. In the address: `&arm=bell`, `&hunt=gnome,present`. At most 8 at once, 3 of them awake. Shots only hit what stands there for real (about 13 m round Santa) and the ground; through the plain far things they pass.
The ground (`empty.js`), kerbs, snow and wheel tracks run through from square to square; the horizon (`horizon.js`) goes round the whole town.

Example: `street.html?place=1&empty=1&layout=corner_house` (two houses, a yard, two cars, street things). Sheet: `images/feedback/push/place/sheet_1.jpg`. Not tried on a phone.

## What roads get by themselves (Dec 25, `place/dress.js`)
As soon as a layout has more than one square, its roads dress themselves: lit houses where nothing big stands yet, up to two parked cars a square, telephone poles with six wires from square to square, and lumpy snow banks at both kerbs (open in front of gates and the diner's drive). An open end of a road is closed by a house that looks down it. The same town always gets the same things; something put down by hand takes the place of what stood there by itself after the next change.
- Their light versions are baked into `light/dress.bin`; after changing one of the houses, cars or the pole: `node pieces/corner/place/thumbs.mjs light houses` (or `cars`, `street`).
- The budget counts what one look can hold (twelve directions), not the whole town. Small things are left out from about 11 times their size on, houses from 76 m.
- Shots stop at houses that are only pictures: one box each (`S.afar`, used in `assets/weapons/shots.js`).
- Measured in the test browser at 22 spots in 8 directions: at most 165,772 triangles and 168 draws (without monsters).

### What loads when (Dec 25)
- `light/boxes.json` holds the size of everything that has a light version, so houses, poles and cars are given their places before any of it is loaded. Each thing the roads wear is its own file in `light/one/`.
- `?town=1` starts between the yards, looking north. Before Santa can move: his own square and what lies ahead of him up to 40 m. Everything else follows by distance once he can move, also the pictures of papers and finds (`LATE` in `assets/kit.js`) and the shelf's pictures (only when one goes above).
- `node tools/start_weight.mjs town`: 4.0 MB (8.3 before; half of the gain is the smaller sheets and packed files of the loading worker). A new place in the town: run `node pieces/corner/title/files.mjs` once.

### The sign that calls (Dec 25, `place/beacon.js`)
While Santa walks in a town, what is far off lies darker (`U.uDusk` in `look.js`, 0 everywhere else). The diner's tall sign stays the real one up to 130 m, its neon is not swallowed by the fog, and its red light hangs in the air round it, the wider the further off. More signs of that kind: `CALLS` in `town.js`.

### Doors (Dec 25)
Houses in the town are entered where they stand, nothing is loaded in between. A thing with its room in it (`see()`: `diner/diner_whole`, `houses/toyshop_whole`) opens when he stands at the door and taps it. Taps reach things that belong to a place, too (`TN.tap`). While he is indoors the town changes nothing. The toy shop's back room with its fight (`assets/monsters/toyshop.js`) is fetched when he steps into the front room (`behind()` in `index.js`).
A house on rising ground may be set lower: the height in a layout goes down to -1 m now. Its steps must start at the ground in front of the door, or he cannot climb them.
What far things may cost shrinks with what monsters and weapons need (`less` in `choose`), and the width of one look follows the phone (upright = narrower).
