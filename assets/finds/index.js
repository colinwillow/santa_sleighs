// Small things to pick up, wear, shake and read. Texts: texts.js, printed into plates.webp by pages.mjs. How to write one: docs/areas/assets.md
import { bathtub, greensofa, bathduck } from './blown.js';
import { newspaper, letter, matchbook, cassette } from './paper.js'; import { globe, mouse, keys, photo } from './toys.js'; import { sweater, scarf, mitten, hat } from './wear.js'; import { antlers, crown, tin, bottles, cookie } from './kitchen.js';
import { list, calendar, drawing, walkie } from './more.js'; import { keysLight, mouseLight, globeLight } from './light.js'; import { cat } from './cat.js'; import { worn } from '../weapons/worn.js';
const old = { low: .12, big: .3, chips: 14, dark: .88, dirt: .25, mats: /./, soot: 0 };
import { lit } from '../weapons/lit.js';
export default {
  title: 'Finds', plates: 'plates.webp',
  items: [
    { id: 'cat', name: 'Alley cat', tags: ['animal'], size: [.2, .5, .62], build: cat },
    { id: 'newspaper', name: 'Crumpled newspaper', tags: ['read'], size: [.46, .08, .38], read: [.46, .644], build: newspaper },
    { id: 'letter', name: 'Wet letter to Santa', tags: ['read'], size: [.3, .03, .2], read: [.24, .33], build: letter },
    { id: 'matchbook', name: 'Matchbook', tags: ['read', 'opens'], size: [.12, .03, .12], read: [.092, .092], build: matchbook },
    { id: 'cassette', name: 'Cassette', tags: ['read', 'music'], size: [.17, .03, .15], read: [.17, .108], build: cassette },
    { id: 'globe', name: 'Snow globe', tags: ['read', 'shake'], size: [.21, .27, .21], read: [.12, .052], build: worn(P => globe(P), old) },
    { id: 'globe_green', name: 'Snow globe, green foot', tags: ['read', 'shake'], size: [.21, .27, .21], read: [.12, .052], build: worn(P => globe(P, { green: 1 }), old) },
    { id: 'mouse', name: 'Wind-up mouse', tags: ['toy', 'read'], size: [.12, .14, .28], read: [.06, .07], build: worn(mouse, old) },
    { id: 'keys', name: 'Bunch of keys', tags: ['key', 'read'], size: [.14, .03, .2], read: [.05, .075], build: keys },
    { id: 'photo', name: 'Photo with a scratched face', tags: ['read'], size: [.3, .24, .12], read: [.3, .24], build: photo },
    { id: 'sweater', name: 'Ugly sweater', tags: ['wear', 'read'], size: [.78, .62, .3], read: [.14, .042], build: sweater },
    { id: 'scarf', name: 'Scarf', tags: ['wear'], size: [.36, .3, .46], build: P => scarf(P) },
    { id: 'scarf_green', name: 'Scarf, green', tags: ['wear'], size: [.36, .3, .46], build: P => scarf(P, { green: 1 }) },
    { id: 'mitten', name: 'One mitten', tags: ['wear'], size: [.2, .1, .3], build: mitten },
    { id: 'hat', name: 'Ear-flap hat', tags: ['wear'], size: [.42, .4, .36], build: hat },
    { id: 'antlers', name: 'Felt antlers', tags: ['wear'], size: [.26, .3, .08], build: antlers },
    { id: 'crown', name: 'Paper crown', tags: ['wear', 'paper'], size: [.24, .17, .24], build: crown },
    { id: 'tin', name: 'Tin of cookies', tags: ['read', 'food'], size: [.32, .3, .42], read: [.17, .17], build: tin },
    { id: 'bottles', name: 'Milk bottles', tags: ['read', 'food'], size: [.3, .34, .16], read: [.124, .124], build: bottles },
    { id: 'cookie', name: 'Gingerbread man', tags: ['food'], size: [.36, .37, .07], build: worn(cookie, { ...old, chips: 0, dark: 1, dirt: .12 }) },
    { id: 'list', name: 'Naughty list', tags: ['read'], size: [.51, .07, .24], read: [.38, .5], build: list },
    { id: 'calendar', name: 'Advent calendar, one door open', tags: ['read', 'opens'], size: [.44, .06, .32], read: [.44, .234], build: calendar },
    { id: 'drawing', name: 'Drawing of the street', tags: ['read'], size: [.38, .04, .2], read: [.38, .19], build: drawing },
    { id: 'walkie', name: 'Walkie-talkie', tags: ['read', 'music'], size: [.2, .08, .46], read: [.12, .24], build: worn(walkie, { ...old, chips: 8, big: .25 }) },
    { id: 'bathtub', name: 'Bathtub on lion\'s feet', tags: ['flies'], size: [2, 1.6, .9], build: bathtub },
    // the one out of that bathtub: yellow in the dark too
    { id: 'bathduck', name: 'The duck from the bathtub', tags: ['flies', 'toy'], size: [.22, .24, .27], build: bathduck },
    { id: 'greensofa', name: 'Green sofa with buttons', tags: ['flies', 'seat'], size: [2.4, 1.05, 1], build: greensofa },
    // for lying on the ground, far away or many at once. of = what to load when he picks it up
    { id: 'keys_light', of: 'keys', name: 'Bunch of keys, light', tags: ['light'], size: [.14, .03, .2], build: keysLight },
    { id: 'mouse_light', of: 'mouse', name: 'Wind-up mouse, light', tags: ['light'], size: [.12, .14, .28], build: mouseLight },
    { id: 'globe_light', of: 'globe', name: 'Snow globe, light', tags: ['light'], size: [.21, .27, .21], build: globeLight },
    { id: 'globe_green_light', of: 'globe_green', name: 'Snow globe, green foot, light', tags: ['light'], size: [.21, .27, .21], build: P => globeLight(P, { green: 1 }) },
  ].map(o => ({ ...o, build: lit(o.build) })),
};
