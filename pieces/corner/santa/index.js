// Santa in the street: body, moves, thumbs, camera, hat. street.html makes one and calls step(dt) and draws().
import { cuts } from './cuts.js';
import { guard } from './belly.js';
import { fist as closed } from './fist.js';
import { rig } from './rig.js';
import { dangle } from './dangle.js';
import { voice } from './voice.js';
import { Quaternion, Vector3 } from 'three';
import { straight } from '../../../assets/weapons/hold.js';
import { body } from './body.js';
import { mover } from './moves.js';
import { thumbs } from './thumbs.js';
import { follow, CAM } from './camera.js';
import { hat, beard } from './hat.js';
import { hatOff } from './hatoff.js';
import { tracks } from './tracks.js';
import { steps } from './sound.js';
import { life } from './life.js';
import { clear } from './clear.js';
import { fight } from './fight.js';
import { landing } from './landing.js';
import { strokes } from './strokes.js';
import { sprint } from './sprint.js';
import { shoulder } from './shoulder.js';
export async function santa(S, r, cam) {
  const B = await body(S.scene), one = await hatOff(B).catch(() => null); if (B.W.look) CAM.look = B.W.look; const SHO = shoulder(B), M = mover(B, S), I = thumbs(r.domElement), C = follow(cam, S), string = hat(B), hang = dt => { string(dt); one?.idle(dt); }, chin = beard(B), wild = B.W.elf ? (await import('./elfish.js')).elfish(S, B, M) : null, trail = tracks(S, r, B, M), hear = steps(S, M, B, cam), P = M.P, drink = new URLSearchParams(location.search).get('milk') === '1' ? await (await import('./milk/index.js')).milk(B) : null, small = life(B, M, S.scene, drink); if (wild && drink) wild.full = true; if (drink && !wild && M.D.tipsy && !M.D.fixed) { drink.calm = true; M.D.swig = () => drink.drink(); } P.pos.set(-.55, 0, -3.4); P.y = P.pos.y = S.ground(P.pos.x, P.pos.z); P.yaw = Math.PI + .12;
  // empty hands: the back of the hand in one line with the forearm (Colin, Dec 25: "I don't like how his wrist is always bent"). The fingers loosely closed. What he holds has its own grip, laid over this afterwards (milk.js, hold.js). Not where a hand does something: blows, hands on the ground, arms crossed as he stands
  // held: a blow wound up, a crouch (fight.js); a gun or a throw being aimed (assets/weapons/stride.js)
  P.strafe = () => { if (P.face != null) return P.face; for (const f of H.stride?.faces || []) { const w = f(); if (w) return w.yaw; } return null; };
  const LOOSE = [.62, .8, .5], fingers = []; for (const s of ['Left', 'Right']) for (const f of ['Index', 'Middle', 'Ring', 'Pinky']) for (let i = 1; i < 4; i++) { const b = B.bones['mixamorig_' + s + 'Hand' + f + i]; if (b) fingers.push([b, new Quaternion().setFromAxisAngle(new Vector3(1, 0, 0), -LOOSE[i - 1]).premultiply(b.userData.open || new Quaternion())]); }
  // B.led: a clip with fingers of its own leads his hands (the mailman's letter), nothing here touches them then
  // in a blow the clip says when a hand closes; how a closed glove looks is fist.js
  const SHUT = [.2, .45], FI = B.W.palm ? ['Left', 'Right'].map(s => [closed(B, s), B.bones['mixamorig_' + s + 'HandMiddle1'], 0]) : [], fists = () => { for (const [F, m] of FI) { const k = Math.max(0, Math.min(1, (m.quaternion.angleTo(m.userData.open || m.userData.rest) - SHUT[0]) / (SHUT[1] - SHUT[0]))); if (k > 0) F.lay(F.round(), k); } };
  let line = 0; const wrists = dt => { if (H.F?.busy && !B.led) fists(); const o = P.over, own = B.led || H.F?.busy || H.F?.sore || P.rollT > 0 || P.slideT > 0 || P.frollT > 0 || P.flip || (o && !/^(jump|float|land)$/.test(o)) || LA?.info().on === 'heavy' || B.W.elf && !o && M.W.calm > .6; line += ((own ? 0 : 1) - line) * (1 - Math.exp(-(own ? 30 : 16) * dt)); if (line > .02) { for (const [b, c] of fingers) b.quaternion.slerp(c, line); for (const s of ['Left', 'Right']) straight(B, s, .26 + (1 - line) * 1.2); } };
  const pose0 = M.pose; const legs = dangle(B, P); const RI = rig(B), BG = guard(B, RI), CU = cuts(B); let ko = 1; M.pose = dt => { RI.tick(dt); pose0(dt); legs(dt, !!H.F?.airy); wrists(dt); B.kick?.step(dt); };
  /* covered: the thing before him gets the holes (clear.js), he himself only where that paint is not ours */ const CL = clear(S, cam, (v, w) => { C.face4(v); C.along(w); }, B.root), ghost0 = B.ghost; let cover = 0, v0 = 0; /* in a room the hole is always open: lamps, counters and glass cases have no say (sitting, sit.js sends 0: the counter hides his legs) */ B.ghost = g => { cover = g; ghost0.call(B, CL.did ? 0 : Math.min(g, v0)); }; let talk = null, LA = null, SP = null, draw = () => {}; const go = (...a) => trail.furrow(...a), H = { B, S, P, I, C, M, cam, /* his hat and beard, for whoever moves him himself (town/downhill.js) */ swing(dt) { hang(dt); chin(dt); }, belly: BG, cuts: CU, clear: CL, drink, life: small, furrow: trail.furrow, step(dt, free, blind) { I.read(dt); C.turn(I); if (F) F.ask(dt); if (SP) SP.ask(dt); M.ask(I, C.yaw); if (F) F.step(dt); const n = dt > 1e-4 ? Math.max(1, Math.ceil(dt * 90 - .01)) : 0; for (let i = 0; i < n; i++) { M.move(dt / n); C.step(P, dt / n); } if (LA) LA.step(dt); if (SP) SP.step(dt); if (dt > 1e-4) draw(); SHO.undo(); RI.undo(); BG.undo(); CU.undo(); M.pose(dt); SHO.step(dt, P); if (drink) drink.step(dt, P); { /* a blow keeps its own arms */ const hit = F?.busy || F?.sore; CU.step(dt, !hit && P.strafe() == null, RI.fixed); ko += ((hit ? 0 : 1) - ko) * (1 - Math.exp(-(hit ? 40 : 9) * dt)); BG.step(dt, ko < .01 ? 0 : ko); } hang(dt); chin(dt); if (small) small.step(dt); if (wild) wild.step(dt, go); hear(dt); if (talk) talk(dt); trail(dt); if (!free) { C.place(P, dt); if (F) F.look(cam, dt); const g = C.inside(P); B.hide(g); const v = C.veil(P, dt); v0 = v; B.ghost(g ? 0 : C.room(P) ? 1 : v); CL.step(P, cover, C.crowd(P), dt, C.room(P)); if (C.push.lengthSq() > 1e-5) { B.root.position.add(C.push); B.root.updateMatrixWorld(true); } } else { B.hide(false); B.ghost(0); } if (!blind) B.shadow(r); } };
  // what he does with his hands: ?fight=0 without it (the two older Santas have no blows)
  const F = new URLSearchParams(location.search).get('fight') === '0' || !M.own ? null : await fight(S, H); draw = strokes(H); H.F = F; if (B.mug) B.mug.H = H; talk = voice(S, H); if (M.own) { H.land = LA = await landing(H); H.sprint = SP = await sprint(H); } return H;
}
