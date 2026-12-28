// CALM. His face, the cigar, he looks at it (or at anything). Nothing moves but the smoke. Any 2 seconds
export default { q: 'hunt=gnome', sec: 3, pre: 1,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); F.S.calm = true; F.run(2); },
  cam(t, F) { const h = F.head(-.02), a = F.P.yaw, k = 1.5 - t * .035; F.y5 ??= h.y; return { at: [h.x + Math.sin(a) * k - Math.cos(a) * .3, F.y5 - .06, h.z + Math.cos(a) * k + Math.sin(a) * .3], look: [h.x, F.y5, h.z], fov: 32 }; } };
