// THE BRAIN: drives a piece against moving people. No DOM, no three.js, no sounds: positions in, moves and hits out. Works in the arena, in a test without a screen, and in the game.
//   const fight = new Fight({ half: [12, 12], blocks: [{ x, z, r }] });          half: the yard (null = no walls)
//   const foe = fight.add(piece, 'toy-driller', { x: 0, z: -8, yaw: 0 });          piece = await make({ quality, showroom: false }); you add piece.root to your scene
//   every frame: for (const e of fight.tick(dt, [{ id, x, y, z, vx, vz, r, safe, down }])) ...   safe = dodging, down = out of the fight
//     e: { type: 'warn', foe, move, time }             a move begins; it can hurt `time` seconds from now at the earliest
//        { type: 'hit', foe, to, move, dmg, push: [x, z], at: [x, y, z] }            he was hit: take dmg from him, push him
//        { type: 'dodged', foe, to, move }   { type: 'open', foe }   { type: 'die', foe }
//   shots: for (const b of fight.bodies()) test b (x, y, z, r, low, foe, id); then fight.hit(b.foe, point, dir, power): point and dir are THREE.Vector3 in the world
//   foe: x, z, yaw, mode, life (1..0), dead, open (the moment to strike), piece.  fight.remove(foe) when its remains are gone.
// Only `max` of them attack at a time; the others keep their distance and spread round him. A run-down driller is wound up by a comrade.

const T2 = Math.PI * 2, clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), near = (v, to, by) => v + clamp(to - v, -by, by);

/* ---- every number of every enemy. Metres, seconds; Santa has 10 health, runs 6.8 m/s.
   health: normal shots it takes (own: the health the piece counts in). speed while it waits, chase while it comes for him; pace: its clock runs faster while it walks. keep: how far it stands while it waits. rest: pause between its attacks. poise: seconds before a hit can stagger it again.
   move: from = range it is used at, warn = seconds from its first sign to the first moment it can hurt, aim = until when it still turns to him, lead = how much of his run it reckons with (0..1), end = its length, open = the moment to strike,
   past: he does not mind a comrade in the line. hits: what hurts, when: a part of the piece (part, off, r), a crack running forward (crack: [start, speed, longest]), a ring in the snow (ring: [first, speed, last]), or what the piece says itself (own). again: may hurt again after so many seconds */
