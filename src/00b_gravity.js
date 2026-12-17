// ---------------------------------------------------------------- THE GRAVITY FIELD, GF (his, build 224: "this entire game is gonna jump between flat
// worlds, cube worlds, maybe spherical worlds, maybe worlds where the gravity inverts from one plane to another -- it needs to be on a switch and be
// geometrically versatile"). ONE place says which way is UP anywhere in the current world: gravUp(pos) -> a unit vector (+ GF.g, its strength).
// The kinds, on a switch (gravSet, or ?grav=flat|cube|sphere|planes|invert):
//   FLAT   +Y everywhere -- today's game, and the default. In FLAT nothing below runs: gravTick returns at once, so the game is exactly as before.
//   CUBE   a cube planet (centre c, half size h): up = the normal of the face she is over = the axis where (pos - c) sticks out most. Running off an
//          edge the dominant axis flips and up turns 90 deg onto the next face -- "Mario Galaxy, but cubic" (the cube.html prototype's rule).
//   SPHERE up = away from the centre.
//   PLANES two parallel floors (axis, at a and b): up = away from the NEARER one -- walk to the middle and fall to the other side.
//   INVERT one axis, flipped by a switch (GF.inv) -- a trigger or a zone volume flips it.
// UP IS SMOOTHED: GF.up turns toward the field's up at GF.rate, and everything tangent that should keep going -- her velocity, her heading,
// the camera's forward (registered with gravCarry) -- is CARRIED by the same rotation each frame (parallel transport), so a run continues round
// an edge and the camera rolls with her instead of snapping. GF.q = that frame's rotation, GF.frame = a basis with Y = the smoothed up.
// (Step 1 of the plan: the module + the FLAT no-op. Next the player / camera work in this local up frame, then the CUBE ZONE.)
const GF = { kind: 'flat', g: 1, rate: 9, inv: false,
  cube: { c: new THREE.Vector3(0, 0, 0), h: 20, r: 0 }, hs: 20, sphere: { c: new THREE.Vector3(0, 0, 0) }, planes: { axis: 1, a: 0, b: 40 },
  up: new THREE.Vector3(0, 1, 0), want: new THREE.Vector3(0, 1, 0), q: new THREE.Quaternion(), frame: new THREE.Quaternion(), carry: [] };
const GRAVKINDS = ['flat', 'cube', 'sphere', 'planes', 'invert'];
const _gv = new THREE.Vector3(), _gq = new THREE.Quaternion(), _gm = new THREE.Matrix4(), _gx = new THREE.Vector3(), _gz = new THREE.Vector3();
// the field's own up at pos (unsmoothed)
function gravUp(pos, out = new THREE.Vector3()) {
  switch (GF.kind) {
    case 'cube': { if (GF.orb) { const k = orbOwnerAt(pos); if (k === 'world') return out.set(0, 1, 0); orbDist(GF.orb.bodies[k], pos, out); return out; } if (GF.cube.r > 0) { gravRC(pos, out); return out; } const d = _gv.subVectors(pos, GF.cube.c), ax = Math.abs(d.x), ay = Math.abs(d.y), az = Math.abs(d.z);
      if (ax >= ay && ax >= az) return out.set(Math.sign(d.x) || 1, 0, 0); if (ay >= az) return out.set(0, Math.sign(d.y) || 1, 0); return out.set(0, 0, Math.sign(d.z) || 1); }
    case 'sphere': { out.subVectors(pos, GF.sphere.c); return out.lengthSq() > 1e-8 ? out.normalize() : out.set(0, 1, 0); }
    case 'planes': { const P = GF.planes, v = pos.getComponent(P.axis), s = v - P.a < P.b - v ? 1 : -1; return out.set(0, 0, 0).setComponent(P.axis, s); }
    case 'invert': return out.set(0, GF.inv ? -1 : 1, 0);
    default: return out.set(0, 1, 0);
  }
}
// (build 297, his spec: "two planes, each with its normal, and a GRADIENT based on the edge -- 50% of the way over, the vector is 45 deg from both")
// THE ROUNDED CUBE FIELD (GF.cube.r > 0; the cube zone): the planet is an inner box of half size h - r, rounded by r. q = the closest point on the
// inner box to her, UP = normalize(p - q): on a face it is that face's normal, over an edge it turns from one normal to the other by how far round
// she is, at a corner it blends all three -- one continuous function of position, so nothing can hand over or wrap. Her height = |p - q| - r.
// gravRC(pos, up) -> s, the offset of the TANGENT PLANE under her from the centre (the plane her local frame's y = 0 sits on: s = UP.q + r).
// The old axis field (gravUpAxis) is kept for the r = 0 kinds (the voxel planet) and for the flyers, who fly in whole face frames.
const _grc = new THREE.Vector3();
// (rubik, 05n) A TURNING LAYER: while GF.turn.on, the half-space past the seam plane (T.L x (p - c)[T.ax] > T.lim -- a turn about that axis never changes it)
// is the static field TURNED by the layer's angle T.q: her floor there IS the turning tiles' surface (up and height rotate with it), one continuous rule.
GF.turn = null; const _grt = new THREE.Vector3();
function gravRC(pos, up) { const T = GF.turn; if (T && T.on) { const d = _grt.subVectors(pos, T.c); if (T.L * d.getComponent(T.ax) > T.lim) { d.applyQuaternion(T.qi).add(T.c); const s = gravRC0(d, up); up.applyQuaternion(T.q); return s; } }
  return gravRC0(pos, up); }
function gravRC0(pos, up) { const c = GF.cube.c, hi = GF.cube.h - GF.cube.r, d = _grc.subVectors(pos, c);
  const qx = Math.max(-hi, Math.min(hi, d.x)), qy = Math.max(-hi, Math.min(hi, d.y)), qz = Math.max(-hi, Math.min(hi, d.z));
  up.set(d.x - qx, d.y - qy, d.z - qz); const L = up.length();
  if (L < 1e-6) { const ax = Math.abs(d.x), ay = Math.abs(d.y), az = Math.abs(d.z); /* deep inside the inner box: the nearest face */
    if (ax >= ay && ax >= az) up.set(Math.sign(d.x) || 1, 0, 0); else if (ay >= az) up.set(0, Math.sign(d.y) || 1, 0); else up.set(0, 0, Math.sign(d.z) || 1); }
  else up.divideScalar(L);
  GF.rcH = L - GF.cube.r; return up.x * qx + up.y * qy + up.z * qz + GF.cube.r; }
function gravUpAxis(pos, out = new THREE.Vector3()) { if (GF.kind !== 'cube') return gravUp(pos, out); const d = _gv.subVectors(pos, GF.cube.c), ax = Math.abs(d.x), ay = Math.abs(d.y), az = Math.abs(d.z);
  if (ax >= ay && ax >= az) return out.set(Math.sign(d.x) || 1, 0, 0); if (ay >= az) return out.set(0, Math.sign(d.y) || 1, 0); return out.set(0, 0, Math.sign(d.z) || 1); }
const gravRound = () => GF.kind === 'cube' && GF.cube.r > 0;
// which CUBE face pos is over: 0 +x, 1 -x, 2 +y, 3 -y, 4 +z, 5 -z (the BoxGeometry material order)
function gravFace(pos) { const u = gravUpAxis(pos, _gv); return u.x > .5 ? 0 : u.x < -.5 ? 1 : u.y > .5 ? 2 : u.y < -.5 ? 3 : u.z > .5 ? 4 : 5; }
// a frame (quaternion) whose Y is `up`: for an axis up it is an exact signed permutation of the world axes, so a cell grid stays a cell grid in it
function gravFrame(up, out = new THREE.Quaternion()) {
  _gx.set(1, 0, 0); if (Math.abs(up.x) > .9) _gx.set(0, 0, 1); // a reference axis not along up
  _gz.crossVectors(_gx, up).normalize(); _gx.crossVectors(up, _gz).normalize();
  return out.setFromRotationMatrix(_gm.makeBasis(_gx, up, _gz)); }
