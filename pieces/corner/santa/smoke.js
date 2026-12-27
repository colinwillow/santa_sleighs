// SMOKE FROM SOMETHING THAT GLOWS (Colin, Dec 27: "I like the old smoke better ... the shading on the balls was gonna be rounder", "I could see the polygons in the shading"): a column of round globes that swell and roll as they climb. No line round them, no thin thread. Each globe has its own shadow, worked out at every pixel from its own middle: a crescent with a round edge.
//   const F = smoke(scene, size)   size: 1 = the cigar, .4 = a cigarette (a small one comes in little puffs by itself, however steadily it is asked for)
//   F.step(dt, tip, seen, thick, round, aside, ride)   every frame. thick: how much comes out of the tip, 1 = as ever, 0 = nothing new (what is in the air lives on). round: balls { c, r } it goes round, aside: metres a second it drifts off sideways, ride: { v, slides } on a lift
//   F.puff(kind, { at, v, k })   one puff by itself: 'fat' | 'small'. at = where (the tip, if left out), v = metres a second it leaves with, k = how big, 1 = as ever
//   F.ember = 0..1   how hard it glows at the tip; null = no glow drawn
// One draw: squares facing the camera, the nearest first and written into the depth, so every pixel is painted once and stays flat. Nothing fades, it shrinks
import * as T from 'three';
import { U, COMMON, LAMP } from '../look.js';
// n: puffs in the air at most, every: seconds between two, life: how long one lasts, hurry: how much shorter when he walks (per m/s), along: the share of his speed it keeps, up, wind, curl: how it climbs, apart: how fast they drift from each other, wide: radius at the tip and at the end, swell: the lower, the sooner it is round and fat
export const SMOKE = { n: 44, every: .062, life: 1.8, hurry: .36, along: .55, up: .40, wind: .08, curl: .13, apart: .085, wide: [.020, .125], swell: .62, ember: .0135,
  // the globes of one puff: [how far from its middle, how big, turned by], shares of its radius
  lumps: [[.06, .62, 0], [.54, .48, .7], [.60, .38, 1.9], [.52, .46, 3.0], [.58, .42, 4.1], [.62, .36, 5.2]],
  // one puff by itself: so many, how big, over how far (metres), life
  puff: { fat: { n: 5, r: 1.1, over: .07, life: 1 }, small: { n: 3, r: .62, over: .035, life: .75 } },
  // a cigarette: seconds it gives smoke, seconds it does not
  bits: [.42, .75] };
