// CALM. HIS FIRST SOUND (at .6 of the take) FROM THE SIDE: nose, beard, cigar. The take is santa_grumble (SANTA), only seen from another place
export default { q: 'town=3&at=street&karen=0&bed=1', sec: 2.6, pre: .5,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.gr = await F.grunt('sv2_ka_1'); await F.close(3.2, -11.4, .15); F.turn(t => [t < .55 ? -.30 : t < 1.5 ? -.05 : .25, t < .6 ? .02 : -.05, 0]); F.run(.6); },
  each(t, F) { F.face({ left: t < .5 ? -.7 : t < 1.5 ? 0 : .8, right: t < .5 ? -.7 : t < 1.5 ? 0 : .8, lids: .34 }); if (t >= .6 && !F.g1) { F.g1 = true; F.gr(); F.H.life?.grumble?.(); } },
  cam(t, F) { const p = F.P.pos, y = F.P.yaw, s = Math.sin(y), c = Math.cos(y), h = F.hand(t, .7); return { at: [p.x + s * .55 + c * 1.55 + h[0], p.y + 1.62 + h[1], p.z + c * .55 - s * 1.55], look: [p.x + s * .12, p.y + 1.58, p.z + c * .12], fov: 32 }; } };
