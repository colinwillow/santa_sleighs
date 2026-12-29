// The diner: the building, what stands in it, and the whole room. Surfaces: plates.py -> plates.webp
import { shell } from './shell.js';
import { stand, PL } from './geo.js';
import { room } from './room.js';
import * as I from './things.js';
import * as M from './more.js';
import { far } from './far.js';
import { roadsign } from './roadsign.js';
import * as O from './lot.js';
import * as G from './pumps.js';
import * as Y from './ground.js';
import { wash } from './wash.js';
import { drivein } from './drivein.js';
// the first step makes the neon, before the kit pours everything together
const rest = G => ({ ...G, ready(A) { G.step(0, 0, A.parts, A.state, A.lights); G.ready?.(A); } });
// one thing alone; lift = how high it hangs over the floor in the inventory (0 = it stands)
const one = (f, opt = {}, lift = 0) => (P, o) => { const K = stand(P, { at: [0, lift, 0] }); if (lift) K.B.push(0, lift, 0); f(K, { ...opt, ...o }); if (lift) K.B.pop(); return K.done(); };
const SONG = [[0, 'pl_relay'], [.9, '~dn_juke', .9]];
const it = (id, name, tags, size, build) => ({ id, name, tags, size, build });
export default {
  title: 'Diner', plates: 'plates.webp',
  // recorded files only (audio/CREDITS.txt); cut by tools/sfx_diner.py
  sounds: { one: { dn_squeak: 'dn_squeak', dn_sofa: 'dn_sofa', dn_bite: ['ck_crunch_1', 'ck_crunch_2', 'ck_crunch_3', 'ck_crunch_4'], dn_zap: 'dn_zap', dn_box_1: 'dn_box_1', dn_box_2: 'dn_box_2', dn_box_3: 'dn_box_3', dn_flop: ['ms_sock_1', 'ms_sock_2'], dm_clack: ['ms_clack_1', 'ms_clack_2'], dm_peg: 'ms_snap', dm_jam: 'ms_jaw', dm_ratchet: 'st_ratchet', dm_shutter: 'ca_shutter', dm_hiss: 'ca_hiss', dm_snap: 'ms_trap', dm_squeeze: 'dn_squeak', dm_squirt: 'ms_raspberry', dm_splat: 'st_snow_plop', dm_toot: 'cc_toot_1', dm_clock: 'fi_clockwork', dm_rumble: 'ms_rattle', dm_lid: 'st_lid_up', dm_chain: 'st_chain', dm_iron: 'st_iron', dm_rail: 'ca_rail', dm_creak: 'st_creak', dn_honk: ['dn_honk_1', 'dn_honk_2'] }, loop: { dn_juke: ['dn_juke_loop', 29] } },
  items: [
    { id: 'diner', name: 'Diner, outside', tags: ['building', 'opens', 'light'], size: [13, 6.5, 9], * build(P, o) { return o.far ? far(P, o) : rest(yield* shell(P, o)); } },
    { id: 'diner_shut', name: 'Diner, shut for good', tags: ['building'], size: [13, 6.5, 9], * build(P, o) { return o.far ? far(P, { dark: 1, ...o }) : rest(yield* shell(P, { dark: 1, snow: 1.4, ...o })); } },
    { id: 'diner_far', name: 'Diner, far away', tags: ['building', 'far', 'light'], size: [13, 6.5, 9], build: (P, o) => far(P, o) },
    { id: 'diner_room', name: 'Diner, the room', tags: ['room', 'opens', 'light'], size: [13, 3, 6.2], * build(P, o) { return rest(yield* room(P, { out: 0, ...o })); }, says: { juke_play: SONG } },
    { id: 'diner_whole', name: 'Diner, outside and inside', tags: ['building', 'room', 'opens', 'light'], size: [13, 6.5, 9], * build(P, o) { return rest(yield* room(P, o)); }, says: { juke_play: SONG } },
    it('stool', 'Stool', ['seat', 'spins'], [.52, .8, .52], one(I.stool)), it('stool_taped', 'Stool, taped', ['seat', 'spins'], [.52, .8, .52], one(I.stool, { seed: 1, tape: 1 })),
    it('booth', 'Booth', ['seat'], [2, 1.15, 1.2], one(I.booth)), it('booth_half', 'Booth, one bench', ['seat'], [1.4, 1.15, 1.2], one(I.booth, { seed: 1, right: 0 })),
    it('counter', 'Counter', ['room'], [3, 1.02, .7], one(I.counter)), it('piecase', 'Pie case', ['opens', 'food', 'light'], [1.12, .64, .56], one(I.piecase)),
    it('pie_cherry', 'Pie, one slice gone', ['food'], [.33, .07, .33], one(K => I.pie(K.B, { cut: 1, fork: 1 }))), it('pie_cream', 'Cream pie', ['food', 'throw'], [.33, .1, .33], one(K => I.pie(K.B, { cream: 1 }))),
    it('coffee', 'Coffee machine', ['opens', 'light'], [1, .75, .5], one(I.coffee)), { ...it('jukebox', 'Jukebox', ['light', 'plays'], [1, 1.65, .6], one(I.juke)), says: { play: SONG } },
    it('fan', 'Ceiling fan', ['hangs', 'light', 'spins'], [1.6, .6, 1.6], one(I.fan, {}, 1.5)), it('tube', 'Tube light', ['hangs', 'light'], [1.5, .15, .3], one(I.tube, {}, 1.2)), it('tube_broken', 'Tube light, half down', ['hangs', 'light'], [1.5, .5, .3], one(I.tube, { broken: 1 }, 1.2)),
    it('tinsel', 'Tinsel', ['hangs', 'christmas'], [3, .4, .1], one(K => I.tinsel(K.B, [[-1.5, 1, 0], [-.5, 1.04, 0], [.5, .98, 0], [1.5, 1.02, 0]], { n: 60, r: .06 }))), it('sauces', 'Napkins and sauces', ['small'], [.35, .22, .2], one(I.sauces)),
    it('doorbell', 'Bell over the door', ['hangs', 'rings'], [.17, .35, .3], one(I.doorbell, {}, 1)), it('order_pad', 'Order pad, noughts and crosses', ['small', 'read'], [.15, .03, .17], one(K => I.pad(K.B))),
    it('menu', 'Menu board', ['wall', 'read', 'light'], [1.9, 1.35, .15], one(I.menu)), it('till', 'Till', ['opens', 'search'], [.5, .56, .45], one(I.till)), it('ashtray', 'Ash tray', ['small'], [.18, .04, .18], one((K, o) => { I.ashtray(K, o); I.smoke(K, [.035, .04, .02]); })), it('tv', 'Wall television', ['wall', 'light'], [.9, .9, .5], one(I.tv, {}, 1)),
    it('hatch', 'Kitchen hatch', ['wall', 'light', 'rings'], [1.2, .9, .35], one(M.hatch, {}, 1)), it('wc', 'Toilet door', ['wall', 'opens', 'read'], [1, 2.2, .1], one(M.wc)), it('coats', 'Coat rack, forgotten elf coat', ['stands'], [.7, 1.8, .7], one(M.coats)), it('gumball', 'Gumball machine', ['plays'], [.36, 1.25, .36], one(M.gum)),
    it('plate_pancakes', 'Pancakes, flat', ['food', 'throw'], [.28, .1, .28], one(K => M.pancakes(K.B, 1))), it('plate_eggs', 'Eggs, nervous', ['food', 'throw'], [.28, .05, .28], one(K => M.eggs(K.B, 1))), it('plate_meatloaf', 'Meatloaf, loose', ['food', 'throw'], [.28, .1, .28], one(K => M.meatloaf(K.B, 1))), it('plate_toast', 'Toast, one side', ['food', 'throw'], [.24, .05, .24], one(K => M.toast(K.B, 1))),
    it('setting', 'A place for Walter', ['table', 'read'], [.5, .13, .4], one(M.setting)), it('pendant', 'Hanging lamp', ['light', 'hangs'], [.4, .7, .4], one(I.pendant)),
    it('candle', 'Table light', ['small', 'light'], [.12, .17, .12], one(K => I.candle(K.B))), it('mug', 'Mug', ['small', 'throw'], [.12, .1, .09], one(K => I.mug(K.B, undefined, 1))), it('poster_pie', 'Poster: pie', ['wall', 'read'], [.42, .63, .01], one(K => I.poster(K.B, 'postA'))), it('poster_lost', 'Poster: lost', ['wall', 'read'], [.42, .63, .01], one(K => I.poster(K.B, 'postB'))),
    // the lot outside
    { id: 'roadsign', name: 'Tall sign: Tired Goose', tags: ['sign', 'light', 'falls'], size: [4.2, 6.9, .9], build: (P, o) => rest(roadsign(P, o)) }, { id: 'roadsign_dead', name: 'Tall sign, dark', tags: ['sign', 'falls'], size: [4.2, 6.9, .9], build: (P, o) => rest(roadsign(P, { dark: 1, ...o })) }, { id: 'roadsign_far', name: 'Tall sign, far away', tags: ['sign', 'far', 'light'], size: [4.2, 6.9, .9], build: (P, o) => roadsign(P, { far: 1, ...o }) },
    { id: 'canopy', name: 'Drive-in roof, four bays', tags: ['building', 'light', 'roof', 'speaks'], size: [13, 4, 6.4], build: (P, o) => rest(O.canopy(P, o)) }, { id: 'canopy_far', name: 'Drive-in roof, far away', tags: ['building', 'far', 'light'], size: [13, 4, 6.4], build: (P, o) => O.canopy(P, { far: 1, ...o }) },
    { id: 'drivein', name: 'Drive-in side: three bays, order box, somebody still waiting', tags: ['building', 'light', 'roof', 'speaks', 'use', 'food'], size: [10.9, 3.5, 7.2], build: drivein }, { id: 'drivein_plain', name: 'Drive-in side without the machine (lighter)', tags: ['building', 'light', 'roof', 'speaks', 'use', 'food'], size: [10.9, 3.5, 7.2], opt: { plain: 1 }, build: drivein }, { id: 'drivein_shut', name: 'Drive-in side, shut', tags: ['building', 'roof'], size: [10.9, 3.5, 7.2], opt: { dead: 1 }, build: drivein }, { id: 'drivein_far', name: 'Drive-in side, far away', tags: ['building', 'far', 'light'], size: [10.9, 3.5, 7.2], opt: { far: 1 }, build: drivein },
    { id: 'tray_car', name: 'Served in the car: burger, fries, milk', tags: ['food', 'eats', 'small'], size: [.4, 1.25, .6], build: O.solo(O.carTray) }, { id: 'speaker', name: 'Order speaker and tray', tags: ['light', 'speaks', 'food'], size: [.5, 1.9, .9], build: O.solo(O.speakerAlone) }, it('tray', 'Window tray, served', ['food', 'throw'], [.6, .3, .35], one(O.tray, {}, .5)), it('tray_empty', 'Window tray, snow', ['throw'], [.6, .3, .35], one(O.tray, { empty: 1 }, .5)),
    { id: 'pumps', name: 'Two old pumps, gas and milk', tags: ['light', 'use', 'milk'], size: [3.1, 2.3, 1.2], build: O.solo(G.pumps) }, { id: 'pump_gas', name: 'Old pump, gas', tags: ['light', 'use'], size: [.9, 2.2, .6], build: O.solo(G.pumpAlone({ word: 'GAS' })) }, { id: 'pump_milk', name: 'Old pump, milk', tags: ['light', 'use', 'milk'], size: [.9, 2.2, .6], build: O.solo(G.pumpAlone({ word: 'MILK', c: 0x3f6e66, v: 24 })) },
    { id: 'icebox', name: 'Ice box, somebody in it', tags: ['opens', 'search'], size: [1.9, 2, .9], build: O.solo(G.icebox) }, { id: 'tires', name: 'Stack of tires', tags: ['kick', 'hide'], size: [1.1, 1, .8], build: O.solo(G.tires) }, { id: 'cigarettes', name: 'Cigarette machine', tags: ['coins', 'light'], size: [.95, 1.65, .5], build: O.solo(G.cigs) }, { id: 'bench_news', name: 'Bench, snowed-in newspaper', tags: ['seat', 'read'], size: [1.9, .95, .7], build: G.bench }, { id: 'phone', name: 'Phone booth that knows you', tags: ['light', 'opens', 'rings'], size: [1, 2.4, 1], build: G.phone },
    { id: 'lot_far', name: 'Diner and its lot, far away', tags: ['building', 'far', 'light'], size: [26, 7, 22], build: O.lotFar },
    { id: 'ground', name: 'Ground of the lot', tags: ['ground'], size: [30, 6, 30], build: Y.ground }, { id: 'ground_town', name: 'Ground of the lot, open to its neighbours', tags: ['ground'], size: [27, 2, 27], opt: { town: 1 }, build: Y.ground }, { id: 'arrow', name: 'Neon arrow, fallen off', tags: ['light', 'sparks'], size: [2, .5, 1.2], build: O.solo(Y.arrowDown) }, { id: 'skates', name: 'Roller skates of the carhop', tags: ['small', 'rolls'], size: [.9, .4, .5], build: O.solo(Y.skates) }, { id: 'trash', name: 'Trash corner, lived in', tags: ['search', 'eyes'], size: [3.8, 1.6, 2], build: Y.trash },
    { id: 'wash', name: 'Car wash, frozen', tags: ['building', 'walk through', 'light'], size: [4.2, 4, 6.6], build: wash },
  ],
};
