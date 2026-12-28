// THE LIST, the last twenty seconds: the kids on their quilts and stockings, played by a hand, with the game's own lens. The houses are done before the picture starts. Up right: size=540x960
export default { q: 'list=1&fps=0&hud=1&seed=7&level=1', sec: 22, pre: .1,
  async warm(F) { const H = await import('/tools/trailer/list_hand.mjs'), C = F.C = window.LISTRUN, m = {}; F.kids = H.catching; let t = 0; for (const o of C.houses) o.shot = 0; while (t < 100 && !(C.houses.filter(h => h.W.boomed || h.done === 'given').length === C.houses.length)) { H.hand(C, m, t); C.step(1 / 30, 1); t += 1 / 30; } },
  each(t, F) { F.kids(F.C); F.note = [F.C.KD.got, F.C.KD.L.map(o => o.state)]; } };
