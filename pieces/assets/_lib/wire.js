// WIRES: pieces talk by name. One sends 'bell', others listen for it. A signal is on or off. How to: docs/areas/assets.md
//   const bus = wires();  make({ ...ctx, bus, out: 'bell' })   make({ ...ctx, bus, in: 'bell + fuse' })      + = all of them, | = any, ! = not
export function wires() { const on = new Map(), ears = new Set(), val = n => !!on.get(n), read = e => e.split('|').some(p => p.split('+').every(w => { w = w.trim(); return w[0] === '!' ? !val(w.slice(1).trim()) : val(w); }));
  const bus = { get: val, read, set(name, v) { if (!name || val(name) === !!v) return; on.set(name, !!v); for (const e of [...ears]) { const r = read(e.expr); if (r !== e.last) { e.last = r; e.fn(r, name); } } },
    on(expr, fn) { if (!expr) return () => {}; const e = { expr, fn, last: read(expr) }; ears.add(e); if (e.last) fn(true, ''); return () => ears.delete(e); } }; return bus; }
/* used when a piece gets no bus of its own */
export const WIRES = wires();
export const plug = ctx => { const bus = ctx.bus || WIRES, off = []; return { bus, send: v => bus.set(ctx.out, v), listen(fn) { off.push(bus.on(ctx.in, fn)); }, dispose() { bus.set(ctx.out, false); off.forEach(f => f()); } }; };
