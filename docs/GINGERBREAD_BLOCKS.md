# Gingerbread blocks (lane C)

Gingerbread surfaces for Cyanide's breakable blocks. They come as an atlas plus one GLSL function that drops into Cyanide's own block-paint hook.
Preview: `textures/gingerbread/preview_sheet.jpg`. It shows the labelled atlas, a house of 0.5 m cells with a blast hole, and one cube per style.

## 1. How Cyanide paints its blocks (what we plug into)

Cyanide has two block surfaces. Both are in `src/01_world.js`.

| system | used by | format | how a tile is picked |
|---|---|---|---|
| **PJ block styles** (`PJCODE` / `pjPaint`) | almost everything: city structures (`pj0`..`pj10` families, merged into `pjall`), the voxel mesher (`02b_voxel`), crane (`05b`), freighter (`05u`), arena (`05y`), flat-mat boxes (`fmMesh`) | **No texture.** It is procedural GLSL. `pjPaint(st, u, top, W, c, g)` paints one 0.5 m cell face. `st` = style, `u` = the face's 0..1 uv, `top` = 1 on an up face, `W` = world position, `c` = colour out (multiplied into `diffuseColor`), `g` = glow out (`pjMat` adds `g * PJ.glow`, 2.4, to the emissive). | The style comes from the family (`pjN`). Merged shards encode it in the instance colour: `b = tint + 10 * (style + 1)`. |
| **block atlas** (`BLOCKTEX` / `blockPaint`) | the old flat-coloured `base` cells, falling debris (`03_fx` `debMat`), rapier pieces (`02c`) | `textures/block_atlas.webp`: 1024², a **2 × 2 grid of 512 px tiles**, neutral grey, mean ≈ .31. It is read as `o + .008 + uv * .484` and used as `colour *= mix(1, t / .31, .9)`. | Chosen from the instance colour: saturated red = BRICK (TR), dark warm brown = ROCK (BL), light/pale = STONE (TL), grey/cool dark = METAL (BR). |

The instance colour (`FAMCOL[fam]` for kit cells) **multiplies** the paint in both systems. Cyanide has no normal maps; edges are rounded by the look shader (`bevTag`).

## 2. What's in `textures/gingerbread/`

| file | what |
|---|---|
| `ginger_atlas.webp` | **2048², 4 × 4 tiles of 512 px.** Each tile is one 0.5 m face: a 480 px seamless face plus a 16 px wrapped gutter (mip-safe). The shader reads only the inner 480. sRGB albedo. Image top = face top. |
| `ginger_atlas_1k.webp` | the same at 1024 (256 px cells, 8 px gutter), if the phone wants it lighter. The GLSL is unchanged (it works in fractions). |
| `ginger_glow.webp` | 1024², same layout, emissive (sRGB). Only the window glass glows. |
| `ginger_rough.webp` | 1024², same layout, roughness (grey = value: icing / chocolate / candy glossy, cookie / crumb matte). **Not wired yet**; it's there for a later pass. |
| `ginger_block_atlas.webp` | **a drop-in for `block_atlas.webp`'s 2 × 2 format** (1024, 512 px tiles). STONE → crumb, BRICK → candy stripe, ROCK → cookie, METAL → cookie stone. True albedo, not grey. |
| `tiles.json` | the tile list (index, name, row, col, role) |
| `preview_sheet.jpg` | the preview |

### The 16 tiles (index = row × 4 + col, row 0 at the image top)

| # | tile | role / PJ style that uses it |
|---|---|---|
| 0 | cookie | plain gingerbread wall (PJ 0 most cells, PJ 13 always) |
| 1 | cookie_iced | wall variant: piped-bead panel + red candy |
| 2 | cookie_swirl | wall variant: mirrored icing swirls |
| 3 | cookie_snowflake | wall variant: iced snowflake |
| 4 | crumb | what a broken face shows; debris (PJ 11) |
| 5 | choc_shingle | scalloped glossy chocolate roof (PJ 3) |
| 6 | icing_trim | icing drape band with candies, tiles sideways (PJ 2) |
| 7 | candy_stripe | candy cane / peppermint stripe (PJ 1, 9, 10) |
| 8 | peppermint | peppermint disc on cookie (PJ 7) |
| 9 | gumdrop | sugared gumdrop block (PJ 8) |
| 10 | cookie_stone | cookie-stone base, snow in the cracks (PJ 5) |
| 11 | window_glow | frosted glowing window, glow-mapped (PJ 4) |
| 12 | snow_top | snow: every top face, all faces of PJ 15 |
| 13 | snow_cap_side | snow cap + drips on the side of a top course (PJ 12) |
| 14 | cookie_top | sugar-dusted cookie (top of PJ 4 / 13 / 14) |
| 15 | rope_pillar | twisted cookie rope (PJ 6) |

