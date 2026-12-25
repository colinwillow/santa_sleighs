// How the three singers fight, and how it ends. hunt.js counts their hits; everything else is here, and everything goes by the song (song.js): they step on every second beat, fill up before a long word and blow on it.
//   one record for all three. Falls one silent, the others sing its word too; the last one alone sings all of it, faster and higher
//   milk: the record skips, all three do the same half step again and again, and the crank of the tall one is weak
//   nobody touched for as long as a whole verse: they stop, look at each other, and he gets their cookies
//   all three silent: the song runs down and stops before its last word; behind the door somebody hums it
import * as T from 'three';
import { clamp, lerp, smooth } from './rig.js';
import { studio } from '../sound.js';
import { make } from '../kit.js';
import { walled } from './path.js';
import { SONG, TURN, beatAt, timeAt } from './song.js';
const V = (x = 0, y = 0, z = 0) => new T.Vector3(x, y, z), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), WHITE = [0xf2eedd, 0xe4e0d0, 0xc9d6d0], NAMES = ['tall', 'wireless', 'little'];
// a gust: far = how many metres, wide = to each side in radians, push = metres a second right before the horn, hurt = so near it throws him over. at, side: where each likes to stand, seen from Santa. mouth: height of the horn. step: metres in one step
export const GUST = {
  tall: { far: 8.5, wide: .36, push: 9.5, hurt: 2.9, at: 5, side: 0, mouth: 3.4, step: .75 },
  wireless: { far: 6, wide: .62, push: 7, hurt: 2.2, at: 4.4, side: .62, mouth: 2.2, step: .9 },
  little: { far: 5.6, wide: .3, push: 8, hurt: 2, at: 3.9, side: -.62, mouth: 1.5, step: 1 },
};
// skip: seconds the record hangs, rest: so long it cannot happen again. alone: speed of the last one. calm: beats without a blow from Santa until they give up. door: where the end happens (x, height, z, turn)
export const CHOIR = { skip: 4.6, rest: 3, alone: 1.2, calm: SONG.verse, door: [-5.83, 1.42, -9.06, Math.PI / 2] };
// the record: its own hand on the clock. While it is heard the sound says what time it is, otherwise the game does
class Record {
  constructor() { this.pos = 0; this.rate = 1; this.on = false; this.vol = 1; this.src = null; this.buf = {}; this.last = 0; }
  load(q) { if (this.asked) return; this.asked = true; for (const f of [SONG.file, SONG.last]) fetch(q.url(f)).then(r => r.arrayBuffer()).then(b => q.ac.decodeAudioData(b, x => { this.buf[f] = x; }, () => {})).catch(() => {}); }
  play(pos = this.pos) { this.pos = pos; this.on = true; this.cut(); }
  cut() { if (!this.src) return; const { s, g } = this.src, t = s.context.currentTime; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(0, t, .008); s.stop(t + .06); this.src = null; }
  stop() { this.on = false; this.cut(); }
  step(dt, root, wob = 0) {
    const q = studio(); if (q) this.load(q); if (!this.on) return; const r = Math.max(.02, this.rate * (1 + wob)), B = this.buf[SONG.file]; let d = dt * r;
    if (q && B) { const t = q.ac.currentTime; if (this.src) { const e = t - this.last; if (e > .15) this.cut(); else d = e * r; } if (!this.src && this.pos < B.duration - .05) { const s = q.ac.createBufferSource(), g = q.ac.createGain(); s.buffer = B; g.gain.value = 0; s.connect(g); g.connect(q.out); s.start(0, Math.max(0, this.pos)); this.src = { s, g }; d = 0; } this.last = t; if (this.src) { const { s, g } = this.src; s.playbackRate.value = r; g.gain.cancelScheduledValues(t); g.gain.setTargetAtTime(this.vol * q.far(root, 14), t, .02); g.gain.setTargetAtTime(0, t + .3, .08); } }
    this.pos += d;
  }
  // the last word, from inside the house
  word(root) { const q = studio(), B = this.buf[SONG.last]; if (!q || !B) return; const s = q.ac.createBufferSource(), g = q.ac.createGain(); s.buffer = B; g.gain.value = 1.1 * q.far(root, 14); s.connect(g); g.connect(q.out); s.start(); }
}
class Choir {
  constructor(o) { this.o = o; this.m = {}; this.R = new Record(); this.phase = 'sleep'; this.t = 0; this.beat = 0; this.sung = 0; this.touched = 0; this.acts = []; this.hang = 0; this.wait = 0; this.slump = 0; this.flake = 0; this.sleeping = 1; }
  live() { return NAMES.filter(n => this.m[n]?.foe.alive); }
  go(p) { this.phase = p; this.t = 0; this.k = 0; }
  // the rings of a blow: thin arcs of air that grow out of the horn
  air() { if (this.rings) return this.rings; const g = new T.TorusGeometry(1, .028, 4, 12, 2.2), M = this.rings = new T.InstancedMesh(g, new T.MeshBasicMaterial({ color: new T.Color().setRGB(.93, .91, .82) }), 48); M.frustumCulled = false; M.userData.noShadow = true; M.count = 0; this.o.S.scene.add(M); return M; }
  skip() { if (this.phase !== 'sing' || this.wait > 0) return false; this.hang = CHOIR.skip; this.wait = CHOIR.skip + CHOIR.rest; this.groove = Math.floor(this.beat); this.acts = []; this.R.play(timeAt(this.groove)); this.m.tall?.A.say('ms_needle', .9, 1.4); return true; }
  hit(m) { this.touched = this.sung; if (this.hang > 0 && m.n === 'tall') this.slump = 1; }
  // who sings this long word: whoever it belongs to, or one who is still there
  cue(w, u0) { const L = this.live(), jobs = {}; if (!L.length) return; for (const n of w.who) { const p = L.includes(n) ? n : L.slice().sort((a, b) => (jobs[a] || 0) - (jobs[b] || 0))[0]; (jobs[p] ||= 0); jobs[p]++; } for (const p in jobs) { const h = w.hold / jobs[p]; for (let i = 0; i < jobs[p]; i++) { const at = u0 + w.at + h * i; this.acts.push({ m: this.m[p], from: i ? at - .9 : at - SONG.breath, at, to: at + Math.min(h - (jobs[p] > 1 ? .9 : .4), 3.6), hit: false, dir: 0 }); } } }
  step(dt) {
    const { S, P } = this.o, R = this.R, L = this.live(), tall = this.m.tall, src = this.m[L[0]] || tall; this.t += dt; if (this.wait > 0) this.wait -= dt; this.spin = undefined;
    if (this.phase === 'sleep') { if (!R.on) R.play(timeAt(0)); R.vol = .55; R.rate = .93; this.spin = 4.2; if (NAMES.some(n => this.m[n] && this.m[n].b.state !== 'asleep')) { this.go('turn'); for (const n of NAMES) if (this.m[n]) this.m[n].foe.call = true; } }
    else if (this.phase === 'turn') { const c = tall.b.ch; if (c < TURN.lift) { R.rate = .93 - c; } else if (R.on) R.stop(); if (c >= TURN.drop + .2 || tall.b.state === 'stand') { this.go('sing'); R.vol = 1; R.rate = 1; R.play(timeAt(0)); this.beat = 0; this.b0 = -1; this.sung = this.touched = 0; } }
    else if (this.phase === 'sing') this.sing(dt, L); else if (this.phase === 'calm') this.calm(dt, L); else if (this.phase === 'end') this.end(dt);
    if (this.phase === 'soft') { if (this.t > 2.6 && !R.on) { R.rate = .95; R.play(timeAt(0)); tall.A.say('ms_needle', .6); } R.vol = .4; this.spin = R.on ? 4 : 0; }
    // an old spring drives it: asleep it runs badly
    R.step(dt, src.A.root, this.phase === 'sleep' ? .035 * Math.sin(this.t * 1.9) + .02 * Math.sin(this.t * 5.3) : 0); if (R.on && R.pos >= SONG.beats.at(-1)) { R.play(timeAt(0)); this.b0 = -1; this.turnover = true; }
    if (tall) { tall.b.speed = this.hang > 0 ? 0 : this.phase === 'sing' ? 4.6 * R.rate : this.spin ?? 0; const y = tall.A.root; tall.b.mates = NAMES.slice(1).map(n => { const q = this.m[n]; if (!q) return null; const v = y.worldToLocal(V(q.foe.pos.x, q.foe.pos.y + .45, q.foe.pos.z)); return v; }); }
    this.blow(dt);
  }
  sing(dt, L) {
    const { P } = this.o, R = this.R; if (!L.length) { this.acts = []; this.go('end'); const v = Math.floor(this.beat / SONG.verse) * SONG.verse; R.play(timeAt(v + SONG.wind)); this.stopAt = v + SONG.word; return; }
    const alone = L.length === 1 ? CHOIR.alone : 1; if (this.slump > 0) this.slump -= dt * .8; R.rate = (alone) * (1 - .5 * clamp(this.slump)); const old = this.beat;
    if (this.hang > 0) { this.hang -= dt; if (R.pos >= timeAt(this.groove + 1)) { R.play(timeAt(this.groove)); this.jolt = (this.jolt || 0) + 1; for (const n of L) { const b = this.m[n].b; b.S.sway.v += 5; b.S.hat.v += 1.2; b.S.sq.v -= 1; this.m[n].back = .3; } this.m.tall.A.say('ms_needle', .35, 1.6); } this.beat = this.groove; if (this.hang <= 0) { this.b0 = this.groove; R.play(timeAt(this.groove)); } return; }
    this.beat = beatAt(R.pos); if (this.turnover) { this.turnover = false; this.b0 = -1; for (const a of this.acts) { a.from -= SONG.beats.length - 1; a.at -= SONG.beats.length - 1; a.to -= SONG.beats.length - 1; } }
    const u0 = Math.floor(this.beat / SONG.verse) * SONG.verse, v = this.beat - u0, i = Math.floor(this.beat); this.sung += Math.max(0, this.beat - old > 5 ? 0 : this.beat - old);
    if (i > this.b0) { for (let k = Math.max(this.b0 + 1, i - 1); k <= i; k++) this.tock(k - u0, u0, L); this.b0 = i; }
    if (this.sung - this.touched >= CHOIR.calm && !this.acts.length) { this.go('calm'); R.stop(); this.m.tall.A.say('ms_needle', .9, 1.2); }
  }
  // one beat: k = which one of the verse
  tock(k, u0, L) {
    for (const w of SONG.blows) if (k === Math.floor(w.at - SONG.breath)) this.cue(w, u0); const first = k % SONG.bar === 0;
    for (const n of L) { const q = this.m[n], b = q.b; if (first) { b.S.hat.v += 1.6; b.S.sq.v -= .9; } if (k % 2 === 0 && !this.acts.some(a => a.m === q)) q.stride(k % 4 ? 1 : -1); }
  }
  // breath, blow, and what stands in it
  blow(dt) {
    const { S, P } = this.o, M = this.air(), dm = this.dm ||= new T.Object3D(); let c = 0; for (const n of NAMES) { const q = this.m[n]; if (q) q.act = null; }
    for (const a of [...this.acts]) {
      const q = a.m, b = q.b, G = GUST[q.n], u = this.beat; if (!q.foe.alive || b.state === 'hit' || u > a.to || this.phase !== 'sing') { this.acts.splice(this.acts.indexOf(a), 1); b.S.puff.to = b.S.nod.to = 0; q.ease(); continue; }
      if (u < a.from) continue; q.act = a; if (u < a.at) { const k = clamp((u - a.from) / (a.at - a.from)); b.S.puff.to = .25 + .75 * k; b.S.nod.to = -.5 * k; if (!a.in) { a.in = true; q.A.say('ms_breathin', q.n === 'tall' ? 1 : .8, q.n === 'tall' ? .8 : q.n === 'wireless' ? 1.05 : 1.35); } q.locked = a.at - u < .7; continue; }
      const len = a.to - a.at, k = clamp((u - a.at) / len), e = Math.min(1, k * 6, (1 - k) * 4 + .15); q.locked = true; b.S.puff.to = -.3 + .12 * Math.sin(u * 20); b.S.nod.to = .3; if (!a.out) { a.out = true; b.S.sq.v += 2; }
      const y = q.yaw(), dx = Math.sin(y), dz = Math.cos(y), p = q.foe.pos, R2 = this.o.R;
      for (let i = 0; i < 6; i++) { const s = (i / 6 + u * .62) % 1, r = (.3 + s * G.far * Math.tan(G.wide)) * .92, d = .7 + s * (G.far - .7); if (s > k * 4) continue; for (const o of [0, Math.PI]) { dm.position.set(p.x + dx * d, p.y + lerp(G.mouth, 1.1, smooth(0, .6, s)), p.z + dz * d); dm.rotation.set(0, y, o + i * 1.3 + u * .5, 'YXZ'); dm.scale.set(r, r, 1.4).multiplyScalar(1); dm.scale.z = .6 + (1 - s) * 1.2; dm.updateMatrix(); if (c < 48) M.setMatrixAt(c++, dm.matrix); } }
      this.flake -= dt; if (this.flake <= 0) { this.flake = .06; const d = 1 + Math.random() * (G.far - 2), w = (Math.random() - .5) * 1.6 * d * Math.tan(G.wide); at.set(p.x + dx * d + dz * w, p.y + .1, p.z + dz * d - dx * w); q.tear(at, dir.set(dx * 3, .3, dz * 3), 1, WHITE); }
      dir.subVectors(P.pos, p).setY(0); const D = dir.length(); if (D > G.far || D < .01 || P.pos.y - p.y > G.mouth + .6) continue; const off = Math.abs(wrap(Math.atan2(dir.x, dir.z) - y)); if (off > G.wide + .35 / Math.max(1, D) || walled(S, p, P.pos) || S.down) continue;
      if (D < G.hurt && !a.hit && P.rollT <= 0) { a.hit = true; q.bite(); continue; } const v = G.push * e * (1 - .55 * D / G.far) * (P.rollT > 0 ? .3 : 1); P.pos.x += dx * v * dt; P.pos.z += dz * v * dt;
    }
    M.count = c; if (c) M.instanceMatrix.needsUpdate = true; M.visible = c > 0;
  }
  // nobody is hit for a whole verse: bewildered
  calm(dt, L) {
    const { S, P } = this.o, t = this.t; for (const n of L) { const q = this.m[n], b = q.b; b.S.puff.to = 0; b.S.nod.to = t < 1.3 ? 0 : -.15; b.S.tilt.to = t < 3.8 ? (n === 'wireless' ? .3 : -.3) * smooth(.2, .8, t) : 0; q.toward = t > .35 && t < 1.7 ? (n === 'tall' ? this.m[L.at(-1)] : this.m[L[0]]).foe.pos : null; }
    const give = [[2.5, 'little'], [2.95, 'wireless'], [3.4, 'tall']]; while (this.k < 3 && t > give[this.k][0]) { const q = this.m[give[this.k++][1]]; if (!q.foe.alive) continue; q.b.S.sq.v -= 2; q.b.S.nod.v += 4; const p = q.foe.pos; S.drop?.('cookie', { x: p.x, z: p.z }, { x: P.pos.x - p.x, z: P.pos.z - p.z }); q.A.say('ms_plop', .7, 1.3); }
    if (t > 4.6) { for (const n of L) { const q = this.m[n]; q.foe.alive = false; q.b.gaveUp = true; q.b.setState('dead'); q.fell(); } this.go('soft'); }
  }
  // runs down, stops before the last word; the door
  end(dt) {
    const { S, P } = this.o, R = this.R, t = this.t; if (R.on) { const u = beatAt(R.pos); R.rate = Math.max(.2, 1 - .82 * (u - (this.stopAt - SONG.word + SONG.wind)) / (SONG.word - SONG.wind)); this.spin = 4.6 * R.rate; if (u >= this.stopAt - .12) { R.stop(); this.m.tall.A.say('ms_ratchet', .7, .55); this.t = 0; this.quiet = true; } return; }
    if (!this.quiet) return; const D = this.o.gate(); if (!D) return; const b = D.beast, once = (n, s, f) => { if (this.k === n && t > s) { this.k++; f(); } }, [x, y, z] = CHOIR.door;
    D.root.visible = t > 1.2; b.open = smooth(1.25, 1.8, t) * (1 - smooth(9.2, 9.6, t)); b.reach = smooth(1.9, 2.7, t) * (1 - smooth(8.2, 8.9, t)); D.step(dt, t);
    once(0, 1.25, () => D.say?.('ms_lid', .8, .8)); once(1, 3, () => R.word(D.root)); once(2, 6.4, () => D.say?.('ms_hotel', .7, 1.1));
    for (let i = 0; i < 3; i++) once(3 + i, 6.7 + i * .35, () => { b.left--; S.drop?.('cookie', { x: x + 1.95, y: y + 1.05, z }, { x: P.pos.x - x - 1.95, z: P.pos.z - z }); D.say?.('ms_plop', .6, 1.4); }); once(6, 9.55, () => D.say?.('ms_lidshut', .9, .8)); if (t > 10.2 && this.k > 6) { D.root.visible = false; this.go('over'); }
  }
}
const at = V(), dir = V();
export function extra({ S, H, P, A, b, foe, K, shift, world, bite, tear, ease, fell }) {
  const C = S.choir ||= new Choir({ S, P, gate: (() => { let D = null, asked = false; return () => { if (!asked) { asked = true; make('monsters/caroldoor').then(g => { const [x, y, z, a] = CHOIR.door; g.root.position.set(x, y, z); g.root.rotation.y = a; g.root.visible = false; g.root.traverse(m => { m.userData.noShadow = true; }); S.scene.add(g.root); D = g; }); } return D; }; })() }), n = foe.id.replace('carol', '').split('_')[0], G = GUST[n], yaw = () => A.root.rotation.y + b.yaw; let go = null;
  const me = C.m[n] = { n, A, b, foe, bite, tear, ease, fell, yaw, act: null, locked: false, toward: null, back: 0,
    // a step on the beat, to where it likes to stand
    stride(side) { const t = C.live().length ? C.m[C.live()[0]].foe.pos : foe.pos, a = Math.atan2(t.x - P.pos.x, t.z - P.pos.z) + G.side * (C.live().length > 1 ? 1 : 0); at.set(P.pos.x + Math.sin(a) * G.at, 0, P.pos.z + Math.cos(a) * G.at); const x = at.x - foe.pos.x, z = at.z - foe.pos.z, l = Math.hypot(x, z), s = Math.min(l, G.step * (l > 6 ? 1.7 : 1)); go = { t: 0, d: .4, x: l > .25 ? x / l * s : 0, z: l > .25 ? z / l * s : 0, side }; } };
  return {
    // only while the record hangs the crank is weak
    shut: () => n !== 'tall' || C.hang <= 0,
    hard() { if (b.state === 'asleep') { foe.call = true; return true; } return b.state === 'wake' || b.state === 'dead' || C.phase === 'calm'; },
    wet: () => C.skip(), sore() { C.hit(me); },
    mind(dt) {
      A.drive(); b.led = true; if (C.phase === 'turn' || C.phase === 'sleep') return true; const to = me.toward || P.pos, turn = wrap(Math.atan2(to.x - foe.pos.x, to.z - foe.pos.z) - yaw()); b.yaw += clamp(turn * 4, -1, 1) * (me.locked && me.act ? .28 : 2.1) * dt; if (!me.act) me.locked = false;
      if (go) { go.t += dt; const k = clamp(go.t / go.d); if (C.hang <= 0) shift(go.x * dt / go.d, go.z * dt / go.d, true); b.high = Math.sin(k * Math.PI) * .17; b.S.tilt.to = go.side * .1 * Math.sin(k * Math.PI); if (k >= 1) { go = null; b.high = 0; b.S.tilt.to = 0; b.S.sq.v -= 1.4; A.say(n === 'little' ? 'ms_clack' : 'ms_woodstep', .45, n === 'tall' ? .8 : n === 'little' ? 1.5 : 1.1); } world(); }
      // the skipping record: half a step forward, back again
      if (C.hang > 0) { me.back = Math.max(0, me.back - dt); b.high = Math.sin(clamp(me.back / .3) * Math.PI) * .13; b.S.tilt.to = me.back > .15 ? .22 : -.05; } return true; },
    step(dt) { if (b.state === 'hit') { go = null; b.high = 0; } if (n === 'tall') { if (C.m.wireless && C.m.little) C.step(dt); if (b.p?.lamp && C.phase === 'sing') b.p.lamp.scale.setScalar(1 + .22 * Math.exp(-3 * (C.beat % SONG.bar))); } } };
}
