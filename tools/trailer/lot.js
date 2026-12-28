// WHAT THE FIGHTS IN THE PARKING LOT SHARE (tools/trailer/shots/lot_*.mjs), on top of santa.js. In warm():  await (await import('/tools/trailer/lot.js')).lot(F)
//   street.html?lot=1&horde=1&arm=...: the real waves' enemies, with their own life and moves; only when and where each one comes is decided here, so that they are in the picture on the beat
//   F.come(id, f, r, o)   one of them (gnome 7, stocking 4, present 4, wreath 3, nutcracker, snowman: so many there are) f metres before him, r to his right, seen from where he stood at the start; it goes for him at once. o.wait = it stands in the circle first. Gives it back (e.h.foe is what gets hit)
//   F.come many: F.crowd9([[id, f, r], ...])     F.aim(yaw)   he and the game's camera look there: 0 = where he looked at the start, + to his left     F.left()  how many still stand     F.beat = seconds of one beat
//   F.here()   from now on f and r count from where he stands now
//   F.press(t, times, long)   the trigger down at these seconds
export async function lot(F) {
  Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.until(() => window.ARM && window.HORDE, 60); F.S.calm = false; F.nofan(); F.brown(); F.run(.6);
  const P = F.P, a0 = P.yaw, o = P.pos.clone(), s = Math.sin(a0), c = Math.cos(a0); F.beat = .42851; F.a0 = a0; F.o9 = o;
  F.spot = (f, r) => [o.x + s * f - c * r, o.z + c * f + s * r];
  F.come = (id, f, r, x = {}) => { const e = HORDE.all.find(e => e.id === id && !e.on); if (!e) return null; const [X, Z] = F.spot(f, r); e.on = true; e.dead = false; e.old = e.sunk = 0; e.y0 = null; e.struck = false; e.turn = !x.wait; e.h.fresh(X, Z, Math.atan2(P.pos.x - X, P.pos.z - Z)); return e; };
  F.here = () => o.copy(P.pos);
  F.crowd9 = l => l.map(q => F.come(...q));
  F.aim = y => { P.yaw = a0 + y; F.H.C.face(a0 + y + Math.PI); };
  F.left = () => HORDE.all.filter(e => e.on && !e.dead).length; F.fell = () => HORDE.all.filter(e => e.on && e.dead).length;
  // nothing that flies about comes between the lens and his head (the producer, Dec 28): such a piece is not drawn in that picture
  { const T = F.T, h = F.V(), e = F.V(), p = F.V(), m = new T.Matrix4(), none = new T.Matrix4().makeScale(0, 0, 0), old = F.S.scene.onBeforeRender; F.free = .42; F.S.scene.onBeforeRender = (r, sc, cam, ...a) => { old?.call(sc, r, sc, cam, ...a); if (!cam.isPerspectiveCamera) return; F.H.B.bones.mixamorig_Head.getWorldPosition(h); h.y += .12; e.setFromMatrixPosition(cam.matrixWorld); h.sub(e); const far = h.length(); h.divideScalar(far); for (const o of sc.children) { if (!o.isInstancedMesh || !o.visible || !o.count || !o.userData.noShadow || !o.material.vertexColors || o.material.transparent) continue; let any = false; for (let i = 0; i < o.count; i++) { o.getMatrixAt(i, m); p.setFromMatrixPosition(m).sub(e); const d = p.dot(h); if (d <= 0 || d > far + .1) continue; /* nor a slab right on the lens */ if (d < 1.1 || p.addScaledVector(h, -d).length() < F.free * d / far + .10) { o.setMatrixAt(i, none); any = true; } } if (any) o.instanceMatrix.needsUpdate = true; } }; }
  F.press = (t, l, long = .12) => { const up = l.some(k => t >= k && t < k + long); if (up !== !!F.held) F.key('KeyF', F.held = up); };
}
