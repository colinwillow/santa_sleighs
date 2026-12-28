// THE HATS as the phone shows them (docs/MORBID.md): size=540x1168. The game's own camera, the whole scene and what comes after it
export default { q: 'town=3&hats=1&tap=0', sec: 16.5, pre: .5, warm: async F => { await window.GEAR; F.run(.2); }, each: t => { if (t >= 0 && !window.HATS.film) { window.HATS.film = true; window.HATS.go(); window.HATS.start(); } } };