// falling or going up fast on a lift (assets/lift): from, full: metres a second; every, life: as above; keep: the share of his fall a puff has; slow: per second, how soon the air has stopped it; catch, above: how soon it stops once it is this near above the tip; linger: how much slower it dies there; wide: radius at the tip
const RUSH = { from: .3, full: 3, every: .026, life: .72, keep: .86, slow: .5, catch: 20, above: .34, linger: .75, wide: .08 }, GAP = .55;
// THE LOOK, for whoever draws smoke (weapons/fx.js, cars/drive/coupefire.js, the chimneys in houses/parts.js): three hard tones and one slow wave for their edges. smokeTone(its light colour, up) up: -1..1 = from the underside to the top; the light comes from above and a little from the left, LIT = that direction
export const LIT = [-.34, .94], DIM = [[1, 1, 1], [.76, .80, .805], [.50, .565, .58]];
export const TONES = `float wave(vec2 p){ return sin(p.x+1.7*sin(p.y*.8+.6))*.55+sin(p.y*1.3+1.4*sin(p.x*.9+2.1))*.45; }
vec3 smokeTone(vec3 c,float up){ return c*(up>.30?vec3(1.):up>-.14?vec3(.76,.80,.805):vec3(.50,.565,.58)); }`;
export function smoke(scene, size = 1) {
  if (!(size > 0)) size = .35; const K = SMOKE, N = K.n, MOST = N * K.lumps.length + 1, pts = Array.from({ length: N }, () => ({ p: new T.Vector3(), v: new T.Vector3(), age: 9, life: 1, s: 0, k: 1, d: 0, o: 0, q: 0, gap: 0, f: 0 }));
  const g = new T.InstancedBufferGeometry(), at = () => { const a = new T.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); a.setUsage(T.DynamicDrawUsage); return a; }, A = at(), B = at();
  g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]), 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('ball', A); g.setAttribute('data', B); g.instanceCount = 0;
  // ball: middle of the puff, radius of this globe; data: where the globe lies in the picture from there, which it is, ember
  const line = new T.Mesh(g, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: { ...U }, vertexShader: `const vec3 LAMP=vec3(${LAMP.x.toFixed(2)},${LAMP.y.toFixed(2)},${LAMP.z.toFixed(2)}); in vec4 ball,data; out vec2 vQ; flat out vec2 vL; flat out vec2 vA; out float vD;
void main(){ vec4 q=viewMatrix*vec4(ball.xyz,1.); float near=smoothstep(.7,1.9,-q.z); vec3 l=(viewMatrix*vec4(LAMP-ball.xyz,0.)).xyz; vL=normalize(vec2(l.x*.75,abs(l.y)+.45*length(l))); vQ=position.xy*1.04; vA=data.zw; /* z: how high it lies in its puff: the low ones have more shadow */ q.xy+=(data.xy+vQ*ball.w)*near; q.z+=ball.w*.35*near; vD=-q.z; gl_Position=projectionMatrix*q; if(near<.02||ball.w<.0006) gl_Position=vec4(2.,2.,2.,1.); }`,
    // light, then one crescent, then a small darker one at the very bottom: each is what is left of the globe outside a smaller round spot of light
    fragmentShader: COMMON + `in vec2 vQ; flat in vec2 vL; flat in vec2 vA; in float vD; out vec4 o;
void main(){ float r=length(vQ); if(r>1.) discard; if(vA.y>.5){ o=vec4(r<.55?vec3(1.15,.86,.42):vec3(.98,.42,.13),1.); return; }
 float w=fwidth(r)*.8, a=length(vQ-vL*.50)-.80-vA.x*.42, b=length(vQ-vL*.66)-1.20-vA.x*.42; vec3 c=mix(vec3(.75,.795,.735),vec3(.575,.65,.615),smoothstep(-w,w,a)); c=mix(c,vec3(.43,.52,.50),smoothstep(-w,w,b)); o=vec4(paper(fog(c,vD,0.)),1.); }` }));
  line.frustumCulled = false; line.renderOrder = 11; line.userData.noShadow = 1; line.userData.at = new T.Vector3(); /* for a picture from another camera than the one it was last seen by */ line.userData.redraw = cam => { eye = cam; if (live) draw(last); }; scene.add(line);
  let t = 0, born = 0, live = false, eye = null, seed = Math.random() * 90, beat = Math.random(); const last = new T.Vector3(), vel = new T.Vector3(), now = new T.Vector3(), b = new T.Vector3(), rows = [];
  const oldest = () => { let j = 0; for (let i = 1; i < N; i++) if (pts[i].age / pts[i].life > pts[j].age / pts[j].life) j = i; const x = pts[j]; x.s = seed += 2.399; x.f = 0; x.gap = 0; x.o = Math.sin(seed * 3.1) * K.apart; x.q = Math.cos(seed * 4.7) * K.apart; return x; };
  // how wide one is now
  const wide = x => { const u = Math.min(1, x.age / x.life); return size * (Math.max(K.wide[0] * Math.min(1, .3 + x.k), Math.min(x.f ? RUSH.wide : .05, x.gap)) + (K.wide[1] - K.wide[0]) * x.k * Math.pow(u, K.swell)); };
  const F = { line, ember: null,
    puff(kind = 'fat', o = {}) { if (!live && !o.at) return; const P = K.puff[kind] || K.puff.fat, k = o.k ?? 1; for (let i = 0; i < P.n; i++) { const x = oldest(), far = P.over * k * size * (i ? 1 : 0); x.p.copy(o.at || last).add(b.set(Math.sin(seed * 5.1), Math.sin(seed * 2.3) * .7, Math.cos(seed * 3.7)).multiplyScalar(far)); x.v.copy(vel).multiplyScalar(K.along); if (o.v) x.v.add(o.v); x.k = k * P.r * (i ? .55 + .4 * Math.abs(Math.sin(seed * 7.7)) : 1); x.age = .02 * i; x.life = K.life * P.life * (.8 + .3 * Math.abs(Math.sin(seed * 5.3))) / (1 + K.hurry * vel.length()); } },
    step(dt, tip, on = true, thick = 1, round = null, aside = null, ride = null) { t += dt; line.visible = on; if (!on) { live = false; return; } if (!live || last.distanceTo(tip) > 1.5) { live = true; for (const x of pts) x.age = 9; vel.set(0, 0, 0); last.copy(tip); } if (dt <= 0) return;
      // ride: { v: how fast he goes up or down (m/s, up = +), slides: how fast the air goes past while he stands still in the world and the shaft moves instead }
      const air = ride ? ride.slides : 0, f = ride ? Math.max(0, Math.min(1, (Math.abs(ride.v) - RUSH.from) / (RUSH.full - RUSH.from))) : 0, every = K.every + (RUSH.every - K.every) * f;
      now.copy(tip).sub(last).divideScalar(dt).setY(0); vel.lerp(now, 1 - Math.exp(-8 * dt)); const go = vel.length(); if (size < .9 && thick > 0) { beat = (beat + dt) % (K.bits[0] + K.bits[1]); if (beat > K.bits[0]) thick = 0; }
      // born along the way the tip has come since the last frame, so a fast one leaves a trail and not a heap. Part of his speed stays in it, the air takes the rest
      born = thick > 0 ? born + dt : 0; while (born > every) { born -= every; const x = oldest(); x.p.copy(tip).lerp(last, Math.min(1, born / dt)); x.v.copy(vel).multiplyScalar(K.along); x.age = born; x.life = K.life / (1 + K.hurry * go); x.f = f; if (f > 0) { x.v.y = ride.v * RUSH.keep * f; /* born between two frames: only the time since then */ x.p.y += (x.v.y + air) * (born - dt); x.life += (RUSH.life - x.life) * f; } x.k = thick * (.55 + .75 * Math.abs(Math.sin(seed * 5.3))); x.k += (thick - x.k) * f * .7; x.gap = go * (1 - K.along) * K.every * .7 + RUSH.wide * f; } last.copy(tip);
      for (const x of pts) { if (x.age > x.life) continue; x.age += dt; const w = Math.min(1, x.age * 1.6); { const y = x.v.y; x.v.multiplyScalar(Math.exp(-2.2 * dt)); if (x.f > 0) { /* past him: the streak has caught up, it heaps up round him and climbs again */ const by = (x.p.y - tip.y) * Math.sign(y) > -RUSH.above && Math.abs(y) > Math.abs(ride?.v || 0) + .3; if (by) x.age -= dt * RUSH.linger; x.v.y = y * Math.exp(-(by ? RUSH.catch : RUSH.slow) * dt); } } x.p.addScaledVector(x.v, dt); x.p.y += air * dt; x.p.y += K.up * size ** .5 * dt * (.55 + .45 * w); x.p.x += (K.wind + x.o * w + K.curl * Math.sin(t * 1.9 - x.age * 4.2) * w) * dt; x.p.z += (x.q + K.curl * Math.cos(t * 1.5 - x.age * 3.6)) * w * dt; if (aside) x.p.addScaledVector(aside, dt * Math.min(1, x.age * 5) * Math.exp(-.7 * x.age));
        // out of his head, hat and body: to the surface, and what flew into it now slides along it
        if (round) for (const o of round) { now.copy(x.p).sub(o.c); const far = o.r + wide(x) * GAP, l = now.length(); if (l >= far || l < 1e-4) continue; now.divideScalar(l); x.p.addScaledVector(now, far - l); const i = x.v.dot(now); if (i < 0) x.v.addScaledVector(now, -i); } }
      draw(tip); line.userData.at.copy(tip); } };
  function draw(tip) { rows.length = 0; const E = eye ? eye.position : tip;
    for (const x of pts) { const u = x.age / x.life; if (u >= 1) continue; const e = Math.max(0, (u - .5) / .5), r = wide(x) * Math.sqrt(1 - e * e * (3 - 2 * e)); x.e = e; x.d = x.p.distanceToSquared(E); rows.push([x, r]); }
    rows.sort((p, q) => p[0].d - q[0].d); let n = 0; if (F.ember !== null && F.ember > .02) { A.setXYZW(n, tip.x, tip.y, tip.z, K.ember * size * (.62 + .55 * F.ember)); B.setXYZW(n++, 0, 0, 0, 1); }
    for (const [x, r] of rows) { const turn = x.s + x.age * (x.s % 2 > 1 ? 1.1 : -1.1); K.lumps.forEach(([far0, k, an], i) => { /* no two alike; towards the end the outer ones go first, so that one round globe is left */ const c = an + turn + (i ? .5 * Math.sin(x.s * (1.7 + i)) : 0), far = far0 * (1 - .55 * x.e), m = k * (i ? (.82 + .30 * Math.sin(x.s * (3.3 + i))) * (1 - .75 * x.e) : 1 + .25 * x.e); A.setXYZW(n, x.p.x, x.p.y, x.p.z, r * m); B.setXYZW(n++, Math.sin(c) * far * r, Math.cos(c) * far * r, Math.cos(c) * far, 0); }); }
    g.instanceCount = n; for (const a of [A, B]) { a.clearUpdateRanges(); a.addUpdateRange(0, n * 4); a.needsUpdate = true; } }
  return F;
}
