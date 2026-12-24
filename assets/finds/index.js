// Small things to pick up, wear, shake and read. Texts: texts.js, printed into plates.webp by pages.mjs. How to write one: docs/areas/assets.md
import { newspaper, letter, matchbook, cassette } from './paper.js'; import { globe, mouse, keys, photo } from './toys.js';
export default {
  title: 'Finds', plates: 'plates.webp',
  items: [
    { id: 'newspaper', name: 'Crumpled newspaper', tags: ['read'], size: [.36, .1, .28], read: [.46, .644], build: newspaper },
    { id: 'letter', name: 'Wet letter to Santa', tags: ['read'], size: [.3, .03, .2], read: [.24, .33], build: letter },
    { id: 'matchbook', name: 'Matchbook', tags: ['read', 'opens'], size: [.12, .03, .12], read: [.092, .092], build: matchbook },
    { id: 'cassette', name: 'Cassette', tags: ['read', 'music'], size: [.17, .03, .15], read: [.17, .108], build: cassette },
    { id: 'globe', name: 'Snow globe', tags: ['read', 'shake'], size: [.21, .27, .21], read: [.12, .052], build: P => globe(P) },
    { id: 'globe_green', name: 'Snow globe, green foot', tags: ['read', 'shake'], size: [.21, .27, .21], read: [.12, .052], build: P => globe(P, { green: 1 }) },
    { id: 'mouse', name: 'Wind-up mouse', tags: ['toy', 'read'], size: [.12, .14, .28], read: [.06, .07], build: mouse },
    { id: 'keys', name: 'Bunch of keys', tags: ['key', 'read'], size: [.14, .03, .2], read: [.05, .075], build: keys },
    { id: 'photo', name: 'Photo with a scratched face', tags: ['read'], size: [.3, .24, .12], read: [.3, .24], build: photo },
  ],
};
