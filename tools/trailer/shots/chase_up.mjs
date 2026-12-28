// The truck chase upright for the trailer (9:16): behind Nick's shoulder on the bed, back down the road. The same moments as chase_side: he rolls from 0, the fireball fills the width at 2.0. node tools/trailer/film.mjs chase_up tall=1
export default { q: 'chase=1&who=red', sec: 3.4, pre: .3, tall: { k: 1 },
  async warm(F) { const C = window.CHASE, J = C.J, g = C.G[0]; C.hands.from = 15; C.hands.most = 1; C.hands.x = 0; C.hands.fire = true; F.g = g;
    const until = n => { for (let i = 0; i < 900 && !(g.state === 'run' && g.total > n); i++) F.run(1 / 30); };
    until(20); J.s = 1006; J.yaw = J.way(1006); until(56); C.hands.most = -1; g.topple(); },
  each(t, F) { const C = window.CHASE; C.hands.fire = !F.g.burst; },
  cam(t, F) { const C = window.CHASE, J = C.J, p = C.W.M.root.getWorldPosition(F.V()), a = J.yaw + Math.PI, x = Math.sin(a), z = Math.cos(a), k = t * .12, b = 3.5 - k, s = -.42, o = J.at(J.s - 14, 0, {}); return { at: [p.x - x * b + z * s, p.y + 2.25, p.z - z * b - x * s], look: [o.x + z * 1.5, o.y + .6, o.z - x * 1.5], fov: 62 }; } };
