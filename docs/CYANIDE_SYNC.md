# CYANIDE SYNC (lane H)

Santa Slays' engine is Cyanide (`colinwillow/jax`) as of **build 2111** = jax commit `584415a5` (Dec 16), cut down to the lean core.
Cyanide kept going: **288 commits** from `584415a5` to `f538e3ee` (build 2288, Dec 19). Each one is sorted below:

- **(a) PORT**: a general engine / feel / UI / controls / camera / aim / perf / net / HUD fix Santa Slays should have. Ordered by what Colin would notice on his phone.
- **(b) SKIP**: Cyanide-only content (cube / hex / board / World 1 worlds, nature + plant bombs, deployables, clam / sentry, mech / XO, truck, mega cannon,
  flamethrower / water jet, octo, smashball, the Construct hub...). A general system inside one is noted.
- **(c) DONE**: already in Santa Slays.
- *bump*: a build-number-only commit, frames / feedback pictures, reference sheets or docs about (b) work: nothing to port.

How to read a jax commit: `git -C <jax> show <hash>`. Port by exact-text hunk match (`tools`: lane H's scratch `hunkport.py` applied 997bb6a's 140 of 143 hunks
as-is: our parts are Cyanide's lines, so most hunks still match).

## (c) DONE
| jax | what | Santa |
|---|---|---|
| 997bb6ad | SCREEN SHAKE: one system `shk()`, SUBTLE default | **b196** lane H (SUBTLE made stricter: only blasts of power >= 1.4) |
| 4c6e8313 | Glow + texture: self-light on drones / deployables / crates / barrels | **b199** lane H `12zy_selflit` (heroes, snowmen, guns, props + glows, a level each) |
| 3de3f888 d22af735 a158f1c3 ad032060 5d89e875 d29c967a 95c53268 9fceaf5d(ivy part) e2d75a23(12n part) cdc564be | FRACTURE houses, passes 1-4, CRUMBLE, the carrier hull in 12n | lane G `12n_fracture` (b183-b194, from Cyanide's newest 12n) |

## (a) PORT -- in this order
| # | jax | build | what | parts it touches (ours) | lane / note |
|---|---|---|---|---|---|
| 1 | eda1c9b0 | 2275 | SHOT CAM TILT OFF: pushing UP on the right stick to shoot no longer tilts the camera up | 06_audio_input | A's file |
| 2 | 9f28082f | 2217 | STEP GLIDE: stairs / curbs / ramps without the stutter (new part 07f_stepglide) | 07_player, 10_update, + new part | A's files |
| 3 | 3e31c30b | 2235 | RAMP TILT ON FOOT: the body leans onto ramps, eased over the lip | 07f_stepglide, 10_update | needs #2 |
| 4 | 3150efbc | 2260 | SLAM CAM ONLY IF NEEDED + jump-kit ramps out of the step assist | 05z_blades, 07f_stepglide, 10_update | needs #2 |
| 5 | 7b751b90 | 2207 | THROW FIXES: the START arc is input only, landing ring on her ground plane (milk jugs!) | 05_props, 05s (our 05s_hud), 06, 09_combat, 12n_holster(cut) | A's files |
| 6 | 6cace909 | 2210 | PISTOL LOWER EASED: the one-hand pistol eases down after shooting | 09_combat, 09c_throw | A |
| 7 | 784e1bad | 2221 | SEEKER AIMS DOWN IN THE AIR on touch | 09_combat | A |
| 8 | 8d5c90b3 | 2220 | FIGHT PERF: grid ground for debris / bits / flyers, lean debris push, shared flyer death pieces, no 360 ms gun-clone freeze | 03_fx, 04_enemies, 04b_flyer, 05g_loot, 12f_prof | A (profiling fps: coordinate) |
| 9 | fc4e36ea | 2250 | CHUNKS SPIKE: finer chunk-build steps (a city block a step...), jump-kit clearance | 02_mega, 05m (our 05m_jumpkit), 12f_prof | A |
| 10 | 8de35cf0 | 2190 | IDLE UPLOADS: send only live instances, skip the dead fire pool + unmoved ring blocks | 02_mega, 03_fx, 05_props, 05g_loot, 05k_beacon, 05s, 05zg_ringblocks | A |
| 11 | 6e4ff9c2 | 2265 | GROWTH FIX: flyer bomb rings reused (~120 orphan GPU geometries a minute of fighting) | 04b_flyer, 12f_prof | A (a leak) |
| 12 | bb001370 | 2242 | NEST FIGHT: a mech breakup's shadows from its 6 biggest pieces only (the snowmen are mech skins) | 04_enemies, 12f_prof | A |
| 13 | bec8b5fd | 2123 | TOON ink no longer draws THROUGH fire / puffs / sparks / glass | look.js (root) | A |
| 14 | da622f0a | 2213 | CRT lens bends the whole result (no doubled corners at 50 % blend) + CRT CURVE AMOUNT | 05zh_filter, index.html | A |
| 15 | 4aed9b61 | 2243 | QUIT TO MENU: the hero no longer invisible on the select stage | 07_player, 08_select, 10_update | A |
| 16 | f54a3d78 | 2120 | QUICK PLAY trapdoor a real hole (not a flat plane of light) | 08_select | A (if our PLAY still uses it) |
| 17 | aa85e07a | 2117 | SKATE BOOST top speed switch + the rapid-fire sounds stopped | 05_props, 05z_blades, 06 | A |
| 18 | 9f9d3761 | 2209 | SKATES ON / OFF: no sink, no pop | 05z_blades, 05zt_skxform, 10_update | A |
| 19 | 781dbca8 | 2224 | BLADE STEP ASSIST: curbs / stair treads roll up as a step on skates | 05z_blades | A |
| 20 | 30bdc33d | 2231 | LIP EASE: no upright snap off a vert wall on skates | 05z_blades | A |
| 21 | 94dd800a | 2261 | BLADE MELEE CARRY: a strike on blades adds to her speed | 05y_arena(cut), 09_combat | A |
| 22 | f862d6ca | 2246 | SLIDE LAUNCH: a slide off a jump ramp is a boost pad | 05m (our 05m_jumpkit), 07f_stepglide, 10_update | needs #2 |
| 23 | 72284a1b | 2252 | VERT SLIDE LAUNCH: a slide into a vert wall launches her up it | 07f_stepglide | needs #2 |
| 24 | 82b12455 3c76cd1e | 2225-6 | REBUILD SOUND = a recorded low stone thunk + RUBBLE IMPACTS (block + Rapier paths) | 03_fx, 06, 10_update, 02c_rapier | A / E (sound: check recorded CC0 only) |
| 25 | 838b0ec2 | 2228 | THE LASER AUDIT: synth stand-ins (k_slam / k_plasma) replaced | many | E (sound audit; recorded only) |
| 26 | acd86ad2 | 2256 | LONG PITCH: a hero row's longPitch turns the long gun about the grip (rifle level) | 07_player, 09_combat | A / B (the rifle hold) |
| 27 | 01e64a82 | 2203 | DRONES STAY CLOSE: the drones hover in frame, leave visibly | 12c_drone | A |
| 28 | 8fb25c66 ada35370 | 2232, 2264 | PROFILER sysWA + tools/spikeperf.mjs; tools/progcensus.mjs (shader programs) | 12f_prof, tools | A (tools) |
| 29 | 452e60f2 | 2282 | MATCH BY INPUT (default OFF): touch / pad / kbm on the quick-match ticket | 11_net | A (off by default: low) |
| 30 | 323a1ed7 | 2200 | RAIN subtle, along local gravity, stops under cover | 10b_weather | C (our weather is snow: only the cover / gravity idea) |
| -- | a9409a9b ef415459 22f63af5 | 2266-2274 | STALE PROGRAM DROP + GLOW FOLD: shipped, then defaulted OFF after his iPhone crashes (2274) | 01_world, 12f_prof | not ported (off in Cyanide too) |

## (b) SKIP -- Cyanide-only
| jax | what |
|---|---|
| 57aa7381 | iOS app icon (Cyan) |
| 2ffc7ee8 | cube pad look up / down (gravity cube) |
| 64e85942 be9147bc 2966b8ad c9ce9177 413b450b | TURRET CLAM / SENTRY CUBE (+ pad, start, hits) |
| ecfe6ffd e18a460d 2fcb575b | ball ARENA size, ARENA BOTS, SMASHBALL rename (05y cut) |
| e6faa59b 7cdb4423 ba8ff6d5 fd8cb204 1bfc8cdf b5d51f24 | cube base-build sandbox |
| f76bc36e | SKATE PARK generator (a sandbox; its 07c_grind / 05z hunks are for it) |
| ad94e862 f21a91f2 3ef8d68d 6b8e7c16 124ece78 118135c0 48318fe0 e40f6546 bde4d216 499971ff 7c19d0dd d7a9a5a8 c118355b 5fcfa7b7 e185b295 6facbda3 20552ea9 c8801438 0b21df96 a3692da5 6c624e07 21b59928 a5b0346a 541cb4a7 8ba604e2 00bb5896 e2d75a23 16a9b1ed 4f6ccddc 3d3d3a0a da8800ee 3c845445 48e7a59b | BACK TO NATURE: plant bombs, growth, creepers, capture loop, canopies, goalie tree, plant-bomb countdown fixes |
| 308b2971 000c4588 fbc59ff0 f63cc490 2df83ab5 c92b0485 2a27a0a7 a5ef3fd1 6f3835f6 | NATURE vs MACHINE territory + NGRASS |
| f2abfd88 c3de1cbf aa1142e2 41706235 03f982bb c19951b9 24e91cc3 2169b4a1 a2812462 642391c2 4294e5c5 5e184656 9590b89a 4aa2a876 fd73d003 b9cddfcf 5ca2d377 839e9470 | DEPLOYABLES (balls / discs / pads, spider / drone / turret / guard / walker, robo spider + walker) |
| adf3bf7e 167c4a5c 0a50d0b0 | builder robot |
| 2184438a e2ed738a 723a5e0d 89c1b091 17c85f59 | ARTICULATE sandboxes: reach + grab, holster / draw, hand-on-door (new parts; a general system later if Santa wants holsters) |
| 266720da 8a985887 5f0381d6 | helper robot staged unfold (Cyanide's robot look) |
| 6892944d | MIXED STYLES sandbox |
| 6446107f | MAJIA 3-D splash timing (08i_splash3 cut) |
| 52349099 dbff0c52 | CITY GRID sandbox (12m_citygrid) |
| 76c4d6ee 5c822d65 ad33c146 | WET SHEEN, puddles, rain streaks, gutter puddles (rain look) |
| f17711c4 46d4c7ca 60da8b5f f661eb6b | THROWABLES PICKER tray + cube grenade arc (a HUD feature: ask Colin if Santa wants a throwables tray for jugs / presents) |
| d7f8bbdd bc207bcb 77d28dae b0d53d89 8dd28d7b | MECH WALKER / XO exosuit |
| 574d3480 4975c983 d3c29fbe c471aa88 | OFF-ROAD TRUCK (its bike reverse-steer hunk: bike cut) |
| 433620a8 f9eb406e | HEX WORLD |
| 28cfb3c1 518a4a56 f5a3ffc2 aa5f8e4b 5c624d32 55073fb4 00c5e23e | CITY 2 + TILES |
| 8fc2994e 0c28b3e0 76047278 99593c30 12ffafd8 7dfe558d 23033fe8 | THE BOARD sandbox |
| 69f1d377 ad65e7d3 e4f05892 | MEGA CANNON |
| dab42265 ce6ef920 8ab897bc 2840025f 0646b24f 36c27207 5b1639d8 | FLAMETHROWER + WATER JET |
| 7e50de07 6ff0de4d | ENEMY ACCENT pink / cyan |
| 8226ad05 | CYAN MINIMAL skin |
| b876d40b 16238c41 | spawn STAGING COURTYARD |
| deb24027 cffff2bc 4892b156 fc180d34 7d807d19 | OCTO enemy (+ its iPhone shader crash fix) |
| 257de412 | BOSS HARDER (the boss robot) |
| d333248d | ENCOUNTERS (04e_encounter: data-first finite fights). A general system: worth a look when Santa gets designed fights |
| 0b14fcad 5f921ed7 4447a544 706aa0f1 4f7f70dd 4d03a5be da65a023 e9ceb8bb 2de02c75 ce03548d f34b8584 b0bd6116 06846307 7e3c4ea3 f63ce651 3799677d bf9403ce 7d308613 f538e3ee | WORLD 1 docs + blockout pieces (f34b8584's tools/movetable.mjs could measure Santa's moves later) |

## bump / frames / references (nothing to port)
7051a53c a1cf388f ed3dbba0 9635edce bcb2bca1 a9c8971f a468a732 1792805f 3e6f6334 7d574088 04afe1e3 0db8736d 0376908b 9b8f2555 93df8ea3 8845b341
8f04daed 62bdd7cc 9795e282 bd05b786 b51859a3 bf9634c3 37874ed8 5cb7411c c9652e84 2164fb2c 7d2e8e4c 2988ad8a e5ac4057 ae09e8b4 462c6f93 57885c7c
99593c30 03925764 e93c4919 3ff92ec5 0cef4b7a 19be1fa0 a1b6c7a2 96f3318f 28d42e8e f0ab50e7 36dcc447 081cbb20 78b41c81 0d775c1d e36973c4 320f4cfd
6d043675 1f71cf26 932d900f 845b3a20 43fecee8 398b3b70 201aa470 171ffcf4 531523ce 252a8dd2 2ab2661b 51aca44b 17fe0d79 c0a61908 61adeb94 15d89684
159fa71e aa51e51d 2defc3bc 0d4728f7 d62d218f 401216fa 5e3296ac 2c588a89 e7fb9eb6 877e05f7 92b1c3cd 126ae7ed 08dc0e4e 669f9b3d

## Progress
- b196 screen shake. b199 self-light. b201 #1 shot cam tilt. Then #2-4 + #22-23 step glide, ramp tilt, slide launches, slam cam (07f_stepglide = jax HEAD; the 05z step-assist hunks of 3150efbc wait for the skates set #18-20). #5-7 throw fixes (its cube / holster hunks skipped), pistol lower eased, seeker aim down. Then #8-12 the perf set (its 12f profiler-census hunks skipped). Then #13-16 toon ink, CRT, quit-to-menu, trapdoor. Then #17-21 the skates set (+ 3150efbc's 05z step-assist hunks; 94dd800a's arena hunk skipped). Then #24 rebuild + rubble sounds (synth SNAP / SHIMMER modes dropped), #26 long pitch (mechanism only, set per hero row), #27 drones. #25 LASER AUDIT handed to lane E (its sfxSparkX is synth: needs a recorded crackle). Then #28 the profiler's sysWA timers (12f; its tools need Cyanide's newer fight kit: not copied). #29 MATCH BY INPUT not ported (needs the Cloudflare relay, which is off here). #30 left to lane C (rain only; our weather is snow). The (a) list is done; new Cyanide commits after f538e3ee: sort them the same way.
