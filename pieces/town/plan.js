// THE JOINED TOWN, first piece: his garage, the street in front of it, Walter next door. Where everything is, in metres. x along the road, z across it (smaller = away from the garage), the middle of the road at z = -9.
// docs/areas/town.md says how a place becomes a zone.
import { ROOM, AT } from '../../assets/garage/plan.js';
import { BAYX } from '../../assets/homestreet/people.js';
export const [GX, GZ] = AT, ROAD = -9;
// the garage room and its gate, in the world
export const ROOMW = { x0: GX + ROOM.x0, x1: GX + ROOM.x1, z0: GZ, z1: GZ + ROOM.d, h: ROOM.h, top: ROOM.h + ROOM.top }, GATE = { x0: GX + ROOM.gate[0], x1: GX + ROOM.gate[1], y1: ROOM.gate[2], z: GZ };
// Walter's house: middle of its front wall, the way it looks (at the road), its walls and the porch
export const WALTER = { x: 12.1, z: 2.6, a: Math.PI, w: 4.5, back: 6.3, front: 3 };
// where the built part ends: the middle of the bank that lies across everything
export const ENDS = { west: -27.5, east: 32.5 };
// the zones: the box he has to be in for them to be awake, and which ones are joined to them. grow: he has to be so far out of it before it goes to sleep again
export const BOX = {
  garage: { x0: ROOMW.x0 - .2, x1: ROOMW.x1 + .2, z0: GZ - 1.2, z1: ROOMW.z1 + .2, next: ['street'] },
  street: { x0: ENDS.west, x1: ENDS.east, z0: -31, z1: GZ - .6, back: [ROOMW.z1 + .2, 13], next: ['garage', 'walter', 'west', 'east'] },
  walter: { x0: WALTER.x - 20, x1: WALTER.x + 20, z0: -14, z1: 13, next: ['street'] },
  west: { x0: -66, x1: ENDS.west - 2.6, z0: -31, z1: 13, next: ['street'] },
  east: { x0: ENDS.east + 2.6, x1: 65, z0: -31, z1: 13, next: ['street'] },
};
// cleared snow: his drive, Walter's path; the garage has a floor of its own
export const CUTS = [
  { x0: ROOMW.x0 - .1, x1: ROOMW.x1 + .1, z0: GZ - .08, z1: ROOMW.z1 + .1, h: .03, hole: true, e: .01 },
  { x0: GATE.x0 - .15, x1: GATE.x1 + .15, z0: -6.5, z1: GZ, h: .03, e: .55 },
  { x0: WALTER.x - 1.25, x1: WALTER.x + 1.25, z0: -6.5, z1: WALTER.z - WALTER.front + .3, h: .03, e: .35 },
];
// the woman across the road (karen.js, plowjob.js): the middle of her drive, her front window [x, z of the wall]. GAP: here the bank is open on purpose, this is where the snow goes
export const HERS = { x: 13, house: [19, -15.2], window: [19 + BAYX, -15.2] }, GAP = [26, -12.2, 2.3];
// ground the street may not fill by itself with houses, poles and cars [x0, x1, z0, z1]; mouths in the snowbank at the kerb [x, z, r]
// THE PORCH HOUSE across from his gate, the one from the start page: the middle of its front, looking at the road
export const PORCH = { x: -6.2, z: -15.1 };
// SKIP MERRIWEATHER's place, between the porch house and her drive: what he sees first from his gate. Nothing stands there until his house does. middle of its front, metres to each side
export const SKIP = { x: 5.6, z: -15.1, w: 4.8 };
// THE OTHERS (assets/homestreet/people.js): [which, x, z of the front wall, turn], and the ground each one needs [x0, x1, z0, z1]
export const HOMES = [['homestreet/list', ...HERS.house, 0], ['homestreet/halves', 32.4, -15.2, 0], ['homestreet/pilot', 44.6, -15.4, 0], ['homestreet/birds', -46.3, -15.2, 0], ['homestreet/eight', -21.4, -.1, 180], ['homestreet/fish', 23.9, -1.6, 180], ['houses/halfbuilt', 32, -.7, 180], ['houses/trailer', -42.6, .4, 180]];
const LOTS = [[15.4, 23.2, -23, -12.6], [28.4, 40.9, -23, -12.2], [40.9, 49, -23, -12.4], [-50.6, -42.4, -22.5, -11.8], [-27, -16.9, -9.4, 7], [20, 36.3, -4.2, 6], [-47.4, -38, -5, 5]];
export const KEEP = [
  [SKIP.x - SKIP.w, SKIP.x + SKIP.w, -23, -12.4], ...LOTS,
  [PORCH.x - 5.4, PORCH.x + 5.4, PORCH.z - 7, PORCH.z + 1.5],
  [ROOMW.x0 - 3.2, ROOMW.x1 + .5, GZ - 4.2, 13], [GATE.x0 - .6, GATE.x1 + .6, -9.4, GZ], [WALTER.x - 7, WALTER.x + 7, -4.2, 13], [WALTER.x - 1.6, WALTER.x + 1.6, -9.4, 0],
  [-16.8, -8.2, -9.4, 13], [-7.6, -3.2, -9.4, 3.4],
  [HERS.x - 2.2, HERS.x + 2.2, -22, -9.4], [GAP[0] - 3, GAP[0] + 3, -22, -9.4],
  [ENDS.west - 3.6, ENDS.west + 3.6, -31, 13], [ENDS.east - 3.6, ENDS.east + 3.6, -31, 13],
];
// the bedsheet with the tunnel on it, in the field beside his garage: the way home by car (homeward.js)
export const TUNNEL = { x: -12.6, z: 2.2 };
// his old coupe under its canvas, beside the gate, nose to the road: x, z, yaw (classic.js)
export const CLASSIC = [-5.05, .05, Math.PI];
export const GAPS = [[CLASSIC[0], -6, 2.4], [TUNNEL.x, -6, 3.3], [GX, -6, 2.7], [WALTER.x, -6, 1.8], [HERS.x, -12, 2.1], GAP];
// where they meet the road [x, half width]
export const MOUTHS = [[GX, 2.15], [WALTER.x, 1.25]];
