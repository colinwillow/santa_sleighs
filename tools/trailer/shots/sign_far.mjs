// THE END, 1: from low down, the sign against the night. Dark; then its words come on one by one, each on a beat (the first at .6). He walks through below, small, and does not look up
export default { tall: { aim: [.02, 0] }, q: 'title=1&loose=1', sec: 4, pre: 1.2,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); const m = await import('/tools/trailer/signs.js'); F.go1 = m.start; F.run(2); F.G = await m.signs(F); F.G.all(0); F.G.night(.8); F.G.red = [1.16, .90, .80]; window.TITLE.on = false; window.TITLE.C.ease(0); F.put(1.35, -6.6, -1.57); F.run(.3); },
  each(t, F) { for (let k = 0; k < 4; k++) F.G.word(k, F.go1(t - .6 - k * .42851)); F.go(-1.62, t < -.1 ? 0 : .5); },
  cam(t, F) { return { at: [1.55 - t * .07, .55, -.6 - t * .10], look: [-.42, 3.95, -8.6], fov: 50, roll: .05 }; } };