export const FOES = {
  'toy-driller': { health: 36, own: 10, r: .5, tall: 2.2, aimAt: 1.25, speed: 2.9, chase: 5.2, turn: 3.4, keep: [3.8, 5.4], rest: [.8, 1.7], poise: 2.4, tune: { lunge: 2.4, crack: 2.1 }, tires: 3, down: { state: 'RUN DOWN', hold: 6.5, up: 'ALERT', mate: 'WIND UP' }, moves: {
    LUNGE: { play: 'ATTACK', odds: 3, from: [0, 4], warn: .85, aim: .72, end: 1.95, open: [1.15, 1.95], dmg: 2, push: 9, hits: [{ t: [.85, 1.2], part: 'bit', off: [0, -.45, 0], r: .45 }] },
    CRACK: { play: 'FLOOR DRILL', past: 1, odds: 2, from: [2.2, 6], warn: .98, aim: .8, end: 2.5, open: [1.2, 2.5], dmg: 1, push: 6, hits: [{ t: [.98, 2.1], crack: [1.1, 4.7, 6.3], r: .5 }] } } },
  'toy-jack': { health: 44, own: 10, r: .6, tall: 2.1, aimPart: 'head', aimAt: .8, speed: 3.1, chase: 5.6, turn: 5, keep: [3.4, 5.2], rest: [.7, 1.5], poise: 2, tune: { hop: 3 }, guard: { play: 'SHUT', shots: 4, far: 4.5, hold: 1.9, wait: 6 }, moves: {
    BITE: { play: 'ATTACK', odds: 3, from: [1.5, 3.2], warn: 1.15, aim: 1, turn: 4.5, lead: .9, end: 3.75, open: [1.95, 3.75], dmg: 2, push: 8, hits: [{ t: [1.15, 1.5], part: 'head', r: .55 }] },
    WHIP: { play: 'WHIP', past: 1, odds: 2, from: [0, 2.1], warn: 1.33, aim: 0, end: 3.95, open: [2.4, 3.95], dmg: 1, push: 7, hits: [{ t: [1.33, 2.3], part: 'head', r: .5 }] } } },
  'toy-mice': { health: 18, own: 18, r: 1.7, tall: .9, aimAt: .4, speed: 3, chase: 4, turn: 1.9, gait: 'roll', keep: [4.5, 7], rest: [1.6, 2.6], tune: { walk: 4.2, rush: 6.4, swarm: 4.6, drum: .3 }, power: 1, ends: 5, moves: {
    SWARM: { play: 'ATTACK', past: 1, odds: 1, from: [2, 10], face: .9, warn: 1.05, aim: .9, end: 5.6, open: [4.2, 5.6], hits: [{ t: [1.05, 5], own: 1, dmg: .5, push: 1.5, again: .55 }] } } },
  'toy-horse': { health: 60, own: 14, r: .85, tall: 2, aimAt: 1, speed: 2.8, chase: 4.2, turn: 1.8, gait: 'roll', keep: [5.5, 8.5], rest: [1, 2], poise: 3, tune: { charge: 11, run: 15 }, moves: {
    CHARGE: { play: 'ATTACK', odds: 4, from: [3.6, 13], face: 1, warn: 2.5, aim: 2.25, turn: 1.9, lead: .7, end: 8, open: [3.2, 8], dmg: 3, push: 14, hits: [{ t: [2.5, 6], when: 'charging', self: [0, .7, 1.2], r: .75 }, { t: [2.5, 6], when: 'charging', self: [0, .7, 0], r: .6 }] },
    STOMP: { play: 'STOMP', past: 1, odds: 3, from: [0, 2.3], face: 9, warn: .78, aim: 0, end: 1.7, open: [1.1, 1.7], dmg: 1, push: 8, hits: [{ t: [.78, 1.7], ring: [.5, 3.6, 2.2], since: 'slammed', self: [0, 0, 1], r: .35 }] } } },
  'toy-train': { health: 130, own: 24, r: 2.4, tall: 1.5, aimAt: .7, speed: 3, chase: 5.6, keep: [0, .8], rest: [2, 3.2], poise: 3, gait: 'track', tune: { walk: 3.8, close: 5.4, race: 5.8 }, moves: {
    RING: { play: 'ATTACK', odds: 1, from: [0, 3], face: 9, past: 1, warn: .7, aim: 0, end: 14, open: [0, 0], hits: [] } }, always: { t: [0, 1e9], own: 1, dmg: 2, push: 8, again: 1.1 }, hot: { dmg: 1, push: 2 } },
  'toy-top': { health: 32, own: 10, r: .72, tall: 1.5, aimAt: .7, speed: 4.2, chase: 5.5, turn: 6, gait: 'free', keep: [4.5, 7], rest: [.4, .9], poise: 1, tune: { dash: 10, run: 3.2 }, down: { state: 'RUN DOWN', hold: 3.4, up: 'WIND UP' }, moves: {
    DASH: { play: 'ATTACK', odds: 1, from: [2.5, 10], warn: 1.1, aim: 1, lead: .8, end: 4.4, open: [0, 0], after: 'RUN DOWN', dmg: 2, push: 10, hits: [{ t: [1.1, 4.5], when: 'dashing', self: [0, .6, 0], r: 1, again: 1 }] } } },
  /* the big ones (pieces/enemies_big): they walk by speed, their root moves, they say nothing about their state: `end` counts */
  'big-ornament-spider': { root: 1, health: 40, own: 7, r: .6, tall: 1.3, aimAt: .8, speed: 3.2, chase: 6, turn: 4, loco: 'IDLE', keep: [2.8, 4.6], rest: [.7, 1.5], poise: 1.6, moves: {
    POUNCE: { play: 'POUNCE', odds: 3, from: [.7, 2.35], warn: .55, aim: .42, end: 2.4, open: [.95, 1.7], dmg: 1, push: 6, hits: [{ t: [.55, .98], part: 'claw0', r: .4 }, { t: [.55, .98], part: 'claw7', r: .4 }, { t: [.6, .98], part: 'body', r: .5 }] },
    ROLL: { play: 'ROLL', odds: 2, from: [.5, 1.9], warn: .95, aim: .85, end: 3.4, open: [2.1, 3.4], dmg: 2, push: 8, hits: [{ t: [.95, 1.7], part: 'body', r: .6 }] } } },
  'big-stove-brute': { root: 1, health: 90, own: 16, r: .85, tall: 2.3, aimAt: 1.35, speed: 1.15, pace: 2.2, fixed: 1, turn: 1.6, loco: 'IDLE', walk: 'WALK', keep: [2.4, 3.6], rest: [.9, 1.8], poise: 3, moves: {
    SLAM: { play: 'SLAM', odds: 3, from: [0, 2.1], warn: .85, aim: .7, end: 2.4, open: [1, 1.8], dmg: 3, push: 9, hits: [{ t: [.87, 1.1], part: 'flatiron', off: [0, -.3, .1], r: .8 }] },
    BLAST: { play: 'BLAST', odds: 3, from: [1.5, 4], warn: .9, aim: .85, end: 2.8, open: [0, 2.15], dmg: 1, push: 4, hits: [{ t: [1, 2.15], part: 'body', off: [[0, .3, 1.2], [0, .2, 1.9], [0, .1, 2.6], [0, .1, 3.2]], r: .5, again: .5 }] } } },
  'big-tree-lurker': { root: 1, health: 64, own: 12, r: 1.1, tall: 3.4, aimAt: 1.6, speed: 2.4, chase: 4.6, turn: 2.6, loco: 'IDLE', walk: 'WALK', keep: [3.4, 5.4], rest: [.9, 1.9], poise: 2.4, moves: {
    SPIN: { play: 'SPIN', odds: 3, from: [0, 3.4], warn: .95, aim: .8, end: 5.1, open: [2.6, 4.3], dmg: 1, push: 9, hits: [{ t: [.95, 2.5], part: 'trunk', off: [0, 1, 0], r: 1.65, again: .8 }] },
    STAR: { play: 'STAR', past: 1, odds: 2, from: [2.6, 6.2], warn: .8, aim: .72, end: 3, open: [1, 2.6], dmg: 2, push: 6, hits: [{ t: [.8, 2.65], part: 'star', r: .5, again: 1 }] } } } };

