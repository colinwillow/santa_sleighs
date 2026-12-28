// WHAT THE SANTA SHOTS SHARE (tools/trailer/shots/santa_*.mjs). In a shot's warm():  Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F))
//   F.track({ f, r, y, lf, lr, ly, fov, lag, roll, move })   a lens that glides along with him and does not turn when he turns: f metres before him, r to his right, y up, all from where he looked when it was made; lf, lr, ly = the spot it looks at; lag = seconds it hangs back; move = t => what changes.  Gives back a cam(t)
//   F.head(up)   the middle of his head now   F.by(f, r, y)   a place seen from him now   F.over(a, b, back, side, up, fov)   past a's head at b's face
//   F.crowd()   which way most of the toy army stands   F.until(f, s)   waits until f is true, the game goes on by one step every fifth of a second (some things only load while it runs)   F.nofan()   the army's flat hit shape is made to be seen from behind him; from the front it is a black hole. The aiming ring goes with it
export function santa(F) {
  const { P, H, S, V } = F, B = H.B, Y = (x, z) => S.ground(x, z);
  const boneAt = (b, up = 0) => { const v = V(), k = b.bones.mixamorig_Head; k.updateWorldMatrix(true, false); k.getWorldPosition(v); v.y += up; return v; };
  return {
    head: (up = 0) => boneAt(B, up), boneAt,
    by(f, r, y) { const a = P.yaw, s = Math.sin(a), c = Math.cos(a); return V(P.pos.x + s * f - c * r, P.pos.y + y, P.pos.z + c * f + s * r); },
    over(a, b, back, side, up, fov) { const e = b.clone().sub(a).setY(0).normalize(), at = b.clone().addScaledVector(e, -back); at.x -= e.z * side; at.z += e.x * side; at.y += up; return { at: at.toArray(), look: b.toArray(), fov, near: .04 }; },
    track({ f, r = 0, y = 1, lf = 0, lr = 0, ly = 1.1, fov = 50, lag = .12, roll = 0, move = null }) {
      const a = P.yaw, s = Math.sin(a), c = Math.cos(a), p = P.pos.clone(); let last = null;
      return t => { if (last !== t) { last = t; p.lerp(P.pos, 1 - Math.exp(-(1 / 30) / lag)); } const m = { f, r, y, lf, lr, ly, fov, roll, ...(move ? move(t) : {}) }, w = (F1, R1, Y1) => { const x = p.x + s * F1 - c * R1, z = p.z + c * F1 + s * R1; return [x, Math.max(p.y + Y1, Y(x, z) + .12), z]; }; return { at: w(m.f, m.r, m.y), look: w(m.lf, m.lr, m.ly), fov: m.fov, roll: m.roll }; };
    },
    crowd(most = 9) { let x = 0, z = 0, n = 0; for (const m of window.ARMY.men) if (m.on) { const dx = m.x - P.pos.x, dz = m.z - P.pos.z, d = Math.hypot(dx, dz); if (d < most && d > .5) { x += dx / d; z += dz / d; n++; } } return n ? Math.atan2(x, z) : P.yaw; },
    async until(f, s = 40) { for (let i = 0; i < s * 5 && !f(); i++) { F.one(1 / 60, true); await F.rest(200); } return !!f(); },
    nofan() { S.scene.traverse(o => { if (o.isMesh && o.material?.uniforms?.uTo && o.material.uniforms.uAt) Object.defineProperty(o, 'visible', { get: () => false, set() { } }); /* the ring that shows where he aims */ if (o.isMesh && o.material?.isMeshBasicMaterial && o.material.vertexColors && !o.material.depthTest && o.material.transparent) o.material.colorWrite = false; }); },
  };
}
