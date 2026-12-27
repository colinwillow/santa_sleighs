// Playing in a layout while Santa walks through it: weapons in his hands (assets/weapons/arm.js) and monsters (assets/monsters/hunt.js), both loaded only when asked for.
// Two round pictures beside the way back: a weapon = take them / put them away (which one: arm.js' own picture on the right); a monster = the row of all of them, a tap puts one down asleep a few steps ahead.
// Monsters that belong to the layout (set `monsters` on the shelf) are harmless things from above; when he walks, a live one sleeps in the same spot and wakes when he comes near. Back above everything is as it was.
// Also from the address: &arm=gatling, &hunt=snowman (several: &hunt=gnome,present).
import { screen2 } from './ui.js';
export const KIND9 = ['present', 'snowman', 'tree', 'snake', 'nutcracker', 'puffer', 'gnome', 'stocking', 'wreath'];
// most of them at once, how many may be awake, and how far away a sleeping one is not drawn
const MOST = 8, AWAKE = 3, FAR = 34, COST = { arm: [7000, 16], foe: [9500, 4] };
export function play(S, r, cam, H, q, { asleep, free, area, extra }) {
  S.foes ||= []; S.hunts ||= []; let ARM = null, armed = false, loading = null, walking = false, turn = 0, t = 0, first = true; const L = [];
  const query = arm => { const p = new URLSearchParams(q); p.delete('hunt'); p.delete('night'); if (arm) p.set('arm', q.get('arm') || 'gatling'); else p.delete('arm'); return p; };
  const count = () => { const n = L.filter(m => m.h.A.root.visible).length; extra.tris = (armed ? COST.arm[0] : 0) + n * COST.foe[0]; extra.draws = (armed ? COST.arm[1] : 0) + n * COST.foe[1]; };
  async function take(on) {
    armed = on; ui.arm(on); if (!on) { ARM?.on(false); return count(); }
    if (!ARM) { ui.wait('arm', true); loading ||= import('../../../assets/weapons/arm.js').then(m => m.arm(S, r, cam, H, query(true))); ARM = await loading; ui.wait('arm', false); ARM.again(area()); }
    ARM.on(armed && walking); count();
  }
  // one live monster; spot = [x, z, turn]
  async function wake(id, spot, o = {}) { const at = turn, { hunt } = await import('../../../assets/monsters/hunt.js'), h = await hunt(S, r, cam, H, query(armed), { id, spots: [spot], once: true, ...o }); if (at !== turn || !walking) { h.end(); return null; } L.push({ h }); count(); return h; }
  async function put(id) {
    if (!walking) return; const dead = L.findIndex(m => !m.h.foe.alive), old = L.length < MOST ? -1 : dead < 0 ? 0 : dead; if (old >= 0) { L[old].h.end(); L.splice(old, 1); }
    const P = H.P.pos, y = H.C.yaw + Math.PI, b = area(); let s = null; for (const d of [10, 11.5, 9, 13, 8, 15, 7]) { for (const w of [0, .18, -.18, .4, -.4, .7, -.7, 1.1, -1.1]) { const x = P.x + Math.sin(y + w) * d, z = P.z + Math.cos(y + w) * d; if (!s && x > b.x0 + 1 && x < b.x1 - 1 && z > b.z0 + 1 && z < b.z1 - 1 && free(x, z) && free(x + .6, z) && free(x - .6, z)) s = [x, z, Math.atan2(P.x - x, P.z - z) + .5]; } if (s) break; }
    if (!s) return; ui.wait(id, true); try { await wake(id, s); } finally { ui.wait(id, false); }
  }
  const ui = screen2({ arm: () => take(!armed), put, kinds: KIND9 });
  return {
    get L() { return L; }, get armed() { return armed; }, wake, count, get on() { return walking; }, put, take, ready: null,
    walk(on) { if (on === walking) return; walking = on; turn++; ui.walk(on); if (!on) { ARM?.on(false); for (const m of L.splice(0)) m.h.end(); asleep(false); count(); return; }
      const l = asleep(true); if (first && (q.has('arm') || q.has('town')) || l.length) armed = true; this.ready = (async () => { if (armed) await take(true); ARM?.again(area()); for (const [id, x, z, a] of l.slice(0, MOST)) if (walking) await wake(id, [x, z, a]); if (first && q.has('hunt') && q.get('hunt') !== '0') for (const id of q.get('hunt').split(',')) await put(/^[a-z]\w*$/.test(id) && id !== 'true' ? id : 'present'); first = false; })(); },
    // before Santa's own step: a blow that lands stops everything for a moment
    before(dt) { if (!walking || S.indoors) return dt; let d = dt; for (const m of L) d = Math.min(d, m.h.step(dt)); if ((t -= dt) < 0) { t = .25; const l = L.map(m => [m.h, m.h.info()]), up = l.filter(([h, i]) => h.foe.alive && i.state !== 'asleep').length; for (const [h, i] of l) { if (i.state === 'asleep') h.foe.thing = up >= AWAKE; h.A.root.visible = !(i.state === 'asleep' && i.D > FAR); } count(); } return d; },
    after(dt) { if (ARM && armed && walking) ARM.step(dt); } };
}