/* a bone's place in the world; off in its own space (one point) */
function spot(o, off) { o.updateWorldMatrix(true, false); const e = o.matrixWorld.elements, [a, b, c] = off || [0, 0, 0]; return [e[0] * a + e[4] * b + e[8] * c + e[12], e[1] * a + e[5] * b + e[9] * c + e[13], e[2] * a + e[6] * b + e[10] * c + e[14]]; }
const bone = (p, n) => p.toy ? (p.toy.has(n) ? p.toy.b[n] : null) : p.parts[n];

class Foe {
  constructor(fight, piece, id, at) { const D = FOES[id]; if (!D) throw new Error('no numbers for ' + id); Object.assign(this, { fight, piece, id, D, x: at.x, z: at.z, yaw: at.yaw ?? 0, vx: 0, vz: 0, spin: 0, mode: 'COME', t: 0, rest: .2 + fight.rnd() * .7, wait: 0, move: null, moveT: 0, open: false, dead: false, count: D.health, used: 0, calm: 0, side: fight.rnd() < .5 ? 1 : -1, slot: 0, stuck: 0, detour: 0, shots: 0, shotT: 0, guardT: 0, job: null, mate: null, moving: false, prev: [], had: new Map(), serial: 0 });
    if (piece.tune && D.tune) Object.assign(piece.tune, D.tune); if (piece.perch) piece.perch(false); if (D.gait === 'track') piece.place(this.x, this.z); this.put(0, true); this.say(D.root ? 'IDLE' : 'WALK'); this.go('COME'); this.say('ALERT'); }
  get state() { return this.piece.state; }
  get life() { return this.dead ? 0 : this.piece.life ?? Math.max(0, this.count / this.D.health); }
  say(m) { const now = this.state; if (this.said === m && ['IDLE', 'WALK'].includes(m) && (now === undefined || now === m)) return; this.said = m; this.piece.play(m); }
  go(m) { this.mode = m; this.t = 0; }
  /* hand the piece its place. Toys: a place in the world, the root stays at 0. Big ones: the root moves, the feet hear the speed */
  put(dt, jump) { const p = this.piece, D = this.D; if (D.gait === 'track') { p.ring(this.x, this.z); return; }
    if (D.root) { p.root.position.x = this.x; p.root.position.z = this.z; p.root.rotation.y = this.yaw; const s = Math.sin(this.yaw), c = Math.cos(this.yaw); if (this.mode !== 'DO') p.drive(this.vx * c - this.vz * s, this.vx * s + this.vz * c, this.spin); else p.drive(0, 0, this.spin); }
    else p.drive(this.x, this.z, this.yaw, jump); }
}

export class Fight {
  constructor({ half = null, blocks = [], max = 2, rnd = Math.random } = {}) { Object.assign(this, { half, blocks, max, rnd, foes: [], out: [], time: 0 }); }
  add(piece, id, at) { const f = new Foe(this, piece, id, at); this.foes.push(f); return f; }
  remove(f) { this.foes = this.foes.filter(o => o !== f); }
  get alive() { return this.foes.filter(f => !f.dead); }
  busy(but) { return this.foes.filter(f => f !== but && !f.dead && (f.token)).length; }

  tick(dt, people) { this.out = []; dt = Math.min(dt, .05); this.time += dt; const up = people.filter(p => !p.down);
    this.spread(up); for (const f of this.foes) { if (!f.dead) this.think(f, dt, up); f.piece.tick(dt * (f.D.pace && f.mode === 'ROAM' ? f.D.pace : 1)); if (!f.dead) { this.back(f, dt, up); this.hurt(f, dt, up); } } return this.out; }

  /* those who wait stand round him, not in one heap: everybody gets his own direction, close to the one he has */
  spread(people) { for (const q of people) { const L = this.foes.filter(f => !f.dead && f.on === q && f.D.gait !== 'track').map(f => [Math.atan2(f.x - q.x, f.z - q.z), f]).sort((a, b) => a[0] - b[0]), n = L.length, gap = Math.min(1.1, T2 / Math.max(n, 1) * .8); L.forEach(([a, f], i) => { let push = 0; if (n > 1) { const l = wrap(a - L[(i + n - 1) % n][0]), r = wrap(L[(i + 1) % n][0] - a), dl = l <= 0 ? l + T2 : l, dr = r <= 0 ? r + T2 : r; push = (clamp(gap - dl, 0, gap) - clamp(gap - dr, 0, gap)) * .7; } f.slot = a + push; }); } }

