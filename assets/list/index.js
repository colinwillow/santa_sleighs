// The set of THE LIST for the kit (assets/kit.js): make(SET, 'house', { ...a row of LIST }) and so on
import { house } from './house.js';
import { cap, ember } from './owner.js';
import { kid, kidfar, quilt, sock, cozy } from './kids.js';
import { grown } from './home.js';
import { clipboard } from './board.js';
import { sleigh, phones, rocket, parcel, canopy } from './sleigh.js';
export const SET = { name: 'list', base: new URL('./', import.meta.url).href, items: [{ id: 'house', name: 'House of the list', size: [10, 10, 10], build: house }, { id: 'sleigh', name: 'The sleigh of the list', size: [3, 2.6, 4.6], build: sleigh }, { id: 'phones', name: 'Headphones', size: [.6, .5, .3], build: phones }, { id: 'clipboard', name: 'Nick\'s clipboard', size: [.7, 1, .1], build: clipboard }, { id: 'kid', name: 'Kid (stand-in)', size: [.6, 1.1, .6], self: 1.9, build: kid }, { id: 'kidfar', name: 'Kid, far away', size: [.6, 1.1, .6], self: 1.9, build: kidfar }, { id: 'grown', name: 'Grown-up of the diner (stand-in)', size: [.8, 1.9, .6], self: 1.6, build: grown }, { id: 'quilt', name: 'Quilt parachute', size: [5, 4, 5], self: 1.3, build: quilt }, { id: 'sock', name: 'Stocking parachute', size: [4, 5, 2], self: 1.3, build: sock }, { id: 'cozy', name: 'Quilt and cocoa', size: [1.5, 1, 1], self: 1.5, build: cozy }, { id: 'cap', name: 'Nightcap', size: [.4, .4, .4], build: cap }, { id: 'ember', name: 'What is left of a fire on a seat', size: [.3, .3, .1], build: ember }] };
export { rocket, parcel, canopy };
