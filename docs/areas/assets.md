# THE ASSETS: a box of parts for the whole town
Colin, Dec 24: "start developing assets that we can use later ... think of like building a game engine", "with playability with interaction and mind visual direction for sure our visual style is very strong", "making an inventory so we can view them and then be able to place them and then we'll start strategically designing the landscape". Not "go crazy": small sets, finished one item at a time against a picture.

**Look:** the pictures in `images/feedback/push/assets/`, and the real street (`street.html`). `docs/VISION.md` for the mood: shabby, funky, a bit decrepit "but in a charming way", creepy clockwork toy shop. No Cyanide look, no blocks, no grid.
**Milk bottles:** one for the whole game, `assets/milkbottle.js` (Colin, Dec 27: "all the milk bottles should be the same style"); the measure are the two on Santa's belt. Never build another one. Still their own: club bar and yard, van, milk sleigh, slope, the wire carrier in finds/kitchen.js.
**Inventory:** `assets.html` (`#set/id` opens one; drag turns, pinch zooms, red buttons try its actions). Everything finished must be in it.

## Who makes what
| set | folder | picture |
|---|---|---|
| street | assets/street | street_things.jpg (this worker also looks after kit.js, assets.html, shot.mjs) |
| yard | assets/yard | yard_things.jpg |
| summer | assets/summer | docs/DUCKS.md, images/feedback/push/ducks/built2.jpg |
| houses | assets/houses | houses.jpg |
| home | assets/home | home_things.jpg, living_room.jpg |
| diner | assets/diner | diner_out.jpg, diner_in.jpg |
| cars | assets/cars | cars.jpg, sleigh.jpg |
| monsters | assets/monsters | monsters.jpg, ../opening/12_present_spider.jpg, 11_monster.jpg |
| weapons, finds | assets/weapons, assets/finds | weapons.jpg, wear_and_read.jpg |

Santa in the pictures is only for scale (about 1.9 m tall with hat). People and animals are NOT modelled here: Colin makes them himself (npc_*.jpg are his references). Monsters built from things are ours.

## How an asset is written
Example: the dumpster in `assets/street/index.js`. A set's `index.js` exports `{ title, plates?, items: [...] }`; big items get their own file beside it.
- `build(P, opt)`: `P.part(name, { at, rot, parent, mat, hp })` gives a `Build` (pieces/corner/build.js: box, rbox, prism, pipe, cap, lump, cable, quad, add; examples in porch.js and things.js). Everything that opens, turns or comes off is its own part with `at` = its hinge. Units are metres, y up, the front looks to +z, the origin is on the ground in the middle.
- `P.box / P.round` = what stops you, `P.spot(name, at)` = seat, handle, search, muzzle, slot, `P.light(at, reach, colour)` = a painted patch of light (six in the whole street, two are taken: at most one or two per asset).
- Return `{ acts: { open: { time, move(k, parts) } }, step(dt, t, parts) }`. Movement has weight: a hinge sticks, swings past, settles.
- Own painted surfaces (labels, faces, wallpaper, book spines): one atlas for the set, 2048 x 2048 `plates.webp` in its folder, named in `plates`; use it with `pl: [x, y, w, h]` (pixels). See pieces/corner/plates.py for the picture tool. No light or shadow painted in. Never reword a picture prompt that was refused for safety.
- Variants instead of copies: `opt` (colour, seed, broken, how much snow) and at least two or three listed as items where the thing repeats in a town.
- **Breakable later, not now:** build from real, closed, sensible pieces (a door is a door, a wall is panels, glass is its own part), give every part `mat` (wood, metal, glass, cloth, brick, snow, plastic, food) and `hp`. No one skin over everything. Nobody builds the breaking itself yet.
- Sound: only name what is needed in a comment; nothing procedural.

