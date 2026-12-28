// The truck chase from beside the road: the burning nutcracker rolls after the truck and bursts. node tools/trailer/film.mjs chase_side
// Metres 1025 to 1120 of the loop: no crossing; the lens rides inside the line of signs and trees, and hangs back a little for the bang, a dark mountain behind the fire. He is down and rolling from the start, bursts at about 1.6
export default { tall: { k: 2.3, aim: [-.06, -.04] }, q: 'chase=1&who=red', sec: 3.4, pre: .3,
  async warm(F) { const C = window.CHASE, J = C.J, g = C.G[0]; C.hands.from = 15; C.hands.most = 1; C.ED.only = 1; C.hands.x = 0; C.hands.fire = true; F.g = g;
    window.EYE = cam => { const e = F.at === undefined ? 0 : Math.min(1, Math.max(0, (F.now2 || 0) - F.at) / 1.3), n = e * e * (3 - 2 * e) * 5, a = J.at(J.s - 3 - n, 0, {}), b = J.at(J.s - 6.3 - n, 0, {}), x = Math.cos(J.yaw), z = -Math.sin(J.yaw), k = 7.1; cam.position.set(a.x + x * k, a.y + 2.2, a.z + z * k); cam.up.set(0, 1, 0); cam.lookAt(b.x, b.y + 3, b.z); if (cam.fov !== 66) { cam.fov = 66; cam.updateProjectionMatrix(); } };
    const until = n => { for (let i = 0; i < 900 && !(g.state === 'run' && g.total > n); i++) F.run(1 / 30); };
    until(20); J.s = 1006; J.yaw = J.way(1006); until(56); C.hands.most = -1; g.topple(); },
  each(t, F) { const C = window.CHASE; F.now2 = t; if (F.g.burst && !F.told) { F.told = true; F.at = t; } C.hands.fire = !F.g.burst; } };
