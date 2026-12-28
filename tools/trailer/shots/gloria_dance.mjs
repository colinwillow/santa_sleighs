// She is dancing before the picture begins and still dancing when it ends (Colin, Dec 28: "the start starts before the beginning and the stop ends after the end of the cut"). No cut to his face.
// The camera goes slowly round them in one even move, no easing: it, too, is already moving. He on the left in his armchair, she in her own costume at the end of the catwalk. She never touches him
export default { tall: { k: 2.0, aim: [.02, -.06] }, q: 'club=1&santa=1', sec: 4, pre: .6,
  async warm(F) { F.G6 = await import('/tools/trailer/gloria.js'); F.turn5 = -.68; await F.G6.stage(F, 86, 0, true); },
  each(t, F) { const s = (a, b) => F.ease(Math.min(1, Math.max(0, (t - a) / (b - a)))); F.nick.sip = s(1.1, 1.9) * (1 - s(2.6, 3.4)); F.nick.nod = .25 * Math.sin(t * 2.2) ** 2; F.face({ left: 0, right: .2, lids: .34 }); },
  cam(t, F) { const h = F.hand(t, .3), k = (t + .6) / 4.6, w = .46 - .36 * k, r = 3.85 - .25 * k, a = F.w(-2.0 + r * Math.sin(w), 1.45, .9 + r * Math.cos(w)), l = F.w(-2.0, 1.42, .9); return { at: a.map((v, i) => v + h[i]), look: l, fov: 40 }; },
  // upright: from behind his head, she is big over it
  up(t, F) { const h = F.hand(t, .3), k = (t + .6) / 4.6, a = F.H.B.bones.mixamorig_Head.getWorldPosition(F.V()), g = F.g5.p.pos, d = F.V(g.x - a.x, 0, g.z - a.z), n = d.length(); d.normalize(); const x = F.V(-d.z, 0, d.x), o = a.clone().addScaledVector(d, -1.75).addScaledVector(x, .95 - .3 * k); F.note = [n]; return { at: [o.x + h[0], a.y + .42 + h[1], o.z], look: [a.x + d.x * n, a.y + .02, a.z + d.z * n], fov: 54 }; } };
