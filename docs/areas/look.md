# THE GAME'S LOOK: what makes what, and the switch PAINTED

Two switches in the options under LOOK, both live, code in `src/12zz_look.js`:
- **LOOK: NOW / PAINTED** (`santa.lookp`, default NOW; `?look=painted` in the address also turns it on). NOW is Colin's own tuning: not one of his values was changed.
- **PROPS: CHRISTMAS / OLD** (`santa.props`, default CHRISTMAS): crates and the start's floor.

Sheet: `images/feedback/push/look/now-painted.jpg`. HUD proposal (picture only): `images/feedback/push/look/hud-proposal.jpg`.

## What makes the old look
| what you see | made in | setting | cost | in PAINTED |
|---|---|---|---|---|
| scan lines, bent screen, dark corners, dot mask | `look.js` fltMat (CRT), `05zh_filter.js`; the lines over menus are DOM (`CRTOV` in index.html) | `KL.flt.mode` 'TOON+CRT', `crtK` .3, `curveA` 1 | one more full-screen pass + one more target | off |
| black pixel outlines | the same pass (TOON) | `KL.flt.tOut` | a depth texture, a second draw of everything transparent, and no MSAA while it is on | off, MSAA is back |
| red / blue fringes, always | the same pass, `ca` in the CRT part | `crtK` | in the pass above | off |
| red / blue fringes on slides, blasts, combos | `look.js` composite (`uWp`, `uWn`), fed by `03b_warp.js` | `KL.wscr`, `SLFX.chroma`, `SLFX.warp` | small | off |
| glowing floor grid when something bursts | `03b_warp.js` | `WARP.mode` 'REVEAL', `NBOARD.on` | processor time for two nets + two textures | off |
| dappled white blobs on the snow | `01d_snow.js`: snow lay only where a noise was high, bare ground between | were numbers baked into the shader; now `SNOWU.p`, `SNOWU.c` | none | one even blanket |
| cyan kerb lines, pink dashes, violet pools under lamps | `01_world.js` streetMats | were baked in; now `RDU` | none | lines gone under the snow, sled tracks (`01d_snow.js` SNOW_RUTS) and snowed-over kerbs; amber pools |
| pink / cyan paint marks and glowing marks on walls, props, enemies | `03c_accent.js` | `ACCU.uAcOn` | one texture read per pixel | off |
| glowing flecks, hazard bands, violet stains in the ground | `01_world.js` GROUNDFS | `GU.uGV`, new `GU.uGN` | noise per pixel | off |
| pink pool under Santa | `04_enemies.js` HLUM | `HLUM.ground` .7 | one draw | off |
| neon city, black hills, mech, flying ships, rings, squid, monoliths | **removed for good (Dec 24)**, see the end | | about 20 draws saved in both looks | |
| clouds (by day and evening) | `00c_backdrop.js` CLD | the sheet is cooled to snowy white | none | the same in both looks |
| flat grey-violet light | `00_core.js` TIME.P, written every frame by `timeTick` | `TIME.P`, `TIME.dream` | none | its own table, after the showroom's NIGHT |
| pink / cyan gun over an open crate | `05s_hud.js` lcrHolo | new `uHa`, `uHb` | none | warm gold |
| sci-fi supply crates | `05s_hud.js` LCR, `models/powerups/crate_1k.glb` | PROPS | 2 draws each, as before | present crates (guns), coal chests (power-ups) |
| steel floor panels, dark walls and steps at the start | `slice_arch.js` with the materials of `kit.js` | PROPS | none: other pictures in the same materials | snowy boards, timber, stone, iron |
| angular frames of health and map | index.html, `05s_hud.js` | not touched | | proposal picture only |

## Rules it keeps
- PAINTED writes only in memory. Every number is remembered first and put back. Checked in the running game: 64 of 64 values back exactly, none of his saved settings changed.
- No new shader when switching (368 before, 369 after). New streets get their painted colours within 2 s.
- A setting changed in the options while PAINTED is on is forgotten when it goes off (if it is one of the values above).

