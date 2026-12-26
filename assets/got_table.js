// What assets/got.js plays: the recordings (audio/go_*, tools/sfx_got.py) and how loud each kind is. On its own, so that sounds.html can read it too.
const n = (k, c) => Array.from({ length: c }, (_, i) => `${k}_${i + 1}`);
export const sounds = { one: { go_up: n('go_up', 2), go_cookie: n('go_cookie', 3), go_milk: n('go_milk', 2), go_gold: n('go_gold', 1), go_gun: n('go_gun', 3), go_ammo: n('go_ammo', 3), go_gift: n('go_gift', 2), go_rare: n('go_rare', 1), go_sack: n('go_sack', 2), go_tap: n('go_tap', 2), go_tick: n('go_tick', 1), go_out: n('go_out', 1), go_in: n('go_in', 1), go_dry: n('go_dry', 2), go_glass: ['ms_clink_1', 'ms_clink_2', 'ms_clink_3'], go_snow: ['st_snow_plop'] }, loop: { go_air: ['bd_wind_loop', 22] } };
// [sound, volume, 1 = it counts in the row and climbs]
export const KINDS = {
  up: ['go_up', .34], cookie: ['go_cookie', .63, 1], milk: ['go_milk', .56, 1], gold: ['go_gold', .5, 1], gun: ['go_gun', .55, 1], rare: ['go_rare', .64], ammo: ['go_ammo', .36], gift: ['go_gift', .6, 1], sack: ['go_sack', .65, 1],
  // a piece of a broken toy that flies into his sack
  part: ['go_ammo', .26, 1],
  // full again, nothing in it, a bottle that hops and lands, one of them comes out of the snow
  full: ['go_in', .35], dry: ['go_dry', .6], glass: ['go_glass', .5], snow: ['go_snow', .9],
  // buttons: pressed, the next one in a row, open / taken out, shut / put away
  tap: ['go_tap', .5], tick: ['go_tick', .6], out: ['go_out', .45], in: ['go_in', .45],
};
