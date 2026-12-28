# A house blows up

Colin, Dec 28: "a beautiful giant ... the house blows, the pieces of it, the fire and explosion, multi step demolition, and he's just walking away unfazed." The picture: `images/feedback/push/trailer2/5_walk_away.jpg`.

- Try it: `street.html?boomhouse=1` (tap = it goes, another tap afterwards = it stands again). `&t=windows:.2,boom:2` = another table of seconds, `&at=x,z,degrees` = another plot.
- **`assets/houses/blast.js`**: `const B = await blast(S, cam, A, { snd, him })` for a house `A` that already stands there. `B.go('bulb' | 'windows' | 'porch' | 'chimney' | 'roof' | 'boom' | 'debris' | 'late')` = one stage by itself, `B.window(i)` = one window, `B.play({ windows: .3, porch: 1.75, ... })` = by a table of seconds, `B.step(dt)`, `B.back()`, `B.shake` = metres for whoever holds the camera.
- **`assets/houses/shards.js`** cuts a finished house from the kit into pieces, once, beforehand. Another house needs only a plan (`PLANS` in blast.js): boxes for windows, porch, chimney, roof, and the walls with a number of pieces each. So far: `houses/lights`.
- His shadow falls away from the fire: `BLAZE` in `pieces/corner/day.js`.
- Film: `node tools/trailer/film.mjs house_boom`.
- The lights before it: `B.lights('dark' | 'half' | 'on' | 'flicker', seconds)` or a number 0..1 = how far the dark has come from the fuse box. `bulb` = the one at the gable, far too bright, pops after .55 s.
- `debris` = bathtub (left), green sofa (right) and four strings of burning lights past the lens (new: `finds/bathtub`, `finds/greensofa`, `finds/bathduck`). `late` = the duck; `B.go('late', [x, y, z])` says where it lands.
- What is left (`houses/ruin`): door in its frame, stump, black hole, burnt studs, one string that goes on blinking.
- Cost upright on the phone's way of drawing: about 130k triangles and 94 draws at the worst moment (97k and 66 before it).
- **Third round (Dec 28):** the shot of the film is `tools/trailer/shots/walk_boom.mjs` (SANTA's walk and camera, the stages on the beats of guide_2.json, seconds 65.9 to 77.6). New stage `breath`: the second before the bang, all lights die at once.
- Slabs: siding outside, bare boards, splinters along the break, torn flowered paper inside (`paper`, `tile` per wall in PLANS, names from assets/home/atlas.js). 34 single boards (`planks`). The lit pane goes when its window bursts. Undersides of roofs are boards.
- `BLAST.stand` = seconds the ruin stands in flames. Nine slabs go straight up and come down late. `B.go('late', 'sofa')` = the duck lands on the sofa.
- Upright at the worst moment about 145k triangles, 95 draws: at the limit (150k, 100). Anything more must take something away.
- **Fourth round (Dec 28), Colin: "It needs to be built from pieces that actually shred, fracture: walls, beams, windows, instead of the entire house going up in the air and then just shrinking."** Rule: nothing gets smaller and nothing fades. A piece falls, leaves the picture, or lies in the snow until `B.back()`.
- Roof and gable are walls like the others (`gf`, `gb` gables, `sl`, `sr` slopes in PLANS): the ridge cracks, two halves lift, tear into lumps (`big`), the lumps into slabs, in the air or on landing. `studs` = studs or rafters behind the slabs. `beams` = single long beams, `bones` = the burning skeleton, which stands for `BLAST.bones` seconds and folds. All numbers of the roof: `BLAST.roof`.
- `beam0` comes down beside him, stands in the snow and trembles. `yard` = where the late slabs land (right and left of the way to the door). `unseen` = pieces behind the fire that are taken away at the bang.
- Upright at the worst moment 149k triangles, 97 draws, 143k afterwards: still at the limit.
- Film: `images/feedback/push/boomhouse/5_shred.mp4`.

## The light one, for the sleigh run (Dec 28): `assets/houses/breakhouse.js`
- Try it: `street.html?boomhouse=row`, eight houses of the town. A tap on a house and it goes, several at once; when all lies still, the next tap puts them back up. Film shot: `tools/trailer/shots/break_row.mjs`.
- `const W = await wrecks(S, cam, { snd })` once, `W.ready(house)` while loading, `const w = W.breakHouse(house, from)` at the hit, `W.step(dt)` every step, `W.shake` for the camera, `W.back()` at the end of the round.
- `w.door = { at, out }` = where the owner comes flying out, `w.on('bang', f)`, `wait` = seconds from hit to bang (.55). The house is hidden at the bang, not before.
- Works on every house of the kit without a plan: it is looked at from above and from four sides, and torn slabs in its own paint are laid where its walls and roofs are. A house that is only part of a light mesh: hand over `{ root, hide(), show() }`.
- Stages: glowing cracks from the spot that was hit, windows burst, bang, roof lifts in halves and tears, every slab breaks in two, burning skeleton 1.3 s, folds, burns 9 s, then smoke. Door, wall stumps, foot of the chimney and burnt ground stay. Nothing shrinks or fades.
- Cost: about 125 pieces a house, five shapes in ten draws for all houses together, two houses at once about 6,000 triangles (the big one: some 60,000), plus fire (up to 430 puffs, one draw) and one draw of burnt ground each. Room for six wrecks (`WRECK.houses`).
