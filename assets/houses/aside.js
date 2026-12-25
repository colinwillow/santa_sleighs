// While his hands do something (assets/home/hands.js) the picture goes to his side: from behind, his back would hide the present and the cookie.
// const A = aside({ C, P, room });  A.at(p, a) = he is busy with p (Vector3 in the world), the camera goes a radians round to the side with more air;  A.step(dt, on) every frame. room(x, z) = how much air is there, metres
const turn = a => Math.atan2(Math.sin(a), Math.cos(a));
export function aside({ C, P, room }) {
  let p = null, a = 0, side = 0;
  return { at(q, w = 1.2) { p = q; a = w; side = 0; }, step(dt, on) {
    if (!on) { p = null; return; } if (!p) return;
    const w = Math.atan2(p.x - P.pos.x, p.z - P.pos.z) + Math.PI, air = y => room(P.pos.x + Math.sin(y) * 3, P.pos.z + Math.cos(y) * 3) - Math.abs(turn(y - C.yaw)) * .15;
    if (!side) side = air(w + a) > air(w - a) ? 1 : -1;
    C.turn({ yaw: turn(w + a * side - C.yaw) * (1 - Math.exp(-6 * dt)), pitch: 0 }); } };
}