// tangent vectors to carry round with the up (her velocity / heading, the camera's forward): gravCarry(v, keepTangent)
function gravCarry(v, tangent = false) { GF.carry.push({ v, tangent }); return v; }
// the switch: gravSet('cube', { c, h }) etc. Snaps the smoothed up to the field at `at` (her position) so a level starts upright.
function gravSet(kind, o = {}, at = null) {
  GF.kind = GRAVKINDS.includes(kind) ? kind : 'flat';
  if (o.c) (GF.kind === 'sphere' ? GF.sphere : GF.cube).c.copy(o.c); if (o.h) GF.cube.h = o.h; if (o.planes) Object.assign(GF.planes, o.planes);
  if (o.inv !== undefined) GF.inv = !!o.inv; if (o.g) GF.g = o.g; if (o.r !== undefined) GF.cube.r = o.r; GF.hs = GF.cube.h;
  if (at) gravUp(at, GF.up); else GF.up.set(0, 1, 0);
  if (at && gravRound()) GF.hs = gravRC(at, GF.up); /* (build 297) the tangent plane under her */
  GF.want.copy(GF.up); GF.q.identity(); gravFrame(GF.up, GF.frame);
  if (GF.kind !== 'flat') { GF.Qd.copy(GF.frame); if (gravAxisUp(GF.up)) snapQ(GF.Qd); /* (build 297) over a rounded edge the frame is not an axis permutation */ GF.Qv.copy(GF.Qd); GF.Qc.copy(GF.Qd); GF.camT = 9; } else { GF.Qd.identity(); GF.Qv.identity(); GFROOT.matrix.identity(); GFROOT.matrixWorldNeedsUpdate = true; }
  if (at) gfL(at, GF.L); GF.lastW.set(0, 0, 0); // (build 262) a deliberate placement is not a teleport
  gfL(camera.position, GF.camP); GF.camQ.copy(GF.Qd).invert().multiply(camera.quaternion); }
// ---- STEP 2 (build 226): HER CONTROLLER IN THE LOCAL UP. The game's own player code (07_player / 10_update: run, jump, flips, dodge, melee,
// weapons, the camera) is written for +Y up. In any other field it runs UNCHANGED in the LOCAL FRAME of where she stands:
//   * GF.Qd -- the DISCRETE frame (for an axis field a signed permutation, exact): local = Qd^-1 (world - c) - (0, h, 0), so the face she is on is
//     the plane y = 0 (the game's own floor) and +Y is its up. Crossing to a new face Qd turns by the same 90 deg as the up (Qd = T Qd): her local
//     velocity, yaw and camera yaw stay exactly as they were -- the parallel transport -- and only her local POSITION is re-expressed.
//   * gravTick (top of update): world -> local for her, the camera back to its local pose; GF.local = true -- the world queries she makes
//     (overlaps, cellAt, groundUnder / floorBelow) map local <-> world while it is on. gravOut (after the camera): back to world, GF.local = false.
//   * THE VIEW: her model (root, under GFROOT) and the camera are drawn through F = T(her world pos) * Qv * T(-her local pos): pivoted on her, with
//     Qv a SMOOTHED copy of Qd -- going over an edge the camera and her body roll round in ~.2 s while the physics turned at once.
// FLAT: Qd = Qv = identity, gravTick / gravOut return at once, GFROOT stays the identity -- the game exactly as before.
Object.assign(GF, { Qd: new THREE.Quaternion(), Qv: new THREE.Quaternion(), local: false, L: new THREE.Vector3(), camP: new THREE.Vector3(), camQ: new THREE.Quaternion(), viewRate: 8 });
const GFROOT = new THREE.Group(); GFROOT.matrixAutoUpdate = false; scene.add(GFROOT); // her body hangs here (identity in FLAT)
const _gw = new THREE.Vector3(), _gw2 = new THREE.Vector3(), _gqi = new THREE.Quaternion(), _gF = new THREE.Matrix4(), _gT = new THREE.Matrix4(), _gs = new THREE.Vector3(1, 1, 1);
const gfH = () => GF.kind === 'cube' ? GF.hs : 0, /* (build 297) GF.hs: the tangent plane's offset (the face's h, or over a rounded edge the plane under her) */ gfC = () => GF.kind === 'cube' ? GF.cube.c : GF.kind === 'sphere' ? GF.sphere.c : _gzero;
const _gzero = new THREE.Vector3();
function gfW(L, out = new THREE.Vector3()) { return out.copy(L).setY(L.y + gfH()).applyQuaternion(GF.Qd).add(gfC()); }        // local point -> world
function gfL(W, out = new THREE.Vector3()) { out.copy(W).sub(gfC()).applyQuaternion(_gqi.copy(GF.Qd).invert()); out.y -= gfH(); return out; } // world -> local
function gravPt(v) { return GF.local ? gfW(v, new THREE.Vector3()) : v; }         // a point she computed, as the world needs it
function gravDir(d) { if (GF.kind !== 'flat') d.applyQuaternion(GF.Qd); return d; } // a direction she computed (local), into the world
function gravDirV(v) { return GF.kind === 'flat' ? v : _gw2.copy(v).applyQuaternion(GF.Qv); } // a world offset that should follow her up (the sun)
function snapQ(q) { _gm.makeRotationFromQuaternion(q); const e = _gm.elements; for (const i of [0, 1, 2, 4, 5, 6, 8, 9, 10]) e[i] = Math.round(e[i]); return q.setFromRotationMatrix(_gm); }
// the world queries, local while GF.local: a box / point / column goes out to the world and the answer comes back
function gravOverlaps(a, b, c, d, e, f, out, fn) { GF.local = false; GF.noBody = GF.kind === 'cube' && !(GF.orb && GF.orb.own === 'world'); GF.noBodyI = GF.orb ? 'all' : undefined; /* (orbit) no cube's BOX is solid to her in her frame (a turned frame inflated the other cube's box: a 3.8 m shove); their real rounded shape takes her over instead (gravOrbit: TOUCH) */ // (build 265) her own planet's body is not a box to her: its face is her floor (y = 0)
  gravBoxMap(a, b, c, d, e, f, gfW); /* (build 297) all 8 corners: over a rounded edge the frame is turned off the axes (exact on a face) */
  fn(_gbx[0], _gbx[1], _gbx[2], _gbx[3], _gbx[4], _gbx[5], out);
  const rd = v => Math.round(v * 1e6) / 1e6; // (build 265) exact: a turned frame left ~1e-14 slivers -- a box 'overlapping' her by nothing
  for (let o = 0; o < out.length; o += 6) { gravBoxMap(out[o], out[o + 1], out[o + 2], out[o + 3], out[o + 4], out[o + 5], gfL);
    for (let i = 0; i < 6; i++) out[o + i] = rd(_gbx[i]); }
  GF.local = true; GF.noBody = false; return out; }
const _gOV = [], _gbx = [0, 0, 0, 0, 0, 0], _gbc = new THREE.Vector3();
function gravBoxMap(a, b, c, d, e, f, map) { _gbx[0] = _gbx[1] = _gbx[2] = Infinity; _gbx[3] = _gbx[4] = _gbx[5] = -Infinity;
  for (let i = 0; i < 8; i++) { map(_gbc.set(i & 1 ? d : a, i & 2 ? e : b, i & 4 ? f : c), _gbc);
    _gbx[0] = Math.min(_gbx[0], _gbc.x); _gbx[1] = Math.min(_gbx[1], _gbc.y); _gbx[2] = Math.min(_gbx[2], _gbc.z); _gbx[3] = Math.max(_gbx[3], _gbc.x); _gbx[4] = Math.max(_gbx[4], _gbc.y); _gbx[5] = Math.max(_gbx[5], _gbc.z); } }
