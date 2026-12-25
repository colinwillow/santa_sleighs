// Santa in the hands of something bigger than him: while it lasts, his own moves wait. carry(H).go({ run(t, dt, P) -> true when it lets go, sink: () => metres his body is lower than the place he is at, done(P) }). Written like assets/diner/sit.js, both can be there at once.
const men = new WeakMap();
export function carry(H) {
  if (men.has(H)) return men.get(H); const { M, P, B } = H, { ask, move, pose } = M; let s = null, t = 0;
  const S = { get on() { return !!s; }, go(q) { if (s) return false; s = q; t = 0; return true; }, drop() { s = null; } };
  M.ask = (I, y) => { ask(I, y); if (!s) return; I.jump = I.slide = false; I.roll = null; P.jumpBuf = 0; };
  M.move = dt => { if (!s) return move(dt); t += dt; P.vel.set(0, 0, 0); P.slideT = P.rollT = P.frollT = 0; const q = s, end = q.run(t, dt, P); P.y = P.pos.y; if (end) { s = null; q.done?.(P); } };
  M.pose = dt => { pose(dt); if (!s?.sink) return; B.model.position.y -= s.sink(); B.root.updateMatrixWorld(true); };
  men.set(H, S); return S;
}
