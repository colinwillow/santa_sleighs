// How loud each recording is played, evened out: GAIN = a factor for a file that stood out from others of its kind or from its own other takes, START = seconds of silence at its beginning that are skipped (.mp3 only, the .jxa ones have none). The files themselves stay as they are.
// Proposed by  node tools/sound_table.mjs propose  (docs/areas/sound.md has the numbers); whoever hears it better writes another number here. Used by assets/sound.js, cars/fly/sound.js, weapons/ears.js, houses/sound.js.
export const GAIN = {
  // hits
  br_wood_1: 1.91, br_wood_3: .72, br_glass_1: .88, br_glass_3: 1.15, bh_wood_1: 1.45, deb_tok_3: 1.35, metal_clang_01: .31, metal_clang_02: .28, imp_metal_hit_01: 1.3, imp_metal_hit_02: .85, imp_wood_hit_02: .81,
  // bangs: louder than the small hits on purpose, but even among themselves
  slm_crack_1: .75, slm_crack_2: .9, slm_crack_3: .68, slm_crack_4: .67, bh_metal_4: .5, bh_metal_5: .5, bh_stone_5: .65, bh_dirt_3: .5, xboom_1: .75, xboom_4: .75,
  // monsters
  ms_block: .52, ms_boxsnap: .68, ms_jaw: .72, ms_spade: .62, ms_spadehit: .67, ms_trap: .62, ms_collapse: .73, ms_sockburst: .76, ms_ice_2: .7, ms_clink_3: 1.32, ms_pop_2: .78, ms_twigs_1: .57, ms_patter_2: .84,
  // machines, doors, bells
  ca_shutter: .58, ci_toast_pop: .79, di_wash: .77, hm_fridge_loop: 2, pl_relay: 1.29, st_squeal_1: 1.66, st_squeal_2: 1.97, fi_bells: 1.58, dn_honk_1: .55, dn_honk_2: .55, pu_bell_1: 1.6, pu_bell_3: .86,
  // mouths
  ck_crunch_4: .65, xv_big_1: 1.14, dv_cheer_1: .5,
  // Eddie the mailman, his lines brought to one loudness
  ed_hello_2: .68, ed_hello_3: 1.5, ed_doll_1: .8, ed_letter_1: 1.3, ed_letter_2: 2.1, ed_letter_3: 1.35, ed_fright_2: 2.6, ed_van_2: 1.1, ed_van_3: 1.35,
};
export const START = { tw_mumble_3: .1 };
const bare = f => f.replace(/\.(mp3|jxa)$/, '');
export const gain = f => GAIN[bare(f)] ?? 1, from = f => f.endsWith('.jxa') ? 0 : START[bare(f)] ?? 0;
