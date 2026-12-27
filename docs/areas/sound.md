# Sound by numbers

Written by `node tools/sound_table.mjs` (do not edit by hand; run it again after adding a recording, it also feeds `sounds.html`). Nobody has listened: these are measurements.

- **loud**: loudness of the file itself, K-weighted (ITU-R BS.1770) over its loudest 0.4 s, whole file for loops. **peak**: highest sample. **start / end**: silence in ms (40 dB under its own loudest moment). **vol**: the usual number in the code (middle of all places; formulas are estimated, distance is not counted). **fix**: the factor in `assets/levels.js`. **heard** = loud + vol + fix, in dB.
- A kind is compared with its own middle. More than 6 dB above: brought down to about 4. More than 6 below: brought up only where the code asks for at least half volume (a low number was meant), at most doubled. Takes of one sound stay within about 3 dB of each other. The files are untouched.
- Listening: `sounds.html` (in the game's volumes; round button left = all, one after the other).

1215 files, 494 of them played by the new game.

## Found on the way (Dec 25)

- Three sounds in the new game were not recordings by their own source notes and are out of it: `loop_footjet` (Kenney Sci-Fi engines) under the drivable cars' engine is now `mech_conv_loop` (a real motor); `loop_slide` (an electric blade drone) under the plough's blade is now `sa_slide_loop` (Santa sliding on snow); `jingle_1` (a game's "important item" tune, Cyanide's hive jingle) when the hat goes on in the houses is now `pu_bell_2` (a real bell).
- `k_swoosh_*`, `k_boom` and `metal_clang_*` come from Colin's own older game; the credits name that library but not the recording behind them. Whether they are real recordings cannot be seen from here.
- `xv_big_*` is a real voice (CC0) whose pitch was changed by a program.
- The paused old game still has made-up sounds and computer voices (announcer and heroes, lasers, sword hum). Not touched.

## No line in audio/CREDITS.txt

Used by the new game: bv_big_1.jxa, bv_big_2.jxa, bv_big_3.jxa, bv_big_4.jxa, bv_big_5.jxa, bv_big_6.jxa, impact_knock_a.jxa, sg_case_1.mp3, sg_case_2.mp3, sg_case_3.mp3, sg_casew_1.mp3, sg_casew_2.mp3, sg_cock_1.mp3, sg_hit_1.mp3, sg_hit_2.mp3, sg_in_1.mp3, sg_low_1.mp3, sg_open_1.mp3, sg_out_1.mp3, sg_room_1.mp3, sg_sheet_1.mp3, sg_sheet_2.mp3, sg_shot_1.mp3, sg_shot_2.mp3, sg_shot_3.mp3, sg_shut_1.mp3, sg_tail_1.mp3, sg_tail_2.mp3.

Only in the paused old game (288), by family: am, bh_*, build_*, bv_*, crate_*, cv, cv_*, eq_*, fc_*, hurt_*, impact_*, ka_*, kn_*, ld_*, loop_*, music/chopped_classical_funk, mv_*, pv_*, qv_*, ready_*, rl_*, robot/rb_chirpy_alert, robot/rb_chirpy_death, robot/rb_chirpy_hurt, robot/rb_chirpy_idle, robot/rb_chirpy_step, robot/rb_chirpy_windup, sl_*, slide_*, sw_*, vop/vo_*, vt, yv_*.

## bangs (middle -20 dB)

| file | loud | peak | start | end | length | vol | fix | heard | | where |
|---|---|---|---|---|---|---|---|---|---|---|
| slm_crack_3.jxa | -13.3 | -0.5 | 0 | 159 | 0.73 | 1 | 0.68 | -16.6 |  | monsters, react, weapons |
| launch_3.jxa | -14.8 | 0 | 0 | 9 | 1.13 | 0.8 |  | -16.7 |  | weapons |
| slm_crack_4.jxa | -13.2 | -0.3 | 0 | 159 | 0.7 | 1 | 0.67 | -16.7 |  | monsters, react, weapons |
| launch_1.jxa | -14.9 | -5.6 | 0 | 6 | 1.15 | 0.8 |  | -16.8 |  | weapons |
| slm_crack_1.jxa | -14.3 | -0.7 | 0 | 156 | 0.7 | 1 | 0.75 | -16.8 |  | monsters, react, weapons |
| slm_crack_2.jxa | -16.4 | -0.3 | 0 | 210 | 0.74 | 1 | 0.9 | -17.3 |  | monsters, react, weapons |
| launch_2.jxa | -15.7 | -6.7 | 0 | 3 | 1.05 | 0.8 |  | -17.6 |  | weapons |
| sa_thump | -15.4 | -0.7 | 0 | 339 | 0.85 | 0.7 |  | -18.5 |  | cars, monsters, react, weapons, workshop, people, santa |
| xboom_1.jxa | -11.7 | -2 | 0 | 15 | 2.34 | 0.6 | 0.75 | -18.6 |  | weapons |
| xboom_4.jxa | -11.8 | -2.7 | 0 | 42 | 2.4 | 0.6 | 0.75 | -18.7 |  | weapons |
| xboom_3.jxa | -14.4 | -1.8 | 0 | 45 | 2.4 | 0.6 |  | -18.8 |  | weapons |
| sa_fistbig | -15.8 | -0.6 | 0 | 243 | 0.6 | 0.7 |  | -18.9 |  | monsters, weapons, santa |
| mg_b_loop.jxa | -19.7 | -3.7 | 0 | 0 | 1.8 | 1 |  | -19.7 |  | weapons |
| mk_metal_2.jxa | -15.9 | 0 | 0 | 108 | 0.37 | 0.6 |  | -20.3 |  | react, workshop |
| sa_fist_1 | -15.9 | -0.2 | 0 | 159 | 0.42 | 0.6 |  | -20.3 |  | monsters, weapons, workshop, santa |
| sa_fist_2 | -16.1 | -0.5 | 0 | 117 | 0.42 | 0.6 |  | -20.5 |  | monsters, weapons, workshop, santa |
| sa_fist_3 | -16.2 | -0.8 | 0 | 129 | 0.42 | 0.6 |  | -20.6 |  | monsters, weapons, santa |
| xboom_2.jxa | -16.4 | -2.8 | 0 | 24 | 2.4 | 0.6 |  | -20.8 |  | weapons |
| mk_metal_1.jxa | -16.5 | -0.3 | 0 | 117 | 0.43 | 0.6 |  | -20.9 |  | react, workshop |
| mk_metal_4.jxa | -16.7 | -0.6 | 0 | 117 | 0.42 | 0.6 |  | -21.1 |  | react |
| mk_metal_3.jxa | -17.4 | -0.5 | 0 | 99 | 0.38 | 0.6 |  | -21.8 |  | react |
| sa_fist_4 | -17.5 | -0.8 | 0 | 150 | 0.42 | 0.6 |  | -21.9 |  | monsters, weapons, santa |
| mg_b_tail.jxa | -22.1 | -5.4 | 0 | 177 | 1.59 | 1 |  | -22.1 |  | weapons |
| slm_debris_1.jxa | -20.1 | -1.6 | 3 | 72 | 1.04 | 0.21 |  | -33.7 | soft on purpose | weapons |
| slm_debris_2.jxa | -20.4 | -2.1 | 0 | 108 | 1.06 | 0.21 |  | -34 | soft on purpose | weapons |
| slm_debris_3.jxa | -21.8 | -1.3 | 0 | 138 | 1.21 | 0.21 |  | -35.4 | soft on purpose | weapons |

## bells and signals (middle -23.9 dB)

| file | loud | peak | start | end | length | vol | fix | heard | | where |
|---|---|---|---|---|---|---|---|---|---|---|
| st_alarm | -18.1 | -12.7 | 0 | 90 | 3.62 | 1 |  | -18.1 |  | street |
| dn_honk_2 | -13.6 | -5.2 | 0 | 72 | 1.84 | 1 | 0.55 | -18.8 |  | diner |
| dn_honk_1 | -13.9 | -5.8 | 0 | 72 | 1.85 | 1 | 0.55 | -19.1 |  | cars, diner |
| ci_timer_ring | -17 | -2.6 | 0 | 6 | 0.79 | 0.7 |  | -20.1 |  | clockin, garage, workshop |
| cc_toot_1 | -15.8 | -6.2 | 0 | 3 | 1.16 | 0.6 |  | -20.2 |  | diner, garage, workshop, yard |
| st_bikebell | -19.1 | -13.6 | 0 | 12 | 1.15 | 0.8 |  | -21 |  | diner, monsters, street, workshop |
| ms_spring | -20.4 | -1.6 | 0 | 24 | 1.69 | 0.8 |  | -22.3 |  | cars, monsters, workshop |
| pu_bell_3.jxa | -16 | -0.8 | 6 | 81 | 1.06 | 0.55 | 0.86 | -22.5 |  | cars |
| st_spring_1 | -20.7 | -0.7 | 0 | 21 | 0.35 | 0.7 |  | -23.8 |  | clockin, garage, houses, street, voices, yard |
| pu_bell_2.jxa | -18.8 | -0.4 | 9 | 132 | 0.95 | 0.55 |  | -24 |  | cars, guns, houses |
| di_doorbell | -19.3 | -11 | 0 | 15 | 1.1 | 0.5 |  | -25.3 |  | clockin, diner, garage, guns, houses, voices |
| st_spring_2 | -22.7 | -5.3 | 0 | 12 | 0.34 | 0.7 |  | -25.8 |  | clockin, garage, houses, street, voices, yard |
| st_bell | -24.2 | -4.4 | 0 | 18 | 0.25 | 0.8 |  | -26.1 |  | cars, clockin, diner, garage, houses, monsters, street, voices, weapons, workshop, yard, people |
| fi_bells | -25.7 | -10.5 | 0 | 15 | 0.74 | 0.6 | 1.58 | -26.2 |  | houses, monsters, sack, voices, people |
| pu_bell_1.jxa | -24.4 | -1.5 | 9 | 144 | 0.88 | 0.5 | 1.6 | -26.3 |  | cars, houses, slope, weapons, workshop, santa |
| di_bearing | -21.4 | -1.4 | 0 | 15 | 1.87 | 0.5 |  | -27.4 |  | clockin, club, diner, garage, guns, lift, voices |
| sl_bells_loop | -27.2 | -9.4 | 0 | 0 | 6.05 | 0.08 |  | -49.1 | soft on purpose | people |
| sl_bells_loop.jxa | -25 | -6.5 | 0 | 0 | 6.05 | 0.05 |  | -51 | soft on purpose | cars |

## buttons (middle -23.9 dB)

| file | loud | peak | start | end | length | vol | fix | heard | | where |
|---|---|---|---|---|---|---|---|---|---|---|
| go_out_1 | -16.4 | -1.5 | 0 | 30 | 0.32 | 0.45 |  | -23.3 |  | got_table |
| go_dry_1 | -19 | -1 | 0 | 57 | 0.16 | 0.6 |  | -23.4 |  | got_table |
| go_in_1 | -16.5 | -1.2 | 0 | 18 | 0.28 | 0.45 |  | -23.4 |  | got_table |
| go_dry_2 | -19.3 | -0.8 | 0 | 54 | 0.16 | 0.6 |  | -23.7 |  | got_table |
| go_up_2 | -14.5 | -1.4 | 0 | 42 | 0.2 | 0.34 |  | -23.9 |  | got_table |
| go_up_1 | -14.6 | -1.1 | 0 | 42 | 0.2 | 0.34 |  | -24 |  | got_table |
| go_tap_1 | -19 | -1.3 | 0 | 30 | 0.12 | 0.5 |  | -25 |  | got_table |
| go_tap_2 | -19 | -1.4 | 0 | 30 | 0.12 | 0.5 |  | -25 |  | got_table |
| go_tick_1 | -23.8 | -2 | 0 | 33 | 0.07 | 0.6 |  | -28.2 |  | got_table |

## cloth and paper (middle -24.5 dB)

| file | loud | peak | start | end | length | vol | fix | heard | | where |
|---|---|---|---|---|---|---|---|---|---|---|
| fi_unroll | -17.4 | -0.6 | 0 | 21 | 1.22 | 1 |  | -17.4 | loud | voices |
| sa_letter_take | -17.7 | -0.4 | 0 | 9 | 0.4 | 1 |  | -17.7 | loud | voices, santa |
| st_paper | -20.1 | -6.1 | 0 | 12 | 0.55 | 1 |  | -20.1 |  | diner, garage, garage_papers, read, street, touch |
| sa_letter_pocket | -20.8 | -7.4 | 0 | 42 | 1.68 | 1 |  | -20.8 |  | santa |
| ms_nylon_2 | -22.2 | -0.4 | 0 | 6 | 1.36 | 1 |  | -22.2 |  | monsters |
| st_bag_3 | -21.3 | -0.6 | 0 | 24 | 0.44 | 0.8 |  | -23.2 |  | houses, sack, street |
| ms_nylon_1 | -24 | -1.4 | 0 | 21 | 0.7 | 1 |  | -24 |  | monsters |
| ms_sock_2 | -22.4 | -7.2 | 0 | 24 | 0.48 | 0.8 |  | -24.3 |  | club, diner, guns, monsters, voices, workshop, yard, people |
| ms_rustle_3 | -21.4 | -4.1 | 0 | 12 | 0.53 | 0.7 |  | -24.5 |  | cars, club, garage_papers, houses, monsters, read, voices, wear, workshop, yard, people |
| ms_sock_1 | -22.6 | -7.1 | 0 | 6 | 0.49 | 0.8 |  | -24.5 |  | club, diner, guns, monsters, voices, workshop, yard, people |
| st_bag_1 | -22.7 | 0.2 | 0 | 18 | 0.55 | 0.8 |  | -24.6 |  | clockin, garage, houses, lift, sack, street, touch, workshop |
| sa_letter_turn | -24.9 | -5.2 | 0 | 48 | 0.52 | 1 |  | -24.9 |  | voices, santa |
| st_bag_2 | -23 | -1 | 0 | 9 | 1.05 | 0.8 |  | -24.9 |  | clockin, garage, houses, lift, sack, street, touch |
| ms_rustle_2 | -22.8 | -4.5 | 0 | 27 | 0.5 | 0.7 |  | -25.9 |  | cars, club, garage_papers, home, houses, monsters, read, voices, wear, workshop, yard, people |
| ms_rustle_1 | -23.9 | -7.2 | 0 | 12 | 0.57 | 0.7 |  | -27 |  | cars, clockin, club, garage, garage_papers, home, houses, monsters, read, touch, voices, wear, workshop, yard, people |
| fi_cloth_1 | -24.7 | -8.5 | 24 | 27 | 0.77 | 0.7 |  | -27.8 |  | clockin, garage, garage_papers, home, read, sack, touch, voices, wear, workshop, yard, people, santa |
| fi_cloth_2 | -24.7 | -7.2 | 0 | 42 | 0.72 | 0.7 |  | -27.8 |  | clockin, garage, garage_papers, home, read, sack, touch, voices, wear, workshop, yard, people, santa |

## doors and lids (middle -21.5 dB)

| file | loud | peak | start | end | length | vol | fix | heard | | where |
|---|---|---|---|---|---|---|---|---|---|---|
| ms_gate | -14.5 | -0.5 | 0 | 12 | 0.31 | 1 |  | -14.5 | loud | clockin, monsters |
| ca_blade | -15.3 | -1 | 0 | 24 | 1.38 | 1 |  | -15.3 | loud | monsters, voices |
| ca_hood_shut | -16 | -4.2 | 0 | 15 | 0.5 | 1 |  | -16 |  | voices |
| ca_rail | -13.6 | -0.8 | 0 | 3 | 1.32 | 0.7 |  | -16.7 |  | cars, clockin, diner, garage, lift, react, voices |
| st_lid_2 | -16.7 | -0.8 | 0 | 15 | 0.35 | 0.9 |  | -17.6 |  | guns, home, monsters, react, street, wear, yard |
| hm_fridge_open | -18.2 | -0.9 | 0 | 15 | 0.78 | 1 |  | -18.2 |  | garage, home, voices |
| ca_shutter | -11.6 | 0.9 | 0 | 15 | 0.82 | 0.8 | 0.58 | -18.3 |  | cars, diner, voices, yard |
| st_lid_1 | -18 | -0.9 | 0 | 18 | 0.32 | 0.9 |  | -18.9 |  | guns, home, monsters, react, street, wear, yard |
| ci_garage | -19.3 | -6 | 0 | 120 | 3.41 | 1 |  | -19.3 |  | clockin, garage |
| ca_shut | -20.6 | -4.3 | 0 | 45 | 0.57 | 0.9 |  | -21.5 |  | cars, houses, voices |
| ca_salt | -21.8 | -0.9 | 0 | 69 | 1.78 | 1 |  | -21.8 |  | voices |
| hm_fridge_shut | -21.2 | -0.9 | 0 | 12 | 0.35 | 0.9 |  | -22.1 |  | garage, home, voices |
| st_lid_up | -20.3 | -6 | 0 | 12 | 0.63 | 0.8 |  | -22.2 |  | diner, monsters, street |
| st_squeal_1 | -22.7 | -4.9 | 0 | 15 | 0.35 | 0.6 | 1.66 | -22.7 |  | street, voices, yard |
| st_squeal_2 | -24.2 | -11 | 0 | 18 | 0.29 | 0.6 | 1.97 | -22.7 |  | street, voices, yard |
| ca_hood | -23.2 | -5.6 | 0 | 87 | 0.62 | 0.8 |  | -25.1 |  | cars, voices |
| ca_trunk | -24.2 | -4.6 | 0 | 18 | 0.41 | 0.9 |  | -25.1 |  | cars, voices |
| ca_open | -24.4 | -2.7 | 0 | 15 | 0.36 | 0.8 |  | -26.3 |  | cars, voices |
| ca_hiss | -21.3 | -9.4 | 0 | 66 | 0.82 | 0.5 |  | -27.3 |  | clockin, diner, voices, weapons, workshop, yard |

## engines and running things (middle -33 dB)

| file | loud | peak | start | end | length | vol | fix | heard | | where |
|---|---|---|---|---|---|---|---|---|---|---|
| yf_two_loop | -19.1 | -5 | 0 | 0 | 4.2 | 1 |  | -19.1 | loud | yard |
| yf_one_loop | -20.2 | -7 | 0 | 0 | 4.2 | 1 |  | -20.2 | loud | yard |
| cl_murmur_loop | -23.1 | -4.2 | 0 | 3 | 10.3 | 1 |  | -23.1 | loud | club |
| ms_roll_loop | -22.9 | -9.2 | 0 | 0 | 2.4 | 0.66 |  | -26.5 | loud | home, monsters, yard |
| wh_wash_loop | -20.6 | -4.8 | 0 | 0 | 5.2 | 0.48 |  | -27 |  | workshop |
| cl_roll_loop | -22.2 | -6.1 | 87 | 18 | 54.77 | 0.45 |  | -29.1 |  | club |
| loop_jet.jxa | -17.3 | -5.9 | 0 | 0 | 2.4 | 0.18 |  | -32.2 |  | cars |
| cl_floor_loop | -23.4 | -5.1 | 0 | 39 | 51.76 | 0.33 |  | -33 |  | club, people |
| st_cart_loop | -22 | -7.9 | 0 | 0 | 2.96 | 0.27 |  | -33.4 |  | street, voices, people |
| mech_conv_loop.jxa | -23.1 | -10.2 | 0 | 0 | 2.2 | 0.3 |  | -33.6 |  | cars, houses, road, workshop |
| wh_boil_loop | -25.3 | -2.4 | 0 | 0 | 7.2 | 0.34 |  | -34.7 |  | workshop |
| gat_spin_loop | -21.8 | -10.4 | 0 | 0 | 2.75 | 0.22 |  | -35 |  | cars, weapons |
| sk_scrape.jxa | -20.9 | -7.9 | 0 | 3 | 1.45 | 0.18 |  | -35.8 |  | cars, slope |
| sa_slide_loop | -22.5 | -6.5 | 0 | 0 | 2.28 | 0.21 |  | -36.1 |  | cars, home, road, sack, slope, voices, yard, santa |
| pl_engine_loop | -22 | -8.3 | 0 | 0 | 4.7 | 0.17 |  | -37.4 |  | cars, road, voices |

## falls to pieces (middle -14.7 dB)

| file | loud | peak | start | end | length | vol | fix | heard | | where |
|---|---|---|---|---|---|---|---|---|---|---|
| k_boom.jxa | -5.3 | 0 | 12 | 33 | 1.17 | 0.8 |  | -7.2 | loud | cars |
| ms_collapse | -9.5 | -0.8 | 0 | 12 | 1.42 | 1 | 0.73 | -12.2 |  | monsters |
| ms_sockburst | -9.8 | 0.5 | 0 | 18 | 1.13 | 1 | 0.76 | -12.2 |  | monsters |
| ca_letters | -10.6 | 0 | 6 | 87 | 2.26 | 0.8 |  | -12.5 |  | cars, voices |
| di_signfall | -12.7 | -1.2 | 6 | 27 | 2.62 | 1 |  | -12.7 |  | voices |
| ms_woodbreak | -13.1 | -0.9 | 0 | 15 | 0.68 | 1 |  | -13.1 |  | burst, monsters, snowmen |
| st_snow_down | -12.8 | -0.8 | 0 | 21 | 1.17 | 0.8 |  | -14.7 |  | houses, sack, slope, street, voices |
| ms_wreathburst | -16.9 | -0.8 | 0 | 9 | 0.86 | 1 |  | -16.9 |  | monsters |
| ms_glassfall | -15.3 | -0.5 | 0 | 9 | 0.86 | 0.8 |  | -17.2 |  | club, diner, monsters, weapons, workshop |
| ms_potbreak | -17.2 | -0.8 | 0 | 48 | 0.94 | 1 |  | -17.2 |  | monsters, slope |
| ms_tear | -18.1 | -0.4 | 0 | 9 | 0.74 | 0.7 |  | -21.2 | soft | monsters, snowmen, workshop, yard |
| br_glassfall_1 | -14.5 | 0.4 | 0 | 3 | 0.3 | 0.25 |  | -26.5 | soft on purpose | weapons |
| br_glassfall_2 | -17.7 | -0.1 | 0 | 0 | 0.77 | 0.25 |  | -29.7 | soft on purpose | weapons |

## hits (middle -23.7 dB)

| file | loud | peak | start | end | length | vol | fix | heard | | where |
|---|---|---|---|---|---|---|---|---|---|---|
| sg_hit_2 | -11.6 | -0.7 | 0 | 267 | 0.7 | 0.8 |  | -13.5 | loud | weapons |
| sg_hit_1 | -12.7 | -0.8 | 0 | 231 | 0.6 | 0.8 |  | -14.6 | loud | weapons |
| bl_smash_2.jxa | -16.7 | -1.9 | 0 | 84 | 0.7 | 1 |  | -16.7 | loud | garage |
| bl_smash_1.jxa | -16.8 | -0.2 | 0 | 84 | 0.7 | 1 |  | -16.8 | loud | garage |
| ms_trap | -14.4 | -0.4 | 0 | 15 | 0.26 | 1 | 0.62 | -18.6 |  | diner, monsters |
| br_woodfall_2 | -17.9 | 1.2 | 0 | 48 | 0.32 | 0.9 |  | -18.8 |  | burst |
| bh_stone_5.jxa | -15.4 | 0 | 0 | 27 | 0.55 | 1 | 0.65 | -19.1 |  | weapons |
| metal_clang_01.jxa | -7 | 0 | 3 | 21 | 0.67 | 0.8 | 0.31 | -19.1 |  | cars, workshop |
| metal_clang_02.jxa | -6.2 | 0 | 12 | 39 | 0.69 | 0.8 | 0.28 | -19.2 |  | cars, workshop |
| ms_jaw | -14.4 | -0.2 | 0 | 12 | 0.58 | 0.8 | 0.72 | -19.2 |  | diner, monsters, workshop |
| ms_potcrack_1 | -19.4 | -1.5 | 0 | 42 | 0.39 | 1 |  | -19.4 |  | guns, houses, monsters, slope |
| st_cart_hit_2 | -13.7 | -0.8 | 0 | 15 | 0.39 | 0.5 |  | -19.7 |  | street |
| br_woodfall_1 | -18.9 | 0.9 | 0 | 0 | 0.57 | 0.9 |  | -19.8 |  | burst |
| sa_land | -17.1 | -1.3 | 0 | 39 | 0.86 | 0.7 |  | -20.2 |  | santa |
| ms_block | -12.8 | -0.8 | 0 | 60 | 1.15 | 0.8 | 0.52 | -20.4 |  | club, monsters, workshop, people |
| ms_boxsnap | -17.1 | -1.9 | 0 | 12 | 0.33 | 1 | 0.68 | -20.4 |  | monsters |
| ms_spade | -16.2 | -0.8 | 0 | 18 | 0.37 | 1 | 0.62 | -20.4 |  | monsters, yard |
| ms_spadehit | -16.9 | -0.4 | 0 | 12 | 0.4 | 1 | 0.67 | -20.4 |  | monsters, yard |
| bh_stone_3.jxa | -20.6 | -0.8 | 0 | 63 | 0.36 | 1 |  | -20.6 |  | weapons |
| br_wood_3 | -17.8 | 0.9 | 3 | 3 | 0.28 | 1 | 0.72 | -20.7 |  | burst, houses, react |
| bh_stone_2.jxa | -21 | 0 | 0 | 93 | 0.29 | 1 |  | -21 |  | weapons |
| bh_dirt_3.jxa | -15.4 | 0 | 0 | 78 | 0.47 | 1 | 0.5 | -21.4 |  | weapons |
| bh_wood_4.jxa | -17 | 0 | 0 | 30 | 0.34 | 0.6 |  | -21.4 |  | cars, slope, weapons |
| ms_potcrack_2 | -21.4 | -0.5 | 0 | 36 | 0.7 | 1 |  | -21.4 |  | guns, houses, monsters, slope |
| bh_stone_1.jxa | -21.5 | -0.8 | 0 | 21 | 0.38 | 1 |  | -21.5 |  | weapons |
| bh_stone_4.jxa | -21.5 | -0.4 | 0 | 57 | 0.55 | 1 |  | -21.5 |  | weapons |
| bh_metal_1.jxa | -17.2 | -0.4 | 0 | 45 | 0.24 | 0.6 |  | -21.6 |  | react, weapons |
| imp_metal_hit_02.jxa | -17.1 | 0 | 0 | 225 | 0.49 | 0.7 | 0.85 | -21.6 |  | cars, lift, slope, workshop |
| bh_metal_2.jxa | -17.3 | -0.1 | 0 | 99 | 0.32 | 0.6 |  | -21.7 |  | react, weapons |
| bh_wood_3.jxa | -17.6 | -0.1 | 0 | 69 | 0.33 | 0.6 |  | -22 |  | cars, slope, weapons |
| st_cart_hit_3 | -16 | 0.1 | 0 | 15 | 0.53 | 0.5 |  | -22 |  | street |
| bh_wood_2.jxa | -18.4 | -1.5 | 0 | 54 | 0.32 | 0.6 |  | -22.8 |  | cars, slope, weapons |
| impact_thud_a_2.jxa | -19.8 | 0 | 3 | 21 | 0.27 | 0.7 |  | -22.9 |  | cars, road, slope |
| br_rockfall_2 | -21.5 | 1 | 0 | 3 | 0.27 | 0.8 |  | -23.4 |  | houses |
| bh_dirt_2.jxa | -23.5 | -0.8 | 0 | 84 | 0.33 | 1 |  | -23.5 |  | weapons |
| bh_metal_4.jxa | -13 | -0.8 | 0 | 51 | 0.44 | 0.6 | 0.5 | -23.5 |  | weapons |
| br_glass_1 | -16.5 | 1.6 | 0 | 24 | 0.4 | 0.5 | 0.88 | -23.6 |  | houses, weapons, people |
| br_rockfall_1 | -21.8 | 0.9 | 0 | 3 | 0.76 | 0.8 |  | -23.7 |  | houses |
| br_wood_4 | -23.7 | 0.5 | 0 | 0 | 0.2 | 1 |  | -23.7 |  | react |
| br_glass_2 | -17.8 | -0.3 | 0 | 3 | 0.32 | 0.5 |  | -23.8 |  | houses, weapons |
| br_wood_3.jxa | -17.8 | -0.3 | 3 | 21 | 0.28 | 0.7 | 0.72 | -23.8 |  | cars, slope |
| bh_metal_5.jxa | -13.4 | -0.4 | 0 | 36 | 0.45 | 0.6 | 0.5 | -23.9 |  | weapons |
| bh_wood_1.jxa | -22.7 | -0.3 | 0 | 90 | 0.22 | 0.6 | 1.45 | -23.9 |  | cars, slope, weapons |
| imp_wood_hit_02.jxa | -19 | 0 | 0 | 60 | 0.27 | 0.7 | 0.81 | -23.9 |  | cars |
| st_cart_hit_1 | -18.4 | -2.7 | 0 | 18 | 0.35 | 0.5 |  | -24.4 |  | street |
| imp_glass_hit_01.jxa | -18.6 | -2.2 | 0 | 66 | 0.22 | 0.5 |  | -24.6 |  | weapons |
| imp_metal_hit_01.jxa | -23.8 | -1.1 | 0 | 81 | 0.21 | 0.7 | 1.3 | -24.6 |  | cars, lift, slope, workshop |
| bh_metal_3.jxa | -20.5 | 0 | 0 | 27 | 0.33 | 0.6 |  | -24.9 |  | react, weapons |
| br_wood_4.jxa | -24 | -0.9 | 0 | 15 | 0.2 | 0.9 |  | -24.9 |  | slope |
| imp_metal_hit_04.jxa | -19.1 | 0 | 0 | 72 | 0.28 | 0.5 |  | -25.1 |  | cars, lift, road, slope |
| br_wood_2.jxa | -22.2 | -0.9 | 0 | 15 | 0.07 | 0.7 |  | -25.3 |  | cars, slope |
| imp_wood_hit_01.jxa | -22.3 | 0 | 0 | 87 | 0.19 | 0.7 |  | -25.4 |  | cars |
| br_wood_1.jxa | -28.1 | 0 | 0 | 21 | 0.12 | 0.7 | 1.91 | -25.6 |  | cars, houses, slope |
| imp_metal_hit_06.jxa | -19.9 | 0 | 0 | 105 | 0.28 | 0.5 |  | -25.9 |  | cars, slope |
| impact_thud_a_1.jxa | -20.1 | 0 | 3 | 27 | 0.31 | 0.5 |  | -26.1 |  | cars, houses, road, slope, weapons |
| ms_shard_3 | -23 | 0.7 | 0 | 12 | 0.11 | 0.7 |  | -26.1 |  | monsters, slope |
| imp_metal_hit_05.jxa | -20.2 | -0.3 | 0 | 66 | 0.31 | 0.5 |  | -26.2 |  | cars, road, slope |
| imp_metal_hit_03.jxa | -20.4 | -0.8 | 0 | 75 | 0.35 | 0.5 |  | -26.4 |  | cars, lift, road, slope |
| impact_knock_a.jxa | -26.4 | -0.2 | 0 | 75 | 0.21 | 1 |  | -26.4 |  | cars |
| br_glass_4 | -20.5 | 1.3 | 0 | 0 | 0.58 | 0.5 |  | -26.5 |  | weapons |
| imp_wood_hit_03.jxa | -23.5 | 0 | 0 | 93 | 0.29 | 0.7 |  | -26.6 |  | cars |
| br_glass_3 | -21.9 | 1 | 0 | 6 | 0.59 | 0.5 | 1.15 | -26.7 |  | houses, weapons |
| deb_tok_3 | -25 | -7.3 | 3 | 39 | 0.2 | 0.6 | 1.35 | -26.8 |  | houses, weapons, wear |
| bh_dirt_1.jxa | -26.9 | -2.4 | 0 | 63 | 0.39 | 1 |  | -26.9 |  | weapons |
| ms_shard_1 | -24.3 | -0.5 | 0 | 15 | 0.13 | 0.7 |  | -27.4 |  | monsters, slope |
| deb_tok_2 | -23.1 | -0.8 | 0 | 36 | 0.2 | 0.6 |  | -27.5 |  | clockin, garage, houses, weapons, wear |
| deb_tok_1 | -23.5 | -1.4 | 3 | 48 | 0.2 | 0.6 |  | -27.9 |  | clockin, garage, houses, weapons, wear |
| br_wood_2 | -22.2 | 0.3 | 0 | 0 | 0.07 | 0.5 |  | -28.2 |  | burst, react, weapons, yard |
| ms_shard_2 | -25.2 | -0.4 | 0 | 6 | 0.23 | 0.7 |  | -28.3 |  | monsters, slope |
| br_wood_1 | -28 | 0.8 | 0 | 0 | 0.12 | 0.5 | 1.91 | -28.4 |  | burst, houses, react, weapons, yard |
| ms_clack_2 | -23.3 | -2.4 | 0 | 15 | 0.2 | 0.5 |  | -29.3 |  | diner, guns, monsters, weapons, workshop, yard |
| ms_clack_1 | -25.1 | -8 | 0 | 24 | 0.21 | 0.54 |  | -30.5 | soft | club, diner, guns, monsters, weapons, workshop, yard, people |
| imp_glass_hit_02.jxa | -14.2 | -0.7 | 0 | 63 | 0.28 | 0.14 |  | -31.3 | soft on purpose | weapons |
| br_rock_2 | -22.6 | 0.9 | 0 | 0 | 0.8 | 0.03 |  | -53.1 | soft on purpose | houses |
| br_rock_1 | -25 | 1.2 | 0 | 18 | 0.42 | 0.03 |  | -55.5 | soft on purpose | houses |
| br_rock_3 | -25.6 | 0.5 | 0 | 0 | 0.4 | 0.03 |  | -56.1 | soft on purpose | houses |

## house machines running (middle -29 dB)

| file | loud | peak | start | end | length | vol | fix | heard | | where |
|---|---|---|---|---|---|---|---|---|---|---|
| ci_dryer_loop | -22.2 | -10 | 0 | 0 | 4.2 | 0.7 |  | -25.3 |  | clockin |
| ci_vac_loop | -22.6 | -11.9 | 0 | 0 | 4.2 | 0.5 |  | -28.6 |  | cars, clockin, people |
| di_pump_loop | -23 | -9.6 | 0 | 0 | 2.2 | 0.5 |  | -29 |  | clockin, diner, garage, voices |
| hm_fridge_loop | -34.6 | -20.3 | 0 | 0 | 5.8 | 0.8 | 2 | -30.5 |  | home |
| ms_fan_loop | -30 | -16.5 | 0 | 0 | 3.9 | 0.45 |  | -36.9 | soft on purpose | club, monsters, yard |

## machines (middle -23.6 dB)

| file | loud | peak | start | end | length | vol | fix | heard | | where |
|---|---|---|---|---|---|---|---|---|---|---|
| mech_conv_stop.jxa | -15.3 | -4.4 | 3 | 72 | 2.2 | 0.7 |  | -18.4 |  | cars, houses, road |
| ci_toast_pop | -17.8 | -3.2 | 6 | 177 | 0.69 | 0.9 | 0.79 | -20.8 |  | clockin, houses, weapons, workshop |
| mech_lift_up.jxa | -18.6 | -2.7 | 9 | 81 | 2.75 | 0.7 |  | -21.7 |  | cars, lift |
| mech_conv_start.jxa | -19.9 | -6.1 | 0 | 18 | 1.7 | 0.8 |  | -21.8 |  | cars, houses, road |
| ms_spin | -22.2 | -1.8 | 0 | 24 | 1.89 | 1 |  | -22.2 |  | monsters |
| st_ratchet | -19.9 | -3.8 | 0 | 12 | 0.53 | 0.7 |  | -23 |  | clockin, diner, garage, guns, lift, monsters, street, voices, workshop, yard |
| mech_lever.jxa | -19.2 | -0.9 | 0 | 96 | 0.64 | 0.6 |  | -23.6 |  | cars, houses, road |
| ci_toast_on | -21.8 | -3.7 | 0 | 36 | 1.07 | 0.8 |  | -23.7 |  | clockin, weapons |
| gat_spindown | -13.5 | -1.4 | 3 | 177 | 2.93 | 0.3 |  | -24 |  | weapons |
| ci_vac_on | -22.6 | -12.3 | 0 | 9 | 1.93 | 0.6 |  | -27 |  | cars, clockin, people |
| mech_lift_down.jxa | -19.1 | -5.1 | 6 | 81 | 2.79 | 0.4 |  | -27.1 |  | cars, lift |
| gat_spinup | -16.2 | -6 | 18 | 3 | 1.2 | 0.25 |  | -28.2 |  | weapons |
| pl_relay | -30.1 | -5.8 | 0 | 12 | 0.11 | 0.9 | 1.29 | -28.8 |  | cars, club, diner, voices, workshop, yard |
| fi_clockwork | -23.8 | -4.2 | 0 | 6 | 2.49 | 0.5 |  | -29.8 | soft | diner, voices |

## music (middle -24.4 dB)

| file | loud | peak | start | end | length | vol | fix | heard | | where |
|---|---|---|---|---|---|---|---|---|---|---|
| dn_juke_loop | -22.5 | -3.7 | 675 | 210 | 29.2 | 0.9 |  | -23.4 |  | clockin, diner |
| hm_music_loop | -20.1 | -5.8 | 51 | 0 | 34.2 | 0.54 |  | -25.5 |  | cars, home, monsters, voices, workshop, yard |

## shots (middle -11 dB)

| file | loud | peak | start | end | length | vol | fix | heard | | where |
|---|---|---|---|---|---|---|---|---|---|---|
| pistol_shot_4.jxa | -8.7 | 0 | 0 | 57 | 0.75 | 1 |  | -8.7 |  | weapons |
| pistol_shot_3.jxa | -8.8 | 0 | 0 | 63 | 0.75 | 1 |  | -8.8 |  | weapons |
| pistol_shot_2.jxa | -9 | 0 | 0 | 57 | 0.75 | 1 |  | -9 |  | weapons |
| pistol_shot_1.jxa | -9.5 | 0 | 0 | 54 | 0.75 | 1 |  | -9.5 |  | weapons |
| sg_shot_1 | -11.5 | 1 | 0 | 99 | 0.55 | 1.1 |  | -10.7 |  | weapons |
| sg_shot_2 | -11.8 | 0.8 | 0 | 99 | 0.55 | 1.1 |  | -11 |  | weapons |
| sg_shot_3 | -12 | 0.7 | 0 | 99 | 0.55 | 1.1 |  | -11.2 |  | weapons |
| gat_shot_1 | -23.7 | -1.3 | 0 | 63 | 0.13 | 0.34 |  | -33.1 | soft on purpose | cars |
| gat_shot_4 | -24.6 | -1.8 | 0 | 87 | 0.13 | 0.34 |  | -34 | soft on purpose | cars |
| gat_shot_3 | -25.2 | -1.6 | 0 | 87 | 0.13 | 0.34 |  | -34.6 | soft on purpose | cars |
| gat_shot_2 | -25.5 | -1.6 | 0 | 45 | 0.13 | 0.34 |  | -34.9 | soft on purpose | cars |

## small things (middle -24.5 dB)

| file | loud | peak | start | end | length | vol | fix | heard | | where |
|---|---|---|---|---|---|---|---|---|---|---|
| ob_bang_2.jxa | -8.1 | -0.8 | 0 | 69 | 2.6 | 1 |  | -8.1 | loud | weapons |
| ob_bang_1.jxa | -10 | -0.5 | 0 | 51 | 2.6 | 1 |  | -10 | loud | weapons |
| ob_milk_2.jxa | -11.5 | -0.4 | 0 | 174 | 1.13 | 0.9 |  | -12.4 | loud | weapons |
| sw_metal_1.jxa | -12.4 | -0.2 | 0 | 57 | 1.25 | 1 |  | -12.4 | loud | lift |
| cl_carol | -13 | -3.4 | 54 | 6 | 72.16 | 1 |  | -13 | loud | monsters |
| ob_milk_1.jxa | -12.4 | -0.7 | 0 | 432 | 1.26 | 0.9 |  | -13.3 | loud | weapons |
| sg_low_1 | -15 | -1 | 3 | 186 | 0.6 | 1.2 |  | -13.4 | loud | weapons |
| sw_metal_2.jxa | -15.1 | -1.8 | 0 | 66 | 1 | 1 |  | -15.1 | loud | lift |
| yf_ho | -15.3 | -4 | 0 | 6 | 0.55 | 1 |  | -15.3 | loud | yard |
| sv2_big_2 | -15.4 | -5.4 | 0 | 0 | 2.55 | 1 |  | -15.4 | loud | slope |
| cc_horn_1 | -14.7 | -6.5 | 0 | 33 | 4.33 | 0.9 |  | -15.6 | loud | garage |
| sg_shut_1 | -12 | -0.2 | 0 | 57 | 0.4 | 0.65 |  | -15.7 | loud | weapons |
| sv2_big_1 | -15.8 | -6.2 | 0 | 3 | 1.43 | 1 |  | -15.8 | loud | slope |
| sv2_jump_1 | -16 | -1.8 | 0 | 0 | 0.23 | 1 |  | -16 | loud | slope |
| sg_sheet_1 | -9.7 | -1 | 0 | 114 | 0.52 | 0.48 |  | -16.1 | loud | weapons |
| yf_sigh | -16.4 | -5.4 | 0 | 75 | 3.4 | 1 |  | -16.4 | loud | yard |
| wh_nag_1 | -16.9 | -8.5 | 12 | 102 | 2.14 | 1 |  | -16.9 | loud | workshop |
| wh_nag_4 | -17.1 | -9.1 | 9 | 102 | 1.64 | 1 |  | -17.1 | loud | workshop |
| cl_last | -17.3 | -5.2 | 9 | 150 | 3.84 | 1 |  | -17.3 | loud | monsters |
| wh_nag_2 | -17.3 | -8.2 | 12 | 102 | 1.97 | 1 |  | -17.3 | loud | workshop |
| cl_pin_1 | -15.8 | -5.1 | 27 | 57 | 0.88 | 0.8 |  | -17.7 | loud | club |
| wh_nag_3 | -17.7 | -7.1 | 9 | 108 | 1.85 | 1 |  | -17.7 | loud | workshop |
| ha_groan_2 | -17.3 | -3.7 | 0 | 132 | 0.75 | 0.9 |  | -18.2 | loud | home |
| cl_pin_2 | -16.5 | -5.1 | 0 | 9 | 1.55 | 0.8 |  | -18.4 | loud | club |
| cl_pin_3 | -16.6 | -6.8 | 0 | 105 | 1.45 | 0.8 |  | -18.5 |  | club |
| ha_groan_1 | -17.6 | -5.9 | 0 | 108 | 0.75 | 0.9 |  | -18.5 |  | home |
| sk_chew_1 | -16.8 | -0.3 | 0 | 108 | 0.57 | 0.8 |  | -18.7 |  | garage, workshop |
| wh_suck | -17 | -3.5 | 276 | 12 | 2.46 | 0.8 |  | -18.9 |  | workshop |
| gu_trout | -18.6 | -12.5 | 0 | 6 | 2.6 | 0.95 |  | -19 |  | guns |
| sa_swing_2 | -19.1 | -4.9 | 0 | 33 | 0.28 | 1 |  | -19.1 |  | workshop, people, santa |
| sa_swing_4 | -19.2 | -4.3 | 0 | 12 | 0.26 | 1 |  | -19.2 |  | people, santa |
| st_sheet_1 | -17.3 | -3.4 | 0 | 12 | 0.45 | 0.8 |  | -19.2 |  | clockin, garage, guns, react, street, voices |
| yf_wake | -19.4 | -7.3 | 93 | 9 | 2.6 | 1 |  | -19.4 |  | yard |
| sa_swing_5 | -19.6 | -4.4 | 0 | 0 | 0.25 | 1 |  | -19.6 |  | people, santa |
| rs_squeak | -16.6 | -5.2 | 0 | 15 | 0.76 | 0.7 |  | -19.7 |  | houses, monsters, snowmen, weapons, workshop |
| rs_pop | -16.8 | -5.1 | 3 | 102 | 0.45 | 0.7 |  | -19.9 |  | houses, weapons |
| sa_swing_1 | -20 | -6.6 | 0 | 0 | 0.25 | 1 |  | -20 |  | workshop, people, santa |
| sa_swing_3 | -20 | -4.4 | 0 | 0 | 0.25 | 1 |  | -20 |  | people, santa |
| st_iron | -15.6 | -1 | 0 | 24 | 0.77 | 0.6 |  | -20 |  | diner, street, yard |
| sk_chew_2 | -18.2 | 0.9 | 0 | 126 | 0.37 | 0.8 |  | -20.1 |  | garage |
| ms_twigs_2 | -20.2 | -0.4 | 0 | 24 | 0.53 | 1 |  | -20.2 |  | monsters |
| st_cork | -18.5 | -4.3 | 0 | 18 | 0.42 | 0.8 |  | -20.4 |  | houses, street, voices, workshop |
| st_twigs | -18.6 | -3.3 | 0 | 9 | 1.45 | 0.8 |  | -20.5 |  | home, street, voices |
| dn_box_3 | -20.7 | -2.4 | 0 | 3 | 2.41 | 1 |  | -20.7 |  | diner |
| st_chain | -19.8 | -4.9 | 0 | 21 | 0.92 | 0.9 |  | -20.7 |  | diner, lift, street, voices, yard |
| st_coin_2 | -20.8 | 1.8 | 0 | 24 | 0.33 | 1 |  | -20.8 |  | club, street, voices, yard |
| dn_box_2 | -21 | -2.4 | 0 | 3 | 2.13 | 1 |  | -21 |  | diner |
| ms_crunch | -15 | -0.6 | 0 | 6 | 0.46 | 0.5 |  | -21 |  | monsters |
| dn_box_1 | -21.1 | -2.3 | 0 | 3 | 2.19 | 1 |  | -21.1 |  | diner |
| st_post_1 | -18.1 | -1.9 | 0 | 12 | 0.34 | 0.7 |  | -21.2 |  | houses, street, voices, workshop, yard |
| ms_pop_1 | -19.4 | -0.6 | 0 | 12 | 0.28 | 0.8 |  | -21.3 |  | clockin, garage, monsters, yard, people |
| sg_sheet_2 | -14.9 | -0.2 | 0 | 102 | 0.32 | 0.48 |  | -21.3 |  | weapons |
| ms_twigs_1 | -16.5 | -1.1 | 0 | 9 | 0.47 | 1 | 0.57 | -21.4 |  | monsters |
| st_sheet_2 | -19.5 | -2 | 0 | 12 | 0.31 | 0.8 |  | -21.4 |  | clockin, garage, guns, react, street, voices |
| sg_open_1 | -16.3 | 0.2 | 0 | 54 | 0.49 | 0.55 |  | -21.5 |  | weapons |
| ms_rope | -19.8 | -0.9 | 0 | 18 | 1.16 | 0.8 |  | -21.7 |  | cars, club, home, monsters, voices, yard |
| sg_tail_2 | -21.7 | -1.5 | 15 | 810 | 2.3 | 1 |  | -21.7 |  | weapons |
| st_sheet_3 | -18.6 | -3.1 | 0 | 15 | 0.45 | 0.7 |  | -21.7 |  | guns, react, street, voices |
| sg_casew_2 | -21.9 | -3.5 | 0 | 78 | 0.38 | 1 |  | -21.9 |  | weapons |
| ms_pop_2 | -18.2 | -0.8 | 0 | 9 | 0.34 | 0.8 | 0.78 | -22.3 |  | clockin, garage, monsters, yard, people |
| sg_casew_1 | -22.4 | -3.5 | 0 | 75 | 0.3 | 1 |  | -22.4 |  | weapons |
| wh_mum_2 | -22.4 | -13.7 | 9 | 102 | 1.97 | 1 |  | -22.4 |  | workshop |
| wh_stamp | -20.5 | -2.6 | 48 | 99 | 0.5 | 0.8 |  | -22.4 |  | workshop |
| throw_1.jxa | -22.5 | -4.9 | 0 | 15 | 0.13 | 1 |  | -22.5 |  | santa |
| wh_mum_3 | -22.5 | -15.6 | 9 | 108 | 1.85 | 1 |  | -22.5 |  | workshop |
| wh_mum_1 | -22.6 | -15.7 | 9 | 102 | 2.14 | 1 |  | -22.6 |  | workshop |
| sg_tail_1 | -22.7 | -1.7 | 12 | 756 | 2.3 | 1 |  | -22.7 |  | weapons |
| st_wood_1 | -21.1 | -2.9 | 0 | 15 | 0.3 | 0.8 |  | -23 |  | club, guns, houses, street, voices, workshop, yard |
| ms_wire | -21.5 | -4.6 | 0 | 9 | 0.33 | 0.8 |  | -23.4 |  | monsters |
| ob_sky_3.jxa | -17.8 | -0.9 | 0 | 204 | 1.38 | 0.5 |  | -23.8 |  | weapons |
| rs_snap | -17.1 | 0.7 | 0 | 33 | 0.16 | 0.45 |  | -24 |  | weapons |
| st_coin_1 | -24 | -6.9 | 0 | 30 | 0.36 | 1 |  | -24 |  | club, street, voices, yard |
| wh_mum_4 | -24 | -15.4 | 12 | 102 | 1.64 | 1 |  | -24 |  | workshop |
| st_tin_2 | -21 | -0.5 | 0 | 9 | 0.14 | 0.7 |  | -24.1 |  | clockin, club, garage, guns, home, houses, monsters, snowmen, street, touch, voices, workshop, yard, people |
| throw_2.jxa | -24.1 | -5 | 0 | 12 | 0.09 | 1 |  | -24.1 |  | santa |
| ms_bauble_1 | -24.5 | -8.8 | 0 | 9 | 0.18 | 1 |  | -24.5 |  | guns, monsters |
| fi_keys_1 | -22.7 | -6.6 | 0 | 12 | 0.33 | 0.8 |  | -24.6 |  | voices, workshop |
| pl_back | -15.3 | -4.8 | 0 | 3 | 0.25 | 0.34 |  | -24.7 |  | cars |
| st_post_2 | -21.6 | -0.9 | 0 | 12 | 0.48 | 0.7 |  | -24.7 |  | houses, street, voices, workshop, yard |
| sg_room_1 | -24.8 | -1.3 | 0 | 39 | 0.38 | 1 |  | -24.8 |  | weapons |
| st_wood_2 | -22.9 | -1.1 | 0 | 12 | 0.24 | 0.8 |  | -24.8 |  | club, guns, houses, street, voices, yard |
| sb_road_4 | -25.1 | -7.3 | 0 | 39 | 0.3 | 1 |  | -25.1 |  | santa |
| sb_road_2 | -25.2 | -7.7 | 0 | 45 | 0.3 | 1 |  | -25.2 |  | santa |
| sb_road_6 | -25.3 | -8.1 | 0 | 45 | 0.3 | 1 |  | -25.3 |  | santa |
| di_gumball | -25.4 | -3.2 | 0 | 15 | 1.55 | 1 |  | -25.4 |  | voices |
| sb_road_3 | -25.4 | -5.4 | 0 | 93 | 0.3 | 1 |  | -25.4 |  | santa |
| sb_road_5 | -25.4 | -6.4 | 0 | 54 | 0.3 | 1 |  | -25.4 |  | santa |
| ms_rattle | -21.1 | -5.9 | 0 | 12 | 0.43 | 0.6 |  | -25.5 |  | diner, houses, monsters, sack, yard, people |
| sb_road_1 | -25.5 | -7.5 | 0 | 63 | 0.3 | 1 |  | -25.5 |  | santa |
| sg_case_3 | -21.1 | -2.2 | 0 | 54 | 0.18 | 0.6 |  | -25.5 |  | weapons |
| sb_wood_2 | -25.6 | -7.8 | 0 | 36 | 0.27 | 1 |  | -25.6 |  | santa |
| sb_wood_4 | -25.6 | -7.1 | 0 | 63 | 0.27 | 1 |  | -25.6 |  | santa |
| sg_case_2 | -21.2 | -2.5 | 0 | 66 | 0.32 | 0.6 |  | -25.6 |  | weapons |
| st_tin_3 | -22.5 | -1.9 | 0 | 12 | 0.17 | 0.7 |  | -25.6 |  | club, guns, home, monsters, snowmen, street, voices, workshop, yard, people |
| sb_wood_1 | -25.7 | -6.9 | 0 | 57 | 0.27 | 1 |  | -25.7 |  | santa |
| sb_wood_5 | -25.7 | -7.6 | 0 | 57 | 0.27 | 1 |  | -25.7 |  | santa |
| sb_wood_6 | -25.7 | -8.7 | 0 | 42 | 0.27 | 1 |  | -25.7 |  | santa |
| ci_yawn | -23.9 | -13.4 | 0 | 180 | 1.63 | 0.8 |  | -25.8 |  | clockin, garage, snowmen, people |
| sb_wood_3 | -25.8 | -7 | 0 | 66 | 0.27 | 1 |  | -25.8 |  | santa |
| sg_in_1 | -20.7 | -2.4 | 0 | 78 | 0.31 | 0.55 |  | -25.9 |  | weapons |
| sg_case_1 | -21.7 | -2.4 | 0 | 63 | 0.26 | 0.6 |  | -26.1 |  | weapons |
| fi_keys_2 | -24.3 | -7.6 | 0 | 54 | 0.38 | 0.8 |  | -26.2 |  | voices, workshop |
| ms_box_1 | -21.9 | -4.4 | 0 | 117 | 0.52 | 0.6 |  | -26.3 |  | home, monsters, sack, voices, workshop, people |
| hm_tick_2.jxa | -23.3 | -3 | 0 | 9 | 0.09 | 0.7 |  | -26.4 |  | weapons, workshop |
| wh_gurgle_2 | -26.6 | -7.4 | 156 | 183 | 0.75 | 1 |  | -26.6 |  | workshop |
| fi_cassette | -26.7 | -3.1 | 0 | 15 | 0.39 | 1 |  | -26.7 |  | voices |
| cl_hic_2 | -25.9 | -8.5 | 0 | 114 | 0.27 | 0.9 |  | -26.8 |  | club, weapons |
| cl_hic_3 | -25.9 | -10.4 | 0 | 165 | 0.34 | 0.9 |  | -26.8 |  | club, weapons |
| gat_casing_2 | -20.8 | -1.3 | 0 | 51 | 0.26 | 0.5 |  | -26.8 |  | weapons |
| ms_snap | -23.7 | -1.2 | 0 | 15 | 1.06 | 0.7 |  | -26.8 |  | clockin, diner, garage, houses, monsters, snowmen |
| st_tin_1 | -23.8 | -3.7 | 0 | 15 | 0.11 | 0.7 |  | -26.9 |  | clockin, club, garage, guns, home, houses, monsters, snowmen, street, touch, voices, weapons, workshop, yard, people |
| hm_creak_2 | -23.9 | -1.6 | 0 | 15 | 0.44 | 0.7 |  | -27 |  | cars, clockin, club, garage, home, houses, lift, touch, yard |
| ms_stretch | -23.9 | -1.7 | 0 | 12 | 0.33 | 0.7 |  | -27 |  | clockin, garage, monsters, workshop |
| st_creak | -21 | -0.9 | 0 | 9 | 0.32 | 0.5 |  | -27 |  | club, diner, guns, street, voices, yard, people |
| dn_zap | -22.7 | -11.4 | 0 | 3 | 0.34 | 0.6 |  | -27.1 |  | club, diner, react |
| hm_creak_1 | -24 | -2.2 | 0 | 12 | 0.48 | 0.7 |  | -27.1 |  | cars, clockin, club, garage, home, houses, lift, touch, workshop, yard |
| cl_hic_1 | -26.4 | -8.4 | 0 | 87 | 0.22 | 0.9 |  | -27.3 |  | club, weapons |
| gat_casing_3 | -21.3 | -1.7 | 0 | 45 | 0.15 | 0.5 |  | -27.3 |  | weapons |
| wh_gurgle_1 | -27.3 | -9.6 | 303 | 87 | 0.65 | 1 |  | -27.3 |  | workshop |
| ms_bauble_2 | -27.4 | -10 | 0 | 12 | 0.2 | 1 |  | -27.4 |  | guns, monsters |
| gat_casing_1 | -21.7 | -1.7 | 0 | 54 | 0.21 | 0.5 |  | -27.7 |  | weapons |
| ms_box_2 | -23.4 | -7.1 | 0 | 84 | 0.57 | 0.6 |  | -27.8 |  | home, monsters, sack, voices, workshop, people |
| el_spark_2 | -26 | -4.5 | 0 | 0 | 0.22 | 0.8 |  | -27.9 |  | houses, monsters, react, voices, title |
| hm_needle | -27 | -1.9 | 27 | 285 | 1.7 | 0.9 |  | -27.9 |  | clockin, diner, home, monsters, voices |
| hm_switch | -26 | -1 | 0 | 12 | 0.06 | 0.8 |  | -27.9 |  | cars, clockin, garage, home, houses, lift, voices, weapons, yard |
| ms_nuts_2 | -23.5 | 1 | 0 | 27 | 0.5 | 0.6 |  | -27.9 |  | guns, monsters, voices |
| ms_nuts_1 | -23.7 | -4.8 | 0 | 12 | 0.4 | 0.6 |  | -28.1 |  | guns, monsters, voices |
| ms_drag_1 | -26.3 | -9 | 0 | 33 | 0.7 | 0.8 |  | -28.2 |  | houses, monsters, sack, workshop, yard |
| ob_sky_1.jxa | -22.2 | -0.6 | 0 | 288 | 1.22 | 0.5 |  | -28.2 |  | weapons |
| ms_pot_2 | -23.2 | -5.3 | 0 | 18 | 0.44 | 0.55 |  | -28.4 |  | guns, monsters, slope |
| fj_pfft_1.jxa | -22.7 | -3 | 0 | 0 | 0.11 | 0.48 |  | -29.1 |  | workshop |
| ms_clink_2 | -24.9 | -10.3 | 0 | 12 | 0.2 | 0.6 |  | -29.3 |  | clockin, club, garage, got_table, home, houses, monsters, touch, voices, weapons, workshop, people |
| ms_clink_3 | -27.3 | -8.8 | 0 | 15 | 0.17 | 0.6 | 1.32 | -29.3 |  | club, got_table, home, monsters, voices, weapons, people |
| dn_sofa | -28.5 | -9.1 | 0 | 228 | 0.99 | 0.9 |  | -29.4 |  | club, diner, people |
| ms_pot_1 | -24.2 | -6.8 | 0 | 15 | 0.21 | 0.55 |  | -29.4 |  | guns, monsters, slope, workshop |
| dn_squeak | -23.5 | -7.3 | 0 | 12 | 0.56 | 0.5 |  | -29.5 |  | cars, club, diner, guns, workshop, people |
| di_slide | -24.4 | -7.8 | 0 | 15 | 0.86 | 0.54 |  | -29.8 |  | club, diner, guns, voices, workshop |
| ms_drag_2 | -27.9 | -6.9 | 0 | 42 | 0.62 | 0.8 |  | -29.8 |  | houses, monsters, sack, workshop, yard |
| el_spark_1 | -28 | -1.7 | 0 | 84 | 0.21 | 0.8 |  | -29.9 |  | houses, monsters, react, voices, title |
| st_china | -25.6 | -8.8 | 0 | 18 | 0.3 | 0.6 |  | -30 |  | club, diner, street, voices |
| sg_out_1 | -24.3 | -3.6 | 0 | 60 | 0.21 | 0.5 |  | -30.3 |  | weapons |
| ms_clink_1 | -26.1 | -7.3 | 0 | 9 | 0.16 | 0.6 |  | -30.5 |  | clockin, club, garage, got_table, home, houses, monsters, touch, voices, weapons, workshop, people |
| sg_cock_1 | -24.3 | -3.7 | 0 | 87 | 0.3 | 0.45 |  | -31.2 | soft on purpose | weapons |
| ob_sky_2.jxa | -26.3 | -4.4 | 0 | 90 | 1.55 | 0.5 |  | -32.3 | soft | weapons |
| cl_smack_3 | -28.4 | -1.6 | 0 | 276 | 0.36 | 0.6 |  | -32.8 | soft | club |
| hm_tick_4.jxa | -26 | -3 | 0 | 9 | 0.07 | 0.45 |  | -32.9 | soft on purpose | weapons |
| hm_tick_1.jxa | -27.6 | -5.7 | 0 | 18 | 0.08 | 0.5 |  | -33.6 | soft | guns, weapons, workshop |
| hm_bauble | -22 | -2.7 | 0 | 27 | 0.24 | 0.24 |  | -34.4 | soft on purpose | home |
| cl_smack_1 | -31.6 | -0.9 | 0 | 276 | 0.36 | 0.6 |  | -36 | soft | club |
| hm_tick_3.jxa | -30.8 | -8.8 | 0 | 3 | 0.06 | 0.5 |  | -36.8 | soft | guns, weapons |
| cl_smack_2 | -32.7 | -1.7 | 0 | 282 | 0.36 | 0.6 |  | -37.1 | soft | club |

## snow and water (middle -22.5 dB)

| file | loud | peak | start | end | length | vol | fix | heard | | where |
|---|---|---|---|---|---|---|---|---|---|---|
| br_snowwet_3.jxa | -14.8 | 0 | 0 | 9 | 0.39 | 0.65 |  | -18.5 |  | slope |
| st_snow_slide | -18.8 | -5.5 | 6 | 24 | 2.15 | 1 |  | -18.8 |  | home, street, voices, yard |
| st_splash_1 | -17.8 | -2.7 | 0 | 15 | 0.52 | 0.8 |  | -19.7 |  | garage, street, yard |
| di_wash | -17.5 | -2.9 | 18 | 39 | 4.77 | 1 | 0.77 | -19.8 |  | voices |
| ms_ice_2 | -15.8 | -2.6 | 0 | 3 | 1.11 | 0.9 | 0.7 | -19.8 |  | garage, monsters, slope, yard |
| br_snow_1.jxa | -19.1 | -0.5 | 0 | 15 | 0.39 | 0.9 |  | -20 |  | cars, road |
| br_snowwet_2.jxa | -16.7 | -0.5 | 0 | 6 | 0.39 | 0.65 |  | -20.4 |  | slope |
| br_snow_2.jxa | -19.6 | -1.2 | 0 | 12 | 0.61 | 0.9 |  | -20.5 |  | cars, road |
| br_snowwet_1.jxa | -16.8 | -0.1 | 0 | 12 | 0.36 | 0.65 |  | -20.5 |  | slope |
| st_ice | -20.6 | -6.9 | 0 | 21 | 0.67 | 1 |  | -20.6 |  | garage, street, yard |
| br_snowwet_4.jxa | -17.2 | -0.6 | 0 | 3 | 0.61 | 0.65 |  | -20.9 |  | slope |
| st_splash_2 | -19.4 | -2.3 | 0 | 15 | 0.55 | 0.8 |  | -21.3 |  | garage, street, yard |
| ms_ice_1 | -20.6 | -4.6 | 0 | 27 | 0.71 | 0.9 |  | -21.5 |  | garage, monsters, slope, yard |
| br_snowwet_3 | -14.8 | -0.1 | 0 | 0 | 0.39 | 0.42 |  | -22.3 |  | snowmen, weapons |
| br_snow_3.jxa | -21.9 | -1.3 | 0 | 9 | 0.45 | 0.9 |  | -22.8 |  | cars, road |
| fi_slosh | -21 | -10 | 0 | 12 | 1.2 | 0.8 |  | -22.9 |  | cars, clockin, club, garage, voices |
| br_snowwet_2 | -16.7 | -0.9 | 0 | 0 | 0.39 | 0.42 |  | -24.2 |  | snowmen, weapons |
| br_snowwet_1 | -16.8 | -0.2 | 0 | 0 | 0.36 | 0.42 |  | -24.3 |  | snowmen, weapons |
| st_snow_plop | -21.2 | -5.4 | 0 | 6 | 0.87 | 0.7 |  | -24.3 |  | cars, diner, got_table, home, monsters, snowmen, street, voices, yard |
| ms_icicle_1 | -23.6 | -7 | 0 | 9 | 0.23 | 0.9 |  | -24.5 |  | monsters, yard |
| st_snow_crack | -23.6 | -4.4 | 0 | 18 | 0.44 | 0.9 |  | -24.5 |  | street, voices, yard |
| br_snowwet_4 | -17.3 | -0.3 | 0 | 0 | 0.61 | 0.42 |  | -24.8 |  | snowmen, weapons |
| st_water_loop | -19.6 | -8.6 | 0 | 0 | 3.86 | 0.55 |  | -24.8 |  | diner, garage, street, voices, workshop |
| br_snow_1 | -19.1 | -0.5 | 0 | 0 | 0.39 | 0.5 |  | -25.1 |  | guns, react, weapons, people |
| br_snow_4 | -19.4 | -0.4 | 0 | 0 | 0.44 | 0.5 |  | -25.4 |  | weapons, people |
| br_snow_2 | -19.6 | -1 | 0 | 0 | 0.61 | 0.5 |  | -25.6 |  | guns, react, weapons, people |
| ms_icicle_2 | -25.2 | -5 | 0 | 9 | 0.14 | 0.9 |  | -26.1 |  | monsters, yard |
| br_snow_3 | -22 | -1.4 | 0 | 0 | 0.45 | 0.5 |  | -28 |  | weapons, people |

## steps (middle -24.1 dB)

| file | loud | peak | start | end | length | vol | fix | heard | | where |
|---|---|---|---|---|---|---|---|---|---|---|
| ms_boot_1 | -19.7 | -1.5 | 3 | 195 | 1.41 | 0.8 |  | -21.6 |  | club, monsters, workshop |
| sa_snow_3 | -21.9 | -5.6 | 0 | 24 | 0.54 | 1 |  | -21.9 |  | sack, slope, yard, santa |
| sa_snow_2 | -22 | -7.7 | 0 | 27 | 0.73 | 1 |  | -22 |  | slope, yard, santa |
| sa_snow_1 | -22.3 | -3.7 | 0 | 93 | 0.69 | 1 |  | -22.3 |  | sack, slope, yard, santa |
| sa_snow_6 | -22.8 | -2 | 0 | 45 | 0.71 | 1 |  | -22.8 |  | slope, yard, santa |
| ms_boot_2 | -21.1 | -5.7 | 0 | 273 | 1.22 | 0.8 |  | -23 |  | club, monsters, workshop |
| sa_snow_4 | -23.3 | -3.2 | 0 | 6 | 0.76 | 1 |  | -23.3 |  | slope, yard, santa |
| sa_snow_5 | -23.5 | -5.8 | 0 | 33 | 0.65 | 1 |  | -23.5 |  | sack, slope, yard, santa |
| ms_root_1 | -23.9 | -6.1 | 0 | 9 | 0.86 | 1 |  | -23.9 |  | monsters |
| ms_root_2 | -24.3 | -4.4 | 0 | 21 | 0.64 | 1 |  | -24.3 |  | monsters |
| ms_woodstep_2 | -21.9 | -0.9 | 0 | 12 | 0.18 | 0.6 |  | -26.3 |  | guns, houses, monsters, voices, workshop, yard, people |
| ms_patter_2 | -25.2 | -0.6 | 0 | 9 | 0.12 | 0.9 | 0.84 | -27.6 |  | houses, monsters, yard |
| ms_patter_3 | -28.2 | -5.3 | 0 | 6 | 0.11 | 1 |  | -28.2 |  | monsters, yard |
| ms_woodstep_1 | -24.8 | -1.8 | 0 | 9 | 0.08 | 0.6 |  | -29.2 |  | guns, houses, monsters, voices, workshop, yard, people |
| ms_patter_1 | -28.6 | -2.6 | 0 | 3 | 0.04 | 0.9 |  | -29.5 |  | houses, monsters, workshop, yard |
| ms_toe_1 | -29.7 | -6.3 | 0 | 9 | 0.09 | 1 |  | -29.7 |  | monsters |
| ms_toe_2 | -29.8 | -7.8 | 0 | 6 | 0.08 | 1 |  | -29.8 |  | monsters |
| ms_toe_3 | -30.2 | -8.1 | 0 | 12 | 0.1 | 1 |  | -30.2 | soft | monsters |

## swishes (middle -16.9 dB)

| file | loud | peak | start | end | length | vol | fix | heard | | where |
|---|---|---|---|---|---|---|---|---|---|---|
| k_swoosh_2.jxa | -9.2 | 0 | 12 | 48 | 0.33 | 0.51 |  | -15 |  | cars, slope |
| k_swoosh_1.jxa | -10 | 0 | 0 | 48 | 0.31 | 0.5 |  | -16 |  | cars, houses, slope |
| k_swoosh_4.jxa | -11.9 | 0 | 12 | 57 | 0.35 | 0.5 |  | -17.9 |  | cars, slope |
| k_swoosh_3.jxa | -12 | 0 | 3 | 66 | 0.31 | 0.5 |  | -18 |  | cars, slope |

## voices (middle -22.4 dB)

| file | loud | peak | start | end | length | vol | fix | heard | | where |
|---|---|---|---|---|---|---|---|---|---|---|
| sv2_hurt_1 | -14.3 | -5.6 | 0 | 0 | 1.42 | 1 |  | -14.3 | loud | slope |
| sv2_hurt_2 | -15.2 | -3.6 | 0 | 0 | 1.77 | 1 |  | -15.2 | loud | slope |
| sv2_hurt_3 | -15.9 | -5.8 | 0 | 0 | 0.78 | 1 |  | -15.9 | loud | slope |
| xv_big_3.jxa | -14 | -0.8 | 0 | 102 | 0.69 | 0.7 |  | -17.1 |  | weapons |
| dv_cheer_1 | -11.3 | 1.1 | 3 | 18 | 2.9 | 1 | 0.5 | -17.3 |  | houses |
| ms_growl | -17.4 | -8.1 | 0 | 21 | 0.89 | 1 |  | -17.4 |  | monsters, yard |
| ms_raspberry | -17.4 | -6.4 | 3 | 24 | 1.37 | 1 |  | -17.4 |  | diner, monsters, yard |
| xv_big_2.jxa | -14.3 | -3.5 | 0 | 27 | 0.77 | 0.7 |  | -17.4 |  | weapons |
| sk_burp_1 | -17.5 | -6.1 | 0 | 192 | 0.67 | 1 |  | -17.5 |  | home, workshop, yard |
| sk_burp_2 | -17.5 | -5.8 | 0 | 126 | 0.77 | 1 |  | -17.5 |  | home, workshop, yard |
| xv_big_1.jxa | -16.9 | -2 | 0 | 3 | 0.54 | 0.7 | 1.14 | -18.9 |  | weapons |
| tw_snore_1 | -18.3 | -0.5 | 9 | 147 | 1.24 | 0.9 |  | -19.2 |  | garage, houses |
| ms_belly | -18.4 | -2.2 | 0 | 45 | 0.44 | 0.9 |  | -19.3 |  | monsters, workshop, yard |
| tw_cat_2 | -17.7 | -2.7 | 48 | 30 | 0.95 | 0.8 |  | -19.6 |  | houses, weapons, workshop |
| tw_mumble_2 | -18.8 | -2.5 | 57 | 33 | 0.36 | 0.8 |  | -20.7 |  | clockin, garage, houses, touch, workshop |
| bv_big_5.jxa | -16.7 | -3.3 | 0 | 117 | 0.57 | 0.61 |  | -21 |  | weapons |
| ck_crunch_2.jxa | -21.3 | -3 | 3 | 87 | 0.51 | 1 |  | -21.3 |  | houses |
| tw_mumble_4 | -19.4 | -4.6 | 48 | 54 | 0.5 | 0.8 |  | -21.3 |  | clockin, garage, houses |
| ms_breathin | -21.4 | -5 | 0 | 12 | 0.64 | 1 |  | -21.4 |  | monsters, sack, snowmen, weapons, yard |
| tw_mumble_3 | -20.1 | -2.4 | 111 (100 skipped) | 66 | 0.85 | 0.8 |  | -22 |  | clockin, garage, houses |
| tw_mumble_1 | -20.4 | -2.5 | 45 | 45 | 0.3 | 0.8 |  | -22.3 |  | clockin, garage, houses, touch, workshop |
| tw_snore_2 | -19.3 | -2.2 | 48 | 36 | 0.64 | 0.7 |  | -22.4 |  | garage, houses, workshop |
| bv_big_2.jxa | -18.2 | -5.1 | 0 | 93 | 0.96 | 0.61 |  | -22.5 |  | weapons |
| bv_big_3.jxa | -18.3 | -4.7 | 0 | 120 | 0.74 | 0.61 |  | -22.6 |  | weapons |
| bv_big_6.jxa | -18.5 | -4.5 | 0 | 84 | 0.64 | 0.61 |  | -22.8 |  | weapons |
| sk_growl_1 | -17.6 | -6.5 | 0 | 195 | 0.77 | 0.55 |  | -22.8 |  | workshop |
| ck_crunch_3.jxa | -23 | -1.3 | 0 | 99 | 0.38 | 1 |  | -23 |  | houses |
| ms_gasp | -21.4 | -5.2 | 0 | 9 | 0.19 | 0.8 |  | -23.3 |  | club, monsters, yard, people |
| ck_crunch_1.jxa | -23.8 | -4 | 21 | 72 | 0.49 | 1 |  | -23.8 |  | houses |
| hm_gulp_2 | -23 | -2.1 | 0 | 12 | 0.31 | 0.9 |  | -23.9 |  | cars, club, garage, home, houses, voices, weapons, workshop |
| di_burst | -24 | -2.1 | 0 | 12 | 0.95 | 1 |  | -24 |  | diner, voices, yard |
| bv_big_4.jxa | -20.4 | -3.9 | 0 | 144 | 0.49 | 0.61 |  | -24.7 |  | weapons |
| tw_cat_1 | -19.3 | -5.3 | 33 | 33 | 0.55 | 0.5 |  | -25.3 |  | houses, weapons, workshop |
| bd_dog_2 | -24.5 | -11.9 | 3 | 54 | 2.7 | 0.9 |  | -25.4 |  | houses, street |
| ms_cough_1 | -21.7 | -5.6 | 0 | 6 | 0.28 | 0.6 |  | -26.1 |  | clockin, club, monsters, voices, workshop, yard, people |
| hm_gulp_1 | -26.2 | -7 | 0 | 45 | 0.29 | 0.9 |  | -27.1 |  | cars, club, garage, home, houses, voices, weapons, workshop |
| ck_crunch_2 | -20.3 | -1.6 | 3 | 90 | 0.51 | 0.45 |  | -27.2 |  | diner, garage, home, houses, weapons |
| bd_dog_1 | -26.7 | -13.1 | 6 | 135 | 1.9 | 0.9 |  | -27.6 |  | houses, street |
| ms_cough_2 | -23.6 | -4 | 0 | 9 | 0.26 | 0.6 |  | -28 |  | clockin, club, monsters, voices, workshop, yard, people |
| bv_big_1.jxa | -24 | -8.2 | 0 | 3 | 0.71 | 0.61 |  | -28.3 |  | weapons |
| ck_crunch_4 | -15.9 | -3.5 | 0 | 45 | 0.51 | 0.35 | 0.65 | -28.8 | soft on purpose | diner, home, houses, weapons |
| ck_crunch_1 | -22.4 | -1.1 | 21 | 75 | 0.49 | 0.45 |  | -29.3 | soft on purpose | diner, garage, home, houses, weapons |
| ck_crunch_3 | -22 | -0.7 | 0 | 114 | 0.4 | 0.35 |  | -31.1 | soft on purpose | diner, home, houses, weapons |

## what he collects (middle -18.1 dB)

| file | loud | peak | start | end | length | vol | fix | heard | | where |
|---|---|---|---|---|---|---|---|---|---|---|
| go_rare_1 | -10.5 | -0.1 | 0 | 141 | 1.5 | 0.64 |  | -14.4 |  | got_table |
| go_gun_2 | -11.4 | -0.9 | 0 | 198 | 0.6 | 0.55 |  | -16.6 |  | got_table |
| go_gold_1 | -10.8 | 0.3 | 0 | 267 | 0.85 | 0.5 |  | -16.8 |  | got_table |
| go_gun_1 | -11.7 | -0.9 | 0 | 123 | 0.6 | 0.55 |  | -16.9 |  | got_table |
| go_gun_3 | -12.1 | -1.3 | 0 | 63 | 0.6 | 0.55 |  | -17.3 |  | got_table |
| go_milk_2 | -12.4 | -1.4 | 0 | 9 | 0.55 | 0.56 |  | -17.4 |  | got_table |
| go_sack_2 | -14 | -1.2 | 0 | 39 | 0.6 | 0.65 |  | -17.7 |  | got_table |
| go_gift_2 | -13.5 | 0.2 | 0 | 21 | 0.75 | 0.6 |  | -17.9 |  | got_table |
| go_gift_1 | -13.7 | -1.1 | 0 | 15 | 0.75 | 0.6 |  | -18.1 |  | got_table |
| go_sack_1 | -14.6 | -1.1 | 0 | 39 | 0.6 | 0.65 |  | -18.3 |  | got_table |
| go_milk_1 | -13.8 | -1.3 | 0 | 27 | 0.55 | 0.56 |  | -18.8 |  | got_table |
| go_ammo_1 | -10.6 | -0.4 | 0 | 45 | 0.55 | 0.36 |  | -19.5 |  | got_table |
| go_cookie_3 | -15.7 | -0.2 | 0 | 51 | 0.36 | 0.63 |  | -19.7 |  | got_table |
| go_ammo_3 | -10.9 | -0.6 | 0 | 45 | 0.55 | 0.36 |  | -19.8 |  | got_table |
| go_cookie_1 | -16.1 | -0.1 | 0 | 39 | 0.36 | 0.63 |  | -20.1 |  | got_table |
| go_ammo_2 | -11.3 | -0.4 | 0 | 45 | 0.55 | 0.36 |  | -20.2 |  | got_table |
| go_cookie_2 | -16.5 | -0.8 | 0 | 39 | 0.36 | 0.63 |  | -20.5 |  | got_table |

## wind and air (middle -35.5 dB)

| file | loud | peak | start | end | length | vol | fix | heard | | where |
|---|---|---|---|---|---|---|---|---|---|---|
| bd_factory_loop | -24.5 | -10.9 | 0 | 0 | 18.2 | 1.1 |  | -23.7 | loud | street, workshop |
| ob_crackle_1.jxa | -25.2 | -2.3 | 0 | 99 | 1.99 | 0.5 |  | -31.2 |  | weapons |
| bd_hum_loop | -24.7 | -15.2 | 0 | 0 | 8.2 | 0.4 |  | -32.7 |  | club, guns, street, workshop |
| bd_wind_loop | -24.8 | -9 | 0 | 0 | 22.2 | 0.34 |  | -34.2 |  | garage, got_table, lift, street |
| hm_static_loop | -21 | -10.5 | 0 | 0 | 3.2 | 0.16 |  | -36.9 |  | home, voices |
| ci_crackle_loop | -33.8 | -4.8 | 0 | 0 | 4.2 | 0.6 |  | -38.2 |  | clockin |
| bd_tube_loop | -26.3 | -14.9 | 0 | 0 | 7.2 | 0.22 |  | -39.5 |  | street |
| loop_wind.jxa | -23 | -6.3 | 0 | 0 | 33 | 0.15 |  | -39.5 |  | cars, road, slope |

## The paused old game: file, loud, peak, start, end, length

<details>

am_1.jxa -17.8 -0.2 0 57 0.26  
am_2.jxa -22.8 -0.4 0 69 0.24  
am_3.jxa -17.9 -1 0 60 0.26  
ann_double_1.jxa -15.8 -1.2 0 63 0.79  
ann_first_1.jxa -16.1 -1.5 0 60 1.39  
ann_multi_1.jxa -15.5 -1.4 0 60 0.88  
ann_revenge_1.jxa -17.6 -1.5 0 60 0.75  
ann_shatter_1.jxa -17.1 -1.4 0 60 1.67  
ann_spree_1.jxa -14.3 -1.2 0 60 1.21  
ann_triple_1.jxa -14.8 -1.4 0 60 0.9  
auto_shot_1.jxa -10.9 0 0 24 0.34  
auto_shot_2.jxa -10 0 0 21 0.34  
auto_shot_3.jxa -11.4 0 0 24 0.34  
beep_1.jxa -19.4 0 0 24 0.22  
bh_rico_1.jxa -17 -1.9 0 102 0.51  
bh_rico_2.jxa -14.3 -1.1 0 78 0.6  
bh_rico_3.jxa -14.4 0 0 90 0.6  
bl_kick_1.jxa -20.1 -0.9 0 36 0.5  
bl_kick_2.jxa -18.6 -0.9 0 36 0.5  
bl_kick_3.jxa -19.8 -0.7 0 54 0.5  
bl_touch_1.jxa -21.7 -5.5 0 24 0.4  
bl_touch_2.jxa -21.6 -5.8 0 27 0.4  
bl_touch_3.jxa -21.6 -5.1 0 27 0.4  
br_glass_1.jxa -16.5 -0.3 0 24 0.4  
br_glass_2.jxa -17.7 -0.6 0 15 0.32  
br_glass_3.jxa -21.9 0 0 18 0.59  
br_glass_4.jxa -20.5 -2.3 0 18 0.58  
br_glass_5.jxa -17.2 -1 0 21 0.37  
br_glass_5.mp3 -17.2 0.3 0 18 0.37  
br_glass_6.jxa -17.6 -5.1 0 27 0.75  
br_glass_6.mp3 -17.7 -4.8 0 15 0.75  
br_glassfall_1.jxa -14.4 0 0 33 0.3  
br_glassfall_2.jxa -17.7 -0.4 0 12 0.77  
br_glassfall_3.jxa -22.2 -0.8 0 18 0.45  
br_glassfall_3.mp3 -22.3 0.2 0 0 0.45  
br_glassfall_4.jxa -18.4 -2.5 0 24 0.48  
br_glassfall_4.mp3 -18.5 -2.9 0 3 0.48  
br_rock_1.jxa -25.2 0 0 21 0.42  
br_rock_2.jxa -22.7 0 0 45 0.8  
br_rock_3.jxa -25.7 -0.4 0 18 0.4  
br_rockfall_1.jxa -21.8 0 0 54 0.76  
br_rockfall_2.jxa -21.5 -0.1 0 18 0.27  
br_rockfall_3.jxa -27.1 0 0 12 0.61  
br_rockfall_3.mp3 -26.8 0.8 0 0 0.61  
br_rockfall_4.jxa -27.6 0 0 15 0.15  
br_rockfall_4.mp3 -26.2 1.2 0 0 0.15  
br_rockfall_5.jxa -24.5 -1.1 0 54 0.27  
br_rockfall_5.mp3 -24.4 0 0 0 0.27  
br_rockfall_6.jxa -25.4 -0.3 0 33 0.14  
br_rockfall_6.mp3 -25.3 0.7 0 3 0.14  
br_rockfall_7.jxa -25.9 -0.3 0 9 0.23  
br_rockfall_7.mp3 -26 0.9 0 0 0.23  
br_rockfall_8.jxa -25.2 -0.9 0 30 0.26  
br_rockfall_8.mp3 -24.9 1.2 0 0 0.26  
br_rockfall_9.jxa -26.3 -0.4 0 33 0.46  
br_rockfall_9.mp3 -26.2 0.4 0 3 0.46  
br_snow_4.jxa -19.3 -0.3 0 15 0.44  
br_woodfall_1.jxa -18.9 -0.1 0 18 0.57  
br_woodfall_2.jxa -17.9 0 0 48 0.32  
build_in_1.jxa -17.8 -2.3 0 36 0.35  
build_in_2.jxa -19.5 -0.4 0 87 0.34  
build_in_3.jxa -17.9 -2.7 0 33 0.35  
build_in_4.jxa -19.1 -4.6 0 39 0.35  
bv_djump_1.jxa -17.5 -4.1 0 90 0.47  
bv_djump_2.jxa -20.3 -4.9 0 72 0.46  
bv_djump_3.jxa -22.2 -4.5 0 198 0.36  
bv_down_1.jxa -14.9 -4.6 0 21 1.99  
bv_down_2.jxa -15.5 -4.6 0 123 1.33  
bv_hurth_1.jxa -18.6 -2.5 0 129 0.57  
bv_hurth_2.jxa -17.8 -5.1 0 279 0.78  
bv_hurth_3.jxa -18.9 -4.7 0 144 0.59  
bv_hurtl_1.jxa -21.1 -4.3 0 45 0.32  
bv_hurtl_2.jxa -19.7 -4.3 0 57 0.5  
bv_hurtl_3.jxa -18.7 -2.1 0 21 0.54  
bv_hurtl_4.jxa -18.7 -4.8 0 30 0.35  
bv_hurtl_5.jxa -24.1 -2.8 0 114 0.53  
bv_hurtl_6.jxa -21.5 -4.5 0 48 0.32  
bv_jump_1.jxa -22.1 -3.3 0 42 0.29  
bv_jump_2.jxa -21.4 -3 0 36 0.26  
bv_jump_3.jxa -21.9 -4.5 0 39 0.29  
bv_jump_4.jxa -20.7 -2.8 0 30 0.26  
bv_kiai_1.jxa -22.8 -5 0 177 0.36  
bv_kiai_2.jxa -20.8 -4.8 0 177 0.44  
bv_kiai_3.jxa -22.2 -4.4 0 54 0.27  
bv_kiai_4.jxa -17.8 -3.9 0 132 0.51  
bv_kiai_5.jxa -22.1 -3.7 0 96 0.31  
bv_kiai_6.jxa -15.8 -5.2 0 30 0.59  
bv_kiai_7.jxa -19.8 -4.7 0 108 0.55  
bv_kiai_8.jxa -19.5 -6.1 0 36 0.33  
bv_land_1.jxa -21.4 -4.7 0 30 0.29  
bv_land_2.jxa -20.2 -4.9 0 18 0.29  
bv_land_3.jxa -18.7 -5.3 0 6 0.29  
bv_land_4.jxa -19.2 -2.7 0 24 0.29  
bv_light_1.jxa -20.6 -4.6 0 36 0.42  
bv_light_2.jxa -22.7 -3.5 0 39 0.29  
bv_light_3.jxa -21.3 -2.6 0 33 0.26  
bv_light_4.jxa -15.8 -4.8 0 9 0.42  
bv_pickup_1.jxa -17.2 -4 0 51 0.69  
bv_pickup_2.jxa -13.7 -3.6 0 48 0.51  
bv_taunt_1.jxa -15.9 -3.1 0 69 1.34  
bv_taunt_2.jxa -15.9 -4.4 0 57 0.98  
bv_taunt_3.jxa -20 -4.4 0 51 0.58  
cc_horn_1.jxa -14.7 -6.6 0 39 4.33  
cc_toot_1.jxa -15.7 -6.1 0 12 1.16  
ck_crunch_4.jxa -15.9 -4.3 0 45 0.51  
crate_open_1.jxa -19.8 0 0 36 0.55  
crate_open_2.jxa -20.8 -1.7 0 3 0.49  
cv_1.jxa -18.5 -1.8 0 33 0.35  
cv_2.jxa -19 -2.2 0 6 0.28  
cv_3.jxa -17.5 -3.3 0 39 0.35  
cv_4.jxa -18.7 -2 0 15 0.31  
cv_big_1.jxa -14.4 -0.5 0 21 1.3  
cv_big_2.jxa -17.3 -2 0 132 1  
cv_tally_1.jxa -15.3 0 0 63 0.96  
cv_tally_2.jxa -12.6 -0.1 0 51 1.2  
deb_tok_1.jxa -23.4 -0.8 3 48 0.2  
deb_tok_2.jxa -23.1 -1.2 0 39 0.2  
deb_tok_3.jxa -25 -7.3 3 39 0.2  
dv_cheer_1.jxa -11.3 0 3 21 2.9  
dv_merry_2.jxa -17.3 -8.2 0 27 2.43  
dv_merry_2.mp3 -17.4 -8.1 21 15 2.45  
el_spark_1.jxa -28.5 -2.7 0 78 0.21  
el_spark_2.jxa -27 -5.6 0 6 0.22  
eq_heavy_1.jxa -14 0 0 63 1  
eq_heavy_2.jxa -15.2 -0.1 0 36 1  
eq_heavy_3.jxa -13.5 -0.4 0 114 0.97  
eq_pistol_1.jxa -13.8 0 0 99 0.41  
eq_pistol_2.jxa -15 0 0 90 0.39  
eq_pistol_3.jxa -16.3 -1.1 0 42 0.33  
eq_rifle_1.jxa -15.2 -0.1 0 42 0.5  
eq_rifle_2.jxa -14.4 0 0 39 0.47  
eq_rifle_3.jxa -11.5 0 0 210 0.73  
fc_clink.jxa -14.7 -0.4 0 105 0.39  
fc_clink.mp3 -13.6 0.4 0 132 0.42  
fc_cock.jxa -14.2 0 0 15 0.48  
fc_revolver.jxa -21.9 -2.2 0 21 0.22  
fc_revolver.mp3 -21.9 -2.1 0 12 0.22  
fj_pfft_2.jxa -25 -5 0 0 0.13  
gn_laser_1.jxa -17.6 -2.7 0 18 0.32  
gn_laser_2.jxa -17.1 -1.6 0 18 0.32  
gn_laser_3.jxa -17.3 -2.3 0 18 0.32  
gn_laser_hit_1.jxa -21.9 0 0 72 0.3  
gn_laser_hit_2.jxa -22 -1.1 0 48 0.3  
gn_laser_hit_3.jxa -22.1 -1.6 0 57 0.3  
gn_plasma_1.jxa -16.3 -4.8 0 21 0.55  
gn_plasma_2.jxa -16.2 -4.7 0 18 0.55  
gn_plasma_3.jxa -15.9 -4.5 0 18 0.55  
gn_plasma_hit_1.jxa -16.2 0 0 48 0.6  
gn_plasma_hit_2.jxa -16.5 0 0 87 0.6  
gn_plasma_hit_3.jxa -14.6 0 0 60 0.56  
gn_rail_1.jxa -14.2 -2.3 0 102 1.21  
gn_rail_2.jxa -16 -5.4 0 27 1.3  
gn_rail_3.jxa -16.2 -4.2 0 18 1.3  
gn_rail_charge_1.jxa -14.4 -4 0 6 1.15  
gn_rail_hit_1.jxa -14.8 -0.9 0 27 0.8  
gn_rail_hit_2.jxa -16.8 -4.4 0 39 0.8  
gn_rail_hit_3.jxa -20.2 -5 0 36 0.8  
gn_ray_1.jxa -15.8 -5.8 0 39 0.5  
gn_ray_2.jxa -15.4 -4.3 0 42 0.5  
gn_ray_3.jxa -15.2 -6.4 0 36 0.5  
gn_ray_hit_1.jxa -15.6 -4.9 0 54 0.55  
gn_ray_hit_2.jxa -15.4 -3.3 0 54 0.55  
gn_ray_hit_3.jxa -15.4 -2.5 0 51 0.55  
goal_boom.jxa -13.2 -0.9 15 429 2.95  
hm_body_1.jxa -17.9 -1.6 0 33 0.3  
hm_body_2.jxa -18 -0.9 0 48 0.3  
hm_body_3.jxa -17.8 -1.8 0 39 0.3  
hm_kill_1.jxa -19.6 -2.3 0 15 0.25  
hm_kill_2.jxa -20.1 -2.6 0 24 0.55  
hurt_down_1.jxa -14.3 -3.5 0 81 1.47  
hurt_heavy_1.jxa -14.5 -4.6 0 18 0.75  
hurt_heavy_2.jxa -14.1 -1.5 0 24 0.89  
hurt_heavy_3.jxa -14.1 -5.2 0 18 0.87  
hurt_light_1.jxa -16 -4.3 0 12 0.4  
hurt_light_2.jxa -14.6 -2.6 0 18 0.6  
hurt_light_3.jxa -13.1 -2.8 0 30 0.8  
imp_rock_hit_01.jxa -25.2 -0.2 0 69 0.13  
impact_chip_a.jxa -23.4 0 0 78 0.51  
impact_chip_b.jxa -24.1 0 0 123 0.27  
impact_hit_a.jxa -24.4 0 0 48 0.11  
jingle_1.jxa -12.5 -3 0 153 1.19  
k_ground_1.jxa -19.4 0 3 24 0.29  
k_ground_2.jxa -19.6 0 3 24 0.29  
k_hit_1.jxa -13 0 0 54 0.42  
k_hit_2.jxa -12.4 0 0 45 0.34  
k_hit_3.jxa -11.5 0 0 75 0.39  
k_plasma_1.jxa -14 -1.7 15 18 0.8  
k_plasma_2.jxa -14.2 -2.8 3 12 0.75  
k_plasma_3.jxa -13.7 0 15 45 0.85  
k_plasma_hit.jxa -10.2 0 0 18 0.79  
k_pop.jxa -10.3 -0.1 0 51 0.81  
k_powerup.jxa -7.3 0 6 57 1.52  
k_slam.jxa -3.4 0 0 27 1.66  
ka_test_1.mp3 -10.4 -0.2 93 84 23.17  
ka_test_2.mp3 -14.2 -1.1 78 27 24.53  
ka_test_3.mp3 -13.6 -2.3 78 153 29.47  
ka_test_4.mp3 -7.3 -0.2 60 51 28.76  
ka_test_5.mp3 -14 -0.9 96 117 27.01  
ka_test_6.mp3 -14.4 -2.4 126 177 30.35  
kn_1.mp3 -12 -2 0 0 4.96  
kn_2.mp3 -13.5 -2 0 0 9.28  
kn_3.mp3 -12 -1.9 114 222 24.24  
kn_4.mp3 -13.5 -2.2 117 132 5.04  
kn_5.mp3 -13.2 -2.7 135 0 2.16  
kn_6.mp3 -12.3 -2.3 84 3 2  
kn_7.mp3 -13.8 -3.3 21 0 2.96  
kn_8.mp3 -13.7 -2.9 84 15 2.88  
kn_scene_listen.mp3 -10.4 -0.6 27 0 43.76  
kv_br_1.jxa -18.1 -1.3 0 60 0.95  
kv_br_2.jxa -16.8 -1.2 0 60 0.92  
kv_br_3.jxa -18.1 -1.6 0 60 0.39  
kv_cy_1.jxa -14.7 -1.3 0 60 0.41  
kv_cy_2.jxa -13.6 -4.3 0 63 0.67  
kv_cy_3.jxa -14.5 -2.9 0 63 0.67  
kv_pe_1.jxa -14.3 -4.3 0 60 0.43  
kv_pe_2.jxa -17.2 -3.1 0 69 0.47  
kv_pe_3.jxa -13.3 -3.2 0 60 0.51  
kv_qt_1.jxa -12.7 -1.2 0 60 0.43  
kv_qt_2.jxa -14.9 -2.6 0 60 0.69  
kv_qt_3.jxa -13.2 -4.1 0 60 1.22  
kv_xm_1.jxa -13.9 -0.9 0 60 0.54  
kv_xm_2.jxa -14.5 -1.7 9 60 0.9  
kv_xm_3.jxa -13.1 -2 0 60 0.66  
kv_ye_1.jxa -13.4 -1.8 0 66 0.68  
kv_ye_2.jxa -13.8 -1.8 0 60 0.73  
kv_ye_3.jxa -14.3 -2.6 0 84 0.54  
ld_asphalt_1.jxa -16.2 -0.5 0 27 0.4  
ld_asphalt_2.jxa -15.8 -0.5 0 27 0.43  
ld_concrete_1.jxa -21.1 -1 0 24 0.34  
ld_concrete_2.jxa -21.1 -0.2 0 27 0.34  
ld_dirt_1.jxa -16.5 -0.3 0 9 0.4  
ld_dirt_2.jxa -15.7 -0.2 0 12 0.43  
ld_glass_1.jxa -20.4 -1.2 0 24 0.34  
ld_glass_2.jxa -19.9 -0.3 0 27 0.34  
ld_grass_1.jxa -22 -2.3 0 27 0.34  
ld_grass_2.jxa -22.4 -1.1 0 27 0.34  
ld_metal_1.jxa -19.9 -0.4 0 81 0.39  
ld_metal_2.jxa -19.7 -0.4 0 69 0.42  
ld_water_1.jxa -17.9 -0.6 0 15 0.48  
ld_water_2.jxa -17.9 -0.5 0 15 0.52  
ld_wood_1.jxa -21 -1.5 0 24 0.34  
ld_wood_2.jxa -20.6 -0.3 0 27 0.34  
loop_footjet.jxa -19.4 -5.5 0 0 3  
loop_heart.jxa -20.3 0 0 411 1.8  
loop_hum.jxa -18.9 -5.7 0 0 2.4  
loop_slide.jxa -18.7 -0.1 0 0 2.4  
loop_wind.mp3 -23.5 -6.8 0 0 33  
majia_scene.mp3 -18.8 -1.8 51 1005 5.4  
majia_simple.mp3 -18.7 -2 39 951 3.2  
mech_servo_1.jxa -19.7 -8.8 0 21 0.62  
mech_servo_2.jxa -19.6 -8.1 0 36 0.7  
mech_servo_3.jxa -19.2 -7.2 0 9 0.55  
metal_clang_03.jxa -3.8 0 3 15 0.82  
metal_ping_01.jxa -10.2 0 0 54 0.81  
mg_b_start.jxa -19.3 -4.2 0 81 0.38  
mg_e_loop.jxa -20.3 -7.4 0 0 1.6  
mg_e_start.jxa -28.2 -8.3 0 78 0.22  
mg_e_tail.jxa -25.4 -9.4 0 66 1.6  
music/chopped_classical_funk.mp3 -13 -2.1 0 0 178.8  
mv_kiai_1.jxa -15.9 -1.8 0 42 0.37  
mv_kiai_2.jxa -15.8 -1.7 0 33 0.39  
mv_kiai_3.jxa -16.4 -0.7 0 33 0.33  
mv_light_1.jxa -17.7 -0.3 0 36 0.21  
mv_light_2.jxa -18 -3.2 0 15 0.23  
mv_light_3.jxa -17.4 -2.1 0 18 0.21  
pad_latch_1.jxa -19.2 -0.9 0 153 0.68  
pad_latch_2.jxa -17.8 -0.7 0 126 0.69  
pad_rel.jxa -20.3 -3.3 0 111 0.54  
pv_down_1.jxa -17.7 -4.9 0 189 1.31  
pv_hurth_1.jxa -15.4 -1.6 0 162 0.44  
pv_hurth_2.jxa -14.2 -0.1 0 48 0.44  
pv_hurth_3.jxa -14.7 -0.9 0 147 0.44  
pv_hurtl_1.jxa -17.3 -2.4 0 39 0.27  
pv_hurtl_2.jxa -15.1 -1.1 0 21 0.36  
pv_hurtl_3.jxa -16 -2.1 0 45 0.31  
pv_kiai_1.jxa -15.8 -1.2 0 45 0.34  
pv_kiai_2.jxa -15.6 -2.7 0 81 0.38  
pv_kiai_3.jxa -15.7 -3.5 0 81 0.38  
pv_light_1.jxa -17 -4.4 0 72 0.31  
pv_light_2.jxa -17.5 -1.8 0 57 0.29  
pv_light_3.jxa -17.2 -0.7 0 54 0.29  
qv_big_1.jxa -16.6 -2.8 0 36 0.36  
qv_big_2.jxa -16 -3.3 0 24 0.38  
qv_big_3.jxa -16.3 -2.8 0 33 0.33  
qv_big_4.jxa -17.7 -3.1 0 45 0.37  
qv_djump_1.jxa -18.6 -2.9 0 15 0.18  
qv_djump_2.jxa -20 -2.6 0 33 0.24  
qv_djump_3.jxa -17.7 -2.8 0 30 0.28  
qv_down_1.jxa -16.5 -3.1 0 27 0.35  
qv_down_2.jxa -16.1 -2.9 0 27 0.56  
qv_hurth_1.jxa -17.4 -1.6 0 30 0.46  
qv_hurth_2.jxa -16.7 -2.3 0 27 0.29  
qv_hurth_3.jxa -16.9 -4 0 33 0.34  
qv_hurth_4.jxa -16.9 -4 0 30 0.34  
qv_hurtl_1.jxa -18.8 -2.5 0 15 0.29  
qv_hurtl_2.jxa -16 -3.2 0 18 0.26  
qv_hurtl_3.jxa -17.5 -4.5 0 27 0.31  
qv_hurtl_4.jxa -17.5 -4 0 27 0.31  
qv_hurtl_5.jxa -18.5 -2.3 0 12 0.29  
qv_hurtl_6.jxa -16.6 -2.6 0 21 0.26  
qv_jump_1.jxa -20 -2.3 0 27 0.18  
qv_jump_2.jxa -18.1 -2 0 18 0.19  
qv_jump_3.jxa -19.1 -1.9 0 21 0.17  
qv_jump_4.jxa -18.9 -4.3 0 42 0.25  
qv_jump_5.jxa -20.3 -1.9 0 36 0.24  
qv_jump_6.jxa -20.2 -2.3 0 30 0.18  
qv_kiai_1.jxa -16.9 -2.7 0 33 0.32  
qv_kiai_2.jxa -17.3 -4.1 0 27 0.33  
qv_kiai_3.jxa -17.9 -2.1 0 30 0.29  
qv_kiai_4.jxa -18.2 -3.8 0 39 0.32  
qv_kiai_5.jxa -17 -2.7 0 33 0.32  
qv_kiai_6.jxa -16.8 -3.2 0 30 0.29  
qv_land_1.jxa -20.9 -2.5 0 24 0.16  
qv_land_2.jxa -21.1 -2.5 0 24 0.16  
qv_land_3.jxa -19.7 -3.9 0 24 0.16  
qv_light_1.jxa -19.6 -2.8 0 27 0.18  
qv_light_2.jxa -17.7 -2.7 0 18 0.19  
qv_light_3.jxa -19.2 -2.1 0 24 0.18  
qv_light_4.jxa -19.5 -4.4 0 48 0.25  
qv_pickup_1.jxa -14.2 -4 0 30 0.53  
qv_pickup_2.jxa -12.6 -4.8 0 21 0.52  
qv_pickup_3.jxa -13.6 -4 0 3 0.54  
qv_pickup_4.jxa -16.6 -2.5 0 9 0.32  
qv_taunt_1.jxa -15.5 -2.8 0 9 0.61  
qv_taunt_2.jxa -13.8 -4.3 0 9 0.5  
qv_taunt_3.jxa -13.7 -3.8 0 6 0.61  
qv_taunt_4.jxa -14.6 -3.4 0 3 0.68  
ready_go_1.jxa -14.5 -0.4 0 9 1.37  
rifle_shot_1.jxa -9.6 0 0 42 1  
rifle_shot_2.jxa -9.5 0 3 117 1  
rifle_shot_3.jxa -10.4 -0.6 0 3 0.54  
rl_auto_1.jxa -12.8 0 0 33 1.51  
rl_auto_2.jxa -14.5 -0.2 0 39 1.28  
rl_heavy_1.jxa -12.4 -0.1 0 60 1.66  
rl_heavy_2.jxa -12.7 -0.3 0 165 1.78  
rl_mg_1.jxa -13.9 0 0 63 2.19  
rl_mg_2.jxa -15 0 0 111 2.12  
rl_pistol_1.jxa -11.6 0 0 93 1.35  
rl_pistol_2.jxa -17.7 0 0 39 0.94  
rl_rifle_1.jxa -13.9 0 0 42 1.4  
rl_rifle_2.jxa -15.7 0 0 12 1.36  
ro_grumble_1.mp3 -17.3 -2.3 18 57 1.7  
ro_grumble_2.mp3 -14.9 -2.8 15 30 1.19  
ro_grumble_3.mp3 -12.4 -2 30 51 1.96  
ro_hang_1.mp3 -14.6 -4.9 3 63 0.98  
ro_hang_2.mp3 -15.4 -1.8 18 69 0.99  
ro_hang_3.mp3 -14.3 -2.3 24 48 1.08  
ro_hang_4.mp3 -17.3 -1.9 3 69 0.59  
ro_hang_5.mp3 -18.1 -1.6 18 36 0.35  
ro_hit_1.mp3 -13.8 -2.6 21 81 0.56  
ro_hit_2.mp3 -14 -4.4 33 69 0.6  
ro_hit_3.mp3 -17.5 -2.1 0 45 0.66  
ro_hit_4.mp3 -14.7 -2 21 45 1.15  
ro_hit_5.mp3 -15.7 -2 12 63 0.57  
ro_land_1.mp3 -18 -2 15 30 0.38  
ro_land_2.mp3 -18.8 -6.1 3 3 0.32  
ro_land_3.mp3 -19.3 -2 18 63 1.07  
ro_land_4.mp3 -19.5 -3 18 9 0.27  
ro_swing_1.mp3 -14 -2.1 12 81 0.68  
ro_swing_2.mp3 -18.6 -4.2 12 66 0.24  
ro_swing_3.mp3 -17.2 -2 12 6 0.35  
ro_swing_4.mp3 -12.3 -3 15 6 1.01  
ro_swing_5.mp3 -17.3 -2.1 12 57 0.69  
ro_throw_1.mp3 -12.3 -3.5 15 60 1.52  
ro_throw_2.mp3 -13.4 -2 24 51 1.54  
ro_throw_3.mp3 -14 -5.3 6 87 1.33  
ro_up_1.mp3 -15.8 -4.3 15 63 0.51  
ro_up_2.mp3 -17.3 -2.6 18 51 0.35  
ro_up_3.mp3 -15.1 -1.8 30 75 1.22  
ro_up_4.mp3 -13.6 -3.4 18 48 1.14  
robot/rb_chirpy_alert_1.jxa -15.6 -5.7 0 24 0.52  
robot/rb_chirpy_alert_2.jxa -15.7 -5.8 0 27 0.52  
robot/rb_chirpy_alert_3.jxa -15.1 -3.4 0 24 0.52  
robot/rb_chirpy_death_1.jxa -13 -2.5 0 48 2.87  
robot/rb_chirpy_death_2.jxa -14.1 -3.7 0 45 2.87  
robot/rb_chirpy_hurt_1.jxa -19.5 -7.2 0 30 0.25  
robot/rb_chirpy_hurt_2.jxa -20.4 -4.1 0 27 0.21  
robot/rb_chirpy_hurt_3.jxa -19 -5.6 0 24 0.27  
robot/rb_chirpy_idle_1.jxa -25.6 -12.5 0 21 0.2  
robot/rb_chirpy_idle_2.jxa -23.7 -12.3 0 21 0.29  
robot/rb_chirpy_idle_3.jxa -23.1 -11.8 0 27 0.42  
robot/rb_chirpy_idle_4.jxa -22.8 -9.9 0 21 0.32  
robot/rb_chirpy_idle_5.jxa -23 -11.7 0 21 0.3  
robot/rb_chirpy_step_1.jxa -24.5 -10.4 0 21 0.2  
robot/rb_chirpy_step_2.jxa -24.7 -10.5 0 33 0.2  
robot/rb_chirpy_step_3.jxa -23 -8.7 0 30 0.3  
robot/rb_chirpy_step_4.jxa -27.8 -13 0 21 0.11  
robot/rb_chirpy_windup_1.jxa -17 -5.9 0 21 0.56  
robot/rb_chirpy_windup_2.jxa -17.2 -5.8 0 21 0.56  
robot/rb_chirpy_windup_3.jxa -16.2 -5.7 0 21 0.56  
rs_pop.jxa -16.8 -5.1 3 102 0.45  
rs_snap.jxa -18.6 -0.5 0 36 0.16  
rs_squeak.jxa -16.6 -4.9 0 21 0.76  
sa_road_1.mp3 -25.4 -8.1 0 60 0.61  
sa_road_2.mp3 -26 -6.6 0 27 0.59  
sa_road_3.mp3 -25.5 -7.9 0 96 0.51  
sa_road_4.mp3 -25.8 -6 0 24 0.5  
sk_growl_2.mp3 -15 0.8 0 366 0.72  
sk_growl_3.mp3 -16.6 -2.8 0 189 0.89  
sk_roll.jxa -19.2 -5.8 0 3 1.26  
sk_rumble.jxa -19.1 -1.9 0 6 2.7  
sl_asphalt.jxa -16.3 -3.4 0 0 2.2  
sl_concrete.jxa -15 -1.7 0 3 2.2  
sl_dirt.jxa -15 -0.7 0 3 2.2  
sl_glass.jxa -14.5 -3.1 0 0 2.2  
sl_grass.jxa -14.5 -0.6 0 3 2.2  
sl_metal.jxa -14.1 -5.6 0 0 2.2  
sl_water.jxa -15.7 -0.9 0 3 2.2  
sl_wood.jxa -16.3 -4.2 0 3 2.2  
slide_end_1.jxa -15.2 -3.7 0 12 0.6  
slide_end_2.jxa -15.2 -3 0 15 0.6  
slide_start_1.jxa -19.4 -5 0 0 0.46  
slide_start_2.jxa -20.3 -3.4 0 24 0.55  
st_asphalt_1.jxa -16.6 -0.2 0 21 0.35  
st_asphalt_2.jxa -16.6 0 0 15 0.35  
st_asphalt_3.jxa -15.7 0 0 36 0.35  
st_asphalt_4.jxa -15.4 -0.2 0 33 0.35  
st_dirt_1.jxa -16.9 0 0 36 0.38  
st_dirt_2.jxa -17.8 0 0 33 0.37  
st_dirt_3.jxa -18.5 0 0 6 0.33  
st_dirt_4.jxa -15.6 -0.2 0 33 0.38  
st_glass_1.jxa -19.4 -0.9 0 72 0.22  
st_glass_2.jxa -20.2 0 0 66 0.18  
st_glass_3.jxa -19.5 -0.5 0 72 0.22  
st_glass_4.jxa -20.3 -0.3 0 66 0.18  
st_water_1.jxa -21.4 -0.4 0 12 0.22  
st_water_2.jxa -20.8 -0.4 0 9 0.24  
st_water_3.jxa -23.4 -1 0 21 0.24  
st_water_4.jxa -19.5 -0.4 0 21 0.24  
step_grass_1.jxa -34.6 -11.5 0 36 0.24  
step_grass_2.jxa -34.6 -11.6 0 33 0.24  
step_grass_3.jxa -34.7 -11.5 0 33 0.24  
step_grass_4.jxa -34.6 -11.5 0 30 0.24  
step_metal_1.jxa -31.8 -9.3 0 33 0.3  
step_metal_2.jxa -28.5 -10 0 24 0.35  
step_metal_3.jxa -33.7 -9.5 0 27 0.32  
step_metal_4.jxa -29.7 -9.3 0 12 0.18  
step_metal_5.jxa -31.7 -9.5 0 12 0.14  
step_metal_6.jxa -29.6 -9.9 0 21 0.28  
step_stone_1.jxa -37 -9.5 0 21 0.1  
step_stone_2.jxa -38.3 -9.5 0 18 0.11  
step_stone_3.jxa -38.4 -9.5 0 18 0.11  
step_stone_4.jxa -37.4 -9.5 0 18 0.11  
step_wood_1.jxa -33.8 -9.5 0 36 0.27  
step_wood_2.jxa -32.7 -9.4 0 177 0.25  
step_wood_3.jxa -32.4 -9.5 0 36 0.25  
step_wood_4.jxa -34.4 -9.4 0 36 0.25  
stone_break_a.jxa -23.3 0 0 123 0.55  
stone_break_b.jxa -22.1 0 0 60 0.86  
stone_chip_a.jxa -22.9 0 0 78 0.51  
stone_chip_b.jxa -23.8 0 0 123 0.27  
stone_crack_a.jxa -24.9 0 0 57 0.46  
stone_crack_b.jxa -16.9 0 12 21 0.44  
stone_hit_a.jxa -24 0 0 48 0.11  
stone_hit_b.jxa -19.3 0 0 75 0.28  
stone_knock_a.jxa -25.7 0 0 78 0.21  
stone_knock_b.jxa -22 0 0 63 0.28  
stone_rumble.jxa -11.9 -1.1 0 63 1.21  
sv1_big_1.mp3 -16.7 -7.3 0 0 1.58  
sv1_big_2.mp3 -14.8 -3.4 0 0 2.05  
sv1_drink_1.mp3 -15.8 -5.7 0 0 2.13  
sv1_drink_2.mp3 -15.1 -2.8 0 0 1.53  
sv1_hello_1.mp3 -16.2 -5.5 0 0 0.76  
sv1_hello_2.mp3 -15.8 -3 0 0 1.44  
sv1_hello_3.mp3 -14.2 -4.5 0 0 2.86  
sv1_hit_1.mp3 -17.5 -7.5 0 0 0.74  
sv1_hit_2.mp3 -18.1 -3.1 0 0 0.42  
sv1_hit_3.mp3 -16.2 -4.8 0 9 0.95  
sv1_hit_4.mp3 -15.4 -5.1 0 3 0.95  
sv1_hit_5.mp3 -16.5 -6 0 3 0.72  
sv1_hurt_1.mp3 -14.1 -2.9 0 0 1.58  
sv1_hurt_2.mp3 -14.9 -4.6 0 0 1.95  
sv1_hurt_3.mp3 -15.9 -4.6 0 0 0.97  
sv1_idle_1.mp3 -13.9 -4.5 0 0 3.59  
sv1_idle_2.mp3 -14.3 -3.5 0 0 3.5  
sv1_idle_3.mp3 -13.9 -3.9 0 0 3.72  
sv1_idle_4.mp3 -15 -3.1 0 0 2.06  
sv1_jump_1.mp3 -16.7 -1.8 0 3 0.21  
sv1_kill_1.mp3 -17.2 -6.6 0 0 0.79  
sv1_kill_2.mp3 -14.8 -4.3 0 3 2.34  
sv1_kill_3.mp3 -16 -5.6 0 3 1.21  
sv1_kill_4.mp3 -16.1 -6.4 0 0 1.43  
sv1_kill_5.mp3 -14.6 -3.3 0 0 2.24  
sv1_land_1.mp3 -15.2 -4.7 0 0 2.26  
sv1_start_1.mp3 -14.2 -4 0 0 3.32  
sv1_throw_1.mp3 -16.5 -4.7 0 0 1.62  
sv1_throw_2.mp3 -17 -3.7 0 0 0.64  
sv2_di_1.mp3 -10.7 -0.4 216 327 1.44  
sv2_di_2.mp3 -10.5 -1.3 105 0 0.72  
sv2_di_3.mp3 -12.2 -1.5 132 45 2.4  
sv2_di_4.mp3 -11 -0.8 102 0 1.92  
sv2_di_5.mp3 -12.4 -0.7 0 351 2.24  
sv2_di_6.mp3 -11.5 -1.2 114 3 1.44  
sv2_di_7.mp3 -11.1 -0.9 0 21 1.84  
sv2_drink_1.mp3 -15.2 -4.8 0 0 2.25  
sv2_drink_2.mp3 -16.1 -4.2 0 0 1.44  
sv2_gar_1.mp3 -16.2 -5.6 0 231 4.69  
sv2_gar_10.mp3 -15 -4.3 0 0 2.29  
sv2_gar_11.mp3 -12.9 -1.7 9 63 1.6  
sv2_gar_12.mp3 -10.7 -1.5 75 0 1.84  
sv2_gar_13.mp3 -11.7 -0.9 57 267 2.32  
sv2_gar_14.mp3 -11.3 -1.1 108 27 1.68  
sv2_gar_15.mp3 -11.3 -1.2 186 120 1.84  
sv2_gar_16.mp3 -12 -3 0 171 1.36  
sv2_gar_2.mp3 -15.1 -4.3 0 27 2.44  
sv2_gar_3.mp3 -14.7 -6.5 0 0 2.84  
sv2_gar_4.mp3 -15.5 -4.8 0 0 1.32  
sv2_gar_5.mp3 -14.5 -5.1 0 87 1.91  
sv2_gar_6.mp3 -14.9 -5.3 0 0 2.74  
sv2_gar_7.mp3 -15 -4.6 0 18 2.51  
sv2_gar_8.mp3 -15.6 -5.1 0 0 2.06  
sv2_gar_9.mp3 -14.8 -5.6 0 0 2.57  
sv2_hello_1.mp3 -16.2 -6.1 0 0 0.78  
sv2_hello_2.mp3 -16.2 -4.9 0 0 1.36  
sv2_hello_3.mp3 -15.1 -3.9 0 0 2.95  
sv2_hit_1.mp3 -15.6 -5.6 0 0 0.91  
sv2_hit_2.mp3 -16.6 -5 0 0 0.92  
sv2_hit_3.mp3 -16.5 -6.1 0 3 0.95  
sv2_hit_4.mp3 -13.3 -2 0 18 0.95  
sv2_hit_5.mp3 -16.5 -5 0 99 0.95  
sv2_idle_1.mp3 -15.3 -4.8 0 0 3.1  
sv2_idle_2.mp3 -14.7 -4.9 0 0 3.93  
sv2_idle_3.mp3 -14.8 -4.1 0 0 4.08  
sv2_idle_4.mp3 -14.4 -3.4 0 0 2.45  
sv2_ka_1.mp3 -10.4 -1.4 132 0 0.96  
sv2_ka_2.mp3 -10.6 -0.9 99 0 5.36  
sv2_ka_3.mp3 -10.9 -0.7 153 0 1.92  
sv2_ka_4.mp3 -11.6 -0.6 132 9 0.64  
sv2_ka_5.mp3 -11 -1.4 93 0 1.92  
sv2_ka_6.mp3 -9.8 -1 99 0 2.8  
sv2_ka_7.mp3 -11.1 -0.8 27 0 4.72  
sv2_kill_1.mp3 -16.6 -6.3 0 0 1.15  
sv2_kill_2.mp3 -15.7 -4.6 0 0 2.57  
sv2_kill_3.mp3 -15.8 -6.4 0 0 1.44  
sv2_kill_4.mp3 -16 -7.2 0 0 1.51  
sv2_kill_5.mp3 -15.4 -5.1 0 0 2.24  
sv2_land_1.mp3 -16.5 -5.6 0 0 2.16  
sv2_start_1.mp3 -15.4 -5.4 0 0 2.79  
sv2_throw_1.mp3 -16.3 -5.7 0 3 1.49  
sv2_throw_2.mp3 -15.7 -5.3 0 0 1.49  
sv3_big_1.mp3 -15.7 -4.3 0 0 1.4  
sv3_big_2.mp3 -14.9 -2.5 0 0 2.54  
sv3_drink_1.mp3 -14.9 -1.9 0 0 2.24  
sv3_drink_2.mp3 -16.3 -1.6 0 3 1.39  
sv3_hello_1.mp3 -16.1 -1.9 0 0 0.76  
sv3_hello_2.mp3 -17.6 -2 0 0 1.3  
sv3_hello_3.mp3 -15.2 -1.9 0 0 2.94  
sv3_hit_1.mp3 -14.8 -3.6 0 0 0.9  
sv3_hit_2.mp3 -16.9 -1.9 0 6 0.92  
sv3_hit_3.mp3 -14.7 -5.3 0 3 0.95  
sv3_hit_4.mp3 -17.1 -2 0 48 0.95  
sv3_hit_5.mp3 -16.5 -2.2 0 0 0.82  
sv3_hurt_1.mp3 -15.5 -1.7 0 0 1.42  
sv3_hurt_2.mp3 -14.8 -2.1 0 0 1.77  
sv3_hurt_3.mp3 -16.3 -4 0 0 0.65  
sv3_idle_1.mp3 -15.3 -1.6 0 0 3.07  
sv3_idle_2.mp3 -15.7 -1.8 0 0 3.91  
sv3_idle_3.mp3 -14.7 -1.9 0 0 4.01  
sv3_idle_4.mp3 -17.3 -0.7 0 0 2.41  
sv3_jump_1.mp3 -15.6 -1.2 0 3 0.37  
sv3_kill_1.mp3 -16.4 -1.9 0 0 1.09  
sv3_kill_2.mp3 -15.1 -2.5 0 0 2.52  
sv3_kill_3.mp3 -16.5 -2.2 0 0 1.38  
sv3_kill_4.mp3 -16 -3.4 0 0 1.51  
sv3_kill_5.mp3 -16.9 -2 0 0 2.2  
sv3_land_1.mp3 -15.2 -2 0 0 2.12  
sv3_start_1.mp3 -16.4 -2.3 0 0 2.8  
sv3_throw_1.mp3 -16.5 -3.9 0 0 1.46  
sv3_throw_2.mp3 -15.5 -4.7 0 0 0.9  
sw_break_metal_1.jxa -11.4 -0.2 0 84 1.89  
sw_break_metal_2.jxa -12.6 -0.2 0 159 1.73  
sw_break_stone_1.jxa -15.4 -0.8 0 156 1.79  
sw_break_stone_2.jxa -15.9 -2.7 0 60 1.67  
sw_flesh_1.jxa -17 -0.3 0 63 0.71  
sw_flesh_2.jxa -14.5 -0.4 0 105 0.67  
sw_flesh_3.jxa -15.1 -0.5 0 105 0.63  
sw_metal_3.jxa -12.3 -0.8 0 126 1.19  
sw_metal_4.jxa -13.4 0 0 135 0.92  
sw_metal_5.jxa -12.8 -0.1 0 84 1.25  
sw_robot_1.jxa -15.1 -0.4 0 288 0.99  
sw_robot_2.jxa -12.5 -0.2 0 315 0.98  
sw_robot_3.jxa -15 0 0 93 0.67  
sw_robot_4.jxa -12.8 0 0 57 0.97  
sw_robot_5.jxa -13.4 -0.8 0 423 1.18  
sw_rubble_1.jxa -18 0 0 78 0.98  
sw_rubble_2.jxa -11.7 0 0 60 0.85  
sw_rubble_3.jxa -16.9 0 0 90 0.74  
sw_rubble_4.jxa -11.7 -1 0 51 1.25  
sw_stone_1.jxa -19.5 -0.4 0 69 1.02  
sw_stone_2.jxa -17.2 0 0 90 0.64  
sw_stone_3.jxa -16.5 -0.4 0 96 0.58  
sw_stone_4.jxa -14 -0.4 0 153 0.88  
sw_stone_5.jxa -19 -2.7 0 186 0.93  
sw_stone_6.jxa -14.1 -0.4 0 87 1.2  
swing_1.jxa -20 -6.6 0 15 0.25  
swing_2.jxa -19.1 -5.1 0 33 0.28  
swing_3.jxa -19.9 -4.4 0 12 0.25  
swing_4.jxa -19.2 -4.4 0 18 0.26  
swing_5.jxa -19.5 -4.4 0 12 0.25  
throw_3.jxa -22.1 -3.8 0 27 0.14  
throw_4.jxa -21.9 -4.4 0 30 0.14  
ui_tick_1.jxa -34.9 -16.1 0 72 0.19  
ui_tick_2.jxa -35.1 -12.2 0 90 0.23  
vop/ann_choose_1.jxa -14.2 -3.8 12 108 1.43  
vop/ann_choose_2.jxa -13.9 -2.3 6 126 2.36  
vop/ann_choose_3.jxa -14.5 -3.8 3 93 1.55  
vop/ann_double_1.jxa -14.2 -2.7 0 87 1.21  
vop/ann_fight_1.jxa -13.7 -1.1 9 72 0.68  
vop/ann_first_1.jxa -13.8 -2.3 3 81 1.28  
vop/ann_go_1.jxa -14.4 -3.8 0 96 0.78  
vop/ann_hub_1.jxa -13.6 -1.5 6 60 2.52  
vop/ann_hub_2.jxa -13.2 -1.9 3 108 1.28  
vop/ann_last_1.jxa -13.9 -3.4 0 96 1.79  
vop/ann_last_2.jxa -13.6 -2.7 3 87 1.35  
vop/ann_lose_1.jxa -14 -1.5 3 75 1.82  
vop/ann_lose_2.jxa -14.5 -1.9 9 69 1.35  
vop/ann_lvlup_1.jxa -14.4 -3.8 3 66 0.78  
vop/ann_lvlup_2.jxa -14.6 -5.3 6 66 1.23  
vop/ann_multi_1.jxa -13.3 -3 0 105 1.64  
vop/ann_rar_bm_1.jxa -13.5 -2.7 0 75 2.34  
vop/ann_rar_common_1.jxa -14.2 -2.7 12 78 1.48  
vop/ann_rar_exotic_1.jxa -14.1 -2.7 12 96 1.39  
vop/ann_rar_import_1.jxa -13.2 -2.7 6 81 1.16  
vop/ann_rar_rare_1.jxa -13.9 -3.4 9 99 1.04  
vop/ann_rar_vrare_1.jxa -14.4 -4.6 12 96 1.3  
vop/ann_rb_boss_1.jxa -13.7 -3 0 72 2.9  
vop/ann_rb_boss_2.jxa -14.1 -2.3 3 66 1.51  
vop/ann_rb_clear_1.jxa -13.8 -3.8 6 114 1.5  
vop/ann_rb_clear_2.jxa -13.8 -4.6 9 63 1.33  
vop/ann_rb_over_1.jxa -14.2 -2.7 6 63 2.35  
vop/ann_rb_start_1.jxa -14.4 -4.2 6 78 1.37  
vop/ann_rb_wave_1.jxa -14.8 -4.6 3 87 1.2  
vop/ann_rb_wave_2.jxa -14.4 -3.4 3 87 1.05  
vop/ann_ready_1.jxa -15 -2.7 6 63 1.14  
vop/ann_revenge_1.jxa -13.8 -4.2 3 114 1.79  
vop/ann_shatter_1.jxa -12.8 -1.9 0 60 1.07  
vop/ann_spree_1.jxa -13.2 -3.8 3 72 1.55  
vop/ann_triple_1.jxa -13.7 -1.5 3 75 1.53  
vop/ann_win_1.jxa -13.7 -4.2 15 69 1.44  
vop/ann_win_2.jxa -15 -6.1 9 108 0.93  
vop/vo_an_choose.jxa -14.2 -3.8 12 108 1.43  
vop/vo_cy_death_1.jxa -14.5 -1.9 3 75 1.87  
vop/vo_cy_death_2.jxa -13.7 -3.4 6 75 1.99  
vop/vo_cy_death_3.jxa -15.7 -6.1 3 69 1.93  
vop/vo_cy_effort_1.jxa -18.5 -6.1 6 81 0.4  
vop/vo_cy_effort_2.jxa -16.2 -3.8 6 81 0.44  
vop/vo_cy_effort_3.jxa -16.4 -6.5 3 75 0.42  
vop/vo_cy_hurt_1.jxa -14.3 -5 6 72 1.03  
vop/vo_cy_hurt_2.jxa -13.1 -4.6 3 81 1.38  
vop/vo_cy_hurt_3.jxa -14.3 -5 3 81 0.76  
vop/vo_cy_hurt_4.jxa -14.2 -5 6 72 1.83  
vop/vo_cy_hurt_5.jxa -14.6 -3.8 3 69 1.7  
vop/vo_cy_kill_1.jxa -15 -3 30 78 1.81  
vop/vo_cy_kill_2.jxa -16.1 -5.7 3 72 1.49  
vop/vo_cy_kill_3.jxa -13.7 -3 3 69 1.68  
vop/vo_cy_kill_4.jxa -13.3 -3.4 6 69 1.82  
vop/vo_cy_kill_5.jxa -14.6 -3.4 3 78 1.74  
vop/vo_cy_kill_6.jxa -14.4 -4.6 3 195 1.85  
vop/vo_cy_kill_7.jxa -13.8 -4.2 6 87 0.96  
vop/vo_cy_kill_8.jxa -15.2 -3.8 9 84 0.83  
vop/vo_cy_kill_9.jxa -14.9 -3.8 0 78 1.07  
vop/vo_cy_pickup_1.jxa -14.4 -4.2 6 75 1.57  
vop/vo_cy_pickup_2.jxa -13.4 -5 9 78 1.2  
vop/vo_cy_pickup_3.jxa -12.5 -1.1 3 78 1.81  
vop/vo_cy_revive_1.jxa -14.3 -2.7 9 78 1.83  
vop/vo_cy_revive_2.jxa -14.5 -3.4 3 66 1.83  
vop/vo_cy_spawn_1.jxa -13.4 -5.3 0 75 1.88  
vop/vo_cy_spawn_2.jxa -13.6 -3.4 69 63 1.84  
vop/vo_cy_spawn_3.jxa -14.6 -3 3 66 1.83  
vop/vo_cy_spawn_4.jxa -14.3 -2.7 3 78 1.83  
vop/vo_cy_t1_1.jxa -13.9 -4.2 3 84 0.81  
vop/vo_cy_t1_2.jxa -14.9 -6.9 9 573 1.12  
vop/vo_cy_t1_3.jxa -14.8 -2.3 6 90 1.55  
vop/vo_cy_t1_4.jxa -14.1 -2.7 3 66 0.59  
vop/vo_cy_t1_5.jxa -14.3 -5.3 3 66 1.03  
vop/vo_cy_t1_6.jxa -18 -7.6 6 69 0.53  
vop/vo_cy_taunt_1.jxa -14.4 -5 3 69 1.4  
vop/vo_cy_taunt_10.jxa -13.3 -4.2 3 69 1.82  
vop/vo_cy_taunt_11.jxa -14.7 -2.7 3 75 1.81  
vop/vo_cy_taunt_12.jxa -13.3 -3.8 12 78 1.19  
vop/vo_cy_taunt_2.jxa -14.1 -3 3 75 1.79  
vop/vo_cy_taunt_3.jxa -13.8 -3.8 3 96 1.56  
vop/vo_cy_taunt_4.jxa -13.8 -1.9 3 78 1.07  
vop/vo_cy_taunt_5.jxa -15.5 -4.6 0 84 1.85  
vop/vo_cy_taunt_6.jxa -13.6 -4.2 0 81 1.37  
vop/vo_cy_taunt_7.jxa -15.4 -2.3 0 66 1.03  
vop/vo_cy_taunt_8.jxa -15.3 -5.7 3 72 1.03  
vop/vo_cy_taunt_9.jxa -15.3 -1.9 6 78 1.81  
vt_1.jxa -18.7 -2.1 0 60 0.3  
vt_2.jxa -18.7 -2 0 45 0.35  
vt_3.jxa -20.2 -4.4 0 60 0.3  
wh_gurgle_3.mp3 -25.3 -9 0 6 1.3  
xv_down_1.jxa -13.7 -5.3 0 84 1.72  
xv_hurth_1.jxa -15 -2 0 69 0.55  
xv_hurth_2.jxa -13.7 -1.3 0 105 0.55  
xv_hurth_3.jxa -13.8 -1.6 0 93 0.58  
xv_hurtl_1.jxa -17.4 -3 0 30 0.32  
xv_hurtl_2.jxa -16.9 -3 0 18 0.35  
xv_hurtl_3.jxa -17.8 0 0 87 0.32  
xv_hurtl_4.jxa -15.5 -3.7 0 51 0.46  
xv_kiai_1.jxa -17.3 -1 0 102 0.37  
xv_kiai_2.jxa -14.8 -1.1 6 153 0.5  
xv_kiai_3.jxa -17.9 -2.5 0 30 0.28  
xv_kiai_4.jxa -14.7 -2.4 0 114 0.49  
xv_kiai_5.jxa -17.9 -1.4 0 93 0.31  
xv_light_1.jxa -17.7 -0.8 0 42 0.3  
xv_light_2.jxa -18.8 -4.4 0 36 0.26  
xv_light_3.jxa -16.2 -1 0 69 0.45  
yv_down_1.jxa -18.1 -4.8 0 147 1.27  
yv_hurth_1.jxa -15.9 -0.6 0 39 0.48  
yv_hurth_2.jxa -15.5 -1.1 0 147 0.44  
yv_hurth_3.jxa -14.6 -0.5 0 96 0.44  
yv_hurtl_1.jxa -16.2 -0.6 0 72 0.44  
yv_hurtl_2.jxa -16.4 -2.1 0 72 0.34  
yv_hurtl_3.jxa -15.2 -0.4 0 42 0.36  
yv_kiai_1.jxa -17.5 -0.6 0 45 0.27  
yv_kiai_2.jxa -16.2 -1.1 0 57 0.32  
yv_kiai_3.jxa -15.4 0 0 33 0.37  
yv_light_1.jxa -16.6 0 0 45 0.27  
yv_light_2.jxa -18.3 -3.7 0 42 0.27  
yv_light_3.jxa -16.8 -3.2 0 36 0.31

</details>
