// ================================================================ SCREEN SHAKE, the draw side (the system: 03_fx SHK / shk). SUBTLE's trauma becomes a small
// camera ROTATION (+ a few cm) put on for the main scene's DRAW only and taken off right after: aim, rays, the camera rig and the smoother never see it.
//   shake = trauma^2; yaw / pitch / roll = SHK.rot * shake * noise (two sines a channel, ~4.6-8.4 Hz, a phase per channel: smooth, not per-frame random);
//   position = SHK.pos * shake along the camera's right / up. Trauma decays SHK.decay a second (the cap .6 is gone in .4 s).
// Perf CAMERA: SCREEN SHAKE OFF / SUBTLE (default) / FULL (the old feel). DEBUG line: the last add + counts per kind (JAX.SHK).
{ const _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _q0 = new THREE.Quaternion(), _p0 = new THREE.Vector3(), _r = new THREE.Vector3(), _u = new THREE.Vector3();
  const nz = (T, i) => { const p = SHK.ph[i]; return .62 * Math.sin(T * (29 + i * 4.1) + p) + .38 * Math.sin(T * (47 + i * 5.3) + p * 1.7); };
  lookRender = (f => function (sc, dt) {
    if (sc !== scene || SHK.mode !== 'SUBTLE' || selecting) { if (sc === scene) SHK.t = 0; return f.apply(this, arguments); }
    const d = Math.min(.1, dt > 0 ? dt : 1 / 60); SHK.t = Math.max(0, SHK.t - SHK.decay * d); SHK.clk += d; const s = SHK.t * SHK.t;
    if (s < 1e-5) return f.apply(this, arguments);
    const T = SHK.clk; _q0.copy(camera.quaternion); _p0.copy(camera.position);
    _e.set(SHK.rot[1] * s * nz(T, 1), SHK.rot[0] * s * nz(T, 0), SHK.rot[2] * s * nz(T, 2)); camera.quaternion.multiply(_q.setFromEuler(_e));
    _r.set(1, 0, 0).applyQuaternion(_q0); _u.set(0, 1, 0).applyQuaternion(_q0); camera.position.addScaledVector(_r, SHK.pos * s * nz(T, 3)).addScaledVector(_u, SHK.pos * s * nz(T + 1.3, 3));
    camera.updateMatrixWorld();
    try { return f.apply(this, arguments); } finally { camera.quaternion.copy(_q0); camera.position.copy(_p0); camera.updateMatrixWorld(); } })(lookRender); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button');
  const lb = () => b.textContent = 'SCREEN SHAKE: ' + SHK.mode + (SHK.mode === 'SUBTLE' ? ' (only really big blasts close by: a small turn)' : SHK.mode === 'FULL' ? ' (the old feel: every hit / shot / landing)' : ' (none -- footage)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); SHK.mode = SHK.mode === 'SUBTLE' ? 'OFF' : SHK.mode === 'OFF' ? 'FULL' : 'SUBTLE'; SHK.t = 0; shake = 0; try { localStorage.setItem('santa.shake', SHK.mode); } catch (er) {} lb(); });
  perfRow('CAMERA', b);
  if (typeof perfStep === 'function') perfStep('SHAKE BLAST MIN (power; grenade 1.35, sleigh crash 1.4)', () => SHK.boomMin, v => { SHK.boomMin = v; }, .1, .5, 3, x => x.toFixed(1), 'CAMERA'); }, 1600);
try { JAX.SHK = SHK; JAX.shk = shk; } catch (e) {}
