// INSANE. Up the arm that has become a bridge. The game's own camera on foot
export default { q: 'titan=1', sec: 5, pre: .2,
  async warm(F) { const T1 = window.TITAN; F.run(1); T1.F.light(); T1.F.hitGlow(T1.g.targets()[0], 999, T1.g.chest); for (let i = 0; i < 300 && !T1.WK.bridge(); i++) F.run(1 / 30); F.run(1.0); for (let i = 0; i < 200 && !(T1.WK.find()?.n === 'arm'); i++) F.run(1 / 30); T1.jump(); T1.hold.foot = I => { if (T1.WK.mode !== 'free') return; I.x = 0; I.y = -1; I.sprint = true; if (T1.WK.nearKey()) I.up = .6; }; F.note = [T1.F.phase, T1.WK.mode]; },
  each(t, F) { F.note = [window.TITAN.F.phase, window.TITAN.WK.mode, window.TITAN.WK.on, t.toFixed(1)]; } };