## Cost, measured
Same view, test computer, no graphics card. Draws 257 -> **194**, triangles 339k -> **274k**. Whole frame (median of 4): 690 ms -> 612 ms, and 541 ms without MSAA; the runs spread by about 20 %, so read it as "not slower".
PROPS: no more draws. One picture sheet more on the GPU (`surfaces/main`, 28 MB on a computer, 7 MB in LOW, which phones get); it is shared with every piece that uses it.
**Not measured on a phone.**

## For everybody with a piece in the game
- Look at your piece in both: options > LOOK, or `?look=painted`. `PNT.on` tells which one is on; push a function on `PNT.hear` to be told of a change.
- `PCS.lit` pieces take their light from `TIME.P`, so they follow by themselves. Snow painted from `surfaces` comes out more violet than the ground's snow in both: tint the material `(1.2, 1.14, .92)` and they meet. A `tint` on a shape also colours the snow lying on it.
- Bright toon snow burns white near Santa's own light in NOW. In PAINTED it does not.
- Neon that is written straight into a shader cannot follow. Make it a uniform (as `RDU`, `uHa`) and give it a line in `pntList()`.

## Still from the old game (seen, not touched)
The computer on the yellow stand, the dark arrival disc with pink and cyan lamps, the light barrels, the cyan ring under an aimed foe, combo letters (pink / cyan), spiky grass, the glassy ball. The dark band at the foot of the mountains is the old floor disc.

## Seen while taking the pictures, not from this change
- Phone upright, at the start: the camera stands inside the parked sleigh and it fills the screen until Santa has walked a few metres.
- Since the merge at build 239, small black specks hang in the upper sky, in both looks. Not looked into.
- The sheet: the three wide views were taken one build before the upright ones; NOW is shown with PROPS OLD.

## The present on Santa's back turned into a white-cyan slab (fixed in both looks, build 243)
It was his own X-ray: the silhouette that shows him through whatever hides him. Things he carries are marked (stencil 1) so it skips them, but the present was not marked, and it was drawn in the coarse world picture while he is drawn in the sharp one, so a mark alone did not help. Now it is marked (`07_player.js` xraySweep) and drawn with him (`10_update.js` hiRoots). **Anything new he wears or carries that hangs on the scene and not on his bones needs both.** Tested with the X-ray forced on; I did not catch it happening by itself.
Picture: `images/feedback/push/look/road-and-present.jpg` (top now, below and right PAINTED).

## Second pass of PAINTED (Dec 24)
- **Sky:** LAYOUT's `pieces/layout/roads/sky.js`, one draw, 4,072 triangles, over the old sky pictures; the moon stands where the game's sun stands, so shadows agree. The old peaks and clouds are off while it shows. NIGHT and DREAM only; by day and evening the old sky stays. Not shown on planets. It needs a moment to load after the first switch.
- **Grass:** small snow heaps with straw stalks instead of dark spikes, same number of triangles (`pntTuft`).
- **Jump ramps:** timber with red arrows. In BOTH looks the ramp now has real texture coordinates (`05m_jumpkit.js` jkWedge): they were all 0, so its concrete was one dark pixel.
- **The black specks in the sky** came from no merge. New streets build themselves out of falling blocks, and the blocks still waiting hung in the air, small and dark; the old black skyline hid them. Now a waiting block is not drawn, and a house gets its fairy lights when it stands (`02_mega.js`, `12zx_xlights.js`, both looks).
- Still from the old game: the neon ship hanging over the start.

