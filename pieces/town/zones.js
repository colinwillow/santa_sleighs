// THE ZONES. Every place is one, about as big as an alley, in a file of its own. Three states:
//   awake   he is in it: everything runs            dozing   joined to the one he is in: seen, in its simple form, nothing thinks            asleep   nothing of it is there
// A zone: { id, box: { x0, x1, z0, z1, next: [ids] }, awake(), doze(), sleep(), step(dt), always(dt, P) }, all of them may be left out. awake / doze / sleep may take their time (a promise); always() runs in every state and has to cost next to nothing.
// One change a frame, the next one only when the one before is done, so that no frame has to carry two.
//   const Z = zones(list, S); Z.step(dt, P)     Z.state('garage')     Z.log = how often each has changed
export const AWAKE = 2, DOZING = 1, ASLEEP = 0;
const OUT = 1.4;
export function zones(list) {
  const by = new Map(list.map(z => [z.id, z])), todo = []; let at = null, busy = false; for (const z of list) { z.state = -1; z.want = ASLEEP; z.changed = 0; }
  const inn = (b, p, m = 0) => p.x > b.x0 - m && p.x < b.x1 + m && (p.z > b.z0 - m && p.z < b.z1 + m || !!b.back && p.z > b.back[0] - m && p.z < b.back[1] + m);
  // several may be awake at once: their boxes overlap where one goes over into the other
  function choose(p) { for (const z of list) z.in = inn(z.box, p, z.in ? OUT : 0); const on = list.filter(z => z.in); at = on[0]?.id || at; for (const z of list) { const w = z.in ? AWAKE : on.some(o => o.box.next?.includes(z.id)) || !on.length && z.want ? Math.min(DOZING, z.most ?? DOZING) : ASLEEP; if (w !== z.want) { z.want = w; if (!todo.includes(z)) todo.push(z); } } todo.sort((a, b) => b.want - a.want); }
  const turn = z => { const to = z.want; if (to === z.state) return; const f = to === AWAKE ? z.awake : to === DOZING ? z.doze : z.sleep; z.state = to; z.changed++; let r; try { r = f?.call(z); } catch (e) { console.warn(z.id, e); } if (r?.then) { busy = true; r.catch(e => console.warn(z.id, e)).finally(() => { busy = false; }); } };
  return { list, get: id => by.get(id), state: id => by.get(id)?.state, get at() { return at; }, get quiet() { return !busy && !todo.length; },
    // everything at once, before the first picture
    begin(p) { choose(p); todo.length = 0; for (const z of list) turn(z); },
    step(dt, p) { choose(p); if (!busy && todo.length) turn(todo.shift()); for (const z of list) { if (z.state === AWAKE) z.step?.(dt); z.always?.(dt, p); } },
    // which state the zone has in which something stands; no zone there = nothing ever wakes
    over(x, z) { let s = ASLEEP; for (const q of list) if (inn(q.box, { x, z })) s = Math.max(s, q.state); return s; } };
}
