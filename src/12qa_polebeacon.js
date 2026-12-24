// ================================================================ THE NORTH POLE BEACON IN THE SACK (the big push, Dec 24) -- one more thing for the wheel of 12q_sack.
// Thrown, it drills into the snow, telescopes to a 7 m mast and pegs its bunting down. Inside the bunting: he gets a chunk of health back now and then, enemies are dazzled when it lights and
//   then take a knock on every pulse. The piece is pieces/assets/polebeacon; the sack flies it, makes it solid, counts its hits and tells the other phones. Numbers: the row and POLEB. Debug: JAX.pole
const POLEB = { r: 4.6 /* the pegs stand 3.5 m out */, every: 1.4, dmg: 1, dazzle: 2.6, heal: 1, healEvery: 3, hand: .3, icon: './images/ui/pole_icon.webp', n: 0 };
SKK.pole = { icon: 0, id: 'asset-polebeacon', lim: 1, name: 'NORTH POLE BEACON', say: 'heals you, 30 s', life: 30, hp: 14, speed: 1, snd: { open: 'imp_wood', hit: 'bh_wood', gone: 'br_woodfall' }, box: { x: .4, y: 5, z: .4, n: 1 },
  /* a mast stands upright on any slope; one per player, a new one folds the old one */
  place(L) { if (L.mine) for (const o of skStanding(L.own)) if (o.k === 'pole') skFold(o); L.q = new THREE.Quaternion().setFromAxisAngle(_skU, L.yaw); },
  use(L, dt) { if (!L.pbLit) { L.pbLit = true; L.pbT = POLEB.every; L.pbH = 0; skEnemies(L.p, POLEB.r, G => { G.skDz = clock + POLEB.dazzle; }); skBots(L.p, POLEB.r, L.own, B => { B.skDz = clock + POLEB.dazzle; }); }
    if ((L.pbT -= dt) <= 0) { L.pbT = POLEB.every; let n = 0; const hit = [], away = G => _skCSack.subVectors(G.pos, L.p).setY(0).normalize().clone(); skEnemies(L.p, POLEB.r, G => hit.push(G)); skBots(L.p, POLEB.r, L.own, B => hit.push(B));
      for (const G of hit) { n++; if (!L.mine) continue; const q = G.pos.clone().setY(G.pos.y + 1); if (G.brain) botHurt(G, POLEB.dmg, away(G), BOT.you, 'bullet', q); else hurtGolem(G, POLEB.dmg, away(G), q); } if (n) { POLEB.n += n; L.X.api.pulse(); skSnd('pu_bell', .35, L.p, 1.2, 1.4); } }
    const P = player; L.pbH -= dt; if (L.pbH <= 0 && !P.down && !skFoe(L.own) && (P.hp ?? HP.max) < HP.max && Math.hypot(P.pos.x - L.p.x, P.pos.z - L.p.z) < POLEB.r && Math.abs(P.pos.y - L.p.y) < 3) { L.pbH = POLEB.healEvery; hpHeal(POLEB.heal); L.X.api.pulse(); skSnd('pu_bell', .4, L.p, .95, 1.05); } } };
SKORD.splice(SKORD.indexOf('tramp') + 1, 0, 'pole');
/* its surface sheet has attributes of its own, so its still picture (hand + flight) is baked here with all of them */
function pbStill(X) { const A = X.api, S = A.rig.solid, G = S.geometry, n = G.attributes.position.count, g = new THREE.BufferGeometry(), a = new THREE.Vector3(), b = new THREE.Vector3(); A.play('MEND'); A.tick(0); X.root.position.set(0, 0, 0); X.root.quaternion.identity(); X.root.scale.setScalar(1); X.root.updateMatrixWorld(true); S.skeleton.update();
  for (const [k, t] of Object.entries(G.attributes)) if (k !== 'skinIndex' && k !== 'skinWeight') g.setAttribute(k, t.clone()); if (G.index) g.setIndex(G.index.clone()); const P = g.attributes.position, N = g.attributes.normal;
  for (let i = 0; i < n; i++) { a.fromBufferAttribute(G.attributes.position, i); b.fromBufferAttribute(G.attributes.normal, i).multiplyScalar(.01).add(a); S.applyBoneTransform(i, a); S.applyBoneTransform(i, b); b.sub(a).normalize(); P.setXYZ(i, a.x, a.y, a.z); N.setXYZ(i, b.x, b.y, b.z); }
  g.computeBoundingBox(); const c = g.boundingBox.getCenter(new THREE.Vector3()), low = c.y - g.boundingBox.min.y; g.translate(-c.x, -c.y, -c.z); g.computeBoundingSphere(); SKGEO.set('pole', { g, mat: S.material, low, r: g.boundingSphere.radius }); try { pickWarm(new THREE.Mesh(g, S.material)); } catch (e) {} }
setTimeout(() => {
  skStills = (f => function (k, X) { if (k !== 'pole') return f.apply(this, arguments); try { X.api.sound = (n, at, v = 1) => skSnd(n, v * .7, X.root.position); pbStill(X); } catch (e) { skErr('still pole', e); } })(skStills);
  skBody = (f => async function (k) { const X = await f.apply(this, arguments); if (k === 'pole' && !X.api.sound) X.api.sound = (n, at, v = 1) => skSnd(n, v * .7, X.root.position); return X; })(skBody);
  skHand = (f => function () { const r = f.apply(this, arguments); if (SKH.k === 'pole' && typeof handNade !== 'undefined') handNade.scale.setScalar(POLEB.hand); return r; })(skHand);
  /* its picture is a file of its own, the sheet of the others is full */
  const pic = `background:url(${POLEB.icon}) center / contain no-repeat`;
  skOpen = (f => function () { const r = f.apply(this, arguments), c = SKWSack.el.querySelector('[data-k="pole"] i'); if (c) c.style.cssText = pic; return r; })(skOpen);
  skBtn = (f => function () { const r = f.apply(this, arguments); if (SACK.cur === 'pole') SKWSack.ic.style.cssText = pic; return r; })(skBtn);
  if (window.JAX) window.JAX.pole = { POLEB, throw: () => { const P = player.pos; skPick('pole', true); SACK.tossed = true; skThrow(P.clone().setY(P.y + 1.4), new THREE.Vector3()); }, get list() { return SKLSack.filter(L => L.k === 'pole'); } };
}, 0);