## The old sky is out, in both looks (Dec 24, Colin: "these don't have anything to do with our game ... just remove them")
- **Gone, code and files:** sky traffic (the ship over the start was a flat picture: `images/sky/traffic_atlas.webp`), the rings and other Tripo sky pieces, the neon skyline cards and mech (`images/horizon/`), the older black towers and bluffs, the squids (`00d_skylife.js`), the neon rings, light tube and monoliths of `00_core.js`, the never-loaded mountain kits, and all their options (BACKDROP, SKYLINE, HORIZON ..., TRIPO, SKY TRAFFIC, SKY LIFE, SQUIDS, CLIFF DETAIL). Saved settings with those keys do nothing now. The rest of his settings are untouched.
- **Instead:** `00c_backdrop.js` is 156 lines instead of 717: the painted night (NSKY, `pieces/layout/roads/sky.js`) for NIGHT and DREAM in NOW and PAINTED; the snowy range (SNP, its neon foot removed) and the clouds by DAY and EVENING; the fog floor and fog wall as before.
- **Floating block islands (SKY PADS):** a random climbing route with a bomb and power gift on the top one. Nothing else used them, so they are out too. The town itself is the same: the route was the last dice roll of a block.
- Tested headless in the real game: both looks, dream, night, day, 95 m up. Not tested: evening, co-op, planets, a phone. Picture: `images/feedback/push/look/sky-clean.jpg` (top NOW, below PAINTED).

## The ring over the plaza is a flying wreath (Dec 24)
The black blocks with cyan and pink edges near the start were this: the arrival platform over the plaza (`05zg_ringblocks.js` on `03d_arrival.js`), not the SKY PADS above. A jump pad on the plaza throws Santa onto it, it turns, breaks and grows back, so it stays, in new colours: snow on top, fir below, red berries, warm lamps (`RBK.look`, `lamps`, `berry`, `dark`). Same blocks, same 2 draws. The options row still offers OLD (the ROBITS mesh). Picture: `images/feedback/push/look/wreath.jpg` (top NOW, below PAINTED).

## What still looks like Cyanide (sweep, Dec 24)
Sheet: `images/feedback/push/look/cyanide-left.jpg`, 18 numbers. Walked in the live game, NOW look, night, headless: the start, the plaza, the four hives, select screen, pause menu. Not walked: planets, interiors, co-op, versus, the far city.

**Removed at once (plain decoration):** the neon crystals (`addCrystals` and the scatter's `crys`; the seeded roll in `02_mega.js` stays, so the town is the same) and the spiky teal grass (now `tuftGeo`, dry stalks in a clump of snow, in both looks).

**Stopped (Dec 24, Colin's first rule):** a Christmas model in a Cyanide thing's place does not count. Of this list only 1 (snowmen, fort golem) stays, because they were designed for this game. 2 to 6 and 9 are taken out with nothing in their place. No more swaps from the list; new things are designed from Christmas first.

**On the sheet, for Colin:** 1 robot, 2 wasps, 3 flyers, 4 Kasa, 5 walker hive, 6 flyer hive, 7 neon road lines, 8 street lamps, 9 half-pipes, 10 gun beacons (done, below), 11 black blocks, 12 health / ammo / coins, 13 map frame, 14 combo numbers, 15 robot / goggles / skates buttons, 16 T+CRT button, 17 select screen backdrop and buttons, 18 pause menu.

**Names only:** the options list has over a thousand rows, dozens still named after Cyanide parts (NEON BOARD, SELECT TITLE: NEON, ARRIVAL LOOK CYANIDE, HELPER ROBOT, ARM SABER ...). They are debug rows, so none were renamed.
**Dead stubs, harmless:** `sfTick` / `SF` in `00e_cut.js`, still called by `10_update.js`.

## Fairy lights round the guns, a gift on the roof (Dec 24)
- **Guns in the city (`05k_beacon.js`):** the cyan light cone and column are gone. A ring of fairy lights on the snow (`base` shader, 15 to 24 bulbs), a soft warm beam only over the rare ones, rarity cream / green / red / gold (`GB.tierCol`, `tierCss`). `PKL.mode` FAIRY is the default; options row PICKUP LOOK still has the old ones. The column "where the sleigh waits" was one of these guns, the sleigh has none of its own. The guns themselves: NICE WEAPONS.
- **Bot name bars (`12_bots.js`):** cream for friends, warm red for foes, energy gold. Team colours in versus (BLUE / ORANGE) stay.
- **Gift on the roof (`12nc_roofgift.js`, `RGIFT`):** on the ridge of the chimney house, power 30 + six special bombs, back after 60 s, drops if the roof breaks. Tested headless: taken once, came back. The way up on foot was not tested, nor co-op.
