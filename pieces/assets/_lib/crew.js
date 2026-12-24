// THE CREW: who is on a thing that throws people, and a parcel that shows it in the showroom. The piece never moves a body: it says `launch` and the game flies `who`.
//   const crew = new Crew(ctx, r, api);  crew.pack();  r.done();   every tick: crew.tick(dt, bodies, inside, onEnter)   crew.launch(from, vel)
import { THREE, C } from '../../_kit/kit.js';
export const G = 14;
/* Object.assign would freeze the getters */
export const put = (o, more) => Object.defineProperties(o, Object.getOwnPropertyDescriptors(more));
/* the throw that goes from a to b and peaks `high` over the higher of the two */
export function arc(a, b, high = 2, g = G) { const top = Math.max(a[1], b[1]) + high, vy = Math.sqrt(2 * g * (top - a[1])), t = vy / g + Math.sqrt(2 * (top - b[1]) / g); return { vel: [(b[0] - a[0]) / t, vy, (b[2] - a[2]) / t], t }; }
export const coil = (part, r, turns, wire, h = 1, o = {}) => part.tube(Array.from({ length: turns * 7 + 1 }, (_, i) => { const a = i / 7 * 6.2832; return [Math.sin(a) * r, i / (turns * 7) * h, Math.cos(a) * r]; }), wire, 'ironPlain', { sides: 3, seg: turns * 7, ...o });
export class Crew {
  constructor(ctx, r, api) { this.r = r; this.api = api; this.demo = !!ctx.showroom; this.on = new Set(); this.f = null; this.rest = 0; this.p = new THREE.Vector3(); this.spin = 0; }
  say(type, o = {}) { if (this.api.onEvent) this.api.onEvent({ type, ...o }); }
  pack(s = .42) { if (!this.demo) return; this.r.part('parcel').box(s, s, s, 'gift', { at: [0, s / 2, 0], bevel: .03, m: .8 }).box(s + .01, s + .01, .09, C.cranberry, { at: [0, s / 2, 0] }).box(.09, s + .012, s + .012, C.cranberry, { at: [0, s / 2, 0] }).add(new THREE.OctahedronGeometry(.1), C.cranberry, { at: [-.08, s + .04, 0], scale: [1.2, .7, .7] }).add(new THREE.OctahedronGeometry(.1), C.cranberry, { at: [.08, s + .04, 0], scale: [1.2, .7, .7] }); }
  /* where the parcel waits while nothing flies: [x, y, z] in the piece's space, or null = the piece holds it itself */
  seat(p, rot = 0) { this.home = p; this.turn = rot; }
  /* vel m/s in the piece's space. Everybody standing on it goes, and the parcel */
  launch(from, vel, { g = G, bodies = [...this.on] } = {}) { const t = (vel[1] + Math.sqrt(Math.max(0, vel[1] * vel[1] + 2 * g * from[1]))) / g, to = [from[0] + vel[0] * t, 0, from[2] + vel[2] * t]; for (const who of bodies) this.say('launch', { who, from: [...from], vel: [...vel], g, t, to }); if (this.demo && !this.r.broken && !this.f) { this.f = { p: [...from], v: [...vel], g, n: 0 }; this.spin = 0; } return { t, to }; }
  /* inside(x, y, z) in the piece's space; enter(body) once each time somebody comes in */
  tick(dt, bodies = [], inside = null, enter = null) { if (inside && Array.isArray(bodies)) { for (const b of bodies) { const q = this.r.root.worldToLocal(this.p.set(b.x, b.y, b.z)); if (inside(q.x, q.y, q.z)) { if (!this.on.has(b)) { this.on.add(b); if (enter) enter(b, q); } } else this.on.delete(b); } for (const b of this.on) if (!bodies.includes(b)) this.on.delete(b); }
    if (!this.demo || this.r.broken) { this.f = null; return; } const B = this.r.bone.parcel, f = this.f;
    if (f) { if (f.rest > 0) { if ((f.rest -= dt) <= 0) this.f = null; return; } f.v[1] -= f.g * dt; for (let i = 0; i < 3; i++) f.p[i] += f.v[i] * dt; this.spin += dt * 5; if (f.p[1] < 0) { f.p[1] = 0; if (++f.n > 2 || f.v[1] > -1.5) { f.rest = 1.4; this.spin = 0; } else { f.v[1] *= -.35; f.v[0] *= .5; f.v[2] *= .5; } this.r.fx.snow(new THREE.Vector3(...f.p), 5); } B.position.set(...f.p); B.rotation.set(this.spin * .9, 0, this.spin * .4); }
    else if (this.home) { B.position.set(...this.home); B.rotation.set(0, this.turn || .3, 0); } }
  get free() { return !this.f; } }
