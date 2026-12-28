// The set of THE LIST for the kit (assets/kit.js): make(SET, 'house', { ...a row of LIST }) and so on
import { house } from './house.js';
import { cap, ember } from './owner.js';
import { clipboard } from './board.js';
import { sleigh, phones, rocket, parcel, canopy } from './sleigh.js';
export const SET = { name: 'list', base: new URL('./', import.meta.url).href, items: [{ id: 'house', name: 'House of the list', size: [10, 10, 10], build: house }, { id: 'sleigh', name: 'The sleigh of the list', size: [3, 2.6, 4.6], build: sleigh }, { id: 'phones', name: 'Headphones', size: [.6, .5, .3], build: phones }, { id: 'clipboard', name: 'Nick\'s clipboard', size: [.7, 1, .1], build: clipboard }, { id: 'cap', name: 'Nightcap', size: [.4, .4, .4], build: cap }, { id: 'ember', name: 'What is left of a fire on a seat', size: [.3, .3, .1], build: ember }] };
export { rocket, parcel, canopy };
