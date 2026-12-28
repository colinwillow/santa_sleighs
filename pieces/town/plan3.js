// THE WHOLE TOWN (street.html?town=3), one ring of streets on a square grid. Where everything is, in metres; the squares and their things: layouts/town3.json. How high it lies: hills.js. The map with names: docs/MAP.md
// home street (z -9) east round the corner into MAIN STREET (x 51.5), at its head the club; the back street (z -61) goes home again past tree lot, park, feud and play street, down the hill (x -78.5) and past Rosie's
import { CUT as DOWNHILL, SEAM } from './downhill.js';
import { CUTS as C2, KEEP as K2, GAPS as G2, BOX as B2, ENDS } from './plan.js';
import { ground as clubGround } from './z_club.js';
import { ground as gunsGround } from './z_guns.js';
import { DOOR } from '../../assets/guns/plan.js';
export const MAIN = 51.5, BACK = -61, WEST = -78.5, HOME = -9;
// home street west of here belongs to the hill: as wide, as worn
const PLOUGHED = -40;
export const CLUB = { x: MAIN, z: -73.2, a: 0 }, GUNSHOP = { x: 42.5, z: -30.2, a: Math.PI / 2 };
// THE POND with the ducks (ducks.js, assets/summer/pond.js), behind the last house at the west end of Home Street: its middle, how it is turned, how high the ice lies
export const POND = { x: -96, z: 5.6, a: 0, y: .3 };
const wet = (w, d) => ({ x0: POND.x - w, x1: POND.x + w, z0: POND.z - d, z1: POND.z + d, h: POND.y - .32, e: .9 });
// THE TEN THAT STAND ALONE where they have no business: name, x, height (null = on the ground), z, which way they look; then for dash: x, y, z in the truck's own axes and how large
export const LONE = [
  ['garage', 3.86, .92, 7.62, -2.3], ['dash', 0, 0, 0, Math.PI, -.12, 1.655, .85, .42], ['diner', 57.5, 1.83, -33.6, -1.57], ['church', 60.35, 4.62, -54.75, -1.45], ['gnomes', 6.55, null, -2.7, Math.PI], ['founder', -4.75, 1.33, -40.35, .5],
  ['parking', 90.5, null, -45.2, -1.57], ['bench', 57.35, .62, -29.75, -1.57], ['club', 50.1, null, -69.2, Math.PI], ['trees', 23.6, null, -65.2, .4],
];
const c = clubGround(CLUB, -64), g = gunsGround(GUNSHOP);
// THE STREET WITH THE SIGN (signstreet.js) runs from the corner of Home Street south: there its own snow lies, not the town's
export const SIGN = { x0: MAIN - 13, x1: MAIN + 13, z0: 4, z1: 82, hole: [MAIN - 9.4, MAIN + 9.3, 9.6, 90.5] };
// the road out of the town to the covered bridge (outside.js): no snow on it, and none in there
export const WAYOUT = [{ x0: -139, x1: -91, z0: -63.4, z1: -58.6, h: 0, e: .5 }, { x0: -139, x1: -101.3, z0: -64.6, z1: -46, h: 0, e: 0 }];
export const CUTS = [...C2, ...c.cuts, ...g.cuts, ...WAYOUT, /* the hill behind the town begins there */ DOWNHILL, SEAM, { x0: SIGN.hole[0], x1: SIGN.hole[1], z0: SIGN.hole[2], z1: SIGN.hole[3], h: 9, e: 0, hole: 1 }, wet(4.7, 1.5), wet(3.7, 2.8), wet(2.1, 3.6)];
// what no house, pole or car may take: all of the home street's but its two ends; the rooms on Main Street; the three roads that go on one day (scrapyard, drift road, test slope), a barrier stands there; the way through between the gardens
// where the green truck stands parked: at the kerb right beside his drive, nose to the east. x, z, yaw (greentruck.js)
export const TRUCK = [7.7, -5.95, Math.PI / 2];
export const KEEP = [[SIGN.x0, SIGN.x1, SIGN.z0 + .5, SIGN.z1 + 9], [TRUCK[0] - 3.6, TRUCK[0] + 3.6, -9.4, -4.9], ...K2.filter(k => !Object.values(ENDS).some(e => k[0] === e - 3.6)), c.keep, g.keep, [-104, -91, -13, -5], /* the pond */ [POND.x - 6.8, POND.x + 6.8, POND.z - 5.2, POND.z + 5.4], [-104, -91, -65, -57], [-82.5, -74.5, -88, -74], [-41, -38, -58, -12], [-15, -12, -58, -12],
  /* no car on the verge of Main Street and none in the corner */ [54.3, 56.9, -47, -20], [46, 48.7, -58, -20], [50.6, 56.5, -21.5, -11]];
