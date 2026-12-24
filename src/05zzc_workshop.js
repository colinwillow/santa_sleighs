// ================================================================ SANTA'S OWN WORKSHOP (Santa Slays, INTERIORS, Dec 24): the room is the piece int-workshop, a place behind the arch (12pa). This part
// gives it its buttons: before the map table the glass button names the game whose medal he stands at; one press, a little scene on the model, and that game starts.
// Not the opening screen: Colin decides that. The room without the game: showroom.html, int-workshop.
const WKS = { lab: '', act: null, in: null,
  /* medal -> word on the button, what starts it: a place of ours, or its own page */
  games: { round: ['ROUND', '#layout-roads-suburb'], sled: ['RACE', 'sledride'], lights: ['LIGHTS', 'lightsout'] },
  snd: { gosleigh: [['br_woodfall', .3, .7, .8], ['pu_bell', .5, .9, 1.1], ['whoosh', .6, .6, .75]], pick: [['ui_tick', .5, .9, 1.1], ['imp_wood', .3, 1.3, 1.5]], mapgift: [['ui_tick', .45, 1.2, 1.7]], mapoff: [['ui_tick', .4, .6, .8]] } };
{ const v = d => '<svg viewBox="0 0 24 24">' + d + '</svg>'; Object.assign(CHHI, { GO: v('<path d="M3 8.5c0 5 1.5 6.5 5 6.5h9l2.5-7M8 15v3.500M16 15v3.500M2.5 18.5h16a3 3 0 0 0 3-3M7 15V9h6v6"/>'), ROUND: v('<path d="M4 10h16v10H4zM3 7h18v3H3zM12 7v13M12 7c-3 0-5-1.4-4.4-3S11 3.6 12 7c1-3.4 3.8-4.6 4.4-3S15 7 12 7"/>'), RACE: v('<path d="M3 18.5h15.5a3 3 0 0 0 2.5-3.500M4 13h13M6.5 13v5.500M14 13v5.500M4 13V8.5"/>'), LIGHTS: v('<path d="M15 3.5a8.7 8.7 0 1 0 5.7 11.700A7 7 0 0 1 15 3.500z"/>') }); }
function wksGo(id) { if (id === 'out') { id = 'round'; } const G = WKS.games[id], to = G && G[1]; if (!to || PLC.tp) return; if (to[0] === '#') plcGo(PLACES.find(p => p.id === to.slice(1)), true); else location.href = `pieces/${to}.html?back=1${PCS.q === 'LOW' ? '&low=1' : ''}`; }
function wksEvent(n, at) { if (typeof n !== 'string') return; if (n.startsWith('go:')) { wksGo(n.slice(3)); return; } const L = WKS.snd[n] || (n.startsWith('break') ? [['br_woodfall', .6, .9, 1.1]] : n === 'creak' ? [['br_snowwet', .3, .8, 1]] : null); if (L) for (const [f, v, a, b] of L) try { sfxSet(f, v, a, b); } catch (e) {} }
function wksTick() { /* no snow falls in a room */ if (PLC.cur && PLC.cur.room && typeof crWeather === 'function') crWeather(true); const L = PLC.cur, A = L && L.P.id === 'int-workshop' && !PLC.tp ? L.A : null; WKS.lab = ''; WKS.act = null; if (!A) { if (WKS.in) { WKS.in = null; chhBtn(''); } return; } const P = player;
  if (WKS.in !== L) { WKS.in = L; const f = A.onEvent; A.onEvent = (n, at) => { wksEvent(n, at); f && f(n, at); }; }
  const i = P.grounded && !P.down && !P.kd && !A.busy ? A.at(P.pos.x - L.O.x, P.pos.z - L.O.z) : -1; if (i >= 0) { WKS.lab = WKS.games[A.games[i]][0]; WKS.act = () => A.choose(i); } else if (!A.busy && P.grounded && Math.hypot(P.pos.x - L.O.x - A.sleigh[0], P.pos.z - L.O.z - A.sleigh[2]) < 1.9) { WKS.lab = 'GO'; WKS.act = () => A.go(); } chhBtn(''); }
setTimeout(() => {
  chhBtn = (f => function (l) { return f.call(this, l || WKS.lab); })(chhBtn);
  /* from one place straight into another */
  plcIn = (f => function (L) { if (PLC.cur && PLC.cur !== L) plcOut(PLC.cur, false); return f.apply(this, arguments); })(plcIn);
  update = (f => function () { if (WKS.act && (CHH.go || keys.KeyH)) { CHH.go = false; const a = WKS.act; WKS.act = null; try { a(); } catch (e) { console.warn('[workshop]', e); } } const r = f.apply(this, arguments); try { wksTick(); } catch (e) { if (!WKS.err) { WKS.err = 1; console.warn('[workshop]', e); } } return r; })(update);
  if (window.JAX) JAX.workshop = { go: () => plcGo(PLACES.find(p => p.id === 'int-workshop'), true), WKS };
}, 0);
