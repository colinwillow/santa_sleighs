# Menu + HUD art (lane C)

This art replaces the Cyanide stand-ins lane A left. The sheet is `images/feedback/menu_sheet.jpg`.

Haunted neon Christmas, in Cyanide's own layouts. Everything is painted by the image API (gpt-image-2) from **renders of the real
models**: `models/characters/santa_nocoat.glb`, `elf_red.glb` and `elf_brown.glb`, three r180 headless, the `idle2` frame. Cyanide's
GRIM card was the layout reference. So the costumes, goggles, milk bottles, snowflake buckle and hair match the game models.

## Already wired: pure file swaps (same path, same size)

| file | size | was | now |
|---|---|---|---|
| `images/ui/hud_stack_v3.webp` | 900 × 424 RGBA | the bottom bar's painted label read **VOLTS**, with a yellow diamond | **COOKIES** with a chocolate-chip cookie icon. Only the icon circle and the label plate are repainted; every other pixel and the whole alpha are his original (kept in `images/feedback/menu_hud_orig.webp`). The bar window (`HUDWIN.v3.volts`) is unchanged. |
| `images/ui/hero_load/santa_wide.webp` | 1920 × 1080 | v1's portrait cover centred on its own blur | the play loader's wide Santa card: the snowy neon city, Santa with the Gatling in the centre third, both elves flanking him, snow monsters in the fog. The bottom 30 % is calm for the frame / bar. |
| `images/ui/hero_load/santa_wide_blur.webp` | 160 × 90 | its blur | blur of the new art |
| `images/ui/load_santa_wide.webp` | 1600 × 900 | the boot loader: the same cover-on-blur | the same key art |
| `images/ui/load_santa_wide_blur.webp` | 48 × 27 | its blur | blur of the new art |

**Portrait pass (b150):**

| file | size | now |
|---|---|---|
| `images/ui/load_santa.webp` + `_blur` | 608 × 1080, 48 × 85 | the boot loader in portrait: new tall key art (Santa + Gatling + both elves, snowy neon city, calm bottom 35 %). The emblem's spot (`loadArt` PX .49 / PY .57) lands at the top of the calm band. |
| `images/ui/hero_load/santa.webp` + `_blur` | 720 × 1279, 90 × 160 | Santa's play-loader card in portrait: the same art |
| `ui/loading_bg.webp`, `ui/loading_bg_wide.webp` | 941 × 1672, 1672 × 941 | the old CSS loader art (was Cyanide's Cyan): the tall / wide key art |
| `images/title_bg_moon.webp`, `images/title_bg_moon_wide.webp` | 941 × 1672, 1672 × 941 | TITLE BG: MOON. His layout repainted as a snowy Christmas night: icy moon, aurora, snow, candy-cane lamps; the skull pad is now a neon wreath in the same spot (`TQM` padX / padY still hold) |
| `images/title_bg.webp` | 941 × 1672 | the stage backdrop (07 `STAGEBG`): the same repaint (frozen falls) |

**HUD sets (b157, `tools/menu_hud.py`):** `images/ui/hud_bars_slant.webp` (+ `_w`, the live one), `hud_bars_square`, `hud_bars_strip`, `hud_stack`, `hud_top_open`, `hud_top_closed`: the volts diamond is a cookie in every set, and a painted VOLTS label reads COOKIES. Same files, same sizes; originals in `images/feedback/menu_hud_orig_*.webp`.

**Not a file slot:** the title / select screen Colin sees by default is the 3-D TITLE CHAMBER (08e, `santa.chamber2`) over TITLE BG: BAY (08_select `TQ.bg`). Both are procedural sets in lane A's code. The snowy art above shows with TITLE CHAMBER OFF + TITLE BG MOON. Making that the default, or snowing the chamber, is lane A's call.

**The slots that 404'd at boot (b162)** -- new art at the paths + sizes the code asks for, no code change:

| files | size | what |
|---|---|---|
| `images/ui/menu/plates/{play,solo,co_op,host,join,1v1,2v2,3v3,quick_play,quick_co_op,host_co_op,private_match,free_for_all,hazard_city}.webp` | 640 x 212 RGBA | the ring menu's word plates: graffiti neon words on a snowy neon plate, holly, a snowflake emblem (`tools/menu_slots.py`) |
| `images/ui/menu/panel/play.webp` | 640 x 212 RGBA | the PANEL-style PLAY button |
| `images/ui/banner_{go,ready,ko,down,destroyed,direct_hit,treasure,crystal}.webp` | h 200, own width, RGBA | the centre announcements (05d `BANNER`, 12b `pfbCardShow`; shown by height) |
| `images/ui/sil/{santa,elf_red,elf_brown}.png` | 128 x 256 RGBA | the title's side-hologram silhouettes, rendered from the real models (`tools/menu_render.html` `?sil=1`) |
| `images/skins/santa/1.webp` + `skins.json` | 2048 x 2048 | FROST SANTA: his own texture with the costume reds turned icy blue, his skin / beard / leather / gold untouched (`tools/menu_skin.py`); skins.json names it FROST |
| `images/splash/majia_{p,l}.{mp4,webp}` | 720 x 1280 / 1280 x 720 | his Majia studio sting, copied unchanged from Cyanide (`colinwillow/jax`) |

The MOON title backdrop (now the default, lane A b156) is lifted a little (gamma .78, +8 %) in `tools/menu_art.py`.

## New files lane A wires (one line)

| file | size | wire |
|---|---|---|
| `images/ui/heroes/santa.webp` | 1200 × 400 RGB | `src/08_select.js` line 18: `NCARD.ids = ['santa', 'elf_red', 'elf_brown']`. Cyanide already loads `./images/ui/heroes/<id>.webp` for the ids listed, so nothing else changes. |
| `images/ui/heroes/elf_red.webp` | 1200 × 400 RGB | (same line) |
| `images/ui/heroes/elf_brown.webp` | 1200 × 400 RGB | (same line) |

**Optional:**
- **Sigil position.** `PLOAD.anchor.santa` / `cardsWide.santa.anchor` in `src/10_update.js` is `{ sx: .5, sy: .62 }`, which was placed for v1's cover. On the new wide art that point is Santa's trousers. `{ sx: .55, sy: .37 }` puts the loading sigil on his snowflake belt buckle.
- **Elves on the play loader.** They have no own loader card (`PLOAD.cards` is `['santa']`), so picking an elf shows the boot art. The key art already has both elves in it. Adding `'elf_red', 'elf_brown'` with this same wide image is lane A's call; ask me for per-elf cards.

## Regenerate

```
node tools/menu_shot.mjs out.png "id=santa&clip=idle2&t=.5&w=1024&h=1024&yaw=28&span=2.5&down=.3&up=.02"
                                   # a model render on transparent (tools/menu_render.html; the elves use span=2.4)
python3 tools/menu_gen.py <job> raw.png <render.png> <layout ref.png>
                                   # jobs + prompts in tools/menu_prompts.json:
                                   #   card_santa / card_elf_red / card_elf_brown  (render + jax images/ui/heroes/grim.webp)
                                   #   loader_santa_wide                           (Santa render + the two elf renders)
                                   #   hud_cookies                                 (a masked edit; see the note in the json)
python3 tools/menu_art.py          # images/feedback/menu_raw_*.webp -> the game files above + menu_sheet.jpg
```

The raw results are kept as `images/feedback/menu_raw_*.webp`, so `menu_art.py` re-fits without calling the API. The renders used are
`images/feedback/menu_render_*.webp`.