## The shared tools (street worker looks after them)
- **Light in the inventory** (`assets/studio.js`): from the front, high, a little left, so the front and left are lit, the right side is dark. It is not the street's light: the last look before you call an item done is `--street=1`.
- **Scale:** `?santa=1`, the Santa button, or `--santa=1` in shot.mjs stands the real Santa beside it. **Whole set:** `assets.html#street/*`, or id `'*'` in shot.mjs. A tap on the thing does its first action, so put the best one first.
- **Pictures:** `node assets/shot.mjs out.png set id --act=open --k=.5 --time=2 --yaw=.6 --pitch=.22 --zoom=.5 --opt='{"broken":1}'`. `--time` lets `step` run first.
- **One asset inside another:** `P.put('radio', 'home/radio', { at, rot, s, parent: 'shelf', opt })`. Its actions, spots, lights and stops come along, as `radio.open`, `radio.seat`. For the many small things that never move, add `still: true`: they are poured into the parent's meshes and cost no draws (same set, or a set without own plates). Import nothing from the other set yourself.
- **Moving stops:** `P.box(..., part)` / `P.round(..., part)` stop him only while that part is where it rests, so an open door lets him through. A last argument `'roof'` = something he stands under: the camera comes in close.
- **Light that flickers:** `step(dt, t, parts, state, lights)`: set `lights[0].k` between 0 and 1; `reach` and `color` may change too.
- **In the real street:** `street.html?try=set/id` stands it at the kerb near Santa (`&at=x,z,yaw`, `&opt={...}`). Walk up, tap it (or E): each tap switches the next action. In shot.mjs `--street=1`. In code: `place(S, asset, x, z, yaw)` from kit.js, which reports its stops and returns a function that removes it; then draw the street's shadow again (`try.js` shows how). Never edit the street itself for a try-out.
- **Many parts, few draws (`assets/pack.js`, automatic, nothing to call):** all parts of an asset, and of what is `put` into it, are drawn together: 1 to 4 draws, resting or moving. So make as many parts as the thing needs. Move, turn, scale or hide the PART (`parts.door.visible = false`), as always. Writing numbers into a part's mesh (`parts.x.children[0].geometry.attributes...` + `needsUpdate`) still works. What costs a draw of its own: a mesh you hide, turn or re-dress by itself instead of its part, a material of your own, a mesh you add by hand. `node assets/same.mjs set [id]` draws everything both ways, tells the draws before and after, and names whatever looks different or is drawn alone. `assets.html?loose=1` = the old way.
- **Hidden parts are not sent to the graphics chip:** hide a room, a wall or a lid with `parts.x.visible = false` and its triangles are free (small bits under about 250 triangles are only folded away). That may cut the asset into a few more draws, never more than 10 per material. `A.pack.tris` = what is really drawn now, `A.draws` too.
- **Every frame, for whatever stands in the street:** `among(S, [A, B, ...], P, cam.position, dt)` from kit.js, after Santa and the camera have moved (try.js shows it). It calls `A.see` (walls make way, `see.js`; it must give back true while he is in the room), takes the street and the falling snow away while he is in a room, and does the bumping. Do not bake the shadow while `S.indoors`.
- **Bumping:** `P.round(x, z, r, y0, y1, part, n, { bump: 'knock' })`, same for `P.box`: when he runs against that stop, the action plays once and is at rest again (not backwards), at most once a second. Leaning does nothing. By hand: `A.hit('knock')`.
- **Playing it twice:** an act with `once: true` plays from 0 to 1 at every tap and is then at rest again; without it a tap switches on and off. So its last picture (k = 1) must look like its first (k = 0).
- **Everything shows its own paint** (Colin's rule): it happens by itself for every asset, nothing to set. Dark paint is lifted more than light paint, also in painted rooms. It is in `pieces/corner/look.js`, for the street too; how much: `U.uSelf` (1); one asset otherwise: `self: 1.5` in its item (0 = none; a part that is poured in with `still: true` takes the value of what it stands in). Picture, off above and on below: `images/feedback/push/assets/built/self_lit.jpg`. Every sheet shows a new thing once in shadow too, and never a raw, unlit model.
- **Sounds** (`assets/sound.js`, recorded ones only): the set's table `sounds: { one: { lid: ['st_lid_1'] }, loop: { cart: ['st_cart_loop', 2.76] } }` (names in `audio/`, .mp3; a loop's own first .2 s follow its end), the item says when: `says: { open: [[0, 'lid_up'], [.3, 'lid', 1, .95, -1]] }` = at which point of the action, sound, volume, speed, -1 = on the way back. From code: `A.say(name, volume, speed)`, and `A.hum(name, volume, speed)` every frame for as long as something goes on. Example: `assets/street/sound.js`. Names are shared by all sets: put your set in front if they could clash.
- **Finds, diner, cars:** which action makes which sound stands in `assets/voices.js` (one line per thing: `[/set item\/action/, [[at, sound, volume, speed, -1 = way back]]]`, `~name` = a loop); an item's own `says` wins. The glass of milk calls its sounds itself (`assets/diner/room.js`).
- **Quiet bed:** `assets/street/bed.js` (wind, factory, transformer, tube light, a far dog); how loud: `LOUD` there. `street.html?bed=0` without it. If a pole moves in `things.js`, move it there too.
- **Loudness:** `assets/levels.js` evens out single recordings, `docs/areas/sound.md` has all numbers; after adding a sound run `node tools/sound_table.mjs`, which also feeds the listening page.
- **Listening page:** `sounds.html`: one button per recording under its thing; tap = hear, hold = mark as bad, round button = the marked ones as text. Street and monster sounds appear by themselves (from their tables), others: a line in `MORE` in that file.
- **Struck:** `A.strike(force, from, { p, d, kind })`, set in `ready(A)`: every shot and blow asks it first. The street does it from one table (`HIT` in `assets/street/sound.js`): sound, how far it tips, what it does when it has had enough.
- **Monsters' and Santa's sounds** are heard from outside: `assets/monsters/sound.js` watches state, seconds, feet and falling pieces (one table line per monster, nothing in the monster's own file), `pieces/corner/santa/sound.js` watches his boots, landing, slide, roll and the letter. New monster: add its line to `VOICE`.
- **A tap** is `A.tap()`: the next action in turn, without those that have `near` or `quiet: true` (they only answer a bump). `then: 'other'` on an act: once done it stays done, and every later tap plays the other one.
- **Santa holds on to a thing:** `assets/ride.js`, `rider(H, { bar, grip })`: feet on a bar, fists round a handle, measured from the bones of the Santa that is loaded and solved once into two clips. Needs `among(S, list, H, ...)` with the whole Santa, not only his P.
- **Things that go somewhere (cart):** `build()` may give back `roam({ A, P, S, dt, own, go, H })`, called every frame by `among()`; `go(x, z, yaw, y, solid)` stands it elsewhere, stops and all.
- **Coming near:** an act may carry `near: [x, z, r]`: `acts: { wake: { time: .5, near: [0, 0, 1.2], move } }` goes on while he is in that circle and off when he leaves.
- **Surfaces without the picture tool:** `assets/street/draw.py` draws a whole atlas with code (flaked rust, signs, dials, posters, letters). Copy it into your folder and change the pictures. Handy shapes and rubbish: `assets/street/bits.js`.
- **Where the triangles go:** `node assets/count.mjs set id`. `--look=.9 --zoom=.3` in shot.mjs looks closely at one height.
- `item.opt` = the standing options of a variant: `{ ...dumpster, id: 'dumpster_red', name: '...', opt: { c: 0xa04330 } }`.

## Limits (it all has to run on a phone, many at a time)
Triangles as shown in the inventory: finds and tiny things up to 800, small street and home things 500 to 2,500, furniture and trees up to 4,000, weapon 4,000, monster 10,000, car or sleigh 9,000 (sleigh 14,000), house outside 15,000, whole room or diner inside 45,000. Parts are free (see pack.js above): an asset should show 1 to 4 draws, plus one for each plate atlas from another set. If a thing will stand in rows, offer `opt.far` with a quarter of the triangles.

## Working
1. Look at your picture and the street first. Pick the item that shows the most character, build it, take pictures with `node assets/shot.mjs out.png set id` (also `--act=open`), put them next to the reference, fix, again: at least three rounds before the next item. Size and proportions first, then the ink lines, then dirt, snow and one funny detail nobody asked for.
2. Push each finished item to main straight away (small commits, `git pull --no-rebase` first, no pull requests). Touch only your own folder. If you need something in kit.js, look.js or build.js, message the street-set worker or, for look.js, ask the producer; never change how the street itself looks.
3. After every four or five items commit one sheet to `images/feedback/push/assets/built/<set>_N.jpg`, reference beside result, and send the producer: commit, sheet path, triangles, what is still weakest. Say what was not checked. Nothing here has been on a phone.
4. When your list is done, stop and say so, with ideas for the next ten items. No placeholders, no half finished rows of things.
No helper texts on screen in the game, no recognisable brands or characters from elsewhere, no model names in commits.
