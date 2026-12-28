// The mailman: a sad, lanky man on his round. He walks a stretch of the road, stands, looks about him, and walks back. When Santa comes to him he holds out a letter; when Santa charges at him he flinches.
// ?mail=0 without him, ?mail=idle, idle2, walk, look, startle, give or sit holds one of his clips. Same drawn look as Santa (santa/body.js), clips made with santa/clips.py.
import { struck, bind } from '../people/struck.js';
import { use, ends } from '../../../assets/use.js';
import * as T from 'three';
import { sunlit } from '../day.js';
import { U, COMMON, LAMP } from '../look.js';
import { body } from '../santa/body.js';
import { letter as crackle } from '../santa/sound.js';
import { act } from '../santa/act/act.js';
import { view } from './view.js';
import { eddie } from './voice.js';
// his round (x, z), and how fast his feet carry him (metres a second, measured by clips.py: at this speed they do not slide)
const WAY0 = [[1.35, -6.2], [1.15, -13.6]], PACE = .716, NEAR = 1.9, TURN = 2.2, FADE = .45;
// give: he reaches out, waits with the letter, and takes it back. letter = from when to when it is in his hand
const GIVE = { reach: 1.75, wait: 4, letter: [.9, 3.3] }, STARTLE = { from: .75, to: 3.4, speed: 4.5, near: 2.6, rest: 7 };
// his head hangs so low in these clips that his cap hides his face: lifted by so many radians, neck and head together, once when he is made
const LIFT = { idle: .36, idle2: .44, walk: .68, sit: .12 };
// Santa takes the letter with the hand button. spot: where he steps to, from the mailman (x = his left, z = in front). grip: the letter in Santa's right hand. gone: second of `take` in which it is in his pocket
const TAKE = { spot: [-.26, .90], reach: 2.7, walk: .42, grip: [.0, .235, -.045], ease: .22, gone: 3.5, nod: [.9, 1.3], leave: 6 };
// the concrete block by the snowman is just high enough to sit on
const SEAT = { x: -3.62, z: -8.6, y: .27, yaw: Math.PI / 2 };
// what makes him talk (voice.js). hello: he greets from here on, not every time, over: farther away the meeting is over; stood: so many seconds together in peace, and how close; bye: Santa walks away after a letter, from so far on, for so many seconds; foe: a monster this close, seconds until the next fright
const TALK = { hello: 4.2, odds: .8, over: 10, stood: [8, 3.2], bye: [2.8, 30], foe: [5.5, 25], peace: 11 };
const damp = (a, b, k, dt) => b + (a - b) * Math.exp(-k * dt), wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
// WAY: another stretch than that of the corner; M.ride = { p, yaw }: he sits in his van there, M.home = [x, z]: he goes there now (../../town/mailround.js)
export async function mailman(S, H, only, WAY = WAY0) {
  /* unseen until he can move: he is asked for while the street is already there */ const B = await body(S.scene, 'mailman'); B.root.visible = false; const bind0 = bind(B), taking = act(H.M, 'take'), lift = new T.Quaternion(), one = new T.Quaternion(); for (const c of B.clips) if (LIFT[c.name]) for (const t of c.tracks) { const k = /_Head\.q/.test(t.name) ? .5 : /_Neck\.q/.test(t.name) ? .5 : 0; if (!k) continue; lift.setFromAxisAngle(new T.Vector3(1, 0, 0), -LIFT[c.name] * k); for (let i = 0; i < t.values.length; i += 4) one.fromArray(t.values, i).multiply(lift).toArray(t.values, i); }
  const mix = new T.AnimationMixer(B.model), A = {}, w = {}, p = B.root.position; for (const c of B.clips) { const a = A[c.name] = mix.clipAction(c); a.play(); a.paused = true; w[c.name] = 0; a.setEffectiveWeight(0); }
  if (!A[only]) only = null; let now = only || 'idle', yaw = Math.PI, to = 1, wait = 3, calm = 0, given = 0, held = 0, hy = 0; w[now] = 1;
  const go = n => { if (n !== now) { now = n; if (w[n] < .01) A[n].time = n === 'startle' ? STARTLE.from : 0; held = 0; } }, len = n => A[n].getClip().duration;
  p.set(WAY[0][0], 0, -8.4); if (only === 'sit') { p.set(SEAT.x, 0, SEAT.z); yaw = SEAT.yaw; }
  const solid = { n: 'mailman', x: p.x, z: p.z, r: .24, y0: 0, y1: 1.85 }; S.solids.push(solid);
  // his shadow: he himself, pressed flat onto the ground, straight from the lamp
  const ink = B.model.getObjectByName('ink') || B.skin, uni = { ...U, uG: { value: 0 }, uD: { value: new T.Vector3(0, 1, 0) } };
  const flat = new T.SkinnedMesh(ink.geometry, new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: uni, side: T.DoubleSide, transparent: true, depthWrite: false, blending: T.CustomBlending, blendSrc: T.ZeroFactor, blendDst: T.SrcColorFactor, stencilWrite: true, stencilRef: 2, stencilFunc: T.NotEqualStencilFunc, stencilZPass: T.ReplaceStencilOp,
    vertexShader: `#include <skinning_pars_vertex>\nuniform float uG; uniform vec3 uD; void main(){ vec3 transformed=position;\n#include <skinbase_vertex>\n#include <skinning_vertex>\nvec4 q=modelMatrix*vec4(transformed,1.); q.xyz-=uD*max(0.,q.y-uG)/uD.y; q.y=uG; q=viewMatrix*q; q.xyz*=.997; gl_Position=projectionMatrix*q; }`,
    fragmentShader: COMMON + 'out vec4 o; void main(){ o=vec4(.52,.60,.62,1.); }' })); flat.bind(ink.skeleton, ink.bindMatrix); flat.frustumCulled = false; flat.renderOrder = 5; ink.parent.add(flat);
  // the letter
  const hand = B.bones.mixamorig_RightHand, letter = new T.Mesh(new T.BoxGeometry(.15, .22, .008), new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: U, vertexShader: 'out vec2 q; out float s; void main(){ q=uv; s=normal.z; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }',
    fragmentShader: COMMON + 'in vec2 q; in float s; out vec4 o; void main(){ vec2 a=abs(q-.5); vec3 c=vec3(.83,.765,.625); if(s<-.5){ vec2 e=vec2(q.y,q.x); float l=1.; for(int i=0;i<3;i++){ float v=.50-float(i)*.13, w=.030*sin(e.x*58.+float(i)*2.)*sin(e.x*23.+float(i)); if(e.x>.26+float(i)*.05&&e.x<.74-float(i)*.03) l=min(l,abs(e.y-v-w)); } c=mix(c,vec3(.10,.11,.16),step(l,.020)); vec2 p=abs(e-vec2(.86,.76)); c=mix(c,vec3(.60,.178,.135),step(p.x,.075)*step(p.y,.145)); c=mix(c,vec3(.86,.80,.66),step(p.x,.045)*step(p.y,.095)); c=mix(c,vec3(.24,.36,.33),step(length((e-vec2(.86,.75))*vec2(1.45,1.)),.06)); c=mix(c,vec3(.25,.28,.26),step(abs(length((e-vec2(.72,.78))*vec2(1.45,1.))-.12),.008)); } else c=mix(c,vec3(.62,.60,.50),step(abs(a.x*.9-(q.y-.45)),.03)*step(.45,q.y)); if(s>-.5) c=mix(c,vec3(.60,.178,.135),step(length((q-vec2(.5,.47))*vec2(.7,1.)),.09)); c=mix(c,vec3(.082,.094,.06),step(.455,max(a.x,a.y*1.02))); o=vec4(paper(c),1.); }' }));
  letter.position.set(-.02, .13, .05); letter.visible = false; hand.add(letter);
  // the letter changes hands: button -> Santa steps to the spot -> takes it, reads the front, turns it, pockets it. A push of the stick stops it as long as it is not his yet
  const P = H.P, L0 = letter.position.clone(), LQ = new T.Quaternion(), G0 = new T.Vector3(...(H.B.W.letter || TAKE.grip)), tv = new T.Vector3(), take = await taking, paper = crackle(H.B, take), ask = H.M.ask, sHand = H.B.bones.mixamorig_RightHand; let tk = null, nod = 9, leave = 0, got = false;
  const spot = () => { const c = Math.cos(yaw), s = Math.sin(yaw), [x, z] = TAKE.spot; return tv.set(p.x + c * x + s * z, 0, p.z - s * x + c * z); }, held_out = () => now === 'give' && !tk && !got && letter.visible && A.give.time >= GIVE.letter[0] + .3 && Math.hypot(P.pos.x - p.x, P.pos.z - p.z) < TAKE.reach && P.grounded;
  const back = () => { hand.add(letter); letter.position.copy(L0); letter.quaternion.copy(LQ); letter.visible = false; }, start = () => { if (!held_out()) return false; tk = { s: 'step', t: 0 }; eyes.go(p, spot()); return true; };
  // the camera watches from the side meanwhile
  const eyes = view(S, H);
  ends.add(() => { take.stop(); if (tk?.s === 'his') back(); tk = null; eyes.stop(); });
  // what he carries in his right hand is away while he takes the letter, otherwise his fingers stay bent round it
  const hand0 = H.hand; H.hand = () => !!tk && tk.s !== 'step' || !!hand0?.();
  // the hand button (assets/use.js)
  use({ at: () => tv.set(p.x, P.pos.y, p.z), r: 1.9, back: true, icon: 'read', edge: () => letter, when: held_out, go: start });
  H.M.ask = (I, y) => { if (!tk || tk.s === 'his') return ask(I, y); if (Math.hypot(I.x, I.y) > .35 || I.jump || I.roll || I.slide) { take.stop(); tk = null; return ask(I, y); } const w = { x: 0, y: 0, jump: false, roll: null, slide: false }; if (tk.s === 'step') { const q = spot(), dx = q.x - P.pos.x, dz = q.z - P.pos.z, d = Math.hypot(dx, dz), v = Math.min(TAKE.walk, Math.max(.12, d * 1.1)); if (d > .05) { w.x = dx / d * v; w.y = dz / d * v; } } ask(w, 0); };
  function hand_over(dt) { const hit = take.run(dt); paper(); H.B.led = take.on; if (!tk) { eyes.stop(); return; } tk.t += dt; if (tk.s === 'step') { const q = spot(), d = Math.hypot(q.x - P.pos.x, q.z - P.pos.z); held = 0; if (d < .07 || (tk.t > 1.6 && d < .2)) { tk = { s: 'reach', t: 0 }; take.go(); } else if (tk.t > 3) tk = null; }
    else if (tk.s === 'reach') { held = Math.min(held, GIVE.wait - .1); P.yaw += wrap(yaw + Math.PI - P.yaw) * (1 - Math.exp(-9 * dt)); if (hit) { tk = { s: 'his', t: 0 }; got = true; sHand.attach(letter); letter.visible = true; tk.p = letter.position.clone(); tk.q = letter.quaternion.clone(); held = GIVE.wait; nod = -TAKE.nod[0]; leave = TAKE.leave; } }
    else { const e = Math.min(1, tk.t / TAKE.ease), u = e * e * (3 - 2 * e); letter.position.lerpVectors(tk.p, G0, u); letter.quaternion.slerpQuaternions(tk.q, LQ, u); if (P.over && P.over !== 'land') take.stop(); if (!take.on || take.t > TAKE.gone) { back(); tk = null; } } }
  // the bag swings on its strap; when he sits it lies at his side
  const bag = B.bones.bag_01, tip = B.bones.bag_tip, b0 = bag.position.clone(), q0 = bag.quaternion.clone(), at = new T.Vector3(), down = new T.Vector3(), pt = new T.Vector3(), v = new T.Vector3(), a = new T.Vector3(), Q = new T.Quaternion(), Q2 = new T.Quaternion(), R = new T.Matrix4(); let live = false, bl = 0;
  function swing(dt) { bag.quaternion.copy(q0); bag.position.copy(b0); if (w.sit > 0) { a.set(-.13, -.03, -.10).multiplyScalar(w.sit); bag.position.add(a); } bag.updateMatrixWorld(true); at.setFromMatrixPosition(bag.matrixWorld); down.setFromMatrixPosition(tip.matrixWorld).sub(at); bl = down.length(); if (!live || pt.distanceTo(at) > 1) { live = true; pt.copy(at).add(down); v.set(0, 0, 0); }
    const n = Math.max(1, Math.ceil(dt * 120)), h = dt / n; for (let i = 0; i < n && h > 1e-5; i++) { a.copy(at).add(down).sub(pt).multiplyScalar(60); v.addScaledVector(a, h).multiplyScalar(Math.exp(-3.5 * h)); pt.addScaledVector(v, h); a.copy(pt).sub(at).setLength(bl); pt.copy(at).add(a); }
    // forward and back freely, sideways only away from his leg
    a.copy(pt).sub(at); R.copy(B.root.matrixWorld).invert(); a.transformDirection(R); down.transformDirection(R); a.x = Math.min(a.x, down.x + .02); a.z = Math.min(down.z + .5, Math.max(down.z - .5, a.z)); a.normalize(); Q.setFromUnitVectors(down.normalize(), a); B.root.getWorldQuaternion(Q2); Q.premultiply(Q2).multiply(Q2.invert()); bag.getWorldQuaternion(Q2); Q.multiply(Q2); bag.parent.getWorldQuaternion(Q2); bag.quaternion.copy(Q2.invert().multiply(Q)); bag.updateMatrixWorld(true); }
  function mind(dt) { const P = H.P, dx = P.pos.x - p.x, dz = P.pos.z - p.z, d = Math.hypot(dx, dz), sp = Math.hypot(P.vel.x, P.vel.z), at = d > .01 ? -(P.vel.x * dx + P.vel.z * dz) / d : 0; calm -= dt; let face = null, pace = 0;
    if (calm <= 0 && d < STARTLE.near && at > STARTLE.speed) { go('startle'); calm = STARTLE.rest; }
    if (M.home && now !== 'startle' && now !== 'give') { const ex = M.home[0] - p.x, ez = M.home[1] - p.z; if (Math.hypot(ex, ez) < .2) { if (now === 'walk') go('idle'); } else { if (now !== 'walk') go('walk'); face = Math.atan2(ex, ez); pace = PACE; } }
    else if (now === 'startle') { face = d < 5 ? Math.atan2(dx, dz) : null; if (A.startle.time > STARTLE.to) { go('idle'); wait = 2.5; } }
    else if (now === 'give') { face = Math.atan2(dx, dz); if (tk) face = null; if (A.give.time > len('give') - .5) { go('idle'); wait = got ? .3 : 3; got = false; } }
    else if (E.speaks(B) && d < 8 && (leave > 0 || d >= NEAR)) { face = Math.atan2(dx, dz); if (now === 'walk' || now === 'look') go('idle'); wait = Math.max(wait, 1); }
    else if (leave > 0) { leave -= dt; if (nod > TAKE.nod[1]) { if (now !== 'walk') { const g = i => (WAY[i][0] - p.x) * dx + (WAY[i][1] - p.z) * dz; to = Math.hypot(WAY[0][0] - p.x, WAY[0][1] - p.z) < 1.2 ? 1 : Math.hypot(WAY[1][0] - p.x, WAY[1][1] - p.z) < 1.2 ? 0 : g(0) < g(1) ? 0 : 1; go('walk'); } const ex = WAY[to][0] - p.x, ez = WAY[to][1] - p.z; if (Math.hypot(ex, ez) < .2) leave = 0; face = Math.atan2(ex, ez); pace = PACE; } else face = Math.atan2(dx, dz); }
    else if (d < NEAR) { face = Math.atan2(dx, dz); if (now === 'walk' || now === 'look') go('idle'); if (!given && sp < 1.5 && Math.abs(wrap(face - yaw)) < .3) { go('give'); given = 1; } wait = Math.max(wait, 1.5); }
    else { if (d > 6) given = 0; const [x, z] = WAY[to], ex = x - p.x, ez = z - p.z, l = Math.hypot(ex, ez);
      if (now === 'walk') { face = Math.atan2(ex, ez); pace = PACE; if (l < .15) { to = 1 - to; go('idle'); wait = 3 + Math.random() * 3; } }
      else { wait -= dt; if (now === 'idle2' && A.idle2.time > len('idle2') - FADE - .02) go('idle'); if (now === 'look' && A.look.time > len('look') - FADE - .02) { go('idle'); wait = .8; } if (wait <= 0 && now === 'idle') { const r = Math.random(); if (r < .3) { go('idle2'); wait = 2; } else if (r < .55) go('look'); else go('walk'); } } }
    if (face !== null) { const t = wrap(face - yaw), m = (now === 'startle' ? 6 : TURN) * dt; yaw += Math.max(-m, Math.min(m, t * (1 - Math.exp(-6 * dt)))); }
    const f = Math.max(0, Math.cos(wrap((face ?? yaw) - yaw))) * w.walk; p.x += Math.sin(yaw) * pace * f * dt; p.z += Math.cos(yaw) * pace * f * dt; }
  // he can be hit like everybody else in the town (../people/struck.js); what he was at waits meanwhile, a letter he holds out goes back into the bag
  const HM = { who: 'mailman', B, A, w, mix, solid, pos: p, get now() { return now; }, get t() { return A[now].time; }, get done() { return false; }, get yaw() { return yaw; }, set yaw(v) { yaw = v; }, go: n => { if (n === now) return; now = n; if (w[n] < .02) A[n].time = 0; held = 0; }, walk: () => true, face(to, dt, rate = 2.4) { const t = wrap(to - yaw), m = rate * dt; yaw += Math.max(-m, Math.min(m, t * (1 - Math.exp(-7 * dt)))); return Math.abs(t); },
    step(dt) { let s = 0; for (const n in w) { w[n] = Math.max(0, Math.min(1, w[n] + (n === now ? dt : -dt) / (n[1] === '_' || now[1] === '_' ? .08 : FADE))); s += w[n]; } for (const n in A) { const a = A[n]; if (w[n] > 0) a.time = n[1] === '_' ? Math.min(len(n) - 1e-3, a.time + dt) : (a.time + dt) % len(n); a.setEffectiveWeight(w[n] * w[n] * (3 - 2 * w[n])); } if (s > 0) mix.update(0); B.root.rotation.y = yaw; B.root.updateMatrixWorld(true); } };
  // he talks. A meeting: Santa comes, is greeted, gets his letter, stands with him, goes
  const E = eddie(H); let met = false, stood = 0, owes = 0, scare = 0, was = now, offered = false, told = false; HM.voice = k => { if (k !== 'cross') E.say('hit', B); };
  function chat(dt) { const dx = P.pos.x - p.x, dz = P.pos.z - p.z, d = Math.hypot(dx, dz), sp = Math.hypot(P.vel.x, P.vel.z), away = d > .01 ? (P.vel.x * dx + P.vel.z * dz) / d : 0; E.near(d); owes -= dt; scare -= dt; let foe = 1e9; for (const f of S.foes || []) if (f.alive !== false && !f.thing && !f.asleep && !f.folk && f.pos.y > -40) foe = Math.min(foe, Math.hypot(f.pos.x - p.x, f.pos.z - p.z) - (f.r || .3)); const peace = foe > TALK.peace;
    if (foe < TALK.foe[0] && scare <= 0 && !tk && now !== 'startle') { scare = TALK.foe[1]; go('startle'); } if (now === 'startle' && was !== 'startle') E.say('fright', B, .8); was = now;
    if (d > TALK.over) { met = false; stood = 0; } else if (d < TALK.hello && !met) { met = true; if (peace && now !== 'startle' && Math.random() < TALK.odds) E.say('hello', B, 1); }
    if (now !== 'give') offered = false; else if (!offered && A.give.time >= GIVE.letter[0]) { offered = true; E.say('letter', B, 3.5); } /* he holds it out as long as he talks about it */ if (now === 'give' && !got && !tk && d < 4 && (E.waits(B, 'letter') || E.speaks(B) && E.on.k === 'letter')) held = Math.min(held, GIVE.wait - .8);
    if (got) owes = TALK.bye[1]; if (owes > 0 && !tk && now !== 'give' && d > TALK.bye[0] && away > .6 && peace && E.say('bye', B)) owes = 0;
    stood = peace && d < TALK.stood[1] && sp < .6 && !tk && now !== 'give' ? stood + dt : d < TALK.stood[1] ? stood : 0; if (!told && stood > TALK.stood[0] && E.say('doll', B)) told = true; }
  HM.deaf = () => !!tk || !!only || !!M.ride; struck(S, HM, { loops: ['idle', 'walk'], bind: bind0 }); (globalThis.FOLK ||= []).push(HM);
  const M = { ride: null, home: null, B, eyes, letter, get tk() { return tk; }, get now() { return now; }, go(n) { go(n); }, start, solid, set(x, z, y) { p.x = x; p.z = z; yaw = y; live = false; },
    step(dt) { E.step(); E.undo(B); flat.visible = !M.ride; if (M.ride) { letter.visible = false; if (now !== 'sit') { now = 'sit'; w.sit = 1; for (const n in w) if (n !== 'sit') w[n] = 0; } p.copy(M.ride.p); hy = p.y; yaw = M.ride.yaw; live = false; HM.step(dt); swing(dt); solid.x = p.x; solid.z = p.z; solid.y0 = -90; solid.y1 = -89; return; } if (now === 'sit' && !only) { now = 'idle'; w.idle = 1; w.sit = 0; hy = S.ground(p.x, p.z); }
      const hurt = !!HM.hit; if (hurt) { letter.visible = false; hand_over(dt); HM.step(dt); swing(dt); solid.x = p.x; solid.z = p.z; uni.uG.value = p.y + .015; calm = Math.max(calm, 1.5); return; } hand_over(dt); if (nod < TAKE.nod[1]) nod += dt; if (!only) { chat(dt); mind(dt); } let s = 0; for (const n in w) { w[n] = Math.max(0, Math.min(1, w[n] + (n === now ? dt : -dt) / FADE)); s += w[n]; }
      for (const n in A) { const a = A[n]; if (w[n] > 0) { if (n === 'give' && n === now && a.time >= GIVE.reach && held < GIVE.wait) held += dt; else a.time = (a.time + dt) % len(n); if (only === 'give' && a.time < .1) held = 0; } a.setEffectiveWeight(w[n] * w[n] * (3 - 2 * w[n])); } if (s <= 0) return;
      mix.update(0); if (nod > 0 && nod < TAKE.nod[1]) { const k = nod / TAKE.nod[1]; B.bones.mixamorig_Head.rotateX(.30 * Math.sin(k * Math.PI * 4) ** 2 * (1 - .4 * k)); } const sit = now === 'sit', g = sit ? SEAT.y : S.ground(p.x, p.z); hy = Math.abs(hy - g) > .8 ? g : damp(hy, g, 12, dt); p.y = hy; B.root.rotation.y = yaw; B.root.updateMatrixWorld(true); E.pose(B, dt); swing(dt); if (tk?.s !== 'his') letter.visible = !got && w.give > .6 && A.give.time > GIVE.letter[0] && A.give.time < GIVE.letter[1]; solid.x = p.x; solid.z = p.z; solid.y0 = p.y; solid.y1 = p.y + (sit ? 1.4 : 1.85);
      uni.uD.value.set(LAMP.x - p.x, 8.5, Math.max(-5, Math.min(5, LAMP.z - p.z))).normalize(); sunlit(uni.uD.value); B.key.set(uni.uD.value.x, uni.uD.value.y * .62, uni.uD.value.z, 0).normalize(); uni.uG.value = sit ? .40 : S.ground(p.x, p.z) + .015; } };
  M.step(0); B.root.visible = true; return M;
}
