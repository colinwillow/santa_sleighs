// What one can do in the North Pole, and what the room does by itself. No words anywhere.
//   MILK: he sits down and slaps the bar. A cow nods, fills a glass and butts it along the counter, he catches it. Every tap is a swig; an empty glass slides home and a full one comes. The second glass goes past him.
//   With every glass he sways more ON THE STOOL and the picture swims a little (CAM.swim); after the third he nearly goes over. On his feet he is sober at once (standing rule).
//   LIGHT: hold the hand button under the spotlight and it swings round, from the stage over the pole and the hat on the bar to Santa himself; there it follows him.
//   SNOW: a kick, and four flakes come instead of three.   MUSIC: the pianola plays its roll (a real one).
//   THE THREE at the bar, one of them up now and then: pieces/corner/people/gloria_girls.js, gloria_floor.js. Gloria's sweater number is rare: only when somebody starts the pianola, once a visit.
//   THE ACT: A.club.show(). The curtain opens, the light looks into it. Nobody. One strand of tinsel comes down. When Colin's Gloria exists: A.club.star = { come(A, mark, curtain), step(dt, t), gone() , time: seconds } and she has the stage instead of the joke; A.club.pile(n) = how many sweaters lie there (1..5)
import * as T from 'three';
import { act } from '../../pieces/corner/santa/act/act.js';
import { CAM } from '../../pieces/corner/santa/camera.js';
import { use } from '../use.js';
import { say } from '../sound.js';
import { seats, sitter } from '../diner/sit.js';
import { fight } from '../diner/fight.js';
import { meet } from '../diner/near.js';
import { burst } from '../burst.js';
import { lifter } from './arm.js';
import { turned, pt } from '../diner/geo.js';
import { HX, HZ, FY, H, CEIL, BAR, BW, TOP, STOOLS, LANE, SX, SZ, SH, BX, RB, BZ, L1, L2, HAT, TABLES, SPOT, CURT, POLES, DOOR, CHAIRS5, onStage } from './plan.js';
import { seatOf, glass, milk as bottle } from './bar.js';
import { PANELS, SNOW } from './stage.js';
import { CHURN, PIANO } from './things.js';
import { TAKEN } from './guests.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), sm = (t, a, b) => { const x = clamp((t - a) / (b - a)); return x * x * (3 - 2 * x); }, y = FY, on = FY + TOP + .008, CX = CHURN[2], OUT = [CX, -4.118], TALL = .21, BIG = .19;
// what stands loose on the bar: [name, how far along, off the middle, what, turned]
const LOOSE = [['l_milk0', 1.25, -.12, 1], ['l_milk1', 3.7, -.15, 1], ['l_milk2', 4.45, -.15, 0], ['l_glass0', 2.1, -.10, 2], ['l_glass1', 3.05, -.02, 2], ['l_glass2', 5.0, -.06, 2], ['l_jug', 2.6, -.14, 3], ['l_hat', HAT, -.04, 4], ['l_glass4', [TABLES[0][0] - .2, y + .80, TABLES[0][1] - .16], 0, 2], ['l_milk4', [TABLES[0][0] + .2, y + .80, TABLES[0][1] + .14], 0, 0]];
export function loose(P, hat) {
  LOOSE.forEach(([n, s, off, k], i) => { const q = s.length ? s : pt(BAR, s, off, on), B = P.part(n, { at: q, rot: [0, i * 1.7, 0], mat: k === 4 ? 'cloth' : 'glass', hp: 1 }); if (k < 2) bottle(B, k * .7); else if (k === 2) glass(B, i % 3 ? 0 : .12); else if (k === 3) { turned(B, [[.07, 0], [.085, .02], [.085, .13], [.06, .2], [.066, .23]], { c: 0xc4bda2, t: 'paint', ink: .008 }, 12); B.pipe([[.08, .17, 0], [.14, .16, 0], [.13, .06, 0], [.085, .05, 0]], .009, { c: 0x3a4a48, ink: .004 }, 5); turned(B, [[.067, .225], [.07, .235], [.062, .235]], { c: 0x3a4a48, hull: 0, ink: 0 }, 12); } else hat(B); });
  // Santa's glass: its foot is the origin; the milk in it and the glass above the milk are parts, so that it can go down
  P.part('milk', { at: [OUT[0], on, OUT[1]], mat: 'glass', hp: 1 }); turned(P.part('milk_in', { parent: 'milk', mat: 'glass', hp: 1 }), [[.042, 0], [.048, .006], [.050, 1]], { c: 0xf4ecd2, e: .85, ink: .005 }, 10); turned(P.part('milk_air', { parent: 'milk', mat: 'glass', hp: 1 }), [[.051, 0], [.057, 1], [.053, 1], [.049, .05], [0, .05]], { c: 0xb9cfc2, e: .25, ink: 0 }, 10);
  turned(P.part('stream', { at: [OUT[0], on, OUT[1]], mat: 'glass', hp: 1 }), [[.009, 0], [.012, .17]], { c: 0xf4ecd2, e: .85, ink: 0 }, 6);
  // the strand that comes down when nobody else does
  { const B = P.part('strand', { at: [SX + .25, CURT.top, CURT.z + .3], mat: 'cloth', hp: 1 }), C = [0xc9a85c, 0xe0cd98, 0xa58440]; let q = [0, 0, 0]; for (let i = 1; i < 9; i++) { const n = [Math.sin(i * 1.3) * .05, -i * .13, Math.cos(i * 1.7) * .03]; for (const s of [1, -1]) B.quad([q[0] - .014, q[1], q[2]], [n[0] - .014, n[1], n[2]], [n[0] + .014, n[1], n[2]], [q[0] + .014, q[1], q[2]], { c: C[i % 3], e: i % 3 === 1 ? .9 : .3, gloss: .7, ink: 0, free: 1 }); q = n; } }
}
export function play({ aim, flakes }) {
  let A = null, me = null, kick = null, lift = null; const inv = new T.Matrix4(), one = V(1, 1, 1), w = V();
  // ---- the milk
  const m = { ph: 'home', t: 0, s: 0, lv: 0, lv0: 0, want: null, seat: null, held: false, sip: 0, n: 0, late: 99, miss: false, who: null, x: 0, v: 0, fall: 0 }, go = (ph, t = 0) => { m.ph = ph; m.t = t; }, lane = s => pt(BAR, s, LANE, on), home = -.02;
  const order = () => { if (m.ph !== 'home' || m.want === null) return; m.slap = 0; go('call'); };
  const swig = () => { if (m.ph === 'there') { if (m.lv < .05) { m.from = m.s; go('back'); A.say('di_slide', .8, 1.1); return; } if (m.who?.swig()) { m.lv0 = m.lv; } } };
  // how far gone he is, 0 .. 1; it wears off in two minutes, but on his feet nobody sees any of it
  let gone = 0, sway = 0, hic = 9, hop = 0, tumble = -1, body = 0; const LEVEL = [0, .34, .64, 1];
  const drunk = () => { m.held = false; m.sip = 0; A.say('ms_clink', .6, .7); if (m.lv < .05) { m.n++; m.late = 0; hic = 1.1; if (m.n % 3 === 0) tumble = -.9; } };
  function milk(dt, p) {
    m.t += dt; m.late += dt; if (m.late > 120) m.n = 0; const g = p.milk, t0 = m.t - dt, cow = p.cow2; let flow = 0, nod = 0, x, z, yy = on, rock = 0;
    if (m.ph === 'home') { [x, , z] = [OUT[0], 0, OUT[1]]; m.lv = Math.max(0, m.lv); }
    if (m.ph === 'call') { [x, z] = OUT; nod = Math.sin(clamp(m.t / .5) * Math.PI) * .25; if (t0 < .12 && m.t >= .12) A.say('ms_block', .8, 1.2); if (m.t > .55) go('pour'); }
    if (m.ph === 'pour') { [x, z] = OUT; nod = .20 * sm(m.t, 0, .25) - .62 * sm(m.t, 1.75, 1.92) + .42 * sm(m.t, 1.95, 2.4); flow = m.t > .28 && m.t < 1.5 ? 1 : 0; m.lv = Math.max(m.lv, clamp((m.t - .3) / 1.2)); if (t0 < .28 && m.t >= .28) { A.say('fi_slosh', .8, 1.15); A.say('st_creak', .5, 1.4); } if (m.t > 1.85) { A.say('ms_clack_1', .8, .9); A.say('di_slide', .9); m.miss = m.n % 3 === 1 && !m.missed; go('in', 0); m.s = home; } }
    if (m.ph === 'in') { const L = m.miss ? BAR.all + .02 : (m.to ?? 0), T0 = m.miss ? 1.0 + L * .16 : 1.0 + L * .17, u = clamp(m.t / T0); m.s = home + (L - home) * (m.miss ? u * (1.35 - .35 * u) : 1 - (1 - u) ** 2.3); rock = Math.sin(m.t * 26) * .10 * (1 - u) * sm(m.t, 0, .2); [x, , z] = lane(m.s); m.near = m.to !== null ? m.to - m.s : 9; if (m.want === null && !m.miss) { m.from = m.s; go('back'); } else if (u === 1) { if (m.miss) { m.missed = true; go('fall'); m.lv0 = 1; } else { go('there'); m.wait = .35; A.say('ms_clink', .5, .8); m.missed = false; } } }
    if (m.ph === 'fall') { const e = pt(BAR, BAR.all, LANE, on), v = 1.5; x = e[0] + v * m.t; z = e[2]; yy = on - 4.9 * m.t * m.t; rock = -m.t * 4; if (yy < y + .03) { yy = y; if (m.fall === 0) { m.fall = 1; w.set(x, y, z); say(A.root, 'ms_glassfall', 1, 1); bits.at(x, z); } g.scale.setScalar(.0001); } if (m.t > 1.5) { m.fall = 0; m.lv = 0; g.scale.setScalar(1); go('drop'); } }
    // a new glass comes out of the pipe
    if (m.ph === 'drop') { [x, z] = OUT; const u = clamp(m.t / .32); yy = on + .55 * (1 - u * u); if (t0 < .32 && m.t >= .32) A.say('ms_clink', .8, 1.1); nod = -.12 * Math.sin(clamp((m.t - .5) / .7) * Math.PI * 3) * .6; if (m.t > 1.25) { go('home'); if (m.want !== null) go('call', .3); } }
    if (m.ph === 'there') { [x, , z] = lane(m.s); if (m.want === null) { m.from = m.s; go('back'); } else if (m.wait > 0 && (m.wait -= dt) <= 0) swig(); }
    if (m.ph === 'back') { const u = clamp(m.t / (.7 + m.from * .13)); m.s = m.from + (home - m.from) * u * u * (3 - 2 * u); [x, , z] = lane(m.s); if (u === 1) { A.say('ms_clink', .6, .9); m.lv = 0; go('home'); if (m.want !== null) go('call', .3); } }
    if (!m.held) { g.position.set(x, yy, z); g.rotation.set(m.ph === 'fall' ? rock : 0, 0, m.ph === 'fall' ? 0 : rock); }
    p.milk_in.visible = m.lv > .01; p.milk_in.scale.y = Math.max(.01, m.lv * BIG * .9); p.milk_air.position.y = m.lv * BIG * .9; p.milk_air.scale.y = TALL - m.lv * BIG * .9; p.stream.scale.set(flow ? 1 : .0001, 1, flow ? 1 : .0001); cow.rotation.x += (nod - cow.rotation.x) * (1 - Math.exp(-26 * dt));
  }
  // splinters of the glass that nobody caught
  const bits = { list: [], at(x, z) { const G = this.list; G.forEach((g, i) => { g.position.set(x, y + .06, z); g.userData.v.set(Math.sin(i * 2.4) * (.6 + i % 3 * .4), 1.3 + (i % 4) * .4, -Math.abs(Math.cos(i * 2.4)) * 1.1); g.visible = true; }); this.t = 0; }, t: 99, step(dt) { if (this.t > 30) return; this.t += dt; for (const g of this.list) { const v = g.userData.v; if (g.position.y > y + .012 || v.y > 0) { v.y -= 9.5 * dt; g.position.addScaledVector(v, dt); g.rotation.x += 9 * dt; g.rotation.y += 5 * dt; if (g.position.y <= y + .012) { g.position.y = y + .012; g.rotation.x = 0; } } if (this.t > 30) g.visible = false; } } };
  let round = null, seatK = 0, seatD = 0, H1 = null; const face = yaw => { const d = yaw + A.root.rotation.y - H1.C.yaw; round = { H: H1, d: Math.atan2(Math.sin(d), Math.cos(d)), t: 0 }; }, watch = q => { /* so far to his right that the opening of the curtain stands free beside him */ const a = Math.atan2(q.x - SX, q.z - CURT.z), b = q.ry + Math.PI; return Math.atan2(Math.sin(a - b), Math.cos(a - b)) + .33; }; const LAP = { side: 1.12 }, VIEW = { side: 1.22, near: 1.75, far: 3.7 };
  const at = i => { const q = seatOf(i); return q; }, STAND = .37;
  const stools = STOOLS.map((s, i) => { const q = at(i), S = s - .13; return { at: [q.x, y, q.z], ry: q.ry, face: q.ry + Math.PI, out: [q.x + q.nx * .4, q.z + q.nz * .4], clip: 'sit_counter', drink: 'sit_counter_drink', h: .8, seat: 'seat' + i, way: { kind: 'stool', top: TOP + .001, rail: .19, hurry: () => !!war.foe }, only: () => !TAKEN.includes(i) && !war.foe && !war.out('seat' + i),
    on(B, H) { m.who = sitter(H); m.to = m.want = s + .13; m.seat = i; body = 0; /* the picture comes round to his right side and closer: from behind his back hides the whole bar */ H1 = H; face(q.ry + Math.PI + (show.on ? watch(q) : VIEW.side)); }, off() { round = null; seatK = 0; m.want = null; m.held = false; m.sip = 0; sway = body = 0; tumble = -1; CAM.swim = 0; },
    held(B, M, d) { const g = B.parts.milk, u = clamp((d.at * 3.8 - 1.4) / .8); m.held = true; if (u > 0 && !m.sip) { m.sip = 1; B.say('hm_gulp', .9); } else if (u > .55 && m.sip === 1) { m.sip = 2; B.say('hm_gulp', .7, .92); } m.lv = Math.max(0, m.lv0 - u * .52); g.parent.updateWorldMatrix(true, false); inv.copy(g.parent.matrixWorld).invert().multiply(M).decompose(g.position, g.quaternion, one); }, drunk,
    after(B, dt, C, sip) { body += dt; seatK = 1; sway += (LEVEL[Math.min(3, m.late < 120 ? m.n : 0)] - sway) * (1 - Math.exp(-1.2 * dt)); const k = sway, still = sip >= 0 ? .35 : 1, o = { roll: Math.sin(body * 1.15) * .17 * k * still, lean: (.05 + Math.sin(body * .83 + 1) * .06) * k * still, twist: Math.sin(body * .61) * .10 * k * still, head: Math.sin(body * 1.15 - .7) * .16 * k * still, nod: .06 * k, hop: 0 }; let busy = k > .02;
      // hiccup
      if (m.n && m.late < 120 && sip < 0) { hic -= dt; if (hic <= 0 && tumble < -.8) { hic = 6.5 - 3.5 * k + Math.random() * 3; hop = .36; B.say('cl_hic', .9); } } if (hop > 0) { hop = Math.max(0, hop - dt); const u = 1 - hop / .36, b = Math.sin(Math.min(1, u * 1.5) * Math.PI); o.hop = .035 * b; o.lean -= .16 * b; o.nod -= .22 * b; busy = true; }
      // the third one: over to his right it goes, one hand rows in the air, the other one holds on
      if (tumble > -1) { const t0 = tumble; tumble += dt; if (t0 < 0 && tumble >= 0) { B.say('st_creak', 1, .8); B.say('ms_gasp', .8); } if (tumble > 0) { const t = tumble, u = sm(t, 0, .55) * (1 - sm(t, 1.65, 2.05)) + -.22 * sm(t, 1.75, 2.1) * (1 - sm(t, 2.15, 2.6)), wob = Math.sin(t * 13) * .05 * sm(t, .4, .6) * (1 - sm(t, 1.5, 1.7)); o.tip = -(.52 * u + wob); o.roll += .16 * u; o.head += .3 * u; o.lean -= .08 * u; o.wave = { side: 'Right', k: sm(t, .05, .3) * (1 - sm(t, 1.7, 2.1)), a: t * 15 }; const g = B.parts['seat' + i]; g.rotation.z = Math.sin(clamp(t / 2.4) * Math.PI) * .10 * Math.cos(g.rotation.y); if (t0 < 1.8 && t >= 1.8) { B.say('dn_squeak', 1, .8); B.say('ms_block', .9, .8); } if (t > 2.7) { tumble = -1; g.rotation.z = 0; hic = 1.2; } busy = true; } }
      // he slaps the bar: that is an order
      if (m.slap >= 0) { m.slap += dt; const t = m.slap, up = sm(t, 0, .22) * (1 - sm(t, .24, .34)); if (t > .6) m.slap = -1; else { const q = lane(m.want - .30); o.reach = { side: 'Right', k: sm(t, 0, .12) * (1 - sm(t, .42, .6)), at: B.root.localToWorld(w.set(q[0], on + .07 + .24 * up, q[2])).clone() }; busy = true; } }
      // and here it comes: his left hand waits for it on the counter
      if (m.ph === 'in' && m.near < .9 && m.near > -1.2) { const q = lane(m.miss ? m.want - .04 : Math.min(m.s, m.want) - .07), k2 = sm(.9 - m.near, 0, .45) * (m.miss ? 1 - sm(-m.near, .25, .9) : 1); o.reach = { side: 'Left', k: k2, at: B.root.localToWorld(w.set(q[0], on + .075, q[2])).clone() }; if (m.miss) o.twist += -.35 * sm(-m.near, -.1, .5) * (1 - sm(-m.near, .8, 1.2)); m.let = 0; busy = true; }
      else if (m.ph === 'there' && (m.let = (m.let || 0) + dt) < .35 && sip < 0) { const q = lane(m.want - .07); o.reach = { side: 'Left', k: 1 - sm(m.let, .1, .35), at: B.root.localToWorld(w.set(q[0], on + .075, q[2])).clone() }; busy = true; }
      if (busy) { if (sip >= 0) o.free = 'Right'; C.sway(o); } CAM.swim = k * k * .9 + (tumble > 0 ? .5 * Math.sin(clamp(tumble / 2.6) * Math.PI) : 0); } }; });
  // ---- the light: its way round, and where it falls
  const hat = pt(BAR, HAT, -.04, on), WAY = [[SX, y + SH, SZ - .05, 0], [POLES[0][0] + .25, y + SH, POLES[0][1] + .35, 0], [SX + CURT.x - .7, y + SH, CURT.z + .55, 0], [...hat, 0], null, [DOOR.x, y, HZ - .8, 0], [PIANO.x + .8, y, PIANO.z, 0]], beam = { u: 0, turn: 0 };
  const swing = (dt, H) => { me = H.P; beam.turn = .3; beam.u = (beam.u + dt * .62) % WAY.length; lift ||= lifter(H); lift.at.copy(A.root.localToWorld(rod(w))); lift.want = 1; };
  // the end of the broom stick on its back
  const rod = v => { A.parts.spot.updateWorldMatrix(true, false); return A.root.worldToLocal(A.parts.spot.localToWorld(v.set(0, -1.01, -.32))); };
  const light = (dt, foe) => { beam.turn -= dt; if (beam.turn > 0) { if (Math.random() < dt * 5) A.say('st_creak', .35, 1.5); } const i = Math.round(beam.u) % WAY.length, snap = beam.turn <= 0 && !show.on; if (snap) { const d = i - beam.u; beam.u += (Math.abs(d) > 2 ? 0 : d) * (1 - Math.exp(-4 * dt)); if (Math.abs(d) > 2) beam.u = 0; } const q = k => WAY[k % WAY.length] || (me ? (A.root.worldToLocal(w.copy(me.pos)), [w.x, y, w.z]) : WAY[0]), a = q(Math.floor(beam.u)), b = q(Math.floor(beam.u) + 1), f = sm(beam.u % 1, 0, 1), her = !show.on && C?.star?.lit && Math.round(beam.u) % WAY.length === 0 && beam.turn <= 0 ? A.root.worldToLocal(w.copy(C.star.lit)).toArray() : null, to = show.on ? show.to : her || [0, 1, 2].map(k => a[k] + (b[k] - a[k]) * f), k = 1 - Math.exp(-(show.on ? 2.6 : her ? 5 : 9) * dt); aim.to.x += (to[0] - aim.to.x) * k; aim.to.z += (to[2] - aim.to.z) * k; aim.floor += (to[1] - aim.floor) * k; aim.to.y += (to[1] + (show.on ? show.up : her ? 1 : .5) - aim.to.y) * k; };
  // ---- the pianola
  const roll = { on: false, t: 0, vol: 0 }; let band = 0; const music = (dt, p) => { band = clamp(band + dt * (A.inside && !roll.on && !show.on ? .8 : -1.6)); if (band > 0 && A.inside) A.hum('cl_floor_loop', .55 * band, C?.sad?.rate ?? 1); roll.vol = clamp(roll.vol + dt * (roll.on ? 2 : -3)); if (roll.vol > 0) A.hum('cl_roll_loop', .75 * roll.vol, .965 + .035 * roll.vol); if (roll.on) roll.t += dt; for (let i = 0; i < 4; i++) { const k = roll.on ? Math.max(0, Math.sin(roll.t * (7.1 + i * 1.3) + i * 2)) ** 4 * (Math.sin(roll.t * 1.7 + i) > -.4 ? 1 : 0) : 0, g = p['keys' + i]; g.rotation.x += (.075 * k - g.rotation.x) * (1 - Math.exp(-28 * dt)); } };
  // ---- the act
  const show = { on: false, t: 0, to: [SX, y + SH, SZ], up: 1.0, open: 0, cue: -1, next: 0, fell: -1, seen: false }, HOME = [SX, y + SH, SZ - .05], LOOK = [SX, y + SH, CURT.z + .25]; let C = null;
  const begin = () => { if (show.on) return false; show.on = true; show.t = 0; show.seen = true; show.fell = -1; beam.u = 0; show.to = HOME; show.up = 1; A.say('pl_relay', .9); if (seatK && m.seat !== null) { const q = at(m.seat); face(q.ry + Math.PI + watch(q)); } return true; };
  const stopShow = () => { if (show.on) C.star?.gone?.(); show.on = false; show.cue = -1; show.t = 0; show.fell = -1; roll.on = false; beam.u = 0; show.to = HOME; show.up = 1; };
  const ENTRY = [2.06, 2.52]; /* upright, sideways */ let lead = 0, was = false; // he has gone out: everything stops, next time the number can be had again
  function stage(dt, p) {
    if (round && round.t < 1) { const t0 = round.t; round.t = Math.min(1, t0 + dt / 1.1); round.H.C.turn({ yaw: round.d * (sm(round.t, 0, 1) - sm(t0, 0, 1)), pitch: 0 }); }
    if (!!A.inside !== was) { was = !!A.inside; show.seen = false; if (!was) stopShow(); else lead = .35; }
    // he has come in: the picture comes round a little towards the three at the bar, once, and only if he walked straight in
    if (lead > 0 && (lead -= dt) <= 0) { const h = globalThis.CORNER?.H; if (h && !sitter(h).busy) { const d = Math.PI * 2 + A.root.rotation.y - h.C.yaw; if (Math.abs(Math.atan2(Math.sin(d), Math.cos(d))) < .6) { H1 = h; face(ENTRY[innerWidth > innerHeight ? 1 : 0] + Math.PI); } } }
    if (show.cue > 0) { /* the star is still on her way to the curtain */ if (show.cue < .6 && C.star?.ready && !C.star.ready()) show.cue = .6; if ((show.cue -= dt) <= 0) begin(); } const w2 = 2 * CURT.x / PANELS, S = p.strand; let open = 0;
    if (show.on) { const t0 = show.t, t = show.t += dt, ran = x => t0 < x && t >= x, star = C.star, end = star ? 3.2 + (star.time || 20) : 10.4;
      if (ran(1.0)) { A.say('ms_rope', .8, 1.1); A.say('ms_rustle', .9, .8); } open = sm(t, 1.0, 2.7) * (1 - sm(t, end, end + 1.6)); if (ran(1.5)) { show.to = LOOK; show.up = 1.05; } if (ran(end)) { A.say('ms_rustle', .8, .9); show.to = HOME; show.up = 1; }
      if (star) { if (ran(2.4)) star.come?.(A, A.spots.gloria_mark, A.spots.gloria_curtain); if (t > 2.4 && t < end) star.step?.(dt, t - 2.4); if (ran(end + 1.6)) star.gone?.(); }
      else { /* nobody. The light looks left, looks right, somebody coughs, and a strand comes down */ if (ran(4.2)) show.to = [SX - .85, y + SH, CURT.z + .3]; if (ran(5.2)) { show.to = [SX + .85, y + SH, CURT.z + .3]; A.say('ms_cough', .5, .85); } if (ran(6.1)) { show.to = [SX + .25, y + SH, CURT.z + .45]; show.fell = 0; } }
      if (t > end + 2.2) { show.on = false; if (!star) C.clap?.(); beam.u = 0; if (roll.self) { roll.on = roll.self = false; A.say('ms_clack_1', .7, .9); } if (seatK && m.want !== null) face(at(m.seat).ry + Math.PI + VIEW.side); } }
    show.open = open; for (let i = 0; i < PANELS; i++) { const g = p['tin' + i], s = i < PANELS / 2 ? -1 : 1, k = s < 0 ? i : PANELS - 1 - i, x0 = SX - CURT.x + w2 * (i + .5); g.position.x = x0 + s * open * (k * w2 * .80); g.scale.x = 1 - .38 * open; g.rotation.z += s * .10 * Math.sin(open * Math.PI); }
    if (show.fell >= 0) { const t = show.fell += dt, L = CURT.top - (y + SH) - .02, d = clamp(t / 3.4), low = L - 1.04, k = d * low + Math.sin(t * 3.1) * .03; S.visible = true; const lay = sm(t, 3.3, 3.9); S.position.set(SX + .25 + Math.sin(t * 2.2) * .16 * (1 - lay), CURT.top - Math.min(k, low) - lay * 1.0, CURT.z + .45 + Math.cos(t * 1.7) * .08); S.rotation.set(-1.45 * lay, Math.sin(t * 1.4) * .9 * (1 - lay) + .5 * lay, Math.sin(t * 2.2 + 1) * .22 * (1 - lay)); if (t - dt < 3.4 && t >= 3.4) A.say('ms_rustle', .35, 1.6); if (t > 60) { show.fell = -1; } } else S.visible = false;
  }
  // ---- the snow machine
  let jolt = 0, blown = false; const snow = n => { if (flakes.t >= 0 && flakes.t < 1) { flakes.n = n; return; } flakes.t = 0; flakes.n = n; blown = false; }; const machine = (dt, p) => { jolt = Math.max(0, jolt - dt * 1.4); const run = flakes.t >= 0 && flakes.t < 3.6; if (run) A.hum('ms_fan_loop', .35 * sm(flakes.t, 0, .3) * (1 - sm(flakes.t, 3.2, 3.6)), .8 + .3 * sm(flakes.t, 0, .6) - .4 * sm(flakes.t, 2.6, 3.6)); if (!blown && flakes.t > 3.4) { blown = true; jolt = Math.max(jolt, .45); A.say('ms_cough', .7, 1.05); } p.snowbox.rotation.z = Math.sin(jolt * 34) * .05 * jolt; p.snowbox.rotation.x = -.05 * jolt * Math.abs(Math.cos(jolt * 21)); };
  const boot = H => { if (kick === false) return; const hit = K => { K.go(); kicks = { K, H, t: 0 }; }; if (kick) hit(kick); else { kick = false; act(H.M, 'kick').then(K => { kick = K; hit(K); }); } }; let kicks = null;
  const thump = () => { jolt = 1; A.say('imp_metal', 1, .7); A.say('st_tin', .8, .7); snow(4); };
  // ---- blows
  const war = fight({ y, on, HX: HX - .1, HZ: HZ - .1, CEIL, bar: [BX - .3, BX + RB + L2, -4.1, BZ + RB + .3], tables: [], door: [DOOR.x, HZ], shown: () => true, puddle: null, wet: '', sticky: /^$/, brittle: /^l_(milk|glass|jug)/, open() { }, lamps: [],
    solid: (x, z) => { const bow = x > BX + RB ? Math.abs(z - BZ - RB) < BW && x < BX + RB + L2 : z > BZ ? Math.abs(Math.hypot(x - BX - RB, z - BZ) - RB) < BW : Math.abs(x - BX) < BW && z > BZ - L1; return bow ? on : TABLES.some(q => Math.hypot(x - q[0], z - q[1]) < .4) ? y + .79 : onStage(x, z) ? y + SH : y; },
    stools: STOOLS.map((_, i) => ['seat' + i, seatOf(i).x, seatOf(i).z]).filter((_, i) => !TAKEN.includes(i)), loose: [...LOOSE.map(([n, , , k]) => [n, k === 4 ? .06 : .04, k === 4 ? 'dn_flop' : k === 3 ? 'st_china' : 'ms_clink', null, k === 3 ? .8 : 1]), ...STOOLS.map((_, i) => ['seat' + i, .1, 'st_tin', null, .6, 2]).filter((_, i) => !TAKEN.includes(i)), ...[0, 1, 2].map(i => ['chair' + i, .92, 'st_wood', null, .9])],
    answers: [['kicked', [SNOW.at[0], y + .5, SNOW.at[1]], .75], ['pound', [PIANO.x + .2, y + .7, PIANO.z], .95]] });
  const acts = { kicked: { time: .2, quiet: true, once: true, move() { }, start(v) { if (v) thump(); } }, pound: { time: .3, quiet: true, once: true, move() { }, start(v) { if (v) { A.say('st_wood', 1, .7); roll.on = !roll.on; } } } };
  return { acts, show, get roll() { return roll; },
    ready(B, club) { A = B; C = club; Object.assign(C, { star: null, show: begin, pile(n) { for (let i = 1; i < 5; i++) A.parts['pile' + i].visible = i < n; }, milk: m, order, stage: show, roll, war, light: beam, get sway() { return sway; } });
      const g = new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute([0, 0, 0, .05, 0, .01, .015, .004, .045, .05, 0, .01, 0, 0, 0, .015, .004, .045], 3)), M = new T.MeshBasicMaterial({ color: new T.Color(.42, .56, .50), side: T.DoubleSide }); for (let i = 0; i < 9; i++) { const q = new T.Mesh(g, M); q.visible = false; q.scale.setScalar(.7 + (i % 3) * .4); q.userData = { packed: 1, noShadow: 1, v: V() }; A.root.add(q); bits.list.push(q); }
      war.ready(A); meet(A, [{ at: [0, y, 0], r: 11, go(v) { if (!v) { war.tidy(); m.n = 0; } } }]);
      // the armchairs at the catwalk: he sinks in, she comes (gloria_floor.js)
      const sunk = CHAIRS5.map(([x, z, r], i) => ({ at: [x + Math.sin(r) * .02, y, z + Math.cos(r) * .02], ry: r, out: [x + Math.sin(r) * .88, z + Math.cos(r) * .88], clip: 'sit_booth', only: () => !war.foe && !show.on, edge: B => B.parts['arm' + i], on(B, H) { me = H.P; seatK = .6; C.star?.visit?.(i); H1 = H; face(r + Math.PI + (i === 2 ? -LAP.side : LAP.side)); H.B.nosmoke = true; }, off() { round = null; seatK = 0; if (H1) H1.B.nosmoke = false; C.star?.leave?.(); } }));
      seats(A, [...stools, ...sunk], [...war.throws,
        // seated: the bar in front of him is the order, the glass is a swig
        { get at() { return m.want === null ? [0, -9, 0] : [...lane(m.want)]; }, reach: 1.6, lead: .9, icon: 'milk', only: S => S.settled && m.want !== null && !(tumble > -.9) && !C.star?.film.on, edge: B => m.ph === 'there' ? B.parts.milk : B.parts.cow2, go() { if (m.ph === 'home') order(); else swig(); } },
        { at: [PIANO.x + .25, y + .9, PIANO.z], reach: 1.5, only: S => !S.on, icon: 'hand', edge: B => B.parts.piano, go() { roll.on = !roll.on; roll.self = roll.on && !show.seen; A.say('ms_clack_1', .8, .8); A.say('st_creak', .5, 1.2); if (roll.on && !show.on && !show.seen) show.cue = 4; else if (!show.on) show.cue = -1; } },
        { at: [DOOR.x, y + 1.1, HZ + .11], reach: 1.9, any: true, only: S => !S.on, icon: 'door', edge: B => B.parts.door, go(B) { if (!B.burst) { B.act('open'); B.say('hm_creak', .7); } } }]);
      const wp = (x, z) => { const v = A.root.localToWorld(V(x, y, z)); return v; }, ry = () => A.root.rotation.y;
      use({ of: A, icon: 'hand', r: 1.15, up: 1.2, at: () => { const q = rod(w); return wp(q.x, q.z); }, edge: () => A.parts.spot, when: H => { me = H.P; return !show.on && !sitter(H).busy; }, run: swing });
      use({ of: A, icon: 'kick', r: 1.25, at: () => wp(SNOW.at[0], SNOW.at[1] + .3), edge: () => A.parts.snowbox, when: H => !kicks && !sitter(H).busy, stand: () => { const q = wp(SNOW.at[0] - .05, SNOW.at[1] + 1.02); return [q.x, q.z, ry() + Math.PI]; }, go: boot });
      burst(A, { part: 'door', act: 'open' }); },
    roam(x) { me = x.P; if (kicks) { kicks.t += x.dt; if (kicks.K.run(x.dt)) thump(); if (kicks.t > 1.6) kicks = null; } },
    step(dt, p) { if (!A) return; dt = Math.min(dt, .05); seatD += (seatK - seatD) * (1 - Math.exp(-2.6 * dt)); if (CAM.small?.of === A) CAM.small.dist = VIEW.far + (VIEW.near - VIEW.far) * seatD; milk(dt, p); bits.step(dt); light(dt); music(dt, p); stage(dt, p); machine(dt, p); war.step(dt, p);
      // the pole has not been oiled since it was put up
      squeak -= dt; if (squeak < 0) { squeak = 5.2; say(p.pole, 'st_creak', .3, 1.7); } } }; }
let squeak = 3;
