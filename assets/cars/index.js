// Cars and Santa's sleigh.
import sleigh from './sleigh.js';
import sleigh2 from './sleigh2.js';
import swan from './sleigh_swan.js';
import cars from './models.js';
import { tunnel } from './homeward.js';
export default { title: 'Cars', plates: 'plates.webp', items: [sleigh, sleigh2, swan, tunnel, ...cars] };
