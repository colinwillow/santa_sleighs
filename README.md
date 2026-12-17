# Santa Slays

A bad, buff, milk-drunk Santa with a Rambo-size Gatling and a fat cigar, his elves, snowman monsters, abominable snowmen and a
destructible gingerbread town. Twin-stick, mobile first, co-op and versus online.

v2 is built on the Cyanide engine (`colinwillow/jax`). Status and who is building what: `LANES.md`. Brief: `HANDOVER.md`.
The old game (v1) is in `v1/` -- play it at `/v1/` on the site.

## v2 engine: Cyanide's lean core (lane A, builds 100-106)
The game is Cyanide's engine (`colinwillow/jax` build 2111) copied in and cut down: ONE ES module in ordered parts (`src/PARTS.txt`),
fetched + joined by `index.html` (no build step). Gate: `bash tools/check.sh` (syntax + PARTS match), `bash tools/check.sh --boot`
(the main game booted headless to play). Bump: `bash tools/bump.sh`. Combat smoke: `node tools/firstcontact.mjs` (bots, fire, blast, kill, KO).

- Title / home-screen name **SANTA SLAYS** (v1's logo + icons). Debug export stays `window.JAX`.
- Storage keys are `santa.*` (Cyanide's `jax.*` renamed everywhere: same github.io origin).
- Online: rooms `SS-XXXX` on Cyanide's ROBITS relay (`wss://robits-server.onrender.com`; it sleeps, the first join can take ~1 min).
  The Cloudflare relay is off for now: its match list is shared with Cyanide and would mix the two games' quick matches.
- Roster (`SANTA_ROSTER` in `07_player`): **SANTA** (lane B's `santa_tough.glb`, the default pick, b105) + Cyanide's CYANIDE (`cyanb`). Bots use the roster.
- Blocks: lane C's gingerbread atlas drives Cyanide's PJ block paint (`ginPaint`, b106; `docs/GINGERBREAD_BLOCKS.md`).
- PLAY on the title = the town (Cyanide's QUICK PLAY drop from the sky); the Construct hub is gone.

### Kept (67 parts)
| parts | what |
|---|---|
| `00_core` `00c_backdrop` `00d_skylife` `00b_gravity` | renderer, time of day, sky / horizon, gravity field |
| `00e_cut` | **new**: inert stand-ins for the names the kept parts still touch in the dropped ones (see below) |
| `01_world` `02_mega` `02b_voxel` `02c_rapier` | the city + block kit (PJ styles), MEGA buildings, voxel mesher, rigid debris (Rapier from jsDelivr) |
| `03_fx` `03b_warp` `03c_ring` `03c_accent` `03d_faction` `03d_arrival` `03e_cosmetic` `03g_styfx` | debris, explosions, grid warp, ring fx, accents, faction colours, the arrival ring, fx styles, stylized fx |
| `04_enemies` `04b_flyer` `04c_eblocks` `05j_spider` `05d_hive` | the enemies framework: golems, robot, KASA, wasps, mechs, flyer, spider walker, hives (spawners) |
| `05_props` `05i_barrel` `05g_loot` `05k_beacon` `05t_gridpow` `05w_helperbot` | sky pads, rockets, grenades, red barrels, loot + crates, gun beacons, power-ups, helper robot |
| `05z_blades` `05zs_skstreak` `05zt_skxform` | rollerblades (skate movement) |
| `05zh_filter` `05zi_colour` `05zj_atmos` | the look: CRT / pixel filter, colour grade, atmospheric fog |
| `06_audio_input` | audio + touch twin sticks / keyboard / gamepad |
| `07_player` `07b_wallrun` `07c_grind` `07d_cosacc` `07e_cover` | player, character loading, wall run, rail grind, accessories, auto-cover |
| `08_select` `08e_chamber` `08g_sigil` | title / select screen + menus, its set kit, the loading sigil |
| `09_combat` `09b_smash` `09b_chunks` `09c_throw` `09d_combo` `09e_emp` `09f_mwpn` `09g_wmel` `09f_scope` `09h_reload` `09i_gripedit` | melee, guns, auto aim, throws, combos, EMP, melee weapons, scope, active reload, grip editor |
| `10_update` `10b_weather` `10c_goggles` | frame loop, warm-up, the look, debug hooks, weather, x-ray goggles |
| `11_net` `11b_map` `12_bots` | online co-op + versus + match modes, minimap, bots |
| `12b_hitfx` `12c_celebrate` `12d_sling` `12c_drone` `12e_energy` `12f_prof` `12h_pool` | hit feedback, kill celebrations, slingshot, drones, shield bar, profiler, perf pool |

### Dropped (cyber-only, 43 parts)
bike `05m_bike` + ride ease `05l_mount` · jet `05q_jet` `05v_jetsnd` · rubik cube `05n_rubik` · ball arena `05y_arena` `05x_puck`
`05yg_goalseq` `05yf_arnfloor` · the Construct hub `05za_construct` `05zb_rafters` `05zg_gatelights` `05zc_mood` `05zd_backdrops`
`05ze_iris` `05zf_gatesign` `05zg_ringblocks` `08f_places` `12g_hublife` `05r_arms` `08h_wake` · boombox + music station `05s_boombox`
`10d_music` · crane `05b_crane_look` `05c_crane_play` · tunnels + sewers `01b_under` `01c_sewer` · centipede `05f_centipede` ·
freighter `05u_freighter` · robugs `05p_robugs` · cube zone + paint `05e_cubezone` `12i_cubepaint` `12j_paintkit` · puzzles `05h_puzzle` ·
territory `12h_territory` `12k_tervert` · sector beacon + shafts `05o_secbeacon` `05k_shaft` · accounts (Cyanide's Supabase) `03f_account`
· locker + crate cinematic + XP `08b_locker` `08c_cine` `08d_score` · the 3-D Majia sting `08i_splash3` (the 2-D `splash.js` stays).
Their sandboxes are off the SANDBOXES list. Bring one back: copy the part from Cyanide, put it in `src/PARTS.txt` + `index.html`, and
delete its names from `src/00e_cut.js` (the stand-ins were generated from the cross-references: off switches, empty lists, no-ops,
the street plane at height 0).

### Assets
Only what the kept code loads (a headless boot logged every request + every literal path): ~65 MB, not Cyanide's 1.5 GB. Characters:
`santa_tough.glb` (lane B), `cyanide_base.glb` + its clip donor `cybergirl.glb` / `cybergirl_poses.glb`. `images/` holds the UI / fx / sky art the core loads.

## Rescued from the cut (b113-b114)
Cyanide parked general fixes in whatever part a worker was in, so cutting those parts (b103) lost them silently (his b108 playtest: the
weapon fold button back, the flat grenade line, the untuned grid warp). All 43 cut parts were read line by line; everything general is back:

| fix | came from (Cyanide `src/`) | lives now |
|---|---|---|
| WEAPON FOLD BUTTON off (`#railfold` hidden) | `05s_boombox` 623-628 | `05s_hud` |
| FOOTBALL THROW + START+RING guide (arc start + landing ring), throw pose, throw failsafe, air-throw angle aim, sling cook, ball grip | `05s_boombox` 738-992, 1129-1145, 1244-1293 | `05s_hud` |
| SAFE AREAS (`--sal/--sar/--sat/--sab`), HUD placement (PEZ, HUDL core bar / dock, LEFT COLUMN ONE), HUD clearance, reload button (RLB), paired buttons (WPAIR), interact spot, HUD surge + break-off, reload bar slim, canvas fill, HUD layout rule | `05s_boombox` 547-732, 1014-1047, 1073-1128, 1458-1492, 1588-1600, 1704-1938 | `05s_hud` |
| grid warp: WARP CAP (the context-loss fix), WARP IDLE SKIP, WEAPON WARP CHARACTER, perfect-reload fx | `05s_boombox` 1146-1310 | `05s_hud` |
| pickup look (beacon light cone), loot crates + loot falls (`models/powerups/crate*.glb` restored) | `05s_boombox` 1348-1457 | `05s_hud` |
| their perf rows (PLAYER & MOVES, MISC) | `05s_boombox` 1494-1561 | `05s_hud` |
| JUMP KIT (city kickers / launches / big ramps) + SLIDE OFF JUMPS | `05m_bike` 236-237, 875-954 | `05m_jumpkit` |
| RING PLATFORM: BLOCKS (his default arrival platform) | `05zg_ringblocks` (whole) | `05zg_ringblocks` |
| first-tap music (FTU ate the tap that should start the song) | `05za_construct` 1141-1164 | `12z_rescue` |
| trapdoor iris tones (`conTone`) | `05za_construct` 2715-2718 | `12z_rescue` |
| SPLASH perf rows (on / off, play now, style) | `08h_wake` 86-90 | `12z_rescue` |
| score CALLOUTS (combo x10 / x20, triple slam, rail gunner, hive / core down) | `08d_score` 8-74 (not the account XP) | `12z_rescue` |
| SKATE TILT (lean on ramps / walls, air flips turn the body) | `05y_arena` 590, 632-653 | `12z_rescue` |
| CHUNK FREE load-end marker (shared kit tables never freed) | `12g_hublife` 288 | end of `12z_rescue` |
| new: EXPORT SETTINGS (perf DEBUG: every `santa.*` key as JSON) | -- | `12z_rescue` |

Left cut on purpose (features of the cut systems, not fixes): the Construct's skydive arrival and level wave-in (QUICK PLAY's drop falls back to
a fade), the hub's draw-time warm-up, the hero key-green spot colour, Cyanide's locker / XP / accounts, the boombox itself, the vehicles.
`JAX.hud` exposes the rescued switches for headless checks.
