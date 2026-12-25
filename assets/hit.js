// ONE CALL FOR EVERY HIT, guns and blows alike (owner: monsters). What the hit does to an enemy is in assets/monsters/hitfeel.js, with Cyanide's numbers.
//   foe.hit(power, at, dir, how)   one enemy that has already been found (a bullet knows whom it met). at, dir: Vector3 in the world, dir = the way the blow goes. Gives back true when it counted
//   how = { kind, force, up, stun, big }, everything may be missing. kind: 'shot' | 'blast' | 'fist' | 'cane' | 'bell' | 'slide' | 'launch'; without it power up to 1.5 is a shot
//     force: metres a second away along dir (quick blow 6, end of a string 18). up: metres a second upwards. stun: seconds in which it can do nothing. big: end of a string, a charged one
//   strike(S, { at, dir, power, how, reach, wide, high })   a blow finds its enemies itself: all within `reach` metres of `at`, `wide` radians to each side of dir (no wide = all round, and away from the middle), up to `high` above or below. Gives back [{ foe, at }]
//
//   shove(S, { x, y, z, r, force, dx, dz, by })   something heavy pushes whatever stands in its way (the big snowman's every step). x, y, z: middle of the push, r: metres, force: 1 = a kick, 3 = a car moves, 5 = a car flies; dx, dz: the way it goes; by: who
//   onShove(S, f)   for whoever has things that can move: f(push) is called for every push and gives back true if something of his moved
import { Vector3 } from 'three';
export function strike(S, { at, dir, power = 2, how = {}, reach = 2, wide = null, high = 1.6 }) {
  const got = []; for (const f of [...(S.foes || [])]) { if (f.alive === false || f.thing || /\.weak$/.test(f.id || '')) continue; const x = f.pos.x - at.x, z = f.pos.z - at.z, l = Math.hypot(x, z) || 1e-4; if (l - f.r > reach || f.pos.y > at.y + high || f.pos.y + f.h < at.y - high) continue;
    if (wide !== null && dir && l > f.r) { const a = Math.atan2(x, z) - Math.atan2(dir.x, dir.z); if (Math.abs(Math.atan2(Math.sin(a), Math.cos(a))) > wide + Math.atan2(f.r, l)) continue; }
    // the place: on its side towards him, at the height of the blow
    const p = new Vector3(f.pos.x - x / l * f.r * .9, Math.min(f.pos.y + f.h * .85, Math.max(f.pos.y + f.h * .2, at.y)), f.pos.z - z / l * f.r * .9), d = wide === null || !dir ? new Vector3(x / l, 0, z / l) : new Vector3(dir.x + x / l * .5, 0, dir.z + z / l * .5).normalize(); if (f.hit(power, p, d, how)) got.push({ foe: f, at: p }); } return got;
}
export const onShove = (S, f) => { (S.shoves ||= []).push(f); return () => { const i = S.shoves.indexOf(f); if (i >= 0) S.shoves.splice(i, 1); }; };
export function shove(S, push) { let any = false; for (const f of S.shoves || []) any = f(push) === true || any; return any; }
