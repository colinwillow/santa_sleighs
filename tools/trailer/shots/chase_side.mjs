// The truck chase from beside the road: the nutcracker trips, rolls after the truck, bursts. node tools/trailer/film.mjs chase_side
// He is down and rolling from the start, bursts at about 1.7 (fire largest 2.2 to 2.8). The lens rides along on the left, a little ahead of the tailgate
export default { tall: { k: 2.3, aim: [-.10, -.05] }, q: 'chase=1&who=red', sec: 3.4, pre: .3,
  async warm(F) { const C = window.CHASE, J = C.J, g = C.G[0]; C.hands.from = 15; C.hands.x = 0; C.hands.fire = true;
    window.EYE = cam => { const a = J.at(J.s - 1, 0, {}), b = J.at(J.s - 9, 0, {}), x = Math.cos(J.yaw), z = -Math.sin(J.yaw), k = 11.5; cam.position.set(a.x + x * k, a.y + 2.6, a.z + z * k); cam.up.set(0, 1, 0); cam.lookAt(b.x, b.y + 2.6, b.z); if (cam.fov !== 48) { cam.fov = 48; cam.updateProjectionMatrix(); } };
    F.g = g; for (let i = 0; i < 900 && !(g.state === 'run' && g.total > 70); i++) F.run(1 / 30); },
  each(t, F) { const C = window.CHASE, g = F.g; if (t >= .3 && g.state === 'run' && !F.fell) { F.fell = true; g.topple(); } if (g.burst && !F.told) { F.told = true; console.log('burst at', t); } C.hands.fire = !g.burst; } };