const gravAxisUp = u => Math.max(Math.abs(u.x), Math.abs(u.y), Math.abs(u.z)) > 1 - 1e-9;
function gravFloor(x, z, y) { overlaps(x - .02, y - 40, z - .02, x + .02, y + .3, z + .02, _gOV); let top = voxDeep() ? y - 40 : 0; /* (build 252) the voxel planet has no floor at the face (02b) */ for (let o = 0; o < _gOV.length; o += 6) if (_gOV[o + 4] <= y + .3) top = Math.max(top, _gOV[o + 4]); return top; }
function gravCellAt(x, y, z) { gfW(_gw.set(x, y, z), _gw); return cells.get(key(Math.floor(_gw.x / CELL), Math.floor(_gw.y / CELL), Math.floor(_gw.z / CELL))) || voxAt(_gw.x, _gw.y, _gw.z); }
// (build 237, his: "I run over the edge to a new face, stand there... and find myself on the previous side") HYSTERESIS: a CUBE face only hands over
// once the new face's axis leads the current one by GF.hyst m -- right on an edge (standing, landing, a jump) the choice can never flicker back
GF.hyst = .35;
function gravSwitchOk(pos, want, cur) { if (GF.kind !== 'cube') return true; const d = _gw.subVectors(pos, GF.cube.c); return Math.abs(d.dot(want)) > Math.abs(d.dot(cur)) + GF.hyst; }
// top of update(): her (world) state into the local frame of the face she is over
function gravTick(dt, P) {
  if (GF.mover) GF.mover(dt, P);     // (rubik, 05n) a moving body under her: it carries her (pos, velocity, frame) here, the one place her frame is written, before the field reads it
  if (GF.orb) gravOrbit(dt, P);           // (build 3xx) ?sb=orbit: which body owns her (the flat world or a cube); capture / escape
  if (GF.kind === 'flat') return;
  gravRescue(P, dt);                       // (build 290) the safety net: NaN / far off the planet / lost in the air -> back on her last safe spot
  gravTpCheck(P.pos, 'between frames');   // (build 262) something outside her own movement moved her
  GF.startW.copy(P.pos);
  if (gravRound()) return gravTickRound(dt, P);    // (build 297) the rounded cube: no faces, no hand-overs, no wraps
  const wrapped = GF.kind === 'cube' && GF.attach.on && P.grounded ? gravWrap(P) : false; // (build 265) ATTACHED: on the ground the face only changes by an EDGE WRAP
  gravUp(P.pos, GF.want); _gv.set(0, 1, 0).applyQuaternion(GF.Qd);
  if (!wrapped && !(GF.kind === 'cube' && GF.attach.on && P.grounded) && GF.want.dot(_gv) < .5 && gravSwitchOk(P.pos, GF.want, _gv)) { // the field's pick: only in the AIR _gq.setFromUnitVectors(_gv, GF.want); GF.Qd.premultiply(_gq); snapQ(GF.Qd); // over an edge: the frame turns with the up
    // (build 244) THE EDGE LAUNCH: her WORLD velocity is kept through the turn, so the speed she ran OUT over the edge is now speed UP off the new face;
    // it is boosted, and gravity holds off for a beat (graceT) -- she sails up and arcs over onto it
    GF.camFrom.copy(GF.Qc); GF.camT = 0; // (build 245) the camera starts its slow, eased roll from wherever it is
    gravFrameChanged(P);
    const out = P.vel.dot(GF.want); if (GF.launch.on && out > GF.launch.min) { P.vel.addScaledVector(GF.want, out * (GF.launch.boost - 1)); GF.graceT = GF.launch.grace; P.grounded = false; } }
  GF.graceT = Math.max(0, (GF.graceT || 0) - dt);
  const L0 = _gw.copy(GF.L);
  gfL(P.pos, P.pos); P.vel.applyQuaternion(_gqi.copy(GF.Qd).invert());
  const shift = _gw.subVectors(P.pos, L0);                     // (non-zero only when her local position was re-expressed, or the world moved her)
  { camLook.add(shift); camPos.add(shift); if (TPS.look) TPS.look.add(shift); wrCamShift(shift); /* (build 280) the wall-run camera's springs (07b) */ }
  camera.position.copy(GF.camP).add(shift); camera.quaternion.copy(GF.camQ); camera.up.set(0, 1, 0); camera.updateMatrixWorld();
  GF.Qv.slerp(GF.Qd, 1 - Math.exp(-GF.viewRate * dt)); GF.up.set(0, 1, 0).applyQuaternion(GF.Qv);
  gravCamTick(dt, P);
  GF.local = true; GF.dbgL0 = P.pos.toArray().map(v => +v.toFixed(2)); GF.dbgV0 = P.vel.toArray().map(v => +v.toFixed(2)); GF.dbgG0 = P.grounded;
}
// (build 297) THE ROUNDED CUBE, per frame (gravTick's cube path when GF.cube.r > 0):
//   * UP = the continuous field at her position (gravRC). Her frame Qd turns by the SMALLEST rotation from its old up to UP -- that rotation is the
//     parallel transport: her local velocity, heading, camera yaw and stick all stay what they were, so a held stick goes straight over an edge.
//   * her local y = 0 is the tangent plane under her (GF.hs): her local y IS her height above the rounded surface; re-laid every frame.
//   * on a flat face the frame is put back onto the world axes (gravTwist: a turn about her up that she and the camera do not see), so the face
//     blocks collide exactly; a corner's spherical patch can leave it turned.
//   * her body follows UP through Qv (GF.rc.body, ~.07 s), the camera's up eases toward it through Qc (GF.rc.cam). Numbers on GF.rc.
GF.rc = { body: 14, cam: 5, vmax: 26, lift: 0, liftMin: 3, edgeIn: 1.5 };
// (build 298, his on 297: "running / jumping off the edge you can't get as much height -- bring it back up a little") THE EDGE LIFT: the moment she
// leaves the surface near an edge (on the rounding, or within GF.rc.edgeIn m of it) at speed (> liftMin m/s), once per airtime, she gets GF.rc.lift x
// her speed as a push out along UP; all her tangential speed is kept (the curving field turns it into the arc). Set by the CUBE FLOAT switch (05e).
function gravEdgeLift(P) { const was = GF.wasG; GF.wasG = P.grounded; if (P.grounded) { GF.liftUsed = false; return; }
  if (!was || GF.liftUsed || !(GF.rc.lift > 0)) return; GF.liftUsed = true;
  const d = _gw.subVectors(P.pos, GF.cube.c), lim = GF.cube.h - GF.cube.r - GF.rc.edgeIn; let n = 0; for (const k of ['x', 'y', 'z']) if (Math.abs(d[k]) > lim) n++;
  const sp = P.vel.length(); if (n >= 2 && sp > GF.rc.liftMin) { gravRC(P.pos, _gw2); P.vel.addScaledVector(_gw2, GF.rc.lift * sp); /* (build 315) gravRC RETURNS the plane offset and writes UP into its 2nd arg: 301 added the number as a vector -> NaN (the wasp NaN, the white screen) */ GF.liftN = (GF.liftN || 0) + 1; } }
