# SURFACES: painted, tiling surfaces for every shape

```js
import { Painted, ready } from '../../surfaces/surfaces.js';
export async function make(ctx) {
  await ready({ low: ctx.quality === 'LOW' });
  const b = new Painted();                                  // the kit's Build, but a colour may be a surface name
  b.box(4, 3, .2, 'planksRed', { at: [0, 1.5, 0] }).box(.2, 3, .2, 'timber', { at: [2, 1.5, 0] }).ball(.2, C.brass);
  root.add(b.mesh({ snow: 1 }));                            // one mesh, one material, snow on whatever looks up
```
Have a piece already? `new Build()` -> `new Painted()`, `C.wood` -> `'timber'`. Hex colours still work (they get brush strokes).

**Names** (picture: `images/feedback/push/surfaces/names_main.webp`; on real shapes: showroom, `surfaces-main`):
planksRed planksPine planksCream timber brick stone shingles gingerbread snow brass tin iron quilt velvet paperStar paperBell paperStripe ice candy paint
NAUGHTY sheet (`await ready('main', 'naughty')`, picture `names_naughty.webp`, showroom `surfaces-naughty`): scorched rust tornPaper coal slag sootBrick corrugated bodge dirtySnow. Slag cracks shine mint.
INDOOR sheet (`await ready('main', 'indoor')`, picture `names_indoor.webp`, showroom `surfaces-indoor`): wallPine wallBerry floorboards tiles knit rug tartan plaster panels
TOYS sheet (`await ready('toys')`, `new Painted({ sheet: 'toys' })`, what pieces/assets wears; 20 cells so one prop is one draw): timber planksRed brass iron candy paint snow stone ice brassPlain ironPlain harlequin drum moon uniform cookie gift enamel garland puffy.
Two more options per shape: `fit: n` lays the picture n times over each face (n times around on round shapes) instead of tiling by the metre; `lit: k` makes it shine by itself. A name on two sheets: say `'toys.timber'`, or give the builder its `sheet`.

**Options per shape**, beside `at rot scale bevel`: `m` metres one tile covers (each surface has a sensible one) · `turn: true` a quarter turn · `tint: 0xffd0a0` colour over the picture · `snow: false` keeps this shape clear when the mesh has snow.
**In the hand**: `new Painted({ density: .3 })` makes every surface 0.3 x its size. **`mesh({ snow, self, ink, shadow, side })`**: snow 0 (none) to 1.5 (deep).
**A geometry of your own**: `paint(geo, 'velvet', { m: .8 })` gives a mesh; `lay(geo, name, opts)` + `surfaceMat(opts)` for the parts.

What it does for you: metres instead of 0..1; neighbours in one build run on into each other; boards follow the long side of a beam, and a thin beam gets exactly one board; shingles and bricks point uphill on a tilted box; round shapes wrap without a seam.

## Decals: signs, scrawls, stains, prints (showroom `surfaces-signs`)
```js
import { Decals, decalsReady } from '../../surfaces/decals.js';   await decalsReady();
const d = new Decals();                                                   // one per place = one draw
d.put('mine', { at: [0, 1.4, .1], w: 1.2, spin: .1, chalk: true })        // at: a point ON the wall. chalk: pale ash instead of coal, for dark walls
 .put('oil', { at: [1, 0, 1], on: [0, 1, 0] }).walk([[0, 3], [0, 0]]);     // on: which way the surface looks. walk: boot prints along a path
root.add(d.mesh());
```
NICE: badge beGood bellRight thisWayUp gearFlake checklist mindElves mitten. The brass words read best on pine, red or raw wood, not on cream.
NAUGHTY: starCrossed mine tally noCarols coalFace framed candyBones santaOwes
MARKS: soot oil rustRun scorch cracks dent claws frostCorner frost splat bootL bootR hops crumbs milk wax hand
Options: `at on spin w flip tint alpha chalk lift`.

GROUND ones (second sheet: `await decalsReady('prints')`): icePuddle icePuddle2 slushPatch meltwater meltCobbles meltGrass hooves snowAngel twigs coalBits scraps
Tracks that bend along a path: `d.track('sled' | 'tyres' | 'plough', [[x, z], ...], { w })`

## Snow ground on the 6 m grid (showroom `surfaces-ground`)
```js
import { ground } from '../../surfaces/ground.js';   await ready('ground');
const g = ground({ map: ['g . # .', '# # # s', '. o # .', '. t + +'] }); root.add(g.mesh);     // one letter = 6 x 6 m; one draw
const d = new Decals({ y: g.y }); d.track('sled', [[-9, 0], [0, 2], [9, 1]]); root.add(d.mesh());   // g.y(x, z) = height there; decals drape over it
```
`.` deep snow · `#` street (joins its neighbours, runs out at the map's edge) · `+` cobbled square · `=` paved square · `o` frozen pond · `t` trodden · `s` slush · `g` winter grass · `m` mud
Your own layers on top, metres from the middle: `lay: [{ s: 'trodden', paths: [[[x, z], [x, z]]], w: 1.4 }, { s: 'rink', blobs: [[x, z, r]] }, { s: 'slabs', boxes: [[x0, z0, x1, z1]] }]`, with `dip` and `ridge`.
**Avoid round blobs.** The letters `t s o g m` alone make one neat round patch per cell, and it shows (the sample has this too). In a real place, draw trampled snow and slush with `lay` instead: `paths` that lead from door to door and widen where people stand (two or three paths of different `w`), slush along the street's edge, ice from several overlapping `blobs` of different sizes.
Also: `wide` (street, 4.4 m), `bumps` (.07), `size: [cells, cells]` without a map, `origin: [x, z]` (where the middle lies in the world, so chunks made apart meet), `step` (.375; .75 for LOW).
Everything lies above 0: ice about .01, streets about .04, snow about .12, ploughed edges up to about .5.
Its surfaces also work on shapes (`new Painted()`, sheet 'ground'): powder trodden slush cobbles street rink slabs mud winterGrass (picture `names_ground.webp`).

## Numbers
decals: 33 on 2048 x 1920, 1.1 MB file, 21 MB on the GPU; prints: 14 on 2048 x 960, 0.6 MB, 10 MB. Ground: 24 x 24 m = 8k triangles, 1 draw (2k on LOW). naughty, indoor, ground: 9 cells each, 0.6 MB, 13 MB (LOW 3).
main: 20 cells of 512, 1.2 MB file, 28 MB on the GPU with mips (LOW: 256, 7 MB). One texture unit (two with snow on another sheet). One draw per sheet used + ink.

## Tools
`python3 pieces/surfaces/tools/tile.py main check.jpg`: painted swatches (`images/reference/surfaces/sheet_*.webp`, 3 x 3 on black) -> cells that tile -> `main.webp`; `sets.json` says how. `decals.py` does the same for the decal grids. Prints the step across every seam beside the steps inside.

## Choices
A texture array, not an atlas: real repeat and mips, nothing bleeds. Pictures used: 8 of 14.

## Pieces
| id | shows | triangles | draws |
|---|---|---|---|
| surfaces-main | main sheet, a shed | 6.6k | 3 |
| surfaces-naughty | naughty sheet + scrawls, a hideout | 6.3k | 7 |
| surfaces-indoor | indoor sheet, corner of a room | 4.8k | 10 |
| surfaces-signs | every sign and mark | 1.2k | 4 |
| surfaces-ground | 4 x 4 cells of ground, tracks, puddles | 9k | 3 |

Weak: velvet and shingles repeat visibly on very big areas. Not checked on a phone. 6 pictures left.
