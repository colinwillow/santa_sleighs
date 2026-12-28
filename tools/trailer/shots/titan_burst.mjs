// THE BIGGEST. Wound too tight, half a second of nothing, he flies apart over the town, his crown drops onto the church spire. The game's own ending with its own camera
export default { tall: { aim: [0, 0] }, q: 'titan=1', sec: 6.4, pre: .5,
  async warm(F) { const T1 = window.TITAN; F.run(2); T1.F.round = 2; for (const n of ['slvL', 'coatL', 'hairL', 'cuffR', 'trsR', 'bootR', 'skF', 'skR', 'hairR', 'padL', 'padR']) try { T1.F.drop(n, F.V((Math.random() - .5) * 20, 9, (Math.random() - .5) * 20)); } catch (e) { }
    T1.F.light(); T1.F.hitGlow(T1.g.targets()[0], 999, T1.g.key); F.run(.3); T1.F.keyHit(); for (let i = 0; i < 300 && !(T1.F.phase === 'wound' && T1.F.t > 2.5); i++) F.run(1 / 30); F.note = [T1.F.phase, T1.F.t, T1.FIN.on]; } };
