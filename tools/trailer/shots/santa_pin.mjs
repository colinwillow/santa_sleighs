// INSANE, before the bang. Close: he pulls the pin of the Christmas ball with his teeth, spits it out, throws it past the lens. Bite at .37, pin out .60 to .75, throw at 1.07, gone from his hand at 1.20
export default { q: 'army=1&n=1&santa=1', sec: 1.8, pre: .3,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.until(() => window.MILK && window.ARMY); F.nofan(); for (let i = 0; i < 40 && !window.MILK.BA; i++) { F.run(.2); await F.rest(150); } F.S.calm = false; MILK.choose('ball'); await F.close(-3.5, -9, -.9); F.S.calm = false; F.run(.3); ARMY.men.forEach(F.away); F.log = {}; },
  each(t, F) { F.pull(t > .1 && t < 1.02); ARMY.men.forEach(F.away); const p = MILK.pin, n = MILK.now; if (!F.log[p]) F.log[p] = +t.toFixed(2); if (n && !F.log[n]) F.log[n] = +t.toFixed(2); F.note = F.log; F.face({ left: 0, right: 0, lids: .25 }); },
  cam(t, F) { return F.shoot(1.75, .30, -.08, 38, [-.04, -.12]); } };
