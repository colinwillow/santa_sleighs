// CALM. The small thing with the yellow eyes stands in the snow and stares into the lens. Dead silent. Then his look: santa_look
export default { q: 'hunt=gnome', sec: 2, pre: .8,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.until(() => window.HUNT); F.S.calm = true; F.run(.6); F.note = window.HUNT.info(); },
  cam(t, F) { const i = window.HUNT.info(), p = i.pos, d = F.P.pos.clone().sub(F.V(...p)).setY(0).normalize(), k = 2.3 - t * .05; return { at: [p[0] + d.x * k, p[1] + .42, p[2] + d.z * k], look: [p[0], p[1] + .62, p[2]], fov: 38 }; } };
