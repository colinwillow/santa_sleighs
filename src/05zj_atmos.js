/* ATMOSPHERIC FOG (Colin, Dec 16: "moving 3-D gloom / cloud fog ... height fog plus slowly drifting noise volumes, maybe light shafts"): perf LOOK > ATMOS FOG:
   AUTO (default: HIGH on a desktop -- fine pointer, wide memory -- CHEAP on a phone) / OFF / CHEAP / HIGH, + ATMOS DENSITY. The shader lives in look.js
   kPatch (AFU uniforms, shared by every lit material); this part only sets uniforms each frame -- switching never compiles. The city only: OFF on the title
   / select stage and in the hub (they have their own looks). Colour: a night-city gloom (violet-navy), lifted toward the scene fog colour by day; the forward
   glow follows the sun light's direction. Saved as santa.afog / santa.afogk. */
const AFOG = { mode: (() => { try { return localStorage.getItem('santa.afog') || 'AUTO'; } catch (e) { return 'AUTO'; } })(), k: (() => { try { return +localStorage.getItem('santa.afogk') || 1; } catch (e) { return 1; } })(), t: 0, _c: null };
function afogDev() { let low = false; try { low = !!(MEMSAFE && MEMSAFE.low); } catch (e) {} const coarse = matchMedia && matchMedia('(pointer: coarse)').matches; return coarse || low ? 'CHEAP' : 'HIGH'; }
function afogNow() { return AFOG.mode === 'AUTO' ? afogDev() : AFOG.mode; }
function afogTick(dt) { const U = KL.afu; if (!U) return; let sel = false, hub = false; try { sel = !!selecting; } catch (e) {} try { hub = !!(CON && CON.on); } catch (e) {}
  const m = sel || hub ? 'OFF' : afogNow(); U.uAfMode.value = m === 'HIGH' ? 2 : m === 'CHEAP' ? 1 : 0; if (!U.uAfMode.value) return;
  AFOG.t += dt; U.uAfT.value = AFOG.t; let night = .6; try { night = TIME.f != null ? TIME.f : .6; } catch (e) {}   /* TIME.f: 0 day .. 1 night */
  U.uAfK.value = .05 * AFOG.k * (.75 + .45 * night); U.uAfH.value = 4; U.uAfMax.value = .8;
  const C = AFOG._c || (AFOG._c = new THREE.Color()); C.setRGB(.15, .12, .25); try { if (scene.fog) C.lerp(scene.fog.color, .35 + .4 * (1 - night)); } catch (e) {} U.uAfCol.value.copy(C);
  try { U.uAfSun.value.copy(sun.position).sub(sun.target.position).normalize(); U.uAfSunC.value.copy(sun.color).multiplyScalar(.22 * Math.min(1.5, sun.intensity / 2.3)).lerp(new THREE.Color(.55, .3, .6), .5); } catch (e) {} }
update = (up => function (dt) { const r = up.apply(this, arguments); try { afogTick(Math.min(.1, dt || 0)); } catch (e) { if (!AFOG.err) { AFOG.err = 1; console.warn('atmos fog', e); } } return r; })(update);
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), O = ['AUTO', 'OFF', 'CHEAP', 'HIGH'];
  const l = () => b.textContent = 'ATMOS FOG: ' + AFOG.mode + (AFOG.mode === 'AUTO' ? ' (' + afogDev() + ' here)' : '') + '  [moving height fog + cloud volumes; tap: AUTO / OFF / CHEAP / HIGH]'; l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); AFOG.mode = O[(O.indexOf(AFOG.mode) + 1) % O.length]; try { localStorage.setItem('santa.afog', AFOG.mode); } catch (er) {} l(); }); perfRow('LOOK', b);
  if (typeof perfStep === 'function') perfStep('ATMOS DENSITY', () => AFOG.k, v => { AFOG.k = v; try { localStorage.setItem('santa.afogk', v); } catch (e) {} }, .1, .2, 3, v => v.toFixed(1) + 'x', 'LOOK');
  if (window.JAX) window.JAX.afog = { AFOG, now: afogNow }; }, 0);