  think(f, dt, people) { const D = f.D, p = f.piece; f.t += dt; f.calm = Math.max(0, f.calm - dt); f.guardT = Math.max(0, f.guardT - dt); f.shotT = Math.max(0, f.shotT - dt); if (!f.shotT) f.shots = 0;
    if (f.state === 'BREAK') return this.die(f);
    let q = null, d = 1e9; for (const o of people) { const k = Math.hypot(o.x - f.x, o.z - f.z) - (o === f.on ? 1 : 0); if (k < d) { d = k; q = o; } } f.on = q; if (q) d = Math.hypot(q.x - f.x, q.z - f.z); const to = q ? Math.atan2(q.x - f.x, q.z - f.z) : f.yaw; f.d = d; f.open = false; f.spin = 0;
    if (p.lost && !f.lost) { f.lost = true; f.token = false; f.move = null; f.go('LOST'); f.said = null; f.say('IDLE'); }
    switch (f.mode) {
      case 'COME': this.turn(f, to, dt); this.halt(f, dt); if (f.t > 1.7) { f.go('ROAM'); f.said = null; } break;
      case 'LOST': f.vx = f.vz = 0; f.open = true; if (f.t > (D.ends || 9)) f.piece.play('BREAK'); break;
      case 'DO': this.act(f, dt, q); break;
      case 'DOWN': { const W = D.down; f.vx = f.vz = 0; f.open = true; if (W.mate && !f.mate) this.call(f); if (f.mate && f.mate.dead) f.mate = null; if (f.t > W.hold && !(f.mate && f.mate.mode === 'CRANK')) this.wake(f, W.up); break; }
      case 'WAKE': f.vx = f.vz = 0; f.open = f.state === 'WIND UP'; if (f.t > .3 && f.state !== 'WIND UP' && f.state !== 'ALERT') { f.go('ROAM'); f.said = null; f.used = 0; f.rest = .3; } break;
      case 'HELP': case 'CRANK': this.help(f, dt); break;
      case 'GUARD': this.halt(f, dt); if (f.t > D.guard.hold) { f.go('ROAM'); f.said = null; f.rest = Math.min(f.rest, .4); } break;
      default: this.roam(f, dt, q, d, to); }
    f.put(dt); }

  /* ---- waiting its turn, coming closer, choosing */
  roam(f, dt, q, d, to) { const D = f.D; if (f.state === 'HURT') { this.halt(f, dt); f.said = null; return; } if (!q) { this.halt(f, dt); f.say(f.D.gait === 'track' ? 'WALK' : D.loco || 'IDLE'); return; } f.rest -= dt;
    if (f.rest <= 0 && !f.token) { f.wait += dt; const first = this.foes.every(o => o === f || o.dead || o.token || !['ROAM'].includes(o.mode) || o.rest > 0 || o.wait <= f.wait); if (first && this.busy(f) < this.max) { f.token = true; f.wait = 0; f.want = this.pick(f, d); f.askT = 0; } }
    let gx, gz, v = D.speed; if (f.token) { f.askT += dt; const M = D.moves[f.want], [a, b] = M.from, soon = Math.hypot(q.x + (q.vx || 0) * .3 - f.x, q.z + (q.vz || 0) * .3 - f.z); const fits = (Math.min(d, soon) >= a * .8 && soon <= b && d <= b + 1.2) || /* he keeps running: strike anyway, better than trotting after him for ever */ (f.chaseT > 4.5 && soon < b * 1.7); f.chaseT = (f.chaseT || 0) + dt; if (fits && Math.abs(wrap(to - f.yaw)) < (M.face ?? .6) && this.clear(f, q, M)) return this.start(f, f.want, q);
      if (f.askT > 1.6) { f.askT = 0; const w = this.pick(f, soon, true); if (w) f.want = w; else f.miss = (f.miss || 0) + 1; if (f.miss > 3) { f.miss = 0; f.token = false; f.chaseT = 0; f.rest = .6 + this.rnd() * .8; } }
      const keep = D.gait === 'track' ? 0 : clamp(d, a + (b - a) * .3, a + (b - a) * .72), dir = Math.atan2(f.x - q.x, f.z - q.z); gx = q.x + Math.sin(dir) * keep; gz = q.z + Math.cos(dir) * keep; if (d > b * .85) { /* he runs: cut him off instead of running after him, and put on speed */ const k = clamp(d / 7, .15, 1.1); gx += (q.vx || 0) * k; gz += (q.vz || 0) * k; v = D.chase || v; } if (fits) { /* only the facing is missing, or a comrade is in the way */ gx = f.x + (this.jam ? Math.cos(to) * f.side * 1.5 : 0); gz = f.z - (this.jam ? Math.sin(to) * f.side * 1.5 : 0); } }
    else { const [a, b] = D.keep, keep = clamp(d, a, b), drift = f.slot + f.side * .22; gx = q.x + Math.sin(drift) * keep; gz = q.z + Math.cos(drift) * keep; if (d > a && d < b) v *= .5; }
    this.walk(f, dt, gx, gz, v, to); }
  /* a move by odds: those that fit the distance count more; `only`: none but those */
  pick(f, d, only) { const L = Object.entries(f.D.moves).map(([n, m]) => [n, m.odds * (n === f.last ? .5 : 1) * (d >= m.from[0] && d <= m.from[1] ? 1 : only ? 0 : .5)]); let s = this.rnd() * L.reduce((a, [, k]) => a + k, 0); if (!s) return null; for (const [n, k] of L) if (k && (s -= k) <= 0) return n; return L[0][0]; }

