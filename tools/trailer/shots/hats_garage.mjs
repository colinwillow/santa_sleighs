// THE HATS as the phone shows them (docs/MORBID.md): size=540x1168. The game's own camera, the whole gag
export default { q: 'town=3&gag=hats&tap=0', sec: 13.03, pre: .5, warm: async F => { await window.GEAR; F.run(.2); }, each: t => { if (t >= 0 && !window.HATS.film) { window.HATS.film = true; window.HATS.go(); window.HATS.start(); } } };
