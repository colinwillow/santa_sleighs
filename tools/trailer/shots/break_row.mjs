// THE LIGHT BREAKING HOUSE from above, as from the sleigh (assets/houses/breakhouse.js): four houses in one flight down the road, two of them at the same time
export default { q: 'boomhouse=row&people=0&mail=0', sec: 13, pre: .5, seed: 5,
  async warm(F) { F.put(-.5, 38, 0); F.run(.5); await F.rest(3000); F.run(.6); F.H.root && (F.H.root.visible = false); },
  each(t, F) { const W = window.BOOM, V = (x, y, z) => new F.T.Vector3(x, y, z), at = (i, s, from) => { if (t >= s && !(F['h' + i])) { F['h' + i] = W.breakHouse(W.homes[i], V(...from)); } }; at(0, .4, [0, 18, 46]); at(3, 4.0, [0, 17, 40]); at(2, 4.35, [0, 17, 40]); at(5, 8, [0, 15, 28]); },
  cam(t, F) { const j = window.BOOM.shake * .06, z = 53 - 2.4 * t; return { at: [1.2 * Math.sin(t * .4) + Math.sin(t * 61) * j, 17 - .35 * t + Math.sin(t * 73) * j, z], look: [Math.sin(t * .35 + .3) * -1.2, 1.5, z - 24], fov: 50 }; } };
