// Drawn mouths for anybody whose WHO entry in santa/body.js has `mouths` (Skip first): one sheet, laid over the mouth in his paint; nothing in the mesh moves.
//   const M = mouths(B); M.show(n)   0 the paint itself (his grin), 1 closed (m b p), 2 ah, 3 eh, 4 ee, 5 oh, 6 oo, 7 f v, 8 l
//   M.say(line)                      line = { fps, m: '0004433...' }, one digit per picture; M.at(seconds since the line began)
export function mouths(B) {
  const c = B.skin.material.uniforms.uMc.value; let line = null;
  return { show(n) { c.z = n; }, say(l) { line = l; }, at(t) { const i = Math.floor(t * line.fps); c.z = i >= 0 && i < line.m.length ? +line.m[i] : 0; return i < line.m.length; }, stop() { line = null; c.z = 0; } };
}
