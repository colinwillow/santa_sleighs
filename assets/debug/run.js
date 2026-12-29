// WHAT GOD MODE AND THE DEBUG PAGES DO IN THE GAME (docs/areas/god.md). The lists: places.js; what is seen of it: pages.js. Loaded by assets/god.js when we are building or god mode is on.
//   window.DEBUG = { go(place), car(vehicle), again(), foes(on), send(), light(k), fps(on), can(what) }
//   The town (street.html?town=3) is one page: go and car work in it without loading. From anywhere else, and from the rooms that stand for themselves (the hall under the garage, Walter's), the town is loaded: &go=id or x,z,yaw, &car=id.
import { perf } from './perf.js'; import { find } from './find.js';
import { GOD } from '../god.js';
import { PLACES, VEHICLES, EXITS } from './places.js';
import { day, SUN } from '../../pieces/corner/day.js';
import { roadOff } from '../../pieces/corner/place/empty.js';
import { BLEND } from '../../pieces/corner/blend.js';
// veil: seconds behind the loading picture at least, at most; near: metres round him in which every square must stand; calm: so long nothing may have changed before it goes. beside: metres from him to its side at least, to its middle at most; air: free metres round it. bag: so far away from him it comes back; exit: so near a barrier he is on his way
export const D = { veil: [.7, 40], near: 45, calm: .5, beside: [1, 12], air: .7, bag: 24, exit: 3.4, send: 3 };
const TOWN = 'town=3&at=street&karen=0', keep = (k, v) => { try { localStorage.setItem(k, v ? '1' : '0'); } catch (e) {} }, kept = (k, d) => { try { const v = localStorage.getItem(k); return v === null ? d : v === '1'; } catch (e) { return d; } };
const load = s => { location.href = 'street.html?' + s; }, wait = ms => new Promise(k => setTimeout(k, ms));
export function run(S, H) {
  const q = new URLSearchParams(location.search), P = H.P, G = () => window.CORNER, TW = () => window.TOWN2, PL = () => window.PLACE, mine = new Map(); let busy = false, foes = kept('santa.dev.foes', true), sent = 0;
  const whole = () => q.get('town') === '3' && !!TW()?.Z && !!TW().car, driving = () => window.DRIVE?.riding?.(), flying = () => !!window.FLY && FLY.J.state !== 'park';
  // may he be moved without loading anew: out of the chair, not in a room that stands for itself, nobody talking to him, not in the air
  const free = () => whole() && !TW().in && !TW().LP && (!window.GARAGE || GARAGE.mode === 'play' && GARAGE.wears?.pants !== false) && TW().KA?.mode !== 'scene' && !flying();
  // --- the loading picture over it, while everything round him is exchanged at once
  let pic = null; function veil() { const h = document.documentElement, e = document.createElement('div'), o = innerWidth > innerHeight ? 'w' : 't'; e.className = 'wait'; e.style.cssText = `position:fixed;inset:0;z-index:8;background:#284c44 url(images/load/${Math.random() < .5 ? 'car' : 'gun'}_${o}.webp) center/cover;transition:opacity .45s linear;touch-action:none`; document.body.append(e); h.classList.add('film'); pic = e; return () => { pic = null; h.classList.add('soft'); h.classList.remove('film'); e.style.opacity = 0; e.style.pointerEvents = 'none'; setTimeout(() => { e.remove(); h.classList.remove('soft'); }, 600); }; }
  const blocked = (x, z, r = .45) => S.solids.some(s => { if (s.y1 < P.y + .3 || s.y0 > P.y + 1.6 || s.hx === undefined && s.r === undefined) return false; const c = Math.cos(s.yaw || 0), n = Math.sin(s.yaw || 0), a = x - s.x, b = z - s.z; return Math.abs(c * a - n * b) < (s.r ?? s.hx) + r && Math.abs(n * a + c * b) < (s.r ?? s.hz) + r; });
  const built = (x, z) => ![...(PL().TN?.G.values() || [])].some(g => !g.poured && g.items.some(t => Math.hypot(t.X - x, t.Z - z) < D.near));
  // a room has a floor of its own (up): the house itself must stand there, not its light version, and know that he is in it
  const real = (x, z) => !!S.indoors || [...PL().V.values()].some(({ A }) => /_whole$/.test(A?.item?.id || '') && Math.hypot(A.root.position.x - x, A.root.position.z - z) < 7 && A.inside === true);
  // exact: into the middle of a house of which only the box stands there so far
  function put(x, z, yaw, exact, up = 0) { P.y = S.ground(x, z) + up; for (let i = 0; !exact && i < 90 && blocked(x, z); i++) { const a = i * 2.4, d = .3 * Math.sqrt(i + 1) * 1.4; if (!blocked(x + Math.sin(a) * d, z + Math.cos(a) * d)) { x += Math.sin(a) * d; z += Math.cos(a) * d; break; } } P.pos.set(x, S.ground(x, z) + up, z); P.y = P.pos.y; P.yv = 0; P.vel.set(0, 0, 0); P.grounded = true; P.yaw = yaw; H.C.face(yaw - Math.PI); H.C.snap(P); }
  async function jump([x, z, yaw, up = 0], then) {
    if (busy) return; busy = true; const off = veil(), safe = GOD.safe, B = { time: BLEND.time, full: BLEND.full }; await wait(60);
    try {
      if (driving()) window.DRIVE.park(DRIVE.J.pos.x, DRIVE.J.pos.z, DRIVE.J.yaw); if (S.sack?.state === 'down') S.sack.hold(); Object.assign(BLEND, { time: .02, full: 1e9 }); put(x, z, yaw, true, up); const t0 = performance.now(); let t = t0, calm = t0;
      // he stands there while the houses come: nothing may push him away, nobody hit him
      while ((t = performance.now()) - t0 < D.veil[1] * 1000) { await wait(50); if (Math.hypot(P.pos.x - x, P.pos.z - z) > .3) put(x, z, yaw, true, up); if (!TW().Z.quiet || PL().TN?.busy || !built(x, z) || up && !real(x, z)) calm = t; if (t - calm > D.calm * 1000 && t - t0 > D.veil[0] * 1000) break; }
      put(x, z, yaw, !!up, up); if (GOD.on && PL().GO && !PL().GO.armed) await PL().GO.take(true).catch(e => console.warn(e)); if (then) await then(); PL().shade(); await wait(250);
    } catch (e) { console.warn(e); } finally { Object.assign(BLEND, B); busy = false; off(); }
  }
  const go = p => { if (p.at) { if (free()) jump(p.at); else load(`${TOWN}&go=${p.id || p.at.map(n => +n.toFixed(2)).join()}`); } else load(p.url); };
  // --- a vehicle beside him
  // everything solid round there, also the houses that are only pictures at the moment
  const solids = p => S.solids.concat(PL().TN?.boxes(p.x, p.z, 26) || []);
  function room(v) {
    const L = solids(P.pos), hx = v.wide / 2 + D.air, hz = v.len / 2 + D.air, off = (x, z) => Math.min(6, roadOff(x, z)), W = L.map(s => [s, Math.cos(s.yaw || 0), Math.sin(s.yaw || 0)]).filter(([s]) => s.y1 > P.y + .35 && s.y0 < P.y + 2 && (s.r ?? s.hx) !== undefined), own = new Set((mine.get(v.id)?.stops) || []);
    const fits = (x, z, a) => { const c = Math.cos(a), n = Math.sin(a); for (let i = -2; i <= 2; i++) for (let j = -4; j <= 4; j++) { const u = hx * i / 2, w = hz * j / 4, X = x + c * u + n * w, Z = z - n * u + c * w; for (const [s, k, m] of W) { if (own.has(s)) continue; const a1 = X - s.x, b1 = Z - s.z; if (Math.abs(k * a1 - m * b1) < (s.r ?? s.hx) + .1 && Math.abs(m * a1 + k * b1) < (s.r ?? s.hz) + .1) return false; } } const a1 = P.pos.x - x, b1 = P.pos.z - z; return Math.abs(c * a1 - n * b1) > v.wide / 2 + .5 || Math.abs(n * a1 + c * b1) > v.len / 2 + .5; };
    // he stands at its side, not before its nose; if there is a choice it is before him, and on the road
    let best = null, bc = 1e9; const eye = H.C.yaw + Math.PI; for (let d = v.wide / 2 + D.beside[0]; d <= D.beside[1]; d += .75) for (let i = 0; i < 16; i++) { const a = eye + i / 16 * 6.2832, x = P.pos.x + Math.sin(a) * d, z = P.pos.z + Math.cos(a) * d, back = Math.abs(Math.atan2(Math.sin(a - eye), Math.cos(a - eye))), c0 = d * 1.2 + back * .8 + off(x, z) * 1.5; if (c0 >= bc) continue; for (let k = 0; k < 8; k++) { const y = eye + k * Math.PI / 4, c = c0 + Math.abs(Math.cos(a - y)) * d * 1.3; if (c < bc && fits(x, z, y)) { bc = c; best = [x, z, y]; } } } return best; }
  const park = (M, [x, z, yaw]) => { const J = M.D.J, p = P.pos.clone(), a = P.yaw; J.state = 'drive'; M.D.park(x, z, yaw); P.pos.copy(p); P.y = p.y; P.yaw = a; H.C.snap(P); };
  async function make(v, at) {
    const r = G().r, cam = G().cam, A = PL(), stage = { A: null, dark: { visible: false }, still: true }, still = s => { stage.still = s; A.shade(); }, n0 = new Set(S.solids); let list = S.solids, n = -1, t = 0, far = []; const M = { v, D: null, F: null, stage, stops: [] }, car = TW().car;
    const all = () => { const p = (M.D || M.F)?.J.pos || P.pos; if (--t < 0) { t = 12; far = A.TN.boxes(p.x, p.z, 26); n = -1; } if (n !== S.solids.length) { n = S.solids.length; list = (far.length ? S.solids.concat(far) : S.solids).filter(s => !car.SH.free(s)); } return list; };
    if (v.car) { const { drive } = await import('../cars/drive/index.js'), was = window.DRIVE, sd = S.drive, tune = v.id === 'coupe' ? (await import('../../pieces/town/classic.js')).TUNE : v.id === 'truck' ? (await import('../../pieces/town/greentruck.js')).TOWNTRUCK.tune : undefined; M.D = await drive(S, r, cam, H, new URLSearchParams(''), { id: v.car, tune, start: at, snow: car.snow, road: null, all, knock: car.SH.knock, still }); window.DRIVE = was; S.drive = sd; stage.A = M.D.A; }
    else { const { intown } = await import('../cars/intown.js'), k = await intown(S, r, cam, H, new URLSearchParams('fly=1&elf=0'), { at, which: v.sleigh }); M.F = k.F; M.step = k.step; stage.A = null; }
    /* only its own: the town goes on building meanwhile */ M.stops = S.solids.filter(s => !n0.has(s) && Math.hypot(s.x - at[0], s.z - at[1]) < 3 && (v.car || s.n === 'sleigh')); if (stage.A) (S.hunts ||= []).push(stage); return M;
  }
  // a parked sleigh somewhere else: what stops him at it goes along
  function shift(M, [x, z, yaw]) { const J = M.F.J, a = yaw - J.yaw, c = Math.cos(a), n = Math.sin(a), y = S.ground(x, z); for (const s of M.stops) { const u = s.x - J.pos.x, w = s.z - J.pos.z; s.x = x + c * u + n * w; s.z = z - n * u + c * w; s.yaw = (s.yaw || 0) + a; s.y0 += y - J.pos.y; s.y1 += y - J.pos.y; } J.pos.set(x, y, z); J.yaw = yaw; PL().shade(); }
  async function bring(v) {
    const at = room(v); if (!at) { console.warn('debug: no room for', v.id); return; } await stand(v, at); const a = Math.atan2(at[0] - P.pos.x, at[1] - P.pos.z); P.yaw = a; H.C.face(a - Math.PI); H.C.snap(P);
  }
  async function stand(v, at) {
    // the ones that stand in the town already are fetched: his plow, the green truck, the coupe without its cover
    const own = v.id === 'plow' ? TW().car.D : v.id === 'truck' ? TW().GT?.D : v.id === 'coupe' && !TW().CL?.on ? TW().CL?.D : null; if (own) { park({ D: own }, at); PL().shade(); return; }
    let M = mine.get(v.id); if (M) { if (M.D) park(M, at); else shift(M, at); PL().shade(); return; }
    // one sleigh at a time: the other one goes
    if (v.sleigh) for (const [k, o] of mine) if (o.F) { mine.delete(k); o.F.A.root.visible = false; o.gone = true; o.step = null; for (const s of o.stops) { const i = S.solids.indexOf(s); if (i >= 0) S.solids.splice(i, 1); } }
    M = await make(v, at); mine.set(v.id, M); PL().shade();
  }
  // from a room he goes out into his drive first: there is no room for a car in there
  const car = v => { if (!free()) { load(`${TOWN}&go=home&car=${v.id}`); return; } if (driving()) DRIVE.park(DRIVE.J.pos.x, DRIVE.J.pos.z, DRIVE.J.yaw); if (S.indoors || S.shut) { jump([-.65, -3, Math.PI], () => bring(v)); return; } if (busy) return; busy = true; const off = veil(); (async () => { await wait(60); try { await bring(v); await wait(500); } catch (e) { console.warn(e); } finally { busy = false; off(); } })(); };
  // --- the enemies
  const clear = () => { const O = PL()?.GO; if (!O) return; for (const m of O.L.splice(0)) { m.h.foe.rec?.away?.(); m.h.end(); } for (const f of TW()?.LF?.L || []) f.m = null; O.count(); };
  let wake0 = null; function guard() { const O = PL()?.GO; if (!O || wake0) return; wake0 = O.wake; O.wake = (...a) => foes ? wake0(...a) : Promise.resolve(null); if (!foes) clear(); }
  async function send() { const O = PL()?.GO; if (!O || !O.on || S.indoors || S.shut) return; if (!foes) api.setFoes(true); const { KIND9 } = await import('../../pieces/corner/place/play.js'); for (let i = 0; i < D.send; i++) { const n = O.L.length; await O.put(KIND9[sent++ % KIND9.length]); const h = O.L[O.L.length - 1]?.h; if (O.L.length >= n && h?.foe) h.foe.call = true; } }
  // --- the barriers across the roads out of town, while god mode is on
  let bars = null, open = null; function barriers() { if (!whole()) return; if (!bars) { const m = []; S.scene.traverse(o => { if (o.userData.barrier) m.push(o); }); if (!m.length) return; bars = EXITS.filter(e => e.to).map(e => ({ e, m: m.filter(o => Math.hypot(o.userData.barrier[0] - e.at[0], o.userData.barrier[1] - e.at[1]) < 3), s: S.solids.filter(s => s.n === 'barrier' && Math.hypot(s.x - e.at[0], s.z - e.at[1]) < 3) })); }
    if (open !== GOD.on) { open = GOD.on; for (const b of bars) { for (const o of b.m) o.visible = !open; for (const s of b.s) { const i = S.solids.indexOf(s); if (open && i >= 0) S.solids.splice(i, 1); if (!open && i < 0) S.solids.push(s); } } }
    if (open && !busy) { const p = driving() ? DRIVE.J.pos : P.pos; for (const { e } of bars) if (Math.hypot(p.x - e.at[0], p.z - e.at[1]) < D.exit) { busy = true; veil(); go(PLACES.find(o => o.id === e.to)); } } }
  // --- every frame, before Santa's own step
  let tick = 0; const step = H.step; H.step = function (...a) { const dt = a[0] || 0; if (dt) { if ((tick -= dt) < 0) { tick = .3; guard(); barriers(); const K = S.sack; if (GOD.on && !busy && K?.state === 'down' && !S.calm && !window.OPEN && !TW()?.LP && Math.hypot(K.at.x - P.pos.x, K.at.z - P.pos.z) > D.bag) K.hold(); }
    if (whole() && !TW().LI?.in) for (const M of mine.values()) { const J = (M.D || M.F).J, there = !S.indoors && !S.shut; if (M.F) { M.step?.(dt); continue; }
      const on = !!M.D.riding(), d = Math.hypot(P.pos.x - J.pos.x, P.pos.z - J.pos.z); if (on) { S.ride = true; S.trail = 9; if (window.DRIVE !== M.D) { window.DRIVE = M.D; S.drive = J; } } else if (window.DRIVE === M.D) { window.DRIVE = TW().car.D; S.drive = TW().car.D.J; }
      M.D.A.root.visible = there && (on || !S.seen || S.seen(J.pos.x, J.pos.z, 4)); if (on || d < 60 || Math.abs(J.v) > .01) M.D.step(dt); if (M.D.A.root.visible && d < 40) { const c = PL().extra.car ||= [0, 0]; c[0] += M.D.A.tris; c[1] += M.D.A.draws || 3; } } } return step.apply(this, a); };
  // --- the counter
  const fps = v => { keep('santa.dev.fps', v); let e = document.getElementById('dev-fps'); if (!e) { e = document.createElement('style'); e.id = 'dev-fps'; document.head.append(e); } e.textContent = v ? '' : '#fps{display:none!important}'; }; if (!kept('santa.dev.fps', true)) fps(false);
  const api = window.DEBUG = { go, car, places: PLACES, vehicles: VEHICLES, mine, room, D, get busy() { return busy; }, get town() { return whole(); },
    again: () => { if (whole()) load(`${TOWN}&go=${[P.pos.x, P.pos.z, P.yaw].map(n => +n.toFixed(2)).join()}${SUN.k ? '&day=' + SUN.k : ''}`); else location.reload(); },
    get foes() { return foes; }, setFoes(v) { foes = !!v; keep('santa.dev.foes', foes); if (!foes) clear(); }, send, get sends() { const O = PL()?.GO; return !!O?.on && !S.indoors && !S.shut; }, get hasFoes() { return !!PL()?.GO; },
    get light() { return SUN.k; }, setLight(k) { day(k); PL()?.shade(); }, get fps() { return kept('santa.dev.fps', true); }, setFps: fps, perf: perf(S, H) }; find(S, H, api.perf);
  // --- the address: where he begins
  const to = q.get('go'), id = q.get('car'); if (q.get('town') === '3' && (to || id)) (async () => { const p = PLACES.find(o => o.id === to)?.at || (/^-?[\d.]+,-?[\d.]+,-?[\d.]+$/.test(to || '') ? to.split(',').map(Number) : null), v = VEHICLES.find(o => o.id === id); while (!window.READY || !free()) await wait(100); if (p) await jump(p, v ? () => bring(v) : null); else if (v) await bring(v); })();
  return api;
}