The style → tile table is `GIN.side` / `GIN.top` in `tools/ginger_glsl.js`. Styles 0-10 are Cyanide's; **11-15 are new Santa styles**. A builder asks for them like any family: `'pj11'` crumb, `'pj12'` snow-cap side, `'pj13'` plain cookie (never decorated), `'pj14'` sugar cookie, `'pj15'` snow block.

Style 0 decorates part of its cells by a stable per-cell hash: 7 % iced, 6 % swirl, 6 % snowflake, the rest plain (`GIN.iced/swirl/flake`). Cookie tiles also get a world-space toasted mottling (continuous across cells, so a wall reads as one baked slab, not a grid) and a small per-cell jitter. There is **no grout line**: neighbouring cells join seamlessly.

## 3. The change lane A makes (`src/01_world.js` + `src/02b_voxel.js`)

**a. Load the two maps.** Put this next to `BLOCKTEX`; it must sit above `PJCODE`:

```js
const GINTEX = painted('gingerbread/ginger_atlas'); GINTEX.wrapS = GINTEX.wrapT = THREE.ClampToEdgeWrapping; GINTEX.anisotropy = 4;
const GINGLOW = painted('gingerbread/ginger_glow'); GINGLOW.wrapS = GINGLOW.wrapT = THREE.ClampToEdgeWrapping;
```

**b. Paste the GLSL.** Copy `GIN` and `GINCODE` (and the `ginF` helper) from `tools/ginger_glsl.js` into the same part, just above `const PJCODE`. Drop the two `export` words. Then make `pjPaint` hand over to it on its first line:

```js
const PJCODE = GINCODE + `
...
void pjPaint(float st, vec2 u, float top, vec3 W, inout vec3 c, out vec3 g) {
  ginPaint(st, u, top, W, c, g); return;
  g = vec3(0.); ...   (Cyanide's old body stays below, unreachable: delete it later or keep it for an A/B)
```

**c. Bind the samplers** in the two places that bind `uPJGrain`:
- `pjMat` (01_world)
- the voxel material (02b_voxel, line ~60)

Add this to each:

```js
sh.uniforms.uGin = { value: GINTEX }; sh.uniforms.uGinG = { value: GINGLOW };
```

Every `pjMat` user (crane, freighter, arena, flat-mat boxes, merged shards) goes gingerbread with it.

**d. Untint the kit cells.** Set the `pj*` entries in `FAMCOL` to `0xffffff`. Do the same for any builder colour passed to `pj` cells, or the old grey-purple multiplies the cookie into mud. Then tune brightness with `GIN.k` (1 = the atlas as painted). With white colours, debris picks the STONE tile, which is crumb: broken pieces show the crumb inside.

**e. Debris / base cells (optional, one line + one token):**
- Change `painted('block_atlas')` to `painted('gingerbread/ginger_block_atlas')`.
- In `blockPaint`, change `t / .31` to `t` (the drop-in is true albedo, not mid-grey).

**Needs:** WebGL2 for `textureGrad`, `fwidth` and const arrays. three r180 always runs it. Mips come from the continuous uv, so the voxel mesher's greedy quads (which `fract()` their uv) don't seam.

### Later refinements (not in this slice)
- **Crumb on the faces a hit exposes.** With BLOCK FACES on, every face is its own instance, so when a cell dies its neighbours' new faces can take style 11. Then the wall shows crumb only where it broke.
- **Snow caps (12)** on the side faces of a structure's top course: a builder choice.
- **Roughness**: sample `ginger_rough.webp` and set `roughnessFactor` after `#include <roughnessmap_fragment>`, for glossy icing and chocolate.

## 4. Regenerate

```
node tools/ginger_atlas.mjs      # paints tools/ginger_atlas.html headless -> textures/gingerbread/*.webp + tiles.json (seeded: same every run)
node tools/ginger_preview.mjs    # renders the preview through tools/ginger_glsl.js on three r180 -> preview_sheet.jpg
                                 # (three from ./vendor, else /home/user/jax/vendor, or pass the vendor folder)
```

- To change a tile, edit its painter in `TILES` (`tools/ginger_atlas.html`). Every painter works in tile units (1 = one face). `wrap()` makes anything that crosses an edge come back on the other side; `CLAMP` lists tiles that don't tile.
- To change which tile a style uses, edit `GIN` in `tools/ginger_glsl.js`.
- Look: v1's painted town atlas (`v1/src/town.js`: piped icing, swirls, flakes, scalloped shingles, crumb) and the reference sheets in `v1/images/reference/`.