const _gtq = new THREE.Quaternion(), _gtx = new THREE.Vector3(), _gta = new THREE.Vector3();
function gravTickRound(dt, P) {
  const O = GF.orb, onWorld = O && O.own === 'world';
  if (!onWorld) gravEdgeLift(P); /* (build 298) world velocity, before the frame turns */
  if (onWorld) GF.want.set(0, 1, 0); else gravRC(P.pos, GF.want); _gv.set(0, 1, 0).applyQuaternion(GF.Qd);
  if (GF.want.dot(_gv) < 1 - 1e-12) { _gq.setFromUnitVectors(_gv, GF.want);
    if (O) { const a = Math.acos(Math.max(-1, Math.min(1, GF.want.dot(_gv)))); O.angV = Math.min(O.turn, Math.max(O.angV || 0, a > .35 ? 0 : a / dt) + O.turnAcc * dt); /* (orbit) a CAPTURE turn eases in (angular acceleration O.turnAcc) and is capped at O.turn rad/s */
      const mx = O.angV * dt; if (a > mx) _gq.slerp(_gtq.identity(), 1 - mx / a); else O.angV = Math.min(O.angV, a / dt); }
    GF.Qd.premultiply(_gq).normalize(); }
  _gv.set(0, 1, 0).applyQuaternion(GF.Qd);
  if (gravAxisUp(_gv)) { _gtx.set(1, 0, 0).applyQuaternion(GF.Qd); const ax = Math.abs(_gtx.x), ay = Math.abs(_gtx.y), az = Math.abs(_gtx.z);
    _gta.set(0, 0, 0); if (ax >= ay && ax >= az) _gta.x = Math.sign(_gtx.x); else if (ay >= az) _gta.y = Math.sign(_gtx.y); else _gta.z = Math.sign(_gtx.z);
    if (onWorld && _gv.y > .5) _gta.set(1, 0, 0); /* (orbit) escaping: back onto the WORLD's own axes, so the frame can become the identity (flat) */
    if (_gtx.dot(_gta) < -1 + 1e-6) gravTwist(P, _gtq.setFromAxisAngle(_gv, Math.PI)); else if (_gtx.dot(_gta) < 1 - 1e-9) gravTwist(P, _gtq.setFromUnitVectors(_gtx, _gta)); snapQ(GF.Qd); }
  GF.hs = gravPlane(P.pos); GF.up.set(0, 1, 0).applyQuaternion(GF.Qd);
  const L0 = _gw.copy(GF.L);
  gfL(P.pos, P.pos); P.vel.applyQuaternion(_gqi.copy(GF.Qd).invert());
  const shift = _gw.subVectors(P.pos, L0);
  { camLook.add(shift); camPos.add(shift); if (TPS.look) TPS.look.add(shift); wrCamShift(shift); GF.ccLand.add(shift); /* (build 614) the landing look's point is in this frame too (an orbit HOP re-expresses her by metres) */ }
  camera.position.copy(GF.camP).add(shift); camera.quaternion.copy(GF.camQ); camera.up.set(0, 1, 0); camera.updateMatrixWorld();
  GF.Qv.slerp(GF.Qd, 1 - Math.exp(-GF.rc.body * dt)); GF.Qc.slerp(GF.Qd, 1 - Math.exp(-GF.rc.cam * dt)); GF.camT = 9; GF.edgeK = 0;
  GF.local = true; }
// THE PLANE UNDER HER, in her frame: her local y = U.(p - c) - hs must be her HEIGHT above the body that owns her (U = her frame's up). On a cube with
// her frame on its field this is gravRC's offset; during an orbit capture / escape turn (U lagging the field) it still gives her true height.
function gravPlane(p) { const U = _gpU.set(0, 1, 0).applyQuaternion(GF.Qd), d = _gpD.subVectors(p, GF.cube.c), up = _gpV;
  const h = GF.orb && GF.orb.own === 'world' ? p.y - GF.orb.y0 : (gravRC(p, up), GF.rcH); return U.dot(d) - h; }
