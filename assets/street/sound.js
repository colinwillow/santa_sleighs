// What the street's things sound like (audio/st_*.mp3, made by tools/sfx_assets.py from recordings) and how each of them answers when it is shot or struck.
const n = (f, k) => Array.from({ length: k }, (_, i) => `${f}_${i + 1}`);
export const sounds = {
  one: { lid_up: 'st_lid_up', lid: n('st_lid', 2), tin: n('st_tin', 3), post: n('st_post', 2), sheet: n('st_sheet', 3), cart_hit: n('st_cart_hit', 3), squeal: n('st_squeal', 2), cork: 'st_cork', splash: n('st_splash', 2), snow_slide: 'st_snow_slide', snow_crack: 'st_snow_crack', snow_down: 'st_snow_down', snow_plop: 'st_snow_plop',
    bag: n('st_bag', 3), coin: n('st_coin', 2), ratchet: 'st_ratchet', alarm: 'st_alarm', bell: 'st_bell', bikebell: 'st_bikebell', spring: n('st_spring', 2), wood: n('st_wood', 2), creak: 'st_creak', chain: 'st_chain', ice: 'st_ice', twigs: 'st_twigs', china: 'st_china', iron: 'st_iron', paper: 'st_paper' },
  loop: { cart: ['st_cart_loop', 2.76], water: ['st_water_loop', 3.66] },
};
// item (or the beginning of its id): action: [at, sound, volume, speed, -1 = on the way back]
export const SAYS = {
  dumpster: { open: [[0, 'lid_up'], [.5, 'lid', .9], [.62, 'lid', .6, 1.1], [.95, 'lid_up', .7, 1, -1], [.3, 'lid', 1, .95, -1], [.12, 'lid', .8, 1.05, -1]], rummage: [[.02, 'bag'], [.3, 'bag', .8], [.42, 'tin', .5], [.6, 'bag'], [.95, 'tin', .4]] },
  bin: { open: [[.02, 'chain', .8], [.33, 'sheet', .5], [.8, 'sheet', 1], [.9, 'tin', .6], [.25, 'sheet', .9, 1.05, -1]] },
  booth: { open: [[.05, 'squeal', .7, .8], [.9, 'sheet', .5], [.9, 'squeal', .6, .75, -1], [.1, 'sheet', .7, 1, -1]], ring: [[0, 'bikebell', .8, .9]], phone: [[.1, 'chain', .5], [.9, 'tin', .3]] },
  hydrant: { hat: [[.85, 'snow_plop', .4, 1.3]], cap: [[.02, 'squeal', .8], [.25, 'squeal', .7, .9], [.55, 'cork']], freeze: [[.02, 'splash'], [.62, 'snow_crack', .8, 1.3]] },
  mailbox: { cough: [[.1, 'tin', .5, .8], [.4, 'paper'], [.5, 'sheet', .4, 1.2]], door: [[.05, 'squeal', .5], [.9, 'tin', .7], [.1, 'sheet', .8, 1.1, -1]] },
  newsbox: { open: [[0, 'coin'], [.2, 'spring', .7], [.45, 'sheet', .6, 1.1], [.6, 'paper'], [.1, 'sheet', .9, 1.05, -1]], turn: [[.2, 'paper']] },
  meter: { hit: [[0, 'post', .6, 1.2], [.1, 'ratchet', .6], [.4, 'coin'], [.6, 'coin', .7]] },
  lamp: { kick: [[0, 'post']] }, sign: { hit: [[0, 'sheet', .8, 1.25], [.6, 'sheet', .3, 1.3]] }, bench: { sit: [[0, 'wood', .9], [.6, 'creak', .7]] },
  drum: { turn: [[0, 'wood', .8, .7], [.5, 'creak', .6, .8]] }, manhole: { open: [[0, 'iron', .7], [.35, 'iron'], [.7, 'iron', .8, .9, -1]] },
  horse: { ride: [[0, 'coin'], [.8, 'spring', .5]] }, bike: { pull: [[0, 'chain'], [.12, 'ice', .8], [.55, 'bikebell', .8]] },
  trees: { pop: [[0, 'spring', .6, 1.3], [.08, 'twigs']] }, ticket: { pay: [[.05, 'coin'], [.2, 'ratchet', .5], [.5, 'coin', .8], [.62, 'paper'], [.8, 'paper', .7]] },
  suitcase: { open: [[0, 'tin', .7, 1.3], [.08, 'tin', .7, 1.2], [.3, 'creak', .6], [.15, 'wood', .7, 1, -1]] }, organ: { pay: [[.7, 'coin']] }, kettle: { give: [[.72, 'coin'], [.74, 'bell']], take: [[0, 'sheet', .5, 1.2], [.3, 'bell', .8]] }, yellow_light: { hit: [[0, 'sheet', .7, .9], [.7, 'creak', .4]] },
  snow_roof: { slide: [[0, 'snow_crack'], [.1, 'creak', .7, .8], [.12, 'snow_slide'], [.68, 'snow_down'], [.85, 'snow_plop', .5]], plop: [[0, 'creak', .4], [.52, 'snow_plop']] },
  clothes_box: { feed: [[.05, 'squeal', .5], [.22, 'sheet', .8], [.35, 'bag', .5, .8], [.5, 'bag', .5, .8], [.7, 'squeal', .5, 1.1], [.74, 'sheet', .5, 1.2], [.92, 'snow_plop', .4]], burp: [[.1, 'sheet', .7, .8], [.5, 'squeal', .4, .7]] },
  grate: { gift: [[.02, 'iron', .4, 1.4], [.07, 'iron', .4, 1.5], [.12, 'iron', .4, 1.4], [.95, 'iron', .3, 1.5]] }, telescope: { look: [[.5, 'coin'], [.8, 'tin', .5, 1.3]], turn: [[0, 'squeal', .6, .8], [.6, 'ratchet', .4]] },
  tree_stack: { poke: [[0, 'twigs', .7], [.74, 'twigs', .6, .8]] }, meter_windup: { wind: [[0, 'ratchet'], [.08, 'ratchet', 1, 1.05], [.16, 'ratchet', 1, 1.1], [.3, 'alarm']], wobble: [[0, 'post', .6, 1.2]] },
  cat_flap: { knock: [[.02, 'wood', .7, 1.2], [.06, 'wood', .7, 1.2], [.4, 'squeal', .4, 1.2], [.6, 'china']], shake: [[0, 'wood', .8]] },
};
// struck: sound = what it sounds like, rock = how far the whole thing tips (radians for a hard hit, 0 = stands fast), go = what it does once it has had enough: [force needed, action, 'flip' = open and shut, 'on' = stays, else once], one after the other, round and round
export const HIT = {
  dumpster: { sound: ['sheet', .8], rock: .012, go: [[5, 'open', 'flip'], [5, 'rummage'], [4, 'open', 'flip']] }, bin: { sound: ['sheet', 1.2], rock: .16, go: [[3, 'open', 'flip']] },
  booth: { sound: ['tin', .9], rock: .015, go: [[3, 'ring'], [3, 'open', 'flip']] }, hydrant: { sound: ['post', 1.1], rock: 0, go: [[.5, 'hat', 'on'], [4, 'cap', 'on'], [2, 'freeze', 'on'], [2, 'freeze', 'off']] },
  mailbox: { sound: ['sheet', 1], rock: .04, go: [[2, 'cough'], [4, 'door', 'flip']] }, newsbox: { sound: ['sheet', 1.1], rock: .04, go: [[1, 'turn'], [4, 'open', 'flip']] }, meter: { sound: ['tin', .9], rock: .05, go: [[3, 'hit']] },
  lamp: { sound: ['post', .9], rock: 0, go: [[1, 'kick']] }, pole: { sound: ['wood', .8], rock: 0 }, sign: { sound: ['tin', 1.1], rock: 0, go: [[.5, 'hit']] }, bench: { sound: ['wood', 1], rock: .02, go: [[1, 'sit']] }, shelter: { sound: ['tin', .8], rock: .008, go: [[1, 'bench.sit']] },
  drum: { sound: ['wood', .8], rock: .02, go: [[1, 'turn']] }, manhole: { sound: ['iron', 1.3], rock: 0, go: [[6, 'open', 'flip']] }, pump: { sound: ['sheet', .9], rock: .03, go: [[5, 'pour', 'flip']] }, horse: { sound: ['wood', 1.2], rock: .02, go: [[3, 'ride']] },
  bike: { sound: ['tin', 1.3], rock: .05, go: [[2, 'pull']] }, trees: { sound: ['twigs', 1.2, .5], rock: .05, go: [[3, 'pop', 'on']] }, ticket: { sound: ['sheet', 1], rock: .04, go: [[3, 'pay']] }, suitcase: { sound: ['wood', 1.2], rock: .1, go: [[2, 'open', 'flip']] },
  organ: { sound: ['wood', .9], rock: .03, go: [[2, 'pay']] }, kettle: { sound: ['tin', .8], rock: .05, go: [[1, 'give'], [3, 'take', 'flip']] }, yellow_light: { sound: ['sheet', 1.2, .5], rock: 0, go: [[1, 'hit']] },
  snow_roof: { sound: ['wood', .8], rock: 0, go: [[2, 'slide', 'on'], [2, 'plop']] }, cart: { sound: ['cart_hit', 1, .7], rock: 0, push: .55 }, clothes_box: { sound: ['sheet', .9], rock: .03, go: [[1, 'burp'], [4, 'feed']] },
  grate: { sound: ['iron', 1.4, .5], rock: 0, shy: 'shy' }, telescope: { sound: ['tin', 1], rock: .03, go: [[1, 'turn']] }, tree_stack: { sound: ['twigs', 1.1, .5], rock: .02, go: [[2, 'poke']] }, meter_windup: { sound: ['tin', .9], rock: 0, go: [[1, 'wobble'], [3, 'wind']] }, cat_flap: { sound: ['wood', 1], rock: 0, go: [[1, 'shake'], [3, 'knock']] },
};
const find = (t, id) => { for (let k = id; k; k = k.includes('_') ? k.slice(0, k.lastIndexOf('_')) : '') if (t[k]) return t[k]; };
function answer(A, h) {
  let n = 0, i = 0, a = 0, v = 0, ux = 0, uz = 1, shy = 0, wait = 0; const R = A.root.rotation, step = A.step; R.order = 'XZY';
  A.strike = (force, from, hit) => {
    n += force; const d = hit?.d; if (d) { const l = Math.hypot(d.x, d.z) || 1; ux = d.x / l; uz = d.z / l; } A.say(h.sound[0], (h.sound[2] ?? 1) * Math.min(1, .35 + force * .3), h.sound[1]); if (h.rock) v += h.rock * Math.min(2, force) * (force > 1 ? 27 : 11);
    if (h.push) A.got.push?.(ux * force * h.push, uz * force * h.push); if (h.shy && A.state[h.shy]) { A.act(h.shy, 1); shy = 2.5; }
    const L = (h.go || []).filter(g => A.state[g[1]]); if (!L.length || wait > 0) return;
    for (let k = 0; k < L.length; k++) { const g = L[i % L.length], s = A.state[g[1]]; if (g[2] === 'on' && s.to || g[2] === 'off' && !s.to) { i++; continue; } if (n < g[0]) return; if (s.k !== s.to || s.once) return; n = 0; i++; wait = .12; if (g[2] === 'flip') A.act(g[1], !s.to); else if (g[2] === 'on') A.act(g[1], 1); else if (g[2] === 'off') { A.say('ice'); A.act(g[1], 0); } else A.hit(g[1]); return; }
  };
  A.step = (dt, t) => { wait -= dt; if (shy > 0 && (shy -= dt) <= 0) A.act(h.shy, 0); if (a || v) { const m = Math.min(dt, .05); v += (-190 * a - 7 * v) * m; a += v * m; if (Math.abs(a) < 1e-4 && Math.abs(v) < 1e-3) a = v = 0; const lim = h.rock * 2, q = Math.max(-lim, Math.min(lim, a)); R.x = q * uz; R.z = -q * ux; } step(dt, t); };
}
// puts both on every item of the set
export const voiced = it => { const says = find(SAYS, it.id), h = find(HIT, it.id); if (it.opt?.far || !h) return says ? { ...it, says } : it; return { ...it, says, build(P, o) { const got = it.build(P, o) || {}, r = got.ready; return { ...got, ready(A) { r?.(A); answer(A, h); } }; } }; };
