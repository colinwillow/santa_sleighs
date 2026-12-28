// PLAY IT AGAIN (docs/ARCADE.md): what every job that can be played again needs, and nothing else. No picture, no three.js.
//   const G = arcade('list', q)          the job's name, the address (?seed=7&level=3)
//   const R = G.deal()                   R() = the next number 0 to 1 of this board. Same seed and level = same board, on every phone
//   G.hit(100)  G.miss()                 points, times the streak; a miss breaks it
//   G.end(won)  -> { score, best, record, won, level }     G.next() = the next board, a level up when won
export const STREAK = { step: .25, most: 3 };
// a stream of numbers out of one number and a word: two streams with other words do not disturb each other
export function numbers(seed, word = '') { let h = 2166136261 ^ seed; for (const c of word) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ h >>> 15, 2246822519) >>> 0; const R = () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; R.pick = l => l[Math.floor(R() * l.length)]; R.mix = l => { l = [...l]; for (let i = l.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [l[i], l[j]] = [l[j], l[i]]; } return l; }; R.from = (a, b) => a + (b - a) * R(); return R; }
export const today = () => { const d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); };
export function arcade(name, q) {
  const key = 'santa.arcade.' + name, read = () => { try { return JSON.parse(localStorage.getItem(key)) || {}; } catch { return {}; } }, S = read(), whole = (k, d) => { const n = parseInt(q?.get(k)); return Number.isFinite(n) && n > 0 ? n : d; }, fresh = () => 1 + Math.floor(Math.random() * 999999), keep = () => { try { localStorage.setItem(key, JSON.stringify(S)); } catch { } }; S.best ||= {}; S.top ||= 1;
  const G = { name, seed: q?.get('seed') === 'today' ? today() : whole('seed', fresh()), level: whole('level', 1), score: 0, streak: 0, longest: 0,
    deal() { G.score = G.streak = G.longest = 0; return numbers(G.seed, name + G.level); },
    get times() { return Math.min(STREAK.most, 1 + Math.max(0, G.streak - 1) * STREAK.step); },
    hit(n) { G.streak++; G.longest = Math.max(G.longest, G.streak); const p = Math.round(n * G.times); G.score += p; return p; }, miss() { G.streak = 0; },
    get best() { return S.best[G.level] || 0; }, get top() { return S.top; },
    end(won) { const was = G.best, r = { score: G.score, best: Math.max(was, G.score), record: G.score > was, won: !!won, level: G.level }; if (r.record) S.best[G.level] = G.score; if (won) S.top = Math.max(S.top, G.level + 1); keep(); G.won = !!won; return r; },
    next(same) { if (!same) { G.seed = fresh(); if (G.won) G.level++; } G.won = false; return G; } };
  return G;
}
