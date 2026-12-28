// THE LIST: the last house of a street, the clipboard, one tap, the next street
export default { q: 'list=1&fps=0&hud=1&seed=7&level=1', sec: 13, pre: .3,
  async warm(F) { const { hand } = await import('/tools/trailer/list_hand.mjs'); F.play = hand; F.run(.6); const C = F.C = window.LISTRUN; F.m = {}; F.t0 = 0; let n = 0; while (n++ < 1800 && C.houses.filter(h => !h.done).length > 1) { hand(C, F.m, F.t0 += 1 / 30); C.step(1 / 30, 1); } },
  each(t, F) { const C = F.C; if (C.BD.on) { F.end ??= t; if (C.BD.done) { F.full ??= t; if (t - F.full > 1.1 && !F.tapped) { F.tapped = 1; dispatchEvent(new PointerEvent('pointerdown')); F.m = {}; F.t0 = 0; } } } else F.play(C, F.m, F.t0 += F.last ? t - F.last : 0); F.last = t; F.note = [F.end, F.full]; } };
