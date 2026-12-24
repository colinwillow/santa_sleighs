// AREAS THAT COME AND GO while he plays: no veil, no wait. Each is built in slices between two frames when somebody comes near, and thrown away again when all are far. Owner: LAYOUT
//   areas([{ id, at: [x, z], r: metres round it, make: async rest => ({ solids, cull, tick?, hit?, blast?, dispose }) }])
//   tick(dt, me) drives everything, also the building: rest() waits for the next tick as soon as this one has used up its time
export const AREA = { come: 170, go: 300, ms: 4 };
export function areas(list) { const L = list.map(a => ({ ...a, st: 'away', got: null })), state = Object.fromEntries(L.map(a => [a.id, 'away'])); let wake = [], t0 = 0, dead = false, ver = 0, kept = null, keptV = -1, busy = null, last = null;
  const mark = (a, st) => { a.st = state[a.id] = st; ver++; }, rest = () => performance.now() - t0 < AREA.ms ? null : new Promise(k => wake.push(k)), away = (a, x, z) => Math.hypot(x - a.at[0], z - a.at[1]) - a.r;
  const build = async (a, rest) => { mark(a, 'coming'); try { const got = await a.make(rest); if (dead) { got.dispose(); return; } a.got = got; if (last) got.cull?.(...last); mark(a, 'here'); } catch (e) { mark(a, 'failed'); console.warn('[pieces] area ' + a.id, e && e.stack || e); } busy = null; };
  return { state, list: L, all: async rest => { for (const a of L) await build(a, rest); },
    tick(dt, me) { t0 = performance.now(); const w = wake; wake = []; for (const k of w) k(); for (const a of L) a.got?.tick?.(dt, me); if (!me) return; for (const a of L) { const d = away(a, me.x, me.z); if (a.st === 'here' && d > AREA.go) { a.got.dispose(); a.got = null; mark(a, 'away'); } else if (!busy && a.st === 'away' && d < AREA.come) busy = build(a, rest); } },
    cull(x, z, o) { last = [x, z, o]; for (const a of L) a.got?.cull?.(x, z, o); },
    solids(base) { if (keptV !== ver) { keptV = ver; kept = [...base, ...L.flatMap(a => a.got?.solids || [])]; } return kept; },
    dispose() { dead = true; for (const a of L) { a.got?.dispose(); a.got = null; } for (const k of wake) k(); wake = []; } }; }
