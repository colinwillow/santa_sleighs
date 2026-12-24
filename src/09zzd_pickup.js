// ================================================================ GUNS TO PICK UP (docs/areas/weapons_nice.md "Pick-ups"): no glass, nothing floats
// A gun waiting for somebody lies FOLDED in a heap of snow with a few warm fairy bulbs in it: on the open present crate (05s LCR; the crate itself is the LOOK worker's), at a beacon, or where it was dropped.
// The old pink and cyan hologram, the hover, the spin and the bob are gone. In the air (dropped, thrown) a gun still tumbles; the heap is there once it lies still.
// Switch: PLAYER & MOVES, PICK-UPS (santa.nicepick), default ON; OFF = the glass guns.
const PICKW = { on: (() => { try { return localStorage.getItem('santa.nicepick') !== '0'; } catch (e) { return true; } })(), min: .7, max: 1.15, crateTop: .235, rise: .45, sink: .55, tilt: { nose: .16, roll: .3 }, heap: null, seen: 0 };
function pickHeap() { if (PICKW.heap) return PICKW.heap; const N = 18, R = 5, P = [], C = [], I = [], cold = new THREE.Color(.1, .13, .3), snow = new THREE.Color(.32, .36, .56), warm = new THREE.Color(.72, .36, .11), c = new THREE.Color();
  /* 1 m wide, .2 high: lumps, a cold foot, warm where the bulbs lie */
  for (let j = 0; j <= R; j++) for (let i = 0; i < N; i++) { const f = 1 - j / R, a = i / N * 6.2832, k = 1 + .1 * Math.sin(a * 3 + 1) + .07 * Math.sin(a * 5 + 2 + j), x = Math.sin(a) * .5 * f * k, z = Math.cos(a) * .5 * f * k; P.push(x, .2 * Math.pow(1 - f * f, .8) * (1 + .1 * Math.sin(a * 4 + j * 2)), z);
      c.copy(cold).lerp(snow, Math.min(1, (1 - f) * 1.8)).lerp(warm, Math.pow(Math.max(0, 1 - Math.abs(f - .5) * 2.4), 1.2) * .75); C.push(c.r, c.g, c.b); }
  for (let j = 0; j < R; j++) for (let i = 0; i < N; i++) { const a = j * N + i, b = j * N + (i + 1) % N; I.push(a, b, a + N, b, b + N, a + N); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I);
  /* the bulbs: seven fat drops half sunk in the snow, on their wire */
  const vs = [], cs = [], put = (q, col) => { const n = q.index ? q.toNonIndexed() : q, p = n.attributes.position; for (let i = 0; i < p.count; i++) { vs.push(p.getX(i), p.getY(i), p.getZ(i)); cs.push(...col); } }, pts = [];
  for (let i = 0; i < 7; i++) { const a = i / 7 * 6.2832 + .3, r = .29 + .05 * Math.sin(i * 2.3), x = Math.sin(a) * r, z = Math.cos(a) * r; pts.push(new THREE.Vector3(x, .135, z)); put(new THREE.OctahedronGeometry(.032, 1).scale(1, 1.25, 1).translate(x, .17, z), i % 3 === 1 ? [2.1, .5, .28] : [2.2, 1.35, .5]); }
  put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 28, .007, 4, true), [.05, .12, .08]); const b = new THREE.BufferGeometry(); b.setAttribute('position', new THREE.Float32BufferAttribute(vs, 3)); b.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3));
  PICKW.heap = { g, b, m: new THREE.MeshBasicMaterial({ vertexColors: true }), l: new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }) }; const w = pickHeapMesh(); w.position.set(0, -60, 0); w.userData.warmOnly = 1; scene.add(w); return PICKW.heap; }