  /* nobody of his own between him and the target */
  clear(f, q, M) { const dx = q.x - f.x, dz = q.z - f.z, l = Math.hypot(dx, dz) || 1; this.jam = !M.past && this.foes.some(o => { if (o === f || o.dead || o.D.gait === 'track') return false; const ex = o.x - f.x, ez = o.z - f.z, u = (ex * dx + ez * dz) / l; return u > 0 && u < l && Math.abs(ex * dz - ez * dx) / l < o.D.r + .35; }); return !this.jam; }
  start(f, n, q) { f.chaseT = 0; const M = f.D.moves[n]; f.move = n; f.last = n; f.moveT = 0; f.miss = 0; f.serial++; f.had.clear(); f.prev = []; f.warned = 0; f.at = [f.x, f.z]; f.crackAt = null; f.go('DO'); f.said = null; f.piece.play(M.play); this.out.push({ type: 'warn', foe: f, move: n, time: M.warn }); }
  act(f, dt, q) { const D = f.D, M = D.moves[f.move]; f.moveT += dt; const t = f.moveT, s = f.state; this.halt(f, dt * 3);
    if (t < (M.aim || 0) && q) { const k = clamp(M.warn - t + .15, 0, .9) * (M.lead ?? .6); this.turn(f, Math.atan2(q.x + (q.vx || 0) * k - f.x, q.z + (q.vz || 0) * k - f.z), dt, M.turn || D.turn); }
    if (s && t > .1 && M.after && s === M.after) { f.move = null; f.token = false; f.go('DOWN'); return; }
    if (t > (M.open?.[0] ?? 9) && t < (M.open?.[1] ?? 0) && !(f.piece.charging)) { if (!f.told) this.out.push({ type: 'open', foe: f }); f.open = f.told = true; } else f.told = false;
    if (D.gait === 'track') { f.vx = f.vz = 0; if (f.piece.ringed && !f.told2) { f.told2 = true; this.out.push({ type: 'warn', foe: f, move: 'COALS', time: .7 }); } if (q && !f.piece.ringed && Math.hypot(q.x - f.x, q.z - f.z) > 5) f.piece.play('WALK'); }
    if (s ? (t > .15 && s !== M.play) || t > M.end + 6 : t > M.end) this.done(f); }
  done(f) { const D = f.D, [a, b] = D.rest; f.move = null; f.token = false; f.open = f.told = f.told2 = false; f.rest = a + (b - a) * this.rnd(); f.said = null; f.prev = []; if (D.tires && ++f.used >= D.tires + (this.rnd() < .5 ? 1 : 0)) { f.used = 0; f.go('DOWN'); f.piece.play(D.down.state); return; } f.go('ROAM'); if (this.rnd() < .4) f.side *= -1; }

