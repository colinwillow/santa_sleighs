// TWO PLACES IN THE SLEIGH (docs/TWO.md): 'wheel' and 'turret'. What a place is told to do is an order: wheel { x, y, boost, roll, fire }, turret { yaw, pitch, fire, rocket }.
// Orders come from a person's thumbs or from nobody (then the place is worked by whoever sits there on his own). Nothing below this file asks who it is.
export const order = () => ({ wheel: { x: 0, y: 0, boost: false, roll: 0, fire: false }, turret: { yaw: 0, pitch: 0, fire: false, rocket: false } });
// a person at the wheel: left stick flies, right thumb down = boost, up = the small guns; a flick of the left stick = the dodge
export function wheelBy(I, o, hold = {}) { o.x = hold.x ?? I.x; o.y = hold.y ?? I.y; o.boost = hold.boost ?? (I.down > .08 || I.sprint); o.fire = hold.fire ?? I.up > .12; const r = hold.roll ?? (I.roll && Math.abs(I.roll.x) >= Math.abs(I.roll.y) * .8 ? I.roll.x || Math.sign(I.x) || 1 : 0); hold.roll = undefined; o.roll = r; return o; }