const _gpU = new THREE.Vector3(), _gpD = new THREE.Vector3(), _gpV = new THREE.Vector3();
// ---- (build 3xx, his: "little cubes IN THE REGULAR WORLD... a sphere of INFLUENCE: get into its orbit, you're pulled toward it and ROTATE onto it; jetpack
// out of its influence to get off; with the flat world and one cube above it you never really escape the cube unless you jetpack close enough to the flat
// world, then its gravity overtakes you") GRAVITY BODIES -- step 1, ?sb=orbit (05e): the FLAT WORLD and ONE rounded cube.
//   * each body pulls with w = strength x smoothstep over its influence: the world full below O.ceil, none above O.ceil + O.band; the cube full within
//     O.R - O.B m of its surface, none beyond O.R.
//   * ONE OWNER: the body pulling hardest; another takes over only when it pulls O.hyst x harder (no flicker at a boundary), and never while she stands.
//     Nobody pulling (above the ceiling, out of the cube's reach) = the last owner's weak pull (O.drift), so nobody is ever lost.
//   * while the WORLD owns her GF.kind is 'flat': the whole game exactly as ever. CAPTURE: the kind turns 'cube' with her frame still upright, then
//     the frame turns onto the cube at O.turn rad/s (gravTickRound, rate-limited): the same parallel transport as an edge -- her momentum, heading,
//     held stick and camera all carry. ESCAPE: the world owns her again; her frame turns back upright the same way, and once frame, body and camera
//     are all upright the kind goes back to 'flat' (nothing to see: they already are).
GF.orb = null;
const GIFE = { on: (() => { try { return localStorage.getItem('santa.gife') !== '0'; } catch (e) { return true; } })() };
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'GRAVITY HANDOFF: ' + (GIFE.on ? 'IF-ELSE (always exactly one body, full pull)' : 'OLD (faded at the edge, weak drift between)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); GIFE.on = !GIFE.on; try { localStorage.setItem('santa.gife', GIFE.on ? '1' : '0'); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
// (step 2) O.bodies = the cubes ({ c, h, r }); an owner is 'world' or a body's index. GF.cube is always the cube she is (or was last) in the frame of.
function orbDist(B, p, up) { const hi = B.h - B.r, d = _gpD.subVectors(p, B.c), qx = Math.max(-hi, Math.min(hi, d.x)), qy = Math.max(-hi, Math.min(hi, d.y)), qz = Math.max(-hi, Math.min(hi, d.z));
  const v = (up || _gpV).set(d.x - qx, d.y - qy, d.z - qz), L = v.length(); if (L > 1e-6) v.divideScalar(L); else v.set(0, 1, 0); return L - B.r; }
function orbW(p, who) { const O = GF.orb; if (who === 'world') { const y = p.y - O.y0; return y <= O.ceil ? 1 : y >= O.ceil + O.band ? 0 : 1 - gravSS((y - O.ceil) / O.band); }
  const d = orbDist(O.bodies[who], p); return O.gC * (d <= O.R - O.B ? 1 : d >= O.R ? 0 : 1 - gravSS((d - (O.R - O.B)) / O.B)); }
const gravSS = t => t * t * (3 - 2 * t);
function orbOwnerAt(p) { const O = GF.orb; let best = 'world', bw = orbW(p, 'world'); O.bodies.forEach((B, i) => { const w = orbW(p, i); if (w > bw) { bw = w; best = i; } }); return best; }
function gravOrbit(dt, P) { const O = GF.orb, bad = v => !isFinite(v.x + v.y + v.z);
  if (bad(P.pos) || bad(P.vel)) { P.pos.copy(P.safe && !bad(P.safe) ? P.safe : O.home); P.vel.set(0, 0, 0); orbFlat(true); gravTpNote(0, 'RESCUE NaN (orbit)'); return; }
  const ws = O.bodies.map((B, i) => orbW(P.pos, i)), ww = orbW(P.pos, 'world'), wOf = k => k === 'world' ? ww : ws[k]; O.ww = ww; O.ws = ws; O.wc = O.own === 'world' ? Math.max(0, ...ws) : ws[O.own];
  if (!P.grounded) { let cand = null, cw = 0; for (const k of ['world', ...ws.keys()]) if (k !== O.own && wOf(k) > cw) { cw = wOf(k); cand = k; }   /* the strongest OTHER body */
    if (cand !== null && cw > O.hyst * wOf(O.own) && cw > .05) orbTake(cand, P);
    else O.bodies.forEach((B, k) => { if (k !== O.own && O.own !== k && orbDist(B, P.pos) < O.touch) orbTake(k, P); }); }   /* TOUCH: within O.touch m of a cube that does not own her, it does -- she can never pass into one */
  O.wOwn = GIFE.on ? 1 : Math.max(O.drift, Math.min(1, O.own === 'world' ? ww : ws[O.own] / O.gC));   /* (Dec 9, his: "an if-else ... there can't be a limbo state") IF-ELSE: the owner ALWAYS pulls in full -- the old fade over the
     influence edge + the weak O.drift past it floated her. Who owns her still changes on the weights (the strongest other body, O.hyst x), so a gap nobody reaches
     keeps the LAST owner at full g: she falls back to it. The hand-off stays smooth: the direction turns at O.turn rad/s (gravTickRound), the size never dips. */
  O.gMin = Math.min(O.gMin ?? 9, O.wOwn);
  if (O.own === 'world' && GF.kind === 'cube') { const a = q => 2 * Math.acos(Math.min(1, Math.abs(q.w)));     /* the escape turn done: back to flat */
    if (a(GF.Qd) < .01 && a(GF.Qv) < .01 && a(GF.Qc) < .01) orbFlat(false); } }
function orbTake(who, P) { const O = GF.orb, from = O.own; O.own = who; O.switches = (O.switches || 0) + 1;
  O.log.push((who === 'world' ? 'ESCAPE' : from === 'world' ? 'CAPTURE ' + who : 'HOP ' + from + '->' + who) + ' at ' + P.pos.toArray().map(v => v.toFixed(1)).join(',')); if (O.log.length > 12) O.log.shift();
  if (who !== 'world') { const B = O.bodies[who]; GF.cube.c.copy(B.c); GF.cube.h = B.h; GF.cube.r = B.r; }   /* a cube -> cube HOP: her frame carries on, gravTickRound re-expresses her (+ the camera) in the new cube's coords */
  if (who !== 'world' && GF.kind === 'flat') { GF.kind = 'cube'; GF.Qd.identity(); GF.Qv.identity(); GF.Qc.identity(); GF.hs = gravPlane(P.pos);   /* her frame still upright */
    const t = _gw.set(0, -GF.hs, 0).sub(GF.cube.c);                       /* flat world coords -> this frame: a pure translation (Qd = I) */
    for (const v of [camLook, camPos, TPS.look, typeof WRC !== 'undefined' && WRC.look, typeof WRC !== 'undefined' && WRC.pos]) if (v && v.isVector3) v.add(t);
    gfL(P.pos, GF.L); gfL(camera.position, GF.camP); GF.camQ.copy(camera.quaternion); GF.lastW.set(0, 0, 0); GF.camT = 9; GF.ccK = 0; GF.ccHas = false; } }
function orbFlat(hard) { const O = GF.orb; if (GF.kind === 'cube') { const t = _gw.set(0, GF.hs, 0).add(GF.cube.c);   /* this frame's coords -> flat world coords */
    for (const v of [camLook, camPos, TPS.look, typeof WRC !== 'undefined' && WRC.look, typeof WRC !== 'undefined' && WRC.pos]) if (v && v.isVector3) v.add(t); }
  GF.kind = 'flat'; O.own = 'world'; GF.Qd.identity(); GF.Qv.identity(); GF.Qc.identity(); GF.up.set(0, 1, 0); GF.local = false; GF.hs = GF.cube.h;
  GFROOT.matrix.identity(); GFROOT.matrixWorldNeedsUpdate = true; GFROOT.updateMatrixWorld(true); camera.up.set(0, 1, 0);
  if (hard) { camLook.copy(player.pos); camPos.copy(player.pos); } }
// (build 297) a turn R (world, about her up) of her frame that changes NOTHING you see: every local thing turns back by the same amount
const _gtl = new THREE.Quaternion(), _gti = new THREE.Quaternion(), _gtv = new THREE.Vector3();
function gravTwist(P, R) { _gtl.copy(GF.Qd).invert().multiply(R).multiply(GF.Qd); _gti.copy(_gtl).invert();   // the same turn in her local frame, and its undo
  const dir = v => v && v.isVector3 && v.applyQuaternion(_gti), pt = dir; /* a local point turns about the frame's own up line (gfL: local' = turn x local, y kept) */
  const da = (_gtv.set(0, 0, 1).applyQuaternion(_gti), Math.atan2(_gtv.x, _gtv.z)), yaw = a => a + da;
  P.yaw = yaw(P.yaw); camYaw = yaw(camYaw); if (P.combatYaw !== undefined) P.combatYaw = yaw(P.combatYaw); if (P.mel && P.mel.h !== undefined) P.mel.h = yaw(P.mel.h);
  for (const v of [P.rollDir, P.slideDir, P.swingDir, P.evadeDir, aimW]) dir(v);
  for (const v of [GF.L, camPos, camLook, TPS.look, GF.camP, GF.ccLand, GF.lookL, typeof WRC !== 'undefined' && WRC.look, typeof WRC !== 'undefined' && WRC.pos]) pt(v);
  GF.camQ.premultiply(_gti); GF.Qd.premultiply(R); GF.Qv.multiply(_gtl); GF.Qc.multiply(_gtl);
  gravFrameChanged(P, P.gndY); GF.twistN = (GF.twistN || 0) + 1; }
// after the camera is placed: her state back to the world; the view (her body + the camera) drawn through F
function gravOut(P) {
  if (GF.kind === 'flat') return;
  GF.L.copy(P.pos); const W = gfW(P.pos, _gw2);
  _gF.makeTranslation(W.x, W.y, W.z).multiply(_gT.makeRotationFromQuaternion(GF.Qv)).multiply(_gT.makeTranslation(-P.pos.x, -P.pos.y, -P.pos.z));
  GFROOT.matrix.copy(_gF); GFROOT.matrixWorldNeedsUpdate = true; GF.pose = false; GFROOT.updateMatrixWorld(true); // (build 240) the pose window closes: the world matrices under it are real again
  GF.camP.copy(camera.position); GF.camQ.copy(camera.quaternion);
  _gF.makeTranslation(W.x, W.y, W.z).multiply(_gT.makeRotationFromQuaternion(GF.Qc)).multiply(_gT.makeTranslation(-P.pos.x, -P.pos.y, -P.pos.z)); // (build 245) the CAMERA's own frame (slower than her body)
  camera.position.applyMatrix4(_gF); camera.quaternion.premultiply(GF.Qc); camera.up.set(0, 1, 0).applyQuaternion(GF.Qc);
  if (GF.lookOk) { const lw = _gw.copy(GF.lookL).sub(P.pos).applyQuaternion(GF.Qd).add(W); camera.lookAt(lw); } // (build 264) it swings + rolls with the slow frame, but AIMS at the true point (the landing)
  GF.lookOk = false; gravCamClear(W, P.dtLast || 1 / 60); camera.updateMatrixWorld();
  P.pos.copy(W); P.vel.applyQuaternion(GF.Qd); GF.local = false;
  if (!isFinite(P.pos.x + P.pos.y + P.pos.z + P.vel.x + P.vel.y + P.vel.z)) { P.pos.copy(GF.startW); P.vel.set(0, 0, 0); GF.L.copy(GF.dbgL0 ? _gw.fromArray(GF.dbgL0) : GF.L); gravTpNote(0, 'NaN in her update (undone)'); } /* (build 315) a backstop: nothing non-finite of hers ever reaches the camera / enemies / sound */
  if (gravRound() && P.vel.length() > GF.rc.vmax) P.vel.setLength(GF.rc.vmax); /* (build 297) her speed on a small world is capped */
  { const d = W.distanceTo(GF.startW), v = P.vel.length() * (P.dtLast || .05); if (d > 1 + v * 1.5) { gravTpNote(d, 'in her update (move / collide / hand-over)'); console.warn('TPDBG', JSON.stringify({ L0: GF.dbgL0, V0: GF.dbgV0, g0: GF.dbgG0, L1: GF.L.toArray().map(v => +v.toFixed(2)), g1: P.grounded })); } } // (build 262)
  GF.lastW.copy(W); GF.tpTag = '';
}
// (build 614, his: the camera ended up BEHIND a cube's face during an orbit hop -- 'swing / lift the camera to her side when a body blocks the view')
// THE CLEAR LINE: the line from her head to the camera is sampled against every gravity body (the orbit cubes, or the cube zone's planet); if one
// blocks it the camera is pulled in along that line to just short of the block -- fast in (14/s, so she is never hidden for long), easing back out
// (2.5/s) once the line is clear. A view adjustment only: the camera's own stored pose (GF.camP) is untouched, so nothing drifts.
GF.camK = 1;
const _gcc = new THREE.Vector3(), _gch = new THREE.Vector3(), _gcs = new THREE.Vector3();
function gravCamClear(W, dt) { const B = GF.orb ? GF.orb.bodies : gravRound() ? [GF.cube] : null; if (!B || !B.length) return;
  _gch.set(0, 1.2, 0).applyQuaternion(GF.Qd).add(W); _gcs.subVectors(camera.position, _gch); let hit = 1;
  for (let i = 1; i <= 14 && hit === 1; i++) { const t = .1 + .9 * i / 14; _gcc.copy(_gch).addScaledVector(_gcs, t); for (const b of B) if (orbDist(b, _gcc) < .5) { hit = t; break; } }
  const want = hit < 1 ? Math.max(.12, hit - .1) : 1; GF.camK += (want - GF.camK) * (1 - Math.exp(-(want < GF.camK ? 14 : 2.5) * dt));
  if (GF.camK < .999) camera.position.copy(_gch).addScaledVector(_gcs, GF.camK); }
// (build 235) HER GEAR + HER EFFECTS off the flat world: the launcher hangs under GFROOT beside her (gravToRoot: a world pose -> GFROOT's space);
// effects she makes from her LOCAL position (landing dust, ground hits) go out through puff while GF.fx is on (gravFx); world-down effects that
// should be HER down (the boot jets, the back jet) turn by the view frame (gravVis).
const _grq = new THREE.Quaternion();
function gravToRoot(p, q) { if (GF.kind === 'flat' || GF.pose) return; if (p) GFROOT.worldToLocal(p); if (q) q.premultiply(_grq.copy(GF.Qv).invert()); }
function gravVis(v) { return GF.kind === 'flat' || GF.pose ? v : v.applyQuaternion(GF.Qv); }
function gravFx(fn) { if (!GF.local) return fn(); GF.fx = true; try { fn(); } finally { GF.fx = false; } }
// (build 238) run fn with HER in her local frame from outside update's local window (input handlers: the RB grenade's aim)
function gravLocalDo(fn) { if (GF.kind === 'flat' || GF.local) return fn(); const P = player, s = _gwS.copy(P.pos); P.pos.copy(GF.L); GF.local = true; try { return fn(); } finally { GF.local = false; P.pos.copy(s); } }
const _gwS = new THREE.Vector3();
// (build 240, his: "the procedural pointing -- gun / torso -- gets messed up from the sides; the lights on my head aim the wrong way") THE POSE WINDOW:
// while her model is posed (update's 'drive the model' .. gravOut) GFROOT is the IDENTITY, so every bone's "world" pose is in her local frame -- the
// same frame as her yaw, her aim point, the camera. The chest twist, the spine pitch, the dual-pistol mirror, the RPG hold, the head lamps (they hang
// under GFROOT) all work as on flat ground; gravOut puts the field's frame back and refreshes every world matrix under it.
function gravPoseIn() { if (GF.kind === 'flat') return; GF.pose = true; GFROOT.matrix.identity(); GFROOT.updateMatrixWorld(true); }
// (build 243, his: "they would fly through the cube -- they didn't think it was a barrier") a HARD PUSH-OUT for anything that flies near the planet:
// a point inside the cube's body (+ m) goes out along its shallowest axis to the surface + m. Returns true when it moved the point.
function gravPushOut(p, m = .5) { if (GF.kind !== 'cube') return false; const c = GF.cube.c, h = GF.cube.h + m, d = _gw.subVectors(p, c), ax = Math.abs(d.x), ay = Math.abs(d.y), az = Math.abs(d.z);
  if (ax >= h || ay >= h || az >= h) return false;
  if (ax >= ay && ax >= az) p.x = c.x + Math.sign(d.x || 1) * h; else if (ay >= az) p.y = c.y + Math.sign(d.y || 1) * h; else p.z = c.z + Math.sign(d.z || 1) * h; return true; }
// (build 244, his ROBITS: "a low-gravity thing where you'd run and jump off the side of the cube, and because you had a bit of a trajectory outward which
// became upward, it would go really high up in the air -- it was really fun to run off the edge of a cube") GRAVITY PER WORLD + THE EDGE LAUNCH:
// GF.g scales her gravity off the flat world (the CUBE ZONE sets .6), GF.fallK her extra weight falling (the flat world's MV.fallK 1.35 is snappy;
// a planet floats), GF.launch the boost of her outward speed at an edge + the beat before gravity grabs her (graceT). gravMul(k): the multiplier
// the game's own gravity line uses (FLAT: exactly k -- unchanged).
GF.fallK = 1.05; GF.launch = { on: true, boost: 1.15, grace: .12, min: 1 }; // (build 263, his: "way too exaggerated": 1.6 / .3 -> 1.15 / .12)
function gravMul(k) { if (GF.kind === 'flat') return GF.orb ? k * GF.orb.wOwn : k; if (GF.graceT > 0) return 0; if (GF.orb) return (GF.orb.own === 'world' ? k : GF.g * k) * GF.orb.wOwn; /* (build 6xx, his: 'the gravity is particularly floaty') the orbit cubes fall like the world (its fall weighting k), at GF.g */ return GF.g * (k > 1 ? GF.fallK : 1); }
// (build 245, his: "a very smooth, slow transition on the camera") THE CAMERA'S FRAME, GF.Qc: its own, slower than her body's (GF.Qv). At a face hand-over
// it rolls from wherever it is to the new face over GF.cam.time s, eased in and out (smootherstep) -- no snap, no lurch; and near an edge it LEADS
// her: within GF.cam.leadR m of the edge she is heading for, it already leans up to GF.cam.lead of the way toward the next face.
Object.assign(GF, { Qc: new THREE.Quaternion(), camFrom: new THREE.Quaternion(), camT: 9, cam: { time: 1.4, lead: .22, leadR: 4 } });
const _gcT = new THREE.Quaternion(), _gcL = new THREE.Quaternion(), _gcU = new THREE.Vector3(), _gcV = new THREE.Vector3();
function gravCamTick(dt, P) {
  _gcT.copy(GF.Qd);
  if (GF.kind === 'cube' && GF.cam.lead > 0) { const d = _gw2.subVectors(gfW(P.pos, _gcV), GF.cube.c); _gcU.set(0, 1, 0).applyQuaternion(GF.Qd);
    let best = null, bv = -1; for (const a of [[1, 0, 0], [0, 1, 0], [0, 0, 1]]) { const v = Math.abs(d.x * a[0] + d.y * a[1] + d.z * a[2]); if (Math.abs(_gcU.x * a[0] + _gcU.y * a[1] + _gcU.z * a[2]) > .5) continue; if (v > bv) { bv = v; best = a; } }
    const m = Math.abs(d.dot(_gcU)) - bv, k = Math.max(0, 1 - Math.max(0, m) / GF.cam.leadR); GF.edgeK = k; // (build 264) how near an edge (gravCam reads it)
    if (best && k > 0) { const s = Math.sign(d.x * best[0] + d.y * best[1] + d.z * best[2]) || 1; _gcV.set(best[0] * s, best[1] * s, best[2] * s);
      _gcL.setFromUnitVectors(_gcU, _gcV); _gcL.slerp(_gq.identity(), 1 - GF.cam.lead * k * k * (3 - 2 * k)); _gcT.premultiply(_gcL); } }
  if (GF.camT < GF.cam.time) { GF.camT += dt; const u = Math.min(1, GF.camT / GF.cam.time), e = u * u * u * (u * (u * 6 - 15) + 10); GF.Qc.slerpQuaternions(GF.camFrom, _gcT, e); }
  else GF.Qc.slerp(_gcT, 1 - Math.exp(-5 * dt)); }   // settled: it follows the lead (and her face) softly
// (build 262, his: "when I run over the face sometimes it teleports me back to the initial edge between the two faces") THE TELEPORT LOG: any jump of
// her position > 1 m in one frame (beyond what her speed explains) is counted with its cause -- 'between frames' (a system outside her movement:
// tagged ones set GF.tpTag = 'respawn' / 'hazard' / ...) or 'in her update'. Shown in the perf panel (TELEPORTS n · last cause) and GF.tpLog.
Object.assign(GF, { startW: new THREE.Vector3(), lastW: new THREE.Vector3(), tpN: 0, tpLast: '', tpTag: '', tpLog: [] });
function gravTpNote(d, why) { GF.tpN++; GF.tpLast = why + (GF.tpTag ? ' [' + GF.tpTag + ']' : '') + ' ' + d.toFixed(1) + ' m'; GF.tpLog.push(GF.tpLast); if (GF.tpLog.length > 20) GF.tpLog.shift(); console.warn('TELEPORT', GF.tpLast); }
function gravTpCheck(p, why) { if (GF.lastW.lengthSq() === 0) return; const d = p.distanceTo(GF.lastW); if (d > 1 + player.vel.length() * (player.dtLast || .05) * 1.5) gravTpNote(d, why); }
function gravSnapCheck(P, y0, v0, dt) { const dy = P.pos.y - y0, can = Math.max(Math.abs(v0), Math.abs(P.vel.y)) * dt + .15;
  if (dy < -(can + .3)) { const tag = P.wr ? 'wall run ' + P.wr.kind : P.wrKick ? 'wall kick' : P.slam ? 'slam' : P.kd ? 'knocked' : P.grounded ? 'landed' : 'air';
    gravTpNote(-dy, 'SNAP down (' + tag + ')'); } }
function gravTpPerf() { if (GF.kind === 'flat' && !GF.tpN) return ''; return GF.kind === 'flat' && false ? '' : `<br>TELEPORTS ${GF.tpN}${GF.tpN ? ' · ' + GF.tpLast : ''}`; }
// (build 264, his: "like the automatic camera that goes up in the air when you jump -- it should do that and always look DOWN so you can see the ground,
// the new face and the transition below you; when you go off the edge you can't see where you're going") THE CUBE CAMERA (gravCam, called by the game's
// camera just before it aims, in her local frame): in the AIR it rises (cc.up) and backs off (cc.back) and turns its look toward WHERE SHE WILL LAND --
// her flight stepped through the field (gravLand) onto the cube / a block, often on the next face, below the edge; near an EDGE on foot the same, part
// way (cc.edge), looking down past it. On a face it sits a little higher and looks a little further down than the flat world (cc.base, cc.down).
// All eased (cc.rate); numbers on GF.cc. FLAT: returns at once.
GF.cc = { on: true, base: 1.2, down: .6, up: 3.2, back: 2.5, look: .75, edge: .55, airAfter: .12, rate: 3, landT: 2.5 };
Object.assign(GF, { ccK: 0, ccLand: new THREE.Vector3(), ccHas: false, lookL: new THREE.Vector3(), lookOk: false });
const _glp = new THREE.Vector3(), _glv = new THREE.Vector3(), _glu = new THREE.Vector3(), _glo = new THREE.Vector3();
function gravLand(P, out) { // her ballistic flight (world), stepped .05 s through the field, until it meets the cube's body or a block; out = local point
  gfW(P.pos, _glp); _glv.copy(P.vel).applyQuaternion(GF.Qd); const c = GF.cube.c, h = GF.cube.h;
  for (let t = 0; t < GF.cc.landT; t += .05) { gravUp(_glp, _glu); _glv.addScaledVector(_glu, -GRAV * GF.g * .05); _glp.addScaledVector(_glv, .05);
    _glo.subVectors(_glp, c); const inBody = Math.abs(_glo.x) < h && Math.abs(_glo.y) < h && Math.abs(_glo.z) < h;
    if (inBody || cells.has(key(Math.floor(_glp.x / CELL), Math.floor(_glp.y / CELL), Math.floor(_glp.z / CELL)))) { gfL(_glp, out); return true; } }
  return false; }
function gravCam(camPos, look, dt, P) {
  if (GF.kind === 'flat') return; if (GF.kind !== 'cube' || !GF.cc.on) { GF.lookL.copy(look); GF.lookOk = true; return; } const C = GF.cc;
  // (build 279, his: "AUTO behaviour should only happen in auto mode: the pull-back should NOT happen when you're just jumping on a face, but it CAN
  // happen when you jump over an EDGE") in the air it lifts only when she is going OVER AN EDGE: her predicted landing is off this face (or the face
  // just changed under her); an ordinary jump on a face leaves every camera mode exactly as it is. The higher on-face framing is AUTO's only.
  const air = !P.grounded && P.air > C.airAfter, H = GF.cube.h, land = air && gravLand(P, _glo);
  const overEdge = air && ((land && gravUp(_glp, _glu).dot(_glv.set(0, 1, 0).applyQuaternion(GF.Qd)) < .5) || GF.camT < GF.cam.time); // landing on ANOTHER face
  const want = Math.max(overEdge ? 1 : 0, (GF.edgeK || 0) * C.edge);
  GF.ccK += (want - GF.ccK) * (1 - Math.exp(-C.rate * dt)); const k = GF.ccK * GF.ccK * (3 - 2 * GF.ccK);
  if (overEdge && land) { if (!GF.ccHas) GF.ccLand.copy(_glo); GF.ccLand.lerp(_glo, 1 - Math.exp(-6 * dt)); GF.ccHas = true; } else if (!air && GF.ccK < .02) GF.ccHas = false; /* (build 614) not on touchdown: the landing look FADES with ccK (it dropped at once: a 30-37 deg camera snap landing from an orbit hop) */
  const auto = typeof camMode === 'undefined' || camMode === 'auto';
  _glv.subVectors(camPos, look).setY(0); if (_glv.lengthSq() > 1e-4) _glv.normalize();
  camPos.y += (auto ? C.base : 0) + C.up * k; camPos.addScaledVector(_glv, C.back * k);
  look.y -= (auto ? C.down : 0) + C.down * k;                         // AUTO: a little further down always; every mode: more when lifted over an edge
  if (GF.ccHas) look.lerp(GF.ccLand, C.look * k);                    // and toward where she will come down
  else if (GF.edgeK > 0) look.addScaledVector(_glv, -2 * k).y -= 2 * k; // on foot near an edge: past it, below
  GF.lookL.copy(look); GF.lookOk = true; }
// (build 265, his: "I still get CAUGHT on the edges, TELEPORTED back to the edges... I fought exactly this in ROBITS for days") THE ROBITS EDGE MODEL,
// ported (his robits commits, as the orchestrator described them -- d4ca525 edge wrap, 9477028 attached is a state, d8ca2e5 direction lock,
// 6fa0ef2 ledge-ahead, 39c7b65 no rubber band to the old face, e3bc50e iterated re-snap + velocity carried round):
//   * ATTACHED IS A STATE: while she is on the ground her face is never re-picked from her position (the old dominant-axis + hysteresis test made a
//     dead zone past every edge where she stood on nothing; and running off an edge turned her outward speed into UP -- she launched and came
//     straight back down on the edge line: "teleported back to the edge"). Only a jump (or a fall) releases her to the field's pick.
//   * THE EDGE WRAP: the instant her centre crosses the face's edge line (the face 'runs out' -- our faces are exact planes, so the ledge-ahead
//     test is exact) the frame turns 90 deg over THAT edge, she is put on the new face AT the edge (height snapped, no dead zone) and her velocity
//     is carried round it (parallel transport: she keeps running DOWN the new face, not up off it). Iterated up to 4 times: a CORNER is two wraps.
//   * THE DIRECTION LOCK: the stick held through a wrap keeps meaning the same way (the camera rolls slowly after a wrap) until it is released
//     or moved (gravLock in update, after the wish).
//   * Nothing pulls her back: no recovery aims at the old face; the safe spot only records on the ground; a wrap is never counted as a teleport.
GF.attach = { on: true, maxH: .35, lockDead: .3, lockMove: .35 };
const _gwl = new THREE.Vector3(), _gwe = new THREE.Vector3(), _gwv = new THREE.Vector3();
function gravWrap(P) { const H = GF.cube.h; let n = 0, did = false;
  _gwv.copy(P.vel).applyQuaternion(_gqi.copy(GF.Qd).invert());       // her velocity in the attached frame, before any turn
  while (n++ < 4) { gfL(P.pos, _gwl); if (_gwl.y > GF.attach.maxH) break;
    const ex = Math.abs(_gwl.x) - H, ez = Math.abs(_gwl.z) - H; if (ex <= 1e-4 && ez <= 1e-4) break;
    const ax = ex >= ez ? 'x' : 'z', s = Math.sign(_gwl[ax]) || 1;
    _gwl.y = 0; gfW(_gwl, P.pos);                                      // on the plane, past the edge line by the overshoot
    _gwe.set(0, 0, 0); _gwe[ax] = s; _gwe.applyQuaternion(GF.Qd);      // the next face's normal (world)
    _gv.set(0, 1, 0).applyQuaternion(GF.Qd); _gq.setFromUnitVectors(_gv, _gwe); GF.Qd.premultiply(_gq); snapQ(GF.Qd);
    gfL(P.pos, _gwl); _gwl.y = 0; gfW(_gwl, P.pos); did = true; }    // onto the new face, at the edge
  if (n > 4) { gfL(P.pos, _gwl); if (Math.abs(_gwl.x) - H > 1e-3 || Math.abs(_gwl.z) - H > 1e-3) gravTpNote(0, 'LOOP CAP (edge wrap)'); } // (build 290)
  if (did) { P.vel.copy(_gwv).applyQuaternion(GF.Qd); GF.camFrom.copy(GF.Qc); GF.camT = 0; GF.lockArm = true; GF.graceT = 0; gravFrameChanged(P, 0); GF.startW.copy(P.pos); GF.lastW.set(0, 0, 0); }
  return did; }
function gravLock(wish, mv) { if (GF.kind === 'flat') return;
  if (GF.lockArm) { GF.lockArm = false; GF.lock = mv.lengthSq() > GF.attach.lockDead * GF.attach.lockDead ? { mv: mv.clone(), w: wish.clone() } : null; }
  const L = GF.lock; if (!L) return;
  if (mv.lengthSq() < GF.attach.lockDead * GF.attach.lockDead || mv.distanceTo(L.mv) > GF.attach.lockMove) { GF.lock = null; return; }
  wish.copy(L.w).multiplyScalar(Math.min(1, mv.length() / Math.max(.01, L.mv.length()))); }
// (build 290, his: "it GLITCHED OUT, then I jumped again and FLEW OFF THE MAP and got stuck in an INFINITE LOOP") THE SAFETY NET, every frame off the
// flat world, before anything else: a NaN in her position / velocity / frame, or her farther than GF.net.far x the planet's half size from its centre,
// or in the air for GF.net.airT s while beyond GF.net.lost x -- she is put back on her LAST SAFE SPOT on the planet (or its top face if that is bad)
// with zero velocity and a fresh frame: logged 'RESCUE <cause>' in the TELEPORTS line.
GF.net = { far: 2, airT: 4, lost: 1.6 };
const _gnS = new THREE.Vector3();
function gravRescue(P, dt) { if (GF.kind !== 'cube' || GF.orb) return; const c = GF.cube.c, h = GF.cube.h;
  const bad = v => !isFinite(v.x) || !isFinite(v.y) || !isFinite(v.z), d = bad(P.pos) ? Infinity : Math.max(Math.abs(P.pos.x - c.x), Math.abs(P.pos.y - c.y), Math.abs(P.pos.z - c.z));
  GF.airT = P.grounded ? 0 : (GF.airT || 0) + dt;
  const why = bad(P.pos) || bad(P.vel) || !isFinite(GF.Qd.w) ? 'NaN' : d > GF.net.far * h ? 'off the planet' : GF.airT > GF.net.airT && d > GF.net.lost * h ? 'lost in the air' : null;
  if (!why) return;
  const s = P.safe && !bad(P.safe) && Math.max(Math.abs(P.safe.x - c.x), Math.abs(P.safe.y - c.y), Math.abs(P.safe.z - c.z)) < h + 13 ? P.safe : _gnS.copy(c).add(_gw.set(0, h, 0));
  P.pos.copy(s); P.vel.set(0, 0, 0); P.wr = null; P.wrKick = null; P.wrVault = null; P.wrPrime = null; P.kd = null; P.slam = false; GF.airT = 0;
  gravSet('cube', { c, h, g: GF.g }, P.pos); GF.tpTag = 'RESCUE ' + why; gravTpNote(d === Infinity ? 0 : d, 'RESCUE ' + why); }
// (build 291) A FRAME CHANGE ENDS EVERY FRAME-BOUND MOVE: the wall run keeps heights + face normals in her LOCAL frame (the floor she left, the run's
// target height, the face it runs on, the kick's start); turned 90 deg under it they drove her velocity at the wrong axes -- the fling off the map.
// Over an edge (a wrap) or a face hand-over in the air, any wall run / kick / vault / lip is ended and 'the floor she left' re-based.
function gravFrameChanged(P, gndY) { if (P.wr) P.wr = null; P.wrKick = null; P.wrVault = null; P.wrLip = null; P.wrPrime = false; P.wrGnd = null; P.wrUsed = null; P.wrNear = null; P.jd = null; P.mantle = null; /* (build 294) the side-brush intent timer, (406) the jet dash (07b) */ P.gndY = gndY; }
window.GF = GF; window.gravSet = gravSet; // (debug) the field from the console: gravSet('cube', { c: new THREE.Vector3(...), h }, player.pos)
window.gravDbg = { addCell: (...a) => addCell(...a), cellsDirty: () => cellsDirty(), get CZFR() { return CZFR; }, get P() { return player; }, get pads() { return pads; }, get input() { return input; }, get wasps() { return wasps; }, get flyers() { return flyers; }, set camYaw(v) { camYaw = v; }, get camYaw() { return camYaw; } }; /* (build 297, debug) the headless edge / corner runs drive her stick */ // (build 291, debug) blocks from the console / the headless tests
