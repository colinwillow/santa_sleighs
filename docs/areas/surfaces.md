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

## Numbers
decals: 33 on 2048 x 1920, 1.1 MB file, 21 MB on the GPU. naughty, indoor: 9 cells each, 0.6 MB, 13 MB (LOW 3).
main: 20 cells of 512, 1.2 MB file, 28 MB on the GPU with mips (LOW: 256, 7 MB). One texture unit (two with snow on another sheet). One draw per sheet used + ink.

## Tools
`python3 pieces/surfaces/tools/tile.py main check.jpg`: painted swatches (`images/reference/surfaces/sheet_*.webp`, 3 x 3 on black) -> cells that tile -> `main.webp`; `sets.json` says how. `decals.py` does the same for the decal grids. Prints the step across every seam beside the steps inside.

## Choices
A texture array, not an atlas: real repeat and mips, nothing bleeds. Pictures used: 8 of 14.
