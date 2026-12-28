// THE ROAR OF A FAST GUN (Colin, Dec 28: "these little tink, pink, mini sounds. They don't sound like guns at all. The guns need to be big, loud and effective"). One running roar instead of a small sound for every shot.
// Recorded shots only, in layers, one number for each (LAYER; tools/sfx_roar.py makes the files): the shots, the low blows under them, the hard edge, the first rounds, the last round with what the houses send back, the motor, the empty cases.
//   const R = roar(snd, GUNS.truck)      snd = sounds() of cars/fly/sound.js or ears(): whatever has studio()
//   R.step(on, turn)      every picture. on = he shoots now, turn = how fast the barrels turn, 0..1 (left out: no motor)
// It ends at once when he lets go, and also when nobody asks any more (a menu, the gun put away, reloading).
export const LAYER = { shots: 1.0, low: 1.15, crack: .42, start: 1.0, tail: .95, motor: .5, up: .45, down: .5, cases: .16 };
// pitch: below 1 = bigger; loud: all of it; any layer: times as much. The big one roars, the small ones rattle
export const GUNS = {
  truck: { pitch: .92, loud: 1 },
  twin: { pitch: 1, loud: .92, low: .9 },
  sleigh: { pitch: 1.14, loud: .75, low: .7, crack: 1.2, motor: 0 },
  /* the candy Gatling in his hands: its motor is loud */
  candy: { pitch: 1.05, loud: .85, motor: 1.5, up: 1.7, down: 1.7, cases: .6 },
  small: { pitch: 1.34, loud: .5, low: .45, crack: 1.4, start: .7, tail: .6, motor: 0, up: 0, down: 0, cases: 0 },
};
const PAD = .1, LONG = 1.5, FILE = { shots: 'rg_loop', low: 'rg_low', crack: 'rg_crack', start: 'rg_start', tail: 'rg_tail', motor: 'gat_spin_loop', up: 'gat_spinup', down: 'gat_spindown', case1: 'gat_casing_1', case2: 'gat_casing_2', case3: 'gat_casing_3' }, raw = {}, rnd = (a, b) => a + Math.random() * (b - a);
const bytes = n => raw[n] ||= fetch(new URL('../../audio/' + FILE[n] + '.mp3', import.meta.url)).then(r => r.ok ? r.arrayBuffer() : null).catch(() => null), made = new WeakMap();
const store = ac => { let b = made.get(ac); if (!b) { made.set(ac, b = {}); for (const n in FILE) bytes(n).then(x => x && ac.decodeAudioData(x.slice(0), y => { b[n] = y; }, () => { })); } return b; };
export function roar(snd, G = {}) {
  for (const n in FILE) bytes(n); const K = G.pitch || 1, vol = n => LAYER[n] * (G[n] ?? 1) * (G.loud ?? 1); let on = null, motor = null, asked = 0, last = null, dog = 0, fall = 0, was = false;
  const node = (A, n, v, rate, loop) => { const b = store(A.ac)[n]; if (!b || !v) return null; const s = A.ac.createBufferSource(), g = A.ac.createGain(); s.buffer = b; s.playbackRate.value = rate; g.gain.value = loop ? 0 : v; if (loop) { s.loop = true; s.loopStart = PAD; s.loopEnd = PAD + loop; } s.connect(g); g.connect(A.out); s.start(0, loop ? PAD + Math.random() * loop * .9 : 0); return { s, g, v }; };
  const stop = echo => { const A = last, t = A.ac.currentTime; for (const l of on) { l.g.gain.cancelScheduledValues(t); l.g.gain.setTargetAtTime(0, t, .012); l.s.stop(t + .12); } on = null; if (echo) { node(A, 'tail', vol('tail'), K * rnd(.96, 1.04)); node(A, 'down', vol('down'), .9 * K); } };
  const quiet = () => { if (on) stop(true); if (motor) { const t = last.ac.currentTime; motor.g.gain.setTargetAtTime(0, t, .15); motor.s.stop(t + 1); motor = null; } was = false; };
  // a menu stands the page still: nobody asks any more, so it stops by itself. By the sound's own clock
  const guard = () => { dog = 0; if (!on && !motor) return; if (last.ac.currentTime - asked > .13) quiet(); else dog = setTimeout(guard, 70); };
  return { step(go, turn = null) { const A = snd.studio?.(); if (!A) return; if (last && last.ac !== A.ac) on = motor = null; last = A; const t = asked = A.ac.currentTime, B = store(A.ac), want = go || turn > .02;
      if (want && !was) node(A, 'up', vol('up'), K); was = want;
      if (turn != null) { if (turn > .02 && !motor && B.motor) motor = node(A, 'motor', vol('motor'), .7, 2.55); if (motor) { motor.g.gain.setTargetAtTime(turn > .02 ? motor.v * (.3 + .7 * turn) : 0, t, .06); motor.s.playbackRate.setTargetAtTime((.55 + .6 * turn) * K, t, .06); if (turn <= .02) { motor.s.stop(t + .5); motor = null; } } }
      if (go && !on && B.shots && B.low) { on = ['shots', 'low', 'crack'].map(n => node(A, n, vol(n), K * (n === 'low' ? .97 : 1) * rnd(.985, 1.015), LONG)).filter(Boolean); for (const l of on) { l.g.gain.setValueAtTime(0, t); l.g.gain.setTargetAtTime(l.v * 1.12, t + .05, .02); l.g.gain.setTargetAtTime(l.v, t + .45, .25); } node(A, 'start', vol('start'), K * rnd(.97, 1.03)); fall = t + .2; }
      if (!go && on) stop(true);
      if (on && vol('cases') && t > fall) { fall = t + rnd(.07, .17); node(A, 'case' + (1 + Math.random() * 3 | 0), vol('cases') * rnd(.5, 1), rnd(.85, 1.15)); }
      if (!dog && (on || motor)) dog = setTimeout(guard, 70); }, quiet, get on() { return !!on; } };
}