  /* ---- a comrade winds him up again */
  call(f) { let b = null, bd = 12; for (const o of this.foes) if (o !== f && !o.dead && o.id === f.id && o.mode === 'ROAM' && !o.token && o.state !== 'HURT') { const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < bd) { bd = d; b = o; } } if (b && f.t > 1.5) { f.mate = b; b.mate = f; b.go('HELP'); } }
  help(f, dt) { const m = f.mate; if (!m || m.dead || !['DOWN', 'WAKE'].includes(m.mode) || (f.mode === 'HELP' && (f.t > 9 || m.mode !== 'DOWN'))) { this.free(f); return; } const s = Math.sin(m.yaw), c = Math.cos(m.yaw), gx = m.x + .4 * c - 1.2 * s, gz = m.z - .4 * s - 1.2 * c;
    if (f.mode === 'HELP') { if (f.state === 'HURT') { this.halt(f, dt); f.said = null; return; } const d = Math.hypot(gx - f.x, gz - f.z); if (d > .16) { /* round him, not through him */ const side = Math.sin(Math.atan2(f.x - m.x, f.z - m.z) - m.yaw) >= 0 ? 1 : -1, front = Math.cos(Math.atan2(f.x - m.x, f.z - m.z) - m.yaw) > -.35 && d > 1; this.walk(f, dt, front ? m.x + side * c * 1.5 - s * .9 : gx, front ? m.z - side * s * 1.5 - c * .9 : gz, f.D.speed * .85, d < 1.2 ? m.yaw : null, m); return; } this.halt(f, dt); f.yaw += clamp(wrap(m.yaw - f.yaw), -4 * dt, 4 * dt); if (Math.abs(wrap(m.yaw - f.yaw)) > .12) return; f.go('CRANK'); f.piece.crank(() => m.piece.keyAt()); f.said = 'CRANK'; this.wake(m, f.D.down.mate); }
    else { f.vx = f.vz = 0; if (f.t > 2.3) this.free(f); } }
  free(f) { const m = f.mate; f.mate = null; if (m) m.mate = null; f.go('ROAM'); f.said = null; f.rest = 1 + this.rnd(); f.say('WALK'); }
  wake(f, m) { f.go('WAKE'); f.piece.play(m); }

  /* ---- moving */
  turn(f, to, dt, k = f.D.turn || 3) { const e = wrap(to - f.yaw), was = f.yaw; f.yaw += clamp(e * 6, -k, k) * dt; if (Math.abs(e) < k * dt * .2) f.yaw = to; f.spin = dt ? wrap(f.yaw - was) / dt : 0; }
  halt(f, dt) { const k = Math.exp(-9 * dt); f.vx *= k; f.vz *= k; f.x += f.vx * dt; f.z += f.vz * dt; f.moving = false; }
  walk(f, dt, gx, gz, speed, to, but) { const D = f.D; let dx = gx - f.x, dz = gz - f.z, d = Math.hypot(dx, dz); if (D.gait === 'track') { const v = Math.min(D.speed, d * 1.5); if (d > .01) { f.x += dx / d * v * dt; f.z += dz / d * v * dt; } f.say('WALK'); return; }
    /* others and blocks push the way aside before they push the body */
    let ux = d > 1e-3 ? dx / d : 0, uz = d > 1e-3 ? dz / d : 0; if (f.detour > 0) { f.detour -= dt; const a = Math.atan2(ux, uz) + f.side * 1.35; ux = Math.sin(a); uz = Math.cos(a); d = Math.max(d, 1); } let ax = 0, az = 0; const shy = (x, z, r, k) => { const ex = f.x - x, ez = f.z - z, e = Math.hypot(ex, ez) || 1e-3, g = e - r; if (g > 1.6) return; const w = (1 - Math.max(0, g) / 1.6) * k, s = (ux * ez - uz * ex) >= 0 ? 1 : -1; ax += (ex / e) * w * .7 + (ez / e) * s * w * .7; az += (ez / e) * w * .7 - (ex / e) * s * w * .7; };
    for (const o of this.foes) if (o !== f && !o.dead && o !== but && o.D.gait !== 'track') shy(o.x, o.z, o.D.r + D.r, .8); if (d > .5) for (const b of this.blocks) shy(b.x, b.z, b.r + D.r, 1.3);
    let v = Math.min(speed, d * 2.6); ux += ax; uz += az; const l = Math.hypot(ux, uz); if (l > 1e-3) { ux /= l; uz /= l; } if (l > .5 && v < speed * .4 && Math.hypot(ax, az) > .5) v = speed * .4;
    const slow = v < .18 && d < .3; if (D.gait === 'roll') { const want = Math.atan2(ux, uz), far = d > .7 && !slow; this.turn(f, far ? want : to ?? want, dt); const k = far ? Math.pow(clamp(Math.cos(wrap(want - f.yaw))), 1.5) : 0, s = Math.hypot(f.vx, f.vz), n = near(s, v * k, 6 * dt); f.vx = Math.sin(f.yaw) * n; f.vz = Math.cos(f.yaw) * n; }
    else if (D.fixed) { const want = Math.atan2(ux, uz), far = d > (f.moving ? .25 : .9) && !slow && Math.abs(wrap(want - f.yaw)) < (f.moving ? 1 : .5); this.turn(f, d > .9 ? want : to ?? want, dt); const n = near(Math.hypot(f.vx, f.vz), far ? D.speed * (D.pace || 1) : 0, 6 * D.speed * dt); f.vx = Math.sin(f.yaw) * n; f.vz = Math.cos(f.yaw) * n; }
    else { const face = to ?? Math.atan2(ux, uz); this.turn(f, face, dt); /* sideways and backwards are slower than forwards */ const c = Math.cos(wrap(Math.atan2(ux, uz) - f.yaw)); if (D.gait !== 'free') v *= .72 + .28 * c; f.vx = near(f.vx, slow ? 0 : ux * v, (D.gait === 'free' ? 12 : 14) * dt); f.vz = near(f.vz, slow ? 0 : uz * v, (D.gait === 'free' ? 12 : 14) * dt); }
    f.x += f.vx * dt; f.z += f.vz * dt; const s = Math.hypot(f.vx, f.vz); f.moving = s > (f.moving ? .12 : .3); f.say(f.moving || (D.gait === 'roll' && Math.abs(f.spin) > .3) ? D.walk || (D.root ? D.loco : 'WALK') : D.loco || 'IDLE');
    /* no headway: go round the other way */ f.path = (f.path || 0) + dt; if (f.path > .9) { const g = f.mark ? Math.hypot(f.x - f.mark[0], f.z - f.mark[1]) : 9; if (d > 1 && v > .8 && g < .22 && f.detour <= 0 && D.gait !== 'roll') { f.side *= -1; f.detour = 1.1; } else if (d > 1 && g < .1 && D.gait === 'roll' && Math.abs(f.spin) < .1) { f.side *= -1; f.detour = 1.6; } f.path = 0; f.mark = [f.x, f.z]; } }

  /* after the piece moved: some moves carry it along. Then the walls, the blocks, the others */
  back(f, dt, people) { const D = f.D, p = f.piece; if (D.gait === 'track') { this.fence(f, Math.min(2.6, 9)); return; } const L = p.L; if (L && (f.mode === 'DO' || f.state === 'HURT' || f.mode === 'DOWN')) { f.x = L.x; f.z = L.z; f.yaw = f.moveT < (D.moves[f.move]?.aim ?? 0) ? f.yaw : L.yaw; }
    const x0 = f.x, z0 = f.z; for (const o of this.foes) if (o !== f && !o.dead && o.D.gait !== 'track' && f.mate !== o) { const dx = f.x - o.x, dz = f.z - o.z, d = Math.hypot(dx, dz) || 1e-3, m = f.D.r + o.D.r; if (d < m) { const k = Math.min(m - d, 2.4 * dt * (f.mode === 'DOWN' ? .5 : 1)); f.x += dx / d * k; f.z += dz / d * k; } }
    let n = null; for (const b of this.blocks) { const dx = f.x - b.x, dz = f.z - b.z, d = Math.hypot(dx, dz) || 1e-3, m = Math.min(D.r, .9) + b.r; if (d < m) { f.x = b.x + dx / d * m; f.z = b.z + dz / d * m; n = [dx / d, dz / d]; } } n = this.fence(f, Math.min(D.r, 1.2)) || n;
    if (n && f.mode === 'DO') { if (p.stop && p.charging) p.stop(); if (p.bounce && p.dashing) p.bounce(n[0], n[1], f.on); } if (L && (f.x !== x0 || f.z !== z0)) { L.x = f.x; L.z = f.z; } if (D.root) { p.root.position.x = f.x; p.root.position.z = f.z; } if (p.hunt && f.on) p.hunt(f.on.x, f.on.z, dt); }
  fence(f, r) { if (!this.half) return null; const [a, b] = this.half; let n = null; if (f.x > a - r) { f.x = a - r; n = [-1, 0]; } if (f.x < r - a) { f.x = r - a; n = [1, 0]; } if (f.z > b - r) { f.z = b - r; n = [0, -1]; } if (f.z < r - b) { f.z = r - b; n = [0, 1]; } return n; }

  /* ---- what hurts him. The danger is where the drawn part is, swept from the frame before */
  hurt(f, dt, people) { const D = f.D, p = f.piece; if (f.dead) return; if (D.always && f.mode !== 'COME') this.own(f, D.always, D, people); if (f.mode !== 'DO' || !f.move) return; const M = D.moves[f.move], t = f.moveT;
    M.hits.forEach((h, i) => { if (t < h.t[0] || t > h.t[1] || (h.when && !p[h.when])) { f.prev[i] = null; return; } if (h.own) return this.own(f, h, M, people); const s = Math.sin(f.yaw), c = Math.cos(f.yaw); let P = [];
      if (h.crack) { const o = f.crackAt ??= [f.x, f.z], k = Math.min(h.crack[0] + (t - h.t[0]) * h.crack[1], h.crack[2]); P = [[f.x + s * k, .1, f.z + c * k]]; if (k >= h.crack[2]) return; }
      else if (h.ring) { const k = h.ring[0] + p[h.since] * h.ring[1], [a, , b] = h.self, x = f.x + a * c + b * s, z = f.z - a * s + b * c; if (k > h.ring[2] || t - p[h.since] < h.t[0] * .8) return; for (const q of people) if (Math.abs(Math.hypot(q.x - x, q.z - z) - k) < h.r + (q.r ?? .35) || Math.hypot(q.x - x, q.z - z) < k) this.touch(f, h, M, q, [q.x, .1, q.z], i, Math.atan2(q.x - x, q.z - z)); return; }
      else if (h.self) { const [a, y, b] = h.self; P = [[f.x + a * c + b * s, y, f.z - a * s + b * c]]; } else { const o = bone(p, h.part); if (!o) return; P = Array.isArray(h.off?.[0]) ? h.off.map(v => spot(o, v)) : [spot(o, h.off)]; }
      const was = f.prev[i] || P; f.prev[i] = P; for (const q of people) P.forEach((a, j) => { const b = was[j], ex = a[0] - b[0], ez = a[2] - b[2], l = ex * ex + ez * ez, u = l > 1e-6 ? clamp(((q.x - b[0]) * ex + (q.z - b[2]) * ez) / l) : 1, x = b[0] + ex * u, z = b[2] + ez * u, y = b[1] + (a[1] - b[1]) * u, qy = q.y || 0; if (Math.hypot(q.x - x, q.z - z) < h.r + (q.r ?? .35) && y - h.r < qy + 1.7 && y + h.r > qy) this.touch(f, h, M, q, [x, y, z], i, Math.hypot(q.x - f.x, q.z - f.z) > .3 ? Math.atan2(q.x - f.x, q.z - f.z) : f.yaw); }); }); }
  own(f, h, M, people) { for (const o of f.piece.dangers()) for (const q of people) if (Math.hypot(q.x - o.x, q.z - o.z) < o.r + (q.r ?? .35) && (q.y || 0) < (o.y || 0) + .5) { const hot = o.id === 'hot' ? f.D.hot : null; this.touch(f, hot ? { ...h, ...hot } : h, M, q, [o.x, o.y || .3, o.z], hot ? 'hot' : 'own', Math.atan2(q.x - o.x, q.z - o.z), /^coal|hot/.test(o.id) ? 'COALS' : o.id === 'ram' ? 'RAM' : f.move); } }
  touch(f, h, M, q, at, i, dir, name) { const k = q.id + '/' + i, last = f.had.get(k); if (last !== undefined && (!h.again || this.time - last < h.again)) return; if (q.safe) { const s = 'safe/' + q.id; if (this.time - (f.had.get(s) ?? -9) > .6) { f.had.set(s, this.time); this.out.push({ type: 'dodged', foe: f, to: q, move: name || f.move }); } return; } if (!h.again) M.hits.forEach((_, j) => f.had.set(q.id + '/' + j, this.time)); f.had.set(k, this.time); const w = h.push ?? M.push ?? 5; this.out.push({ type: 'hit', foe: f, to: q, move: name || f.move, dmg: h.dmg ?? M.dmg, push: [Math.sin(dir) * w, Math.cos(dir) * w], at }); }

  /* ---- being shot at */
  bodies() { const o = []; for (const f of this.foes) { if (f.dead || f.state === 'BREAK') continue; if (f.piece.targets) { for (const b of f.piece.targets()) o.push({ ...b, foe: f }); continue; } let y = f.D.aimAt, x = f.x, z = f.z; if (f.D.aimPart) { const b = bone(f.piece, f.D.aimPart); if (b) { const s = spot(b, [0, .1, 0]); if (s[1] > y && Math.hypot(s[0] - x, s[2] - z) < 2.8) { if (Math.hypot(s[0] - x, s[2] - z) > f.D.r) o.push({ foe: f, id: f.D.aimPart, x: s[0], y: s[1], z: s[2], r: .4 }); } } } if (f.D.root) { const b = f.piece.parts.body || f.piece.parts.trunk; if (b) [x, , z] = spot(b); } o.push({ foe: f, id: '', x, y, z, r: f.D.r }); } return o; }
  hit(f, point, dir, power = 1) { if (f.dead) return { part: 'dead' }; const D = f.D, p = f.piece, before = f.life; let part, k = power * (D.power || D.own / D.health);
    if (D.root) { const w = p.weak, a = point.clone(), d = dir.clone(); p.root.updateWorldMatrix(true, false); p.root.worldToLocal(a); d.applyQuaternion(p.root.quaternion.clone().invert()); let m = 1; if (w && w.when && w.when()) { const b = p.parts[w.part]; if (b) { const s = spot(b, w.at); if (Math.hypot(point.x - s[0], point.z - s[2]) < w.r + .45 && Math.abs(point.y - s[1]) < w.r + .5) m = 2.5; } } f.count -= power * m; if (f.count <= 0) { p.play('BREAK'); this.die(f); return { part: w?.part, dead: true }; } p.hit(a, d, k * .8); part = m > 1 ? w.part : 'body'; if (f.mode === 'ROAM' || f.mode === 'COME') { if (f.calm > 0) { f.said = null; } else { f.calm = D.poise || 2; f.said = null; f.rest = Math.max(f.rest, .4); } } }
    else { part = p.hit(point, dir, k); if (f.state === 'BREAK') { this.die(f); return { part, dead: true }; }
      if (f.state === 'HURT' && f.mode !== 'DO') { /* staggered, but not again and again */ if (f.calm > 0 || ['DOWN', 'WAKE', 'CRANK', 'GUARD'].includes(f.mode)) { if (f.mode === 'DOWN') p.play(D.down.state); else if (f.mode === 'GUARD') p.play(D.guard.play); else if (f.mode === 'WAKE') p.play('ALERT'); else if (f.mode === 'CRANK') this.free(f); else { f.said = null; f.say(f.moving ? 'WALK' : 'IDLE'); } } else { f.calm = D.poise || 2; if (f.mode === 'HELP') this.free(f); } } }
    f.shots++; f.shotT = 1.4; const G = D.guard; if (G && f.mode === 'ROAM' && !f.token && f.guardT <= 0 && f.shots >= G.shots && f.d > G.far) { f.guardT = G.wait; f.go('GUARD'); f.piece.play(G.play); }
    return { part, armoured: !!p.armoured, hard: before - f.life < k / D.own * .7 }; }
  die(f) { if (f.dead) return; f.dead = true; f.token = false; f.open = false; f.mode = 'DEAD'; if (f.mate) { const m = f.mate; f.mate = null; m.mate = null; if (['HELP', 'CRANK'].includes(m.mode)) this.free(m); } this.out.push({ type: 'die', foe: f }); this.late = [...(this.late || []), f]; }
}