function pickHeapMesh() { const H = pickHeap(), o = new THREE.Group(); o.name = 'snow heap'; o.add(new THREE.Mesh(H.g, H.m), new THREE.Mesh(H.b, H.l)); return o; }
/* once per gun (and again when it changes its looks: niceRedress, the pair): how long it is, how far it reaches below its middle */
function pickFit(D) { const b = D.m.userData.body, key = b.children[0]; if (D.pk && D.pk.key === key) return D.pk; const r = b.rotation.clone(), s = b.scale.x, v = new THREE.Vector3(), bx = new THREE.Box3(), t = new THREE.Box3(); b.rotation.set(0, 0, 0); b.scale.setScalar(1); D.m.updateMatrixWorld(true);
  const inv = D.m.matrixWorld.clone().invert(); b.traverse(o => { if (!o.isMesh || !o.geometry || o.material === OUTL.mat) return; let q = o; while (q && q !== b) { if (!q.visible) return; q = q.parent; } if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); bx.union(t.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).applyMatrix4(inv)); });
  bx.getSize(v); const L = Math.max(v.x, v.z, .1), k = clamp(L, PICKW.min, PICKW.max) / L; b.rotation.copy(r); b.scale.setScalar(s); const old = D.pk; D.pk = { key, k, low: v.y / 2 * k, L: L * k, alongX: v.x >= v.z, heap: old ? old.heap : pickHeapMesh(), yaw: old ? old.yaw : D.crate ? D.crate.g.rotation.y : rand(0, 6.283), t: old ? old.t : 0 }; if (!old) { D.pk.heap.visible = false; D.m.add(D.pk.heap); } return D.pk; }
function pickTick(dt) { const cam = camera.position; for (const D of drops) { if (D.type !== 'weapon' || !D.m.userData.body) continue; const m = D.m, d2 = (m.position.x - cam.x) ** 2 + (m.position.z - cam.z) ** 2; if (d2 > 6400 && D.pk) continue; const K = pickFit(D), b = m.userData.body, C = D.crate, lie = D.rest && !D.pull;
    if (K.heap.visible !== lie) { K.heap.visible = lie; K.t = 0; } b.scale.setScalar(K.k); if (!lie) continue; K.t += dt; const u = Math.min(1, K.t / PICKW.rise), e = 1 - Math.pow(1 - u, 3);
    const base = C ? C.y + PICKW.crateTop * LCR.k : D.beacon ? D.beacon.p.y : D.floor - .25, w = C ? .92 * LCR.k : Math.max(.9, K.L * 1.05), dp = C ? .5 * LCR.k : Math.max(.7, K.L * .72), h = C ? .8 : 1;
    K.heap.scale.set(K.alongX ? w : dp, h * (.25 + .75 * e), K.alongX ? dp : w); K.heap.position.y = 0; K.heap.rotation.y = K.yaw; m.rotation.set(0, 0, 0); m.position.y = base;
    /* it sinks in a little, nose up, rolled onto its side; out of a present it hops up first */
    const hop = C ? Math.sin(Math.PI * Math.min(1, u)) * .35 : 0; b.position.y = .2 * h + K.low * PICKW.sink + hop; b.rotation.order = 'YXZ'; b.rotation.set(K.alongX ? PICKW.tilt.roll : -PICKW.tilt.nose, K.yaw, K.alongX ? -PICKW.tilt.nose : PICKW.tilt.roll); PICKW.seen++; } }
/* taken, or in the air again: back to how the engine knows it */
function pickClear(D) { if (!D || !D.pk) return; const b = D.m.userData.body; if (D.pk.heap.parent) D.m.remove(D.pk.heap); b.position.y = 0; b.rotation.order = 'XYZ'; D.pk = null; }
setTimeout(() => {
  const err = (w, e) => { if (!PICKW.err) { PICKW.err = 1; console.warn('[nice pickup] ' + w, e); } }; pickHeap();
  lootTick = (f => function (dt) { const r = f.apply(this, arguments); if (PICKW.on) try { pickTick(dt); } catch (e) { err('tick', e); } return r; })(lootTick);
  lcrItem = (f => function (C) { const had = C.D, r = f.apply(this, arguments); if (PICKW.on && C.D && !had) { lcrHoloOff(C.D); C.holoOn = false; } return r; })(lcrItem);
  gunCatch = (f => function (D) { try { pickClear(D); } catch (e) { err('catch', e); } return f.apply(this, arguments); })(gunCatch);
  if (window.JAX) window.JAX.pick = { PICKW, drops, lcrOpen, LCR, worldGun, scene };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'PICK-UPS: ' + (PICKW.on ? 'FOLDED IN THE SNOW' : 'OLD (floating glass)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); PICKW.on = !PICKW.on; try { localStorage.setItem('santa.nicepick', PICKW.on ? '1' : '0'); } catch (er) {} if (!PICKW.on) for (const D of drops) pickClear(D); l(); }); perfRow('PLAYER & MOVES', b); }, 0);
