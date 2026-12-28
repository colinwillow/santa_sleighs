// THE LISTS OF THE DEBUG MENU (pause button, the row at the bottom; docs/areas/god.md). A new place = one line here, a new vehicle = one line here.
//   id    its name in the address (?go=id) and the name of its picture: images/start/<pic>.webp, or go_<id>.webp made by  node tools/go_pics.mjs <id>
//   name  what stands under the picture
//   at    [x, z, which way he looks: 0 = towards his garage, PI = away from it, PI / 2 = towards Main Street]: a spot in the whole town (street.html?town=3), reached without loading the page anew
//   url   a place with a page of its own
// The back country (CLUB) goes in here as soon as it can be entered:  { id: 'country', name: 'Back country', pic: 'country', url: 'country=1' },   and in EXITS below its barrier gets  to: 'country'
const PI = Math.PI;
export const PLACES = [
  // --- in the town
  { id: 'home', name: 'His drive', at: [-.65, .6, PI] },
  { id: 'garage', name: 'His garage', at: [-.65, 6.4, PI] },
  { id: 'walter', name: 'Walter', at: [12.1, -5.6, 0] },
  { id: 'karen', name: 'Karen', at: [7.5, -8.5, PI + .35] },
  { id: 'rosie', name: 'Rosie', at: [-52, -9, -PI / 2] },
  { id: 'main', name: 'Main Street', at: [51.5, -17, PI] },
  { id: 'gunshop', name: 'Gun shop', at: [47.8, -32.2, -PI / 2] },
  { id: 'gunroom', name: 'Guns, inside', at: [44.4, -32.2, -PI / 2, .02] },
  { id: 'toys', name: 'Toy shop', at: [48.4, -39.4, -PI / 2] },
  { id: 'toyroom', name: 'Toys, inside', at: [43.5, -40.8, -PI / 2, .75] },
  { id: 'dine', name: 'Diner', at: [55.4, -36, PI / 2] },
  { id: 'dineroom', name: 'Diner, inside', at: [59.7, -38, 0, .85] },
  { id: 'clubdoor', name: 'Club', at: [51.5, -62.5, PI] },
  { id: 'clubroom', name: 'Club, inside', at: [51.5, -71, PI, .02] },
  { id: 'parking', name: 'Parking lot', at: [80, -44, PI / 2] },
  { id: 'trees', name: 'Tree lot', at: [25.5, -57.5, PI] },
  { id: 'second', name: 'Second prize', pic: 'gingerbread', at: [23, -42.4, PI / 2] },
  { id: 'scrap', name: 'Scrapyard', pic: 'scrap', at: [-88, -9, -PI / 2] },
  { id: 'top', name: 'Top of the slope', pic: 'slopetop', at: [-78.5, -80, PI] },
  { id: 'park', name: 'Park', at: [-.5, -20, PI] },
  { id: 'feud', name: 'The feud', at: [-26.5, -61, PI] },
  { id: 'play', name: 'Play street', at: [-52.5, -61, PI] },
  { id: 'hill', name: 'The hill', at: [-78.5, -50, 0] },
  { id: 'works', name: 'North Pole works', at: [-78.5, -56, PI] },
  // --- with a page of their own
  { id: 'begin', name: 'The start, in the town', pic: 'begin', url: 'town=3&begin=1' },
  { id: 'opening', name: 'The opening', pic: 'opening', url: 'opening=1' },
  { id: 'morning', name: 'He wakes up', pic: 'garage', url: 'town=3' },
  { id: 'talk', name: 'Karen talks', pic: 'karen', url: 'town=3&karen=1' },
  { id: 'hats', name: 'The hats', pic: 'hats', url: 'town=3&gag=hats' },
  { id: 'plowing', name: 'Plowing', pic: 'plowing', url: 'town=3&at=street&plow=1' },
  { id: 'loop', name: 'One night, one present', pic: 'loop', url: 'town=3&loop=1' },
  { id: 'lift', name: 'The way down', pic: 'lift', url: 'town=3&at=lamp&karen=0' },
  { id: 'workshop', name: 'Workshop', pic: 'workshop', url: 'workshop=1' },
  { id: 'tunnel', name: 'Tunnel', pic: 'tunnel', url: 'town=3&at=tunnel&karen=0' },
  { id: 'slope', name: 'Test slope', pic: 'slope', url: 'slope=1' },
  { id: 'drift', name: 'Drift road', pic: 'drift', url: 'drift=1' },
  { id: 'country', name: 'Mountains', pic: 'country', url: 'country=1' },
  { id: 'titan', name: 'The titan', pic: 'titan', url: 'titan=1' },
  { id: 'road', name: 'Test road', pic: 'road', url: 'road=1' },
  { id: 'dinerfight', name: 'Diner fight', pic: 'diner', url: 'layout=diner_lot&fight=1' },
  { id: 'horde', name: 'Horde', pic: 'horde', url: 'horde=1' },
  { id: 'lot', name: 'Night in the lot', pic: 'lot', url: 'lot=1' },
  { id: 'treefight', name: 'Tree lot fight', pic: 'treelot', url: 'layout=tree_lot&fight=1' },
  { id: 'army', name: 'Toy army', pic: 'army', url: 'army=1' },
  { id: 'delivery', name: 'Delivery', pic: 'delivery', url: 'deliver=1&night=1' },
  { id: 'chimney', name: 'Chimney', pic: 'chimney', url: 'chimney=1' },
  { id: 'kitchen', name: 'Kitchen', pic: 'kitchen', url: 'kitchen=1' },
  { id: 'gingerbread', name: 'Gingerbread house', pic: 'gingerbread', url: 'gingerbread=1' },
  { id: 'toyshop', name: 'Toy shop fight', pic: 'toyshop', url: 'toyshop=1' },
  { id: 'drivein', name: 'Drive-in', pic: 'drivein', url: 'try=diner/drivein&empty=1&at=0,-14,0&spot=order' },
  { id: 'float', name: 'Float', pic: 'float', url: 'float=1' },
  { id: 'clockin', name: 'Clock in', pic: 'clockin', url: 'clockin=1' },
];
// every vehicle: car = its name in CARS (assets/cars/drive), sleigh = its model (assets/cars/fly). len, wide: how much room it needs, metres. The plow is his own one from the kerb, there is only one
export const VEHICLES = [
  { id: 'plow', name: 'The plow', car: 'plow', len: 6.6, wide: 3.4 },
  { id: 'coupe', name: 'Coupe', car: 'coupe', len: 5.6, wide: 2.4 },
  { id: 'truck', name: 'Green truck', car: 'truck', len: 5.8, wide: 2.5 },
  { id: 'small', name: 'Small car', car: 'small', len: 3.6, wide: 2 },
  { id: 'mail', name: 'Mail van', car: 'mail', len: 4.6, wide: 2.3 },
  { id: 'icecream', name: 'Ice cream van', car: 'icecream', len: 4.8, wide: 2.4 },
  { id: 'tinker', name: 'Tinkerer', car: 'tinker', len: 5.6, wide: 2.4 },
  { id: 'plough', name: 'Old plough', car: 'plough', len: 6.6, wide: 3.4 },
  { id: 'sleigh', name: 'Sleigh', sleigh: 'sleigh', len: 5.4, wide: 2.6 },
  { id: 'sleigh2', name: 'Big sleigh', sleigh: 'sleigh2', len: 6.4, wide: 3 },
  { id: 'swan', name: 'Swan sleigh', sleigh: 'sleigh_swan', len: 6, wide: 3 },
];
// the barriers across the three roads out of town: where, and which place lies behind. No place yet = it stays shut, there is only a snowbank behind it
export const EXITS = [{ at: [-100.5, -61], /* the covered bridge: nothing bars it any more (pieces/town/bridge.js) */ to: null }];
export const picOf = p => `images/start/${p.pic || 'go_' + p.id}.webp`;
