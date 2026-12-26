// How the hood goes down the hill. No pictures and no thumbs in here: step(dt, I) with I = { x, y (left thumb, y back), rx, ry (right thumb), up, upEnd (seconds held up, let go), down (seconds), tap }.
// s = metres down the run, a = where the hood points (0 = straight down the run's axis, + = to the right). The skateboard's steering in Cyanide (05zwa_carve.js) is the model: he rolls onto an edge, the edge turns him, nothing is scrubbed off.
import { GULLY, RIDGE, ground, mid, wide, ice, deep, trees, ROCKS, CABIN, cabinY, END } from './course.js';
import { RIDE as K } from './numbers.js';
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), TAU = Math.PI * 2, H = 1 / 120;
export function rider() {
  // everything that stands fast, in drawers of 20 metres
  const box = new Map(), put = o => { for (let k = Math.floor((-o.z - o.r - 2) / 20); k <= Math.floor((-o.z + o.r + 2) / 20); k++) { if (!box.has(k)) box.set(k, []); box.get(k).push(o); } };
  for (const t of trees()) put({ x: t.x, z: t.z, r: .2 + t.h * .022, y1: t.y + t.h * .8, n: 'tree', o: t }); for (const r of ROCKS) put({ x: r.x, z: r.z, r: r.r * .72, y1: r.y + r.r * .8, n: 'rock', o: r });
  const R = { pos: { x: 0, y: 0, z: 0 }, vel: { x: 0, y: 0, z: 0 }, n: { x: 0, y: 1, z: 0 }, events: [], box };
  const say = (...a) => R.events.push(a);
  R.reset = () => { Object.assign(R, { s: 2, d: 0, v: 3, a: 0, e: 0, ev: 0, w: 0, on: true, air: 0, crouch: 0, dip: 0, brake: 0, side: 0, slip: 0, hand: 0, pool: 0, charge: 0, spin: 0, flip: 0, sg: 0, fg: 0, turned: 0, wob: 0, tum: 0, safe: 0, blow: null, blowT: 9, coy: 0, done: false, end: 0, ice: 0, bump: 0, load: 0, t: 0, landed: 9, bite: 0, side0: 0, held: 0, chain: 0, light: 0, give: 0, rush: 0 }); R.pos.x = mid(2); R.pos.z = -2; R.pos.y = ground(R.pos.x, -2); R.vel.x = R.vel.y = 0; R.vel.z = -3; R.prx = 0; R.pry = 0; }; R.reset();
  const grad = (x, z) => { const e = .3; return [(ground(x + e, z) - ground(x - e, z)) / (2 * e), (ground(x, z + e) - ground(x, z - e)) / (2 * e)]; };
  // speed over the ground up or down by so much, never below what keeps him going
  const faster = g => { const h = Math.hypot(R.vel.x, R.vel.z) || 1, k = Math.max(.2, (h + g) / h); R.vel.x *= k; R.vel.z *= k; };
  R.faster = faster;
  // struck: from where (unit x, z), how hard 0..1; tumbles at 1
  R.knock = (nx, nz, k, push = 3) => { if (R.safe > 0 || R.tum > 0) return false; R.vel.x += nx * push; R.vel.z += nz * push; R.wob = Math.max(R.wob, k); if (k >= 1.3) fall(); else R.safe = K.hit.gap; return true; };
  function fall() { if (R.tum > 0) return; R.tum = 1e-3; R.e = R.ev = 0; R.brake = 0; R.spin = wrap(R.spin); R.flip = wrap(R.flip); R.sg = R.fg = 0; if (R.on) { R.on = false; R.air = 0; R.vel.y = Math.max(R.vel.y, 0) + 5.5; } say('fall', R.v); }
  function solid() { const p = R.pos, l = box.get(Math.floor(-p.z / 20)); if (!l) return; for (const o of l) { const dx = p.x - o.x, dz = p.z - o.z, r = o.r + .5, q = dx * dx + dz * dz; if (q > r * r || p.y > o.y1) continue; const m = Math.sqrt(q) || 1e-4; strike(dx / m, dz / m, o); p.x = o.x + dx / m * r; p.z = o.z + dz / m * r; } }
  function strike(nx, nz, o) { const V = R.vel, h = Math.hypot(V.x, V.z) || 1, into = -(V.x * nx + V.z * nz); if (into <= 0) return; const hard = into / h, big = hard > K.hit.off && h > K.hit.big, k = hard < K.hit.off * .75 ? K.hit.keep[0] : big ? K.hit.keep[2] : K.hit.keep[1];
    // round it, on the side that leads down
    let tx = -nz, tz = nx; const s = -(tz) + (V.x * tx + V.z * tz) / h * 1.5; if (s < 0) { tx = -tx; tz = -tz; } const v = Math.max(K.least * .8, h * k); V.x = tx * v + nx * 2.2; V.z = tz * v + nz * 2.2; if (R.on) R.a += wrap(Math.atan2(V.x, -V.z) - R.a) * .8;
    say('hit', o.n, h, hard, o); if (R.safe <= 0 && R.tum <= 0) { if (big) fall(); else R.wob = Math.max(R.wob, hard < K.hit.off * .75 ? .55 : K.hit.wobble); } }
  function land(vn) { const es = Math.abs(wrap(R.spin)), ef = Math.abs(wrap(R.flip)), err = Math.max(es, ef), n = Math.round(R.turned / TAU), t = R.air, L = K.land; R.on = true; R.landed = 0; R.dip = Math.min(1.4, R.dip + vn * .075); say('land', vn, t, n, err); R.sg = R.fg = 0; R.turned = 0; if (R.tum > 0) return;
    if (err > L.fall) fall(); else if (err > L.bad) { R.wob = Math.max(R.wob, 1); faster(-R.v * .18); say('crooked'); } else if (err < L.clean && t > L.long) { faster(L.gain * Math.min(1.6, t) + L.turn * n); say('burst', n); } }
  function sub(dt, I) {
    const p = R.pos, V = R.vel, s = R.s = -p.z, d = R.d = p.x - mid(s), dp = deep(s), c = Math.atan2(mid(s + 5) - mid(s - 1), 6), free = R.tum <= 0; R.t += dt; R.safe -= dt; R.coy -= dt; R.landed += dt;
    const h = Math.hypot(V.x, V.z), va = Math.atan2(V.x, -V.z); R.ice = ice(s, d);
    if (R.tum > 0) { R.tum += dt; if (R.tum >= K.hit.time && R.on) { R.tum = 0; R.safe = K.hit.safe; R.wob = .7; R.spin = R.flip = 0; say('back'); } }
    R.wob = Math.max(0, R.wob - dt * (R.wob > .6 ? .9 : 1.3)); const ix = free ? I.x : 0;
    R.crouch += ((I.y < -.3 || I.up > .1 ? 1 : 0) - R.crouch) * (1 - Math.exp(-9 * dt)); const back = free && R.on && I.y > .45 && Math.abs(I.y) > Math.abs(I.x) * .8 && dp < .5; R.brake += ((back ? 1 : 0) - R.brake) * (1 - Math.exp(-(back ? 11 : 7) * dt));
    // the edge
    // beyond the edge of the run the ground itself brings him back, whatever the thumb says: gone = 0 on the run .. 1 well outside
    const gone = clamp((Math.abs(d) - wide(s) + K.lead.in - K.lead.wall * GULLY(s) - K.lead.ridge * RIDGE(s)) / K.lead.over), away = Math.sign(d) === Math.sign(ix) ? gone : 0;
    const rel = wrap(R.a - c), over = clamp((Math.sign(ix) * rel - K.wide * (1 - away) * .55) / (K.wide * .45)), dem = ix * (1 - over) * (1 - away * .75) * (R.on ? 1 : .35) + (R.on ? 0 : 0); R.ev += ((dem - R.e) * K.edge[0] - R.ev * K.edge[1]) * dt; R.e += R.ev * dt;
    // the edge digs in for as long as he stays on it. Over to the other one: light for a moment, and a push if it had bitten and he did not wait too long
    const C = K.carve, on1 = R.on && Math.abs(R.e) > .3 ? Math.sign(R.e) : 0; R.light *= Math.exp(-C.light * dt); R.rush *= Math.exp(-C.rush * dt); if (on1 && on1 !== R.side0) { const good = clamp((R.bite - .12) / (C.good[0] - .12)) * (1 - clamp((R.held - C.late) / .9) * .85); if (R.side0 && good > .15) { const g = C.link[Math.min(R.chain, C.link.length - 1)] * good * clamp((C.most - R.v) / 22) * (1 - Math.min(1, dp * 5)); R.give += g; R.chain++; R.light = 1; R.rush = Math.min(1, R.rush * .5 + good * (.55 + .15 * R.chain)); say('link', good, R.chain, on1); } else R.chain = 0; R.side0 = on1; R.held = 0; R.bite = 0; }
    if (on1) { R.held += dt; R.bite = Math.min(1, R.bite + dt / C.dig * clamp((Math.abs(R.e) - .3) / .5) * clamp(R.v / 9, .3)); R.flat = 0; } else { R.bite *= Math.exp(-(R.on ? 3 : .6) * dt); R.flat = (R.flat || 0) + (R.on ? dt : 0); if (R.flat > .7) { R.side0 = 0; R.chain = 0; } }
    if (R.give > .01 && R.on) { const g = Math.min(R.give, C.kick * dt); R.give -= g; faster(g); }
    const hand = free && R.on && I.down > 0 && Math.abs(R.e) > .15; R.hand += ((hand ? 1 : 0) - R.hand) * (1 - Math.exp(-12 * dt));
    if (R.on) {
      const [gx, gz] = grad(p.x, p.z), G = 1 + gx * gx + gz * gz, k = 1 / Math.sqrt(G); R.n.x = -gx * k; R.n.y = k; R.n.z = -gz * k; const v = Math.sqrt(h * h + V.y * V.y); R.v = v;
      V.x -= K.pull * gx / G * dt; V.z -= K.pull * gz / G * dt;
      const dr = K.drag * (K.stand + (K.crouch - K.stand) * R.crouch) * (1 + (K.ice - 1) * R.ice) * (1 + (C.glide - 1) * Math.min(1, Math.abs(R.e) * 1.2)); let slow = dr * v * v + dp * (K.deep + v * .55) + Math.abs(R.e) * K.scrub * v + (R.brake > .1 && v > K.brake.least ? K.brake.by * R.brake : 0); if (v > K.most) slow += (v - K.most) * 6; const f = Math.max(0, 1 - slow * dt / Math.max(.5, v)); V.x *= f; V.z *= f;
      if (h < K.least && dp < .15 && R.brake < .5) { V.x += Math.sin(c) * K.push * dt; V.z -= Math.cos(c) * K.push * dt; } if (R.brake > .1 && h < K.brake.least) { V.x += Math.sin(c) * 9 * dt; V.z -= Math.cos(c) * 9 * dt; }
      // the edge turns the hood, the hood takes his way with it
      const rad = (K.r0 + K.r2 * v * v) * (1 - (1 - K.hand.r) * R.hand) * (1 - C.tight * R.bite * (1 - away)); R.w = R.e * Math.max(v, 4) / rad; R.a += R.w * dt; if (Math.abs(ix) < .12) { const w = wide(s), aim = c - clamp((Math.abs(d) - w * .55) / (w * .6)) * Math.sign(d) * .45; R.a += wrap(aim - R.a) * K.home * dt; }
      if (gone > 0) R.a += wrap(c - Math.sign(d) * K.lead.back * gone - R.a) * gone * K.lead.pull * dt;
      const sl = wrap(R.a - va), g = (K.grip + (K.hand.grip - K.grip) * R.hand + C.hold * R.bite) * (1 + (K.gripIce / K.grip - 1) * R.ice), na = va + sl * (1 - Math.exp(-g * dt)), hh = Math.hypot(V.x, V.z); if (hh > 1) { V.x = Math.sin(na) * hh; V.z = -Math.cos(na) * hh; } R.slip = sl; R.a += wrap(na - R.a) * (1 - Math.exp(-1.2 * dt));
      if (hand) R.pool = Math.min(K.hand.most, R.pool + K.hand.out * dt); else if (R.pool > 0) { if (R.pool > .8) { faster(R.pool); say('out', R.pool); } R.pool = 0; }
      // a jump
      const pw = I.upEnd > 0 ? clamp((I.upEnd - .12) / K.jump.full) : I.tap ? 0 : -1; I.upEnd = 0; I.tap = false; let jump = pw >= 0 && free && R.landed > K.jump.again;
      const y0 = p.y; p.x += V.x * dt; p.z += V.z * dt; const y1 = ground(p.x, p.z), vg = (y1 - y0) / dt;
      if (y1 - y0 > .5 + h * dt * 1.6) { p.x -= V.x * dt; p.z -= V.z * dt; const q = Math.sign(p.x - mid(CABIN.s0)) || 1; strike(q * .5, .87, { n: 'cabin' }); p.x += q * .3; return; }
      if (jump) { const J = K.jump.least + (K.jump.most - K.jump.least) * pw; V.y = Math.max(V.y, vg, -4) * .85 + J * (.45 + .55 * R.n.y); V.x += R.n.x * J * .55; V.z += R.n.z * J * .55; R.on = false; R.air = 0; R.e *= .4; p.y = y0 + V.y * dt; say('jump', pw); }
      else if (vg < V.y - (K.hold * (1 + C.press * R.bite) + K.jump.fall) * dt && s > 20) { R.on = false; R.air = 0; R.coy = .12; if (V.y > K.jump.wall) V.y = K.jump.wall; p.y = y0 + V.y * dt; say('off'); }
      else { R.load += (clamp((vg - V.y) / dt / 60, -1.5, 3) - R.load) * (1 - Math.exp(-14 * dt)); p.y = y1; V.y = vg; }
      R.spin -= wrap(R.spin) * (1 - Math.exp(-9 * dt)); R.flip -= wrap(R.flip) * (1 - Math.exp(-9 * dt));
      // a blow to one side
      R.blowT += dt; if (free && Math.abs(I.rx) > .6 && Math.abs(R.prx) < .6 && Math.abs(I.rx) > Math.abs(I.ry) && R.blowT > K.blow.again) { R.blow = Math.sign(I.rx); R.blowT = 0; say('blow', R.blow); }
    } else {
      R.air += dt; R.load *= Math.exp(-8 * dt); R.blowT += dt; if (R.coy > 0 && free && (I.upEnd > 0 || I.tap)) { V.y += K.jump.least + (K.jump.most - K.jump.least) * clamp((I.upEnd - .12) / K.jump.full); R.coy = 0; say('jump', .5); } I.tap = false; I.upEnd = 0;
      V.y -= K.jump.fall * dt; const st = ix * K.jump.steer * dt, ca = Math.cos(va), sa = Math.sin(va); V.x += ca * st; V.z += sa * st; R.a += wrap(va - R.a) * (1 - Math.exp(-3 * dt)); R.v = Math.hypot(h, V.y); R.slip = 0; R.w = 0;
      if (free) for (const [k, g, i, pr, rate] of [['spin', 'sg', Math.abs(I.rx) > .5 && Math.abs(I.rx) >= Math.abs(I.ry) ? Math.sign(I.rx) : 0, 'pspin', K.air.spin], ['flip', 'fg', R.air > .08 && Math.abs(I.ry) > .6 && Math.abs(I.ry) > Math.abs(I.rx) && I.up < .01 | I.ry > 0 ? -Math.sign(I.ry) : 0, 'pflip', K.air.flip]]) {
        // a push asks for one whole turn, held it asks for the next one before this one is over
        if (i && !R[pr] && Math.sign(R[g] - R[k]) !== i) R[g] = (i > 0 ? Math.floor(R[k] / TAU + .02) + 1 : Math.ceil(R[k] / TAU - .02) - 1) * TAU; if (i && i * (R[g] - R[k]) < .9) R[g] += i * TAU; R[pr] = i; const q = R[g] - R[k]; if (Math.abs(q) > 1e-3) { const m = Math.min(Math.abs(q), (Math.abs(q) < 1.2 ? Math.max(2.4, rate * Math.abs(q) / 1.2) : rate) * dt); R[k] += Math.sign(q) * m; R.turned += m; } }
      p.x += V.x * dt; p.z += V.z * dt; p.y += V.y * dt; const y1 = ground(p.x, p.z);
      if (p.y <= y1) { if (y1 - p.y > 1.2 + h * dt * 1.6) { p.x -= V.x * dt; p.z -= V.z * dt; const q = Math.sign(p.x - mid(CABIN.s0)) || 1; strike(q * .5, .87, { n: 'cabin' }); p.x += q * .3; return; } const [gx, gz] = grad(p.x, p.z), k = 1 / Math.sqrt(1 + gx * gx + gz * gz), vn = -(V.x * -gx + V.y + V.z * -gz) * k; R.n.x = -gx * k; R.n.y = k; R.n.z = -gz * k; V.x += R.n.x * vn; V.y += R.n.y * vn; V.z += R.n.z * vn; p.y = y1; land(Math.max(0, vn)); }
      else { const [gx, gz] = grad(p.x, p.z), k = 1 / Math.sqrt(1 + gx * gx + gz * gz), q = 1 - Math.exp(-2.2 * dt), slope = h > 1 ? clamp(V.y / h, -.9, .5) : 0; R.n.x += (-gx * k * .5 - R.n.x) * q; R.n.z += (slope * -Math.cos(va) * -.75 - R.n.z) * q; R.n.y = Math.sqrt(Math.max(.2, 1 - R.n.x ** 2 - R.n.z ** 2)); }
    }
    R.prx = I.rx; R.pry = I.ry; solid(); R.dip *= Math.exp(-7 * dt); if (dp > .5 && R.on && R.v < 2.2) { V.x *= Math.exp(-3 * dt); V.z *= Math.exp(-3 * dt); R.end += dt; if (R.end > .5) R.done = true; } }
  let left = 0; R.step = (dt, I) => { R.events.length = 0; if (R.done) { R.v *= Math.exp(-6 * dt); R.e *= Math.exp(-5 * dt); R.wob = 0; return; } left += dt; while (left >= H - 1e-6) { sub(H, I); left -= H; if (R.done) { left = 0; break; } } };
  return R;
}
