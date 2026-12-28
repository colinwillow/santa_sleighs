// Walking past Walter's house at walking height: before and after the trial ?look=tube. LOOK=tube node tools/trailer/film.mjs walter_tube
const L = (x, y, z) => [12.1 - x, y, 2.6 - z];
export default { q: 'town=3&at=street&karen=0&bed=1&santa=1' + (process.env.LOOK ? '&look=' + process.env.LOOK : ''), sec: 6, pre: .3,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.L = (x, y, z) => [12.1 - x, y, 2.6 - z]; F.put(12.1 - .75, 2.6 - 1.35, Math.PI); F.run(3); await F.rest(4000); F.run(1); window.WALTER?.awake?.(); await F.rest(1500); const d = F.R?.info?.render; F.note = [window.WALTER?.O?.root.visible, document.title]; },
  each(t, F) { },
  cam(t, F) { const k = Math.min(1, t / 6), x = .75 - 4.7 * k; return { at: F.L(x, 1.65, 9.4 - .5 * Math.sin(k * 3.14)), look: F.L(x * .30, 1.45, 1.2), fov: 52, near: .1 }; } };
