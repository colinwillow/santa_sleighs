// Small things to pick up, wear, shake and read. Texts: texts.js, printed into plates.webp by pages.mjs. How to write one: docs/areas/assets.md
import { newspaper, letter, matchbook, cassette } from './paper.js';
export default {
  title: 'Finds', plates: 'plates.webp',
  items: [
    { id: 'newspaper', name: 'Crumpled newspaper', tags: ['read'], size: [.36, .1, .28], read: [.46, .644], build: newspaper },
    { id: 'letter', name: 'Wet letter to Santa', tags: ['read'], size: [.3, .03, .2], read: [.24, .33], build: letter },
    { id: 'matchbook', name: 'Matchbook', tags: ['read', 'opens'], size: [.12, .03, .12], read: [.092, .092], build: matchbook },
    { id: 'cassette', name: 'Cassette', tags: ['read', 'music'], size: [.17, .03, .15], read: [.17, .108], build: cassette },
  ],
};