// the back street and the hill are wider than the rest (metres more on each side of the road's middle): two cars pass, and he can drift. [road along z, road along x] for the square whose middle is x, z
// THE WORKS stands behind the head of Main Street, large (works.js): he has it before him from the sign on. (Behind the hill, where it was, the slope goes down now)
export const WORKS = MAIN + 7;
export const wider = (x, z) => [Math.abs(x - WEST) < 1 && z < 1 ? 1.25 : /* Main Street: as much as the shops leave */ Math.abs(x - MAIN) < 1 && z < -20 ? .7 : 0, Math.abs(z - BACK) < 1 && x < MAIN - 1 || Math.abs(z - HOME) < 1 && x < PLOUGHED ? 1.25 : 0];
// 2 = the street with the sign, its own road. where the road is an old winter road: slush, tracks, patches, manholes. Not on home street, that one is ploughed
const run = (a, b, v) => { v = Math.min(1, Math.max(0, (v - a) / (b - a))); return v * v * (3 - 2 * v); };
export const worn = (x, z) => Math.abs(x - MAIN) < 6 && z > -4 ? 1 + run(-4, 6, z) : Math.max(run(40, 48, x), run(-14, -20, z), run(PLOUGHED + 5, PLOUGHED - 3, x));
export const GAPS = [...G2, /* the summer yard */ [-43.4, -6, 2.9], [TRUCK[0], -6, 3.3], c.gap, [MAIN - 3, GUNSHOP.z - DOOR.x, 2], [-39.5, -12, 1.9], [-13.5, -12, 1.9], [-39.5, -56.6, 2.2], [-13.5, -56.6, 2.2]];
// where he has to be for things to wake; the boxes overlap where one goes over into the next
export const BOX = {
  street: { x0: -42, x1: 42, z0: -31, z1: B2.street.z1, back: B2.street.back, next: ['garage', 'walter'] },
  rosie: { x0: -130, x1: -38, z0: -26, z1: 13 }, west: { x0: -104, x1: -62, z0: -86, z1: -18 }, play: { x0: -68, x1: -26, z0: -86, z1: -44 }, park: { x0: -30, x1: 42, z0: -86, z1: -44 }, yards: { x0: -68, x1: 40, z0: -48, z1: -20 },
  main: { x0: 36, x1: 68, z0: -86, z1: 6, next: ['club', 'guns'] }, sign: { x0: 36, x1: 68, z0: -6, z1: 94 }, lot: { x0: 60, x1: 128, z0: -86, z1: -10, next: [] },
};
// the barrier across the drift road, the one that gives way (pass.js): where it stands, and where he comes back: x, z, yaw
export const DRIFT = { at: [-100.5, -61], back: [-92, -61, Math.PI / 2] };
export const OPEN = ['rosie', 'west', 'play', 'park', 'yards', 'main', 'lot', 'sign'];
// the middle of the road, once round (the mail truck drives it, tests too)
export const RING = [[-4, -9], [10, -9], [30, -9], [41, -9.6], [48.5, -13.5], [51.5, -21], [51.5, -40], [51.5, -54], [48.5, -59.5], [43, -61], [20, -61], [0, -61], [-25, -61], [-50, -61], [-68, -61], [-75.5, -58.5], [-78.5, -52], [-78.5, -30], [-78.5, -18], [-75.5, -11.5], [-69, -9], [-50, -9], [-30, -9]];
// the mail truck: where it stops, how fast it goes (m/s), how far from the middle of the road it drives and stands, seconds at a stop, see, ahead: it sees his car from see + ahead x its speed away (metres, seconds), hurry: so many times quicker it then goes over, rush: how fast it drives to the next gap between the parked cars; far, man: metres from which on van and man are drawn; seat: where the man sits in it
export const MAIL = { /* he runs into it in the car. at: full force from so many m/s; push: m/s sideways; on, keeps: share of his speed the truck takes along, and he keeps; far: off the middle at most */ bump: { at: 15, push: 5.5, on: .75, keeps: .62, far: 4.2, rock: .07, sound: 'mr_crash' }, stops: [[-33.5, -9], [51.5, -29], [14, -61], [-30, -61], [-78.5, -38]], fast: 3.4, lane: .35, over: 3.0, stay: 26, see: 20, ahead: 4, hurry: 2.2, rush: 6.5, far: 70, man: 30, seat: [-.42, .62, .24] };
// the few monsters: which one, x, z, which way it looks. None on Home Street
export const FOES = [['gnome', -15.2, -66.5, 0], ['gnome', -57, -57.6, .6], ['snowman', -74.4, -74.6, .8], ['stocking', -29.5, -36, 1.2], ['tree', 33.5, -70, 0], ['present', 82.5, -39.5, -1.2], ['present', 77, -29, -.6], ['nutcracker', 98.5, -53, -1.4],
  /* the first stretch, from the sign to the corner: two of the gnomes nobody has ever seen move, and a parcel somebody forgot */ ['gnome', 49.5, 32.6, .7], ['gnome', 54.5, 16.2, -.6], ['present', 49.9, 12.4, .5]];
// where the houses he can't go into are visibly barred (closed.js): x0, x1, z0, z1. all of them. LIVED: x, z of those that are only locked, no boards: people live here
export const CLOSED = [[-110, 130, -90, 12]], LIVED = [[60.4, -69.6]];
