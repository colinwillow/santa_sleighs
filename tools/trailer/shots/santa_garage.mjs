// CALM. The garage: in the chair among the empty bottles, the spoon arrives with milk and foam. 13.5 seconds into the opening
export default { q: 'garage=1&tap=0', sec: 5, pre: 0,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.until(() => window.GARAGE); GARAGE.T = 13.4; F.run(.3); },
  each(t, F) { if (GARAGE.T === F.last) GARAGE.T += 1 / 30; F.last = GARAGE.T; },
  cam(t, F) { const h = F.head(-.04), a = F.H.B.root.rotation.y, k = 1.75 - t * .03; return { at: [h.x + Math.sin(a) * k - Math.cos(a) * .35, h.y + .06, h.z + Math.cos(a) * k + Math.sin(a) * .35], look: h.toArray(), fov: 34 }; } };
