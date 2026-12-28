// WALTER, one clear picture: his fist from the porch. The fist is up at .5 of the take, shakes on till the end
export default { q: 'town=3&at=street&karen=0&bed=1', sec: 1.6, pre: .3,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.close(6, -8, 0); const p = F.p = await F.who('oldman', [-5.0, 1.0, -14.2], .1); p.go('fist'); for (let i = 0; i < 24; i++) p.step(1 / 30); },
  each(t, F) { F.p.step(1 / 30); F.p.B.root.updateMatrixWorld(true); F.fist(F.p, 'Right', 1, -1.2, 1.4); },
  cam(t, F) { const h = F.p.pos; return { at: [h.x + .35, h.y + .95, h.z + 1.75 - t * .10], look: [h.x - .05, h.y + 1.36, h.z], fov: 42 }; } };
