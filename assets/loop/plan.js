// THE LOOP, ONCE AND SMALL (docs/LOOP.md, "THE LOOP IN ONE GO"): street.html?town=3&loop=1. Night, bag, machine, a choice, sleep, morning, one present for one kid, and the light goes on behind him.
// Every number of it. What happens: run.js, the toys: waves.js, what the machine offers: offer.js, the dark house: house.js, the tray: tray.js. The town asks prepare() before anything stands.
// the house with the kid: where, which way; what the town may not put there [x0, x1, z0, z1]; the way through the snowbank to its door [x, z, half width]
export const HOUSE = { id: 'lights', x: -33, z: -18.1, yaw: 0, keep: [[-37.6, -28, -23, -10.6]], gap: [-32.7, -12, 2], /* the real one stands there nearer than this, metres; else the simple one */ near: 17, clear: 17 };
// one good bag: so many pieces light one lamp of the machine, and never more than one at a time
// About half of what the toys of one night leave behind. The pieces fly far, nobody finds them all: when all toys of the night are beaten, `least` is enough, and with fewer than that a few stragglers come (EXTRA) until it is
export const BAG = { full: 16, least: 6 };
// dawn: how much day it is when he wakes; the sun only comes up all the way when he has done it. rise: seconds that takes
export const LIGHT = { dawn: .40, rise: 9, /* seconds the house has for itself before the sun comes */ wait: 4.5 };
// where he begins, in his garage, right beside his bag (he picks it up by himself, garage/dress.js): x, z in the room; seconds until it goes up, how long it takes
export const START = { x: -1.78, z: 2.15, wait: 1.5, gate: 2.6 };
// the toys: three places along the street, one after the other. wake: metres; call: seconds after the last ones, then they come to him by themselves
export const NIGHT = [
  { call: 14, who: [['gnome', -3.6, -12.4, .4], ['gnome', 1.2, -12.7, -.4]] },
  { call: 16, who: [['present', -14.2, -12.6, .5], ['stocking', -17.6, -5.8, 2.4], ['gnome', -21.3, -11.9, .7]] },
  { call: 18, who: [['tree', -28.6, -11.7, .9], ['gnome', -25.2, -5.9, 2.2], ['stocking', -31.6, -6.3, 1.9]] },
];
// the night after: he has the cannon, so there are more of them, and only small ones: those freeze and burst, a tree hardly notices it
export const SECOND = [
  { call: 10, who: [['gnome', -4.2, -12.4, .4], ['gnome', 1.6, -12.7, -.4], ['present', 5.2, -11.9, -.8]] },
  { call: 8, who: [['present', -14.6, -12.3, .5], ['gnome', -17.6, -5.8, 2.4], ['gnome', -11.2, -12.5, .3]] },
  { call: 8, who: [['stocking', -21.3, -11.9, .7], ['present', -24.8, -5.9, 2.2], ['gnome', -26.2, -12.3, .8]] },
  { call: 8, who: [['stocking', -28.6, -11.7, .9], ['gnome', -31.6, -6.3, 1.9]] },
];
export const EXTRA = [{ call: 3, who: [['present', -9.6, -12.4, .3], ['gnome', -13.4, -5.8, 2.6]] }];
// wake: metres. No nutcracker here: with the cane he alone takes longer than the rest of the night, and the snow cannon hardly bothers him
export const WAKE = 7.5;
// so many toys at most in the street at once, whole or fallen (170,000 triangles)
export const MOST = 3;
// at the door: where he stands before it (from the middle of the door, metres), seconds of the way there; how far he has to be before the light goes on, and the picture of it: so far before him, so high, so far to the side; seconds: it comes, stays, goes
export const DOOR = { r: 2.7, stand: 1.0, walk: 1.1, far: 7 }, SHOT = { before: 3.1, up: 1.25, side: .75, look: 1.7, in: 1.0, stay: 8.2, out: 1.1, light: 1.1, cheer: 2.2, lamp: 4.6, grumble: 5.6 };
// what the hatch gives: he picks one, the other goes back. rack: where the tray comes out, in the room [x, z, turn]; seats: along it, height
export const OFFER = { rack: [-2.32, 1.98, .08], /* the picture of the choice, in the room: from, at; in, out seconds; it stays until he pushes the stick */ eye: [-1.50, 1.68, 5.30], look: [-2.86, 1.0, 1.7], see: .8, leave: .5, out: .55, seats: { cannon: [-.42, .50], present: [.44, .44] }, fly: .62, next: .45, back: .5 };
export const on = () => new URLSearchParams(location.search).has('loop');
export function prepare(S) {
  S.keep = [...S.keep, ...HOUSE.keep]; S.gaps = [...S.gaps, HOUSE.gap];
  // the machine counts in bags and starts empty; his real one stays as he left it (garage/swallow.js)
  S.vatRule = { need: [1, 1, 1, 1, 1, 1], more: 1, fresh: true, adds: c => S.vatRule.done?.() && c >= BAG.least ? 1 : Math.min(1, c / BAG.full), prize: null };
}
