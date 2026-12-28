// INSANE. The bag as a parachute, he sinks past the wires into the street
export default { q: 'sack=1', sec: 4, pre: 0.2,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.until(() => window.FIGHT); F.S.calm = false; F.run(2); F.P.pos.y = F.P.y = 11; F.P.grounded = false; F.P.vel.y = 1; F.shot = F.track({ f: 3.4, r: -1.4, y: -.1, ly: 1.7, fov: 52, lag: .04 }); },
  each(t, F) { if (t >= 0 && !F.held) F.key('KeyV', F.held = true); F.go(F.P.yaw, .5); },
  cam(t, F) { return F.shot(t); } };
