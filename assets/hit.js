// ONE CALL FOR EVERY HIT, guns and blows alike (owner: monsters). What the hit does to an enemy is in assets/monsters/hitfeel.js, with Cyanide's numbers.
//   foe.hit(power, at, dir, kind, up)   one enemy that has already been found (a bullet knows whom it met). at, dir: Vector3 in the world, dir = the way the blow goes. Gives back true when it counted
//     power: 1 a candy or a quick swipe, 2 a real blow, 3 the end of a string or a charged one, 4 a slam or a blast. kind: a word from KIND; without it power up to 1.5 is a shot. up: metres a second upwards, when it is not the kind's own (the charged launch)
//     or, instead of the word, all numbers by hand: { kind, force, up, stun, big }. force: metres a second away along dir. stun: seconds in which it can do nothing. big: thrown far
//   the people of the town are met too (globalThis.HITTABLE, pieces/corner/people/struck.js); they are not in S.foes
//   strike(S, { at, dir, power, how, up, reach, wide, high })   a blow finds its enemies itself: all within `reach` metres of `at`, `wide` radians to each side of dir (no wide = all round, and away from the middle), up to `high` above or below. Gives back [{ foe, at }]
import { Vector3 } from 'three';
// Cyanide's numbers (09_combat.js): a link of the string, its end, the slide, the launch
export const KIND = { shot: {}, blast: { force: 9, up: 7, stun: .9 }, melee: { force: 6, up: 4, stun: .7 }, end: { force: 18, up: 9, stun: .7, big: true }, slide: { force: 10, up: 13, stun: .7 }, launch: { force: 3, up: 8, stun: .9 }, slam: { force: 6, up: 7, stun: .9, big: true } };
export function asHow(power, how, up) { if (how && typeof how === 'object') return how; const kind = how || (power <= 1.5 ? 'shot' : 'melee'), K = kind === 'gun' ? 'shot' : kind === 'melee' && power >= 3 ? 'end' : kind; return { ...KIND[K], kind: K, ...(up === undefined ? null : { up }) }; }
export function strike(S, { at, dir, power = 2, how, up, reach = 2, wide = null, high = 1.6 }) {
  const got = []; for (const f of [...(S.foes || []), ...(globalThis.HITTABLE?.(S) || [])]) { if (f.alive === false || f.thing || /\.weak$/.test(f.id || '')) continue; const x = f.pos.x - at.x, z = f.pos.z - at.z, l = Math.hypot(x, z) || 1e-4; if (l - f.r > reach || f.pos.y > at.y + high || f.pos.y + f.h < at.y - high) continue;
    if (wide !== null && dir && l > f.r) { const a = Math.atan2(x, z) - Math.atan2(dir.x, dir.z); if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > wide + Math.atan2(f.r, l)) continue; }
    // the place: on its side towards him, at the height of the blow
    const p = new Vector3(f.pos.x - x / l * f.r * .9, Math.min(f.pos.y + f.h * .85, Math.max(f.pos.y + f.h * .2, at.y)), f.pos.z - z / l * f.r * .9), d = wide === null || !dir ? new Vector3(x / l, 0, z / l) : new Vector3(dir.x + x / l * .5, 0, dir.z + z / l * .5).normalize(); if (f.hit(power, p, d, how, up)) got.push({ foe: f, at: p }); } return got;
}
