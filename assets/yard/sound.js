// What the feud sounds like. Only recorded files that are already in audio/ (sources in audio/CREDITS.txt), played by assets/sound.js. A name with *3 = one of _1 to _3, ~name = a loop.
const SAY = {
  grump_house: { shout: [[.02, 'st_wood*2', .9, .8], [.1, 'st_creak', .7, 1.2], [.2, 'di_burst', 1, .8], [.42, 'di_burst', 1, .7], [.62, 'di_burst', .9, .85], [.93, 'st_wood*2', 1, .75]], lamp: [[0, 'pl_relay'], [.9, 'pl_relay', .7, .9, -1]] },
  grump_chair: { boing: [[0, 'st_spring*2', .7, .9], [.15, 'hm_creak*2', .6]] },
  grump_pile: { free: [[.02, 'st_chain', .9, 1.1]], topple: [[.55, 'st_wood*2', 1, .8], [.6, 'st_chain', 1, .85]], roll: [[0, '~ms_roll_loop']], escape: [[.02, 'ms_rustle*3', .4, .8], [.46, 'ms_rope', .8, 1.2], [.62, 'ms_sock*2', .6, 1.1], [.76, 'ms_sock*2', .35, 1.2]] },
  grump_signs: { shake: [[0, 'st_wood*2', .7, 1.2], [.2, 'st_wood*2', .4, 1.3]] },
  grump_you: { up: [[.02, 'st_snow_plop', .7, 1.2], [.35, 'st_spring*2', .8, .8], [.45, 'st_wood*2', .8, 1.1]] },
  grump_square: { crossed: [[.02, 'st_spring*2', .7, 1.4], [.25, 'fi_cloth*2', .9, 1.3], [.5, 'fi_cloth*2', .7, 1.5]], foot: [[0, 'st_snow_crack', .9]], tidy: [[.03, '~sa_slide_loop', .22, .6, .92]] },
  grump_hose: { rear: [[.02, 'ms_rattle', .5, 1.1], [.1, 'ca_hiss', .5, 1.2]], spit: [[.05, 'ca_hiss', .9, .8], [.25, 'ms_icicle*2', .9], [.42, 'ms_icicle*2', .8, 1.1], [.58, 'ms_icicle*2', .8, .95], [.74, 'ms_icicle*2', .7, 1.15]] },
  grump_bell: { ring: [[0, 'st_bell', 1.1, .7], [.18, 'st_bell', 1, .7], [.36, 'st_bell', .8, .7], [.56, 'st_bell', .5, .7]] },
  grump_man: { cough: [[0, 'ms_cough*2', .9, .85]], slipper: [[0, 'fi_cloth*2', .45, .8]] },
  meek_house: { lock: [[.06, 'st_post*2', .7, 1.4], [.19, 'st_post*2', .7, 1.3], [.32, 'st_post*2', .8, 1.2], [.44, 'st_ratchet', .7, 1.2], [.84, 'st_wood*2', 1, .8], [.32, 'st_post*2', .5, 1.3, -1], [.19, 'st_post*2', .5, 1.4, -1], [.06, 'st_post*2', .5, 1.5, -1]], dark: [[0, 'hm_switch'], [.3, 'hm_switch', .7, 1.1], [.6, 'hm_switch', .7, 1.05], [.95, 'hm_switch', .8, .8], [.9, 'hm_switch', .5, 1, -1]], open: [[.05, 'st_squeal*2', .4, 1.1], [.06, 'br_wood*2', .7, 1.1, -1]] },
  meek_snowman: { worry: [[0, 'ms_ice*2', .4, 1.4]] },
  meek_tins: { rattle: [[0, 'st_tin*3', 1, 1.1], [.06, 'st_tin*3', 1, 1.3], [.13, 'st_tin*3', .9, .95], [.22, 'st_tin*3', .8, 1.2], [.34, 'st_tin*3', .6, 1.05], [.5, 'st_tin*3', .4, 1.25]] },
  meek_man: { gasp: [[0, 'ms_gasp', .9, 1.15]], feet: [[0, 'ms_patter*3', .8, .9]] },
  feud_fence: { outdo: [[.04, 'st_wood*2', 1, .9], [.09, 'st_wood*2', 1, .85], [.14, 'st_wood*2', 1, .9], [.26, 'st_wood*2', .5, 1.4], [.32, 'st_wood*2', .5, 1.45], [.48, 'st_wood*2', 1, .85], [.55, 'st_wood*2', 1, .9], [.74, 'st_wood*2', .5, 1.4], [.84, 'st_wood*2', .5, 1.45]] },
  washing_walks: { knock: [[0, 'ms_ice*2', .7]], more: [[0, 'ms_woodstep*2'], [0, 'ms_clack*2']] },
  chair_hopeful: { sit: [[0, 'hm_creak*2', .7]], more: [[0, 'st_squeal*2']] },
  inflatable_vain: { more: [[0, 'ms_breathin'], [0, 'ms_pop*2'], [0, 'ms_raspberry'], [0, '~ms_fan_loop']] },
  swings_shy: { more: [[0, 'ms_patter*3'], [0, 'sa_snow*6'], [0, 'st_snow_plop']] },
  fence_gate: { open: [[.05, 'st_squeal*2', .6], [.05, 'st_wood*2', .6, 1.2, -1]] },
};
const LOOP = { sa_slide_loop: 2.08, ms_roll_loop: 2.2, ms_fan_loop: 3.7 }, key = n => n.replace('~', '').split('*')[0]; export const sounds = { one: {}, loop: {} }, SAYS = {};
for (const id in SAY) for (const act in SAY[id]) for (const e of SAY[id][act]) { const [, n] = e, k = key(n), c = +n.split('*')[1]; if (n[0] === '~') sounds.loop[k] = [k, LOOP[k]]; else sounds.one['yd_' + k] = c ? Array.from({ length: c }, (_, i) => `${k}_${i + 1}`) : k; ((SAYS[id] ||= {})[act] ||= []).push([e[0], n[0] === '~' ? n : 'yd_' + k, ...e.slice(2)]); }
