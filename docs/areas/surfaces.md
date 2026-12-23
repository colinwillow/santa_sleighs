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

**Options per shape**, beside `at rot scale bevel`: `m` metres one tile covers (each surface has a sensible one) · `turn: true` a quarter turn · `tint: 0xffd0a0` colour over the picture.
**In the hand**: `new Painted({ density: .3 })` makes every surface 0.3 x its size. **`mesh({ snow, self, ink, shadow, side })`**: snow 0 (none) to 1.5 (deep).
**A geometry of your own**: `paint(geo, 'velvet', { m: .8 })` gives a mesh; `lay(geo, name, opts)` + `surfaceMat(opts)` for the parts.

What it does for you: metres instead of 0..1; neighbours in one build run on into each other; boards follow the long side of a beam, and a thin beam gets exactly one board; shingles and bricks point uphill on a tilted box; round shapes wrap without a seam.

## Numbers
main: 20 cells of 512, 1.2 MB file, 28 MB on the GPU with mips (LOW: 256, 7 MB). One texture unit (two with snow on another sheet). One draw per sheet used + ink.

## Tools
`python3 pieces/surfaces/tools/tile.py main check.jpg`: painted swatches (`images/reference/surfaces/sheet_*.webp`, 3 x 3 on black) -> cells that tile -> `main.webp`; `sets.json` says how. Prints the step across every seam beside the steps inside.

## Choices
A texture array, not an atlas: real repeat and mips, nothing bleeds. Pictures used: 2 of 14.
