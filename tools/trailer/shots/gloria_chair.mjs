// insane, then dead calm. Straight down. STRONGEST: the chair gives way second 1.63, exactly on a beat (the beat before: .70, after: 2.53, 3.40); her list unrolls from 4.3 on
// She drops sideways on his knee like a kid on a department store Santa, his hat on her head; the chair collapses under both, nobody changes expression, the milk stays level, the elves hold up 4, 3 and 9, she unrolls her wish list
export default { q: 'club=1&santa=1', sec: 6.5, pre: .4,
  async warm(F) { const G = F.G5 = await import('/tools/trailer/gloria.js'); await G.number(F, 13.6); },
  each(t, F) { F.G5.count(F, t); if (F.L.broken && F.hitT === undefined) { F.hitT = t; F.beats.push(['CRASH', +t.toFixed(2)]); } },
  cam(t, F) { const j = F.hand(t, .5), s = F.hitT === undefined ? -1 : t - F.hitT, sh = s >= 0 ? .035 * Math.exp(-6 * s) * Math.sin(s * 55) : 0, d = s >= 0 ? .16 * F.ease(s / .5) : 0, a = F.w(-.42, 1.66 - d * .5, -3.30); a[1] += sh; return { at: a.map((v, i) => v + j[i]), look: F.w(.60, 1.26 - d + sh, -1.0), fov: 44 }; } };
