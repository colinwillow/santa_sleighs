// ---------------------------------------------------------------- ONLINE (his: "Can we make it co-op or versus? I have set up a server twice, once for KORAJIN and once for ROBITS")
// KORAJIN's netplay (tools/ref/korajin_net: NETPLAY.md, COOP.md, net_code.js) ported. The transport is his ROBITS room relay (colinwillow/robits-server,
// ~250 lines of Node + ws on Render's free tier): it relays JSON to the others in a room and knows nothing about the game, so CYANIDE shares it under
// its own room codes (`CY-XXXX`). It SLEEPS after 15 min idle: the first join can wait ~1 min while it wakes (the chip says so).
// STAGE 1 -- SEE EACH OTHER. What is sent is NOT inputs or clip names: it is her FINISHED POSE -- the drawn model's world transform, every bone's
// rotation (int16, base64) and the hips' offset, NET.hz times a second -- plus her GEAR as drawn (every carried object that shows: its transform in
// the model's frame + which of its parts show), her live rockets / grenades, the weapon, the aim, the firing / melee / jetpack flags. So every flip,
// wall run, knock-down and weapon hold arrives exactly as her phone drew it. The other phone draws a PUPPET (a skeleton clone of the picked hero,
// its own gear stripped) between the two snapshots that bracket NET.delay s ago, with a name tag. Her SHOTS arrive as events and fly as visual-only
// tracers (impact puffs, no damage); her ROCKETS are drawn from the stream and their blasts are events; every GRID WARP kick her phone made is replayed.
// Everything online lives on the perf panel (ONLINE: HOST ROOM / JOIN / the status chip) or in the URL: `?room=CODE` (`?net=ws://...` = another relay).
const _nM = new THREE.Matrix4(), _nM2 = new THREE.Matrix4(), _nP = new THREE.Vector3(), _nQ = new THREE.Quaternion(), _nS = new THREE.Vector3();
const _nq1 = new THREE.Quaternion(), _nq2 = new THREE.Quaternion(), _nV = new THREE.Vector3(), _nV2 = new THREE.Vector3();
// THE SERVERS (perf panel: ONLINE SERVER): CLOUDFLARE = our own relay (server/worker.js: never sleeps, a room per Durable Object, a real match list) --
// the default once it is deployed; ROBITS = his Render relay (the fallback; it sleeps). `?net=URL&srv=cf|robits` points at another (a local wrangler dev).
// (SANTA b100) ROBITS only for now: the Cloudflare relay's MATCH LIST is shared with Cyanide and knows nothing about the SS- prefix, so a Santa
// quick match could claim a Cyanide match code (and the other way round). Private rooms + ROBITS quick match (an SS-QM- lobby room) stay apart.
// Set cf back to 'wss://cyanide-relay.colinwillowtree.workers.dev' once that relay tags matches by game.
const NETSRV = { cf: '', robits: 'wss://robits-server.onrender.com' };
NET.srv = (() => { try { const v = localStorage.getItem('santa.netsrv'); return v === 'robits' || !NETSRV.cf ? 'robits' : v || 'cf'; } catch (e) { return NETSRV.cf ? 'cf' : 'robits'; } })(); NET.url = NETSRV[NET.srv];
try { const q = new URLSearchParams(location.search); if (q.get('net')) { NET.url = q.get('net'); NET.srv = q.get('srv') === 'cf' ? 'cf' : 'robits'; NET.urlFixed = 1; } if (q.get('room') || q.get('match')) NET.autoRoom = (q.get('match') || q.get('room')).toUpperCase(); if (q.get('mode')) NET.urlMode = q.get('mode').toLowerCase(); if (q.get('quick')) NET.urlQuick = q.get('quick').toLowerCase(); } catch (e) {}     /* a private match's invite link: ?match=CODE&mode=2v2 */
const r4 = v => Math.round(v * 1e4) / 1e4;
function netCode() { const A = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; let s = ''; for (let i = 0; i < 4; i++) s += A[Math.floor(Math.random() * A.length)]; return s; }
// the BODY's own bones, in a fixed order -- NOT the bones of gear mounted on it (build fix, his desktop frame: the phone player's puppet had her head folded onto
// her chest): the JETPACK (and the arm saber) are skeleton clones of their own files, mounted under her Spine2 / forearm with mixamorig_* bones of their own;
// a plain traverse put those into the middle of the list, the puppet (gear stripped) has none, so every bone after them -- neck, head, arms -- got the wrong
// rotation. Anything that is not a bone, hanging off a bone, is gear: its subtree is skipped (the same rule on both phones and for the bots).
function netBones(m) { const out = []; const walk = (o, underBone) => { if (o.isBone) out.push(o); else if (underBone) return; for (const c of o.children) walk(c, o.isBone); }; walk(m, false); return out; }
// what she CARRIES, in a fixed order (the index is the wire id): stripped from the puppet's clone, sent as drawn, cloned on the far side
function netGear() { return [pistol, pistolL, longGun, launcher, pick, backJet, JETPK.root, ARMS.root, SABERM.root, typeof GATM !== 'undefined' ? GATM.root : null]; } /* (Santa b176) + his posed Gatling (09k: in the scene, sent in the model's frame like the rest) */
function netJoin(code, creator) { netLeave(); const c = String(code || netCode()).toUpperCase().replace(/^SS-/, '').replace(/[^A-Z0-9]/g, '').slice(0, 8); if (!c) return;
  NET.room = NET.prefix + c; NET.on = 1; NET.creator = creator ? 1 : 0; NET.jt = Date.now();
  try { const o = JSON.parse(localStorage.getItem('santa.netroom') || 'null'); if (o && o.room === NET.room && Date.now() - o.at < 3 * 3600e3) { NET.jt = o.jt; NET.creator = Math.max(NET.creator, o.cr); } localStorage.setItem('santa.netroom', JSON.stringify({ room: NET.room, jt: NET.jt, cr: NET.creator, at: Date.now() })); } catch (e) {}     /* a reload / rejoin of the same room keeps its place: the host comes back as the host */ NET.tries = 0; NET.t0 = performance.now(); NET.kills = NET.deaths = 0; NET.err = '';
  try { fetch(NET.url.replace(/^ws/, 'http'), { mode: 'no-cors' }).catch(() => {}); } catch (e) {}     /* Render's free tier sleeps: an HTTP touch starts the wake */
  netOpen(); netUi(); }
function netOpen() { if (!NET.on) return; let ws; try { ws = new WebSocket(netWsUrl(NET.room)); } catch (e) { NET.st = 'bad url'; return; } NET.ws = ws; NET.st = 'connecting';
  const fail = setTimeout(() => { if (ws.readyState !== 1) { try { ws.close(); } catch (e) {} } }, 20000);
  ws.onopen = () => { clearTimeout(fail); NET.st = 'joining'; ws.send(JSON.stringify({ type: 'join', room: NET.room, name: netName(), char: charId || '' })); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (er) { return; } try { netMsg(m); } catch (er) { NET.err = 'msg ' + er.message; } };
  ws.onclose = () => { clearTimeout(fail); if (NET.ws !== ws) return; NET.ws = null; NET.myId = null; if (NET.on) { NET.tries++; NET.st = 'retry'; setTimeout(netOpen, Math.min(8000, 1500 * NET.tries)); } }; }
function netLeave() { if (NET.pub && NET.srv === 'cf') netMm('end', { code: NET.room.replace(/^SS-/, '') }); NET.on = 0; NET.st = 'off'; NET.pub = 0; if (!(NETQ.find)) netLobbyClose(); if (NET.ws) { const w = NET.ws; NET.ws = null; try { w.close(); } catch (e) {} } for (const id in NET.peers) netDrop(id); NET.myId = null; NET.kicks.length = 0; netUi(); }
function netSend(o) { if (NET.ws && NET.ws.readyState === 1) { try { NET.ws.send(JSON.stringify(o)); } catch (e) {} } }
function netEv(e, o) { if (NET.myId == null) return; netSend(Object.assign({ type: 'event', e }, o)); }
function netName() { const r = charId && RECS[charId]; return r ? r.def.name : 'SANTA'; }
// THE HOST: the room's creator (HOST ROOM) if they are in, else the first one in (the earliest join time); ties by id. Every phone works it out alike.
function netHostId() { let best = { id: String(NET.myId), cr: NET.creator, jt: NET.jt };
  for (const id in NET.peers) { const P = NET.peers[id]; if (P.jt == null) continue; const cr = P.cr || 0;
    if (cr > best.cr || (cr === best.cr && (P.jt < best.jt || (P.jt === best.jt && id < best.id)))) best = { id, cr, jt: P.jt }; }
  return best.id; }
function netIsHost() { return !NET.on || NET.myId == null || netHostId() === String(NET.myId); }
function netPeer(id) { id = String(id); return NET.peers[id] || (NET.peers[id] = { id, buf: [], lastT: performance.now(), gear: {}, ghosts: new Map(), hp: null }); }
function netMsg(m) {
  if (m.type === 'room_state') { NET.myId = m.yourId != null ? m.yourId : m.id; NET.st = 'in'; netEv('hi', { jt: NET.jt, cr: NET.creator, c: charId || '' }); return; }
  if (m.type === 'player_left') { netDrop(m.id); for (const k in NET.peers) if (k.startsWith(String(m.id) + ':')) netDrop(k); return; }
  if (m.id == null || String(m.id) === String(NET.myId)) return;
  if (m.to != null && String(m.to) !== String(NET.myId) && !(String(m.to).startsWith(String(NET.myId) + ':'))) return;     /* `me:b0` = one of MY bots (a hit on it) */
  if (m.type === 'event') { const P = netPeer(m.id); P.lastT = performance.now(); netEvent(P, m); return; }
  if (m.type === 'state') { NET.rxN++; if (m.mo !== undefined && !m.bid && !netIsHost() && !!m.nr !== NOROB.on && NET.nrSeen !== !!m.nr) { NET.nrSeen = !!m.nr; try { localStorage.setItem('santa.norob', m.nr ? '1' : '0'); hiveToast(m.nr ? 'HOST: NO ROBOTS' : 'HOST: ROBOTS ON', 'RELOAD TO MATCH'); } catch (e) {} } /* (04 NOROB) the host's room setting: a guest adopts it on the next load */ const P = netPeer(m.bid ? m.id + ':' + m.bid : m.id); if (m.cs && !m.bid) P.cs = m.cs; /* (963) their cosmetics (07d) */ if (m.bid) { P.nm = m.nm; P.bot = 1; P.sh = m.sh || 0; if (m.shn != null) { if (m.shn !== P.shn && m.shp) P.shHit = m.shp; P.shn = m.shn; } if (m.ko && !P.koSeen && P.model && P.model.visible) { P.koSeen = 1; try { netBodyBurst(P.model, false); } catch (e) {} } if (!m.hid) P.koSeen = 0; P.hid = m.hid ? 1 : 0; if (P.gw !== m.gw) { P.gw = m.gw; P.gwDirty = 1; } if (m.hid) { P.lastT = performance.now(); return; } } P.lastT = performance.now(); P.c = m.c; P.w = m.w; P.x = m.x || null; if (!m.bid) P.bk = m.bk || null; P.f = m.f; P.mf = m.mf; P.j = m.j; P.jt = m.jt; P.cr = m.cr; P.aim = m.a; P.dn = m.dn ? 1 : 0; P.sh = m.sh || 0; if (m.shn != null) { if (m.shn !== P.shn && m.shp) P.shHit = m.shp; P.shn = m.shn; } P.pw = m.pw || null; if (m.mo && m.mo !== NET.mode && String(m.id) === netHostId()) netMode(m.mo, false);
    if (!m.bid) { P.cd = m.cd ? 1 : 0; P.rv = m.rv || 0; } P.spp = m.sp ? 1 : 0; /* (RESPAWN SHIELD) players and bots */     /* (CO-OP step 7) their DOWNED flag + how far their revive is */
    if (m.hp != null && m.hp !== P.hp) { P.hp = m.hp; P.tagDirty = 1; }
    const raw = atob(m.B), u8 = new Uint8Array(raw.length); for (let i = 0; i < raw.length; i++) u8[i] = raw.charCodeAt(i); const q = new Int16Array(u8.buffer), Q = new Float32Array(q.length); for (let i = 0; i < q.length; i++) Q[i] = q[i] / 32767;
    if (m.nb && P.bones && P.mc === m.c && P.bones.length !== m.nb) NET.err = 'bones ' + m.nb + '/' + P.bones.length + ' (' + m.c + ')';
    P.buf.push({ t: performance.now(), P: m.P, Q, H: m.H, G: m.G || [], R: m.R || [] }); if (P.buf.length > NET.keep) P.buf.shift();
    if (m.K && m.K.length) netLater(() => netKicks(m.K)); } }
// everything they DID shows when their puppet (NET.delay s behind) gets there
function netLater(f) { setTimeout(() => { try { f(); } catch (e) { NET.err = 'fx ' + e.message; } }, NET.delay * 1000); }
function netEvent(P, m) { const e = m.e;
  if (e === 'hi') { P.jt = m.jt; P.cr = m.cr; if (m.c) P.c = m.c; if (!P.hiBack) { P.hiBack = 1; netEv('hi', { jt: NET.jt, cr: NET.creator, c: charId || '' }); } netCoopSync(m.id); /* (CO-OP step 4) every phone answers a newcomer with what it knows (crates: only the host's count) */ return; }
  if (e === 'pg') { netEv('po', { to: m.id, t: m.t }); if (m.jt != null) { P.jt = m.jt; P.cr = m.cr; } return; }
  if (e === 'po') { const r = performance.now() - m.t; NET.ping = NET.ping ? Math.round(NET.ping * .6 + r * .4) : Math.round(r); return; }
  if (e === 'sh') { try { mapeFired(P); } catch (er) {} /* (J) they fired: on the map for a beat */ netLater(() => { netGhostShot(P, m); mapPing({ x: m.a[0], z: m.a[2] }, mapPeerCol(P.id)); }); return; }
  if (e === 'bm') { netLater(() => netBoomFx(m)); return; } if (e === 'tn') { netLater(() => netTunnelFx(m)); return; } /* (build 617) a slide tunnel's carved cells */
  if (e === 'drn' || e === 'drnx' || e === 'drnh') { try { drnNetEv(P, m); } catch (er) { NET.err = 'drn ' + er.message; } return; } /* (1029) DRONES (12c) */
  if (typeof netEvent2 === 'function') netEvent2(P, m); }
function netDrop(id) { const P = NET.peers[id]; if (!P) return; accDrop(P.acc); /* (963) her accessories (07d) */ if (P.model) scene.remove(P.model); if (P.tag) scene.remove(P.tag); for (const g of P.ghosts.values()) scene.remove(g); delete NET.peers[id]; }

// ---- SEND: her drawn pose, 15 times a second
const _nGv = { s: '' };
function netVis(g) { let v = ''; g.traverse(o => { if (!o.isLight && v.length < 160) v += o.visible ? '1' : '0'; }); return v; }
function netShown(g) { for (let o = g; o; o = o.parent) { if (!o.visible) return false; if (o === scene) return true; } return false; }
function netSendPose() { if (!model) return;
  { const bl = netBones(model); if (NET.bm !== model || bl.length !== (NET.bones || []).length) { NET.bm = model; NET.bones = bl; NET.hipI = bl.findIndex(b => /Hips$/.test(b.name)); } }
  model.updateWorldMatrix(true, true); const B = NET.bones, q = new Int16Array(B.length * 4);
  for (let i = 0; i < B.length; i++) { const b = B[i].quaternion; q[i * 4] = Math.round(b.x * 32767); q[i * 4 + 1] = Math.round(b.y * 32767); q[i * 4 + 2] = Math.round(b.z * 32767); q[i * 4 + 3] = Math.round(b.w * 32767); }
  const u8 = new Uint8Array(q.buffer); let bin = ''; for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
  model.matrixWorld.decompose(_nP, _nQ, _nS); const Pw = [r4(_nP.x), r4(_nP.y), r4(_nP.z), r4(_nQ.x), r4(_nQ.y), r4(_nQ.z), r4(_nQ.w), r4(_nS.x)];
  const hb = NET.hipI >= 0 ? B[NET.hipI].position : null;
  const inv = _nM.copy(model.matrixWorld).invert(), G = [];
  netGear().forEach((g, i) => { if (!g || !netShown(g)) return; g.updateWorldMatrix(true, false); _nM2.multiplyMatrices(inv, g.matrixWorld).decompose(_nP, _nQ, _nS);
    G.push([i, r4(_nP.x), r4(_nP.y), r4(_nP.z), r4(_nQ.x), r4(_nQ.y), r4(_nQ.z), r4(_nQ.w), r4(_nS.x), netVis(g)]); });
  const R = [];     /* her live rockets + grenades: id, kind, where, which way */
  for (const k of rockets) { if (R.length >= 12) break; if (!k.nid) k.nid = ++NET.pid || (NET.pid = 1); R.push([k.nid, k.hm ? 'h' : 'r', r4(k.m.position.x), r4(k.m.position.y), r4(k.m.position.z), r4(k.v.x), r4(k.v.y), r4(k.v.z)]); }
  for (const g of grenades) { if (R.length >= 16) break; if (!g.nid) g.nid = ++NET.pid || (NET.pid = 1); R.push([g.nid, 'g', r4(g.m.position.x), r4(g.m.position.y), r4(g.m.position.z), 0, 0, 0]); }
  const P = player, a = TPS.tgt && TPS.on ? TPS.tgt : null, cs = cosNetOut(), csSend = NET.seq % 15 === 0 || cs !== NET.csLast; NET.csLast = cs;
  netSend({ type: 'state', mo: netIsHost() ? NET.mode : undefined, nr: netIsHost() && NOROB.on ? 1 : undefined, nb: B.length, dn: NET.koHid ? 1 : 0, s: NET.seq++, c: charId || '', jt: NET.jt, cr: NET.creator, w: weapon(), f: input.firing ? 1 : 0, mf: P.mel || swinging() ? 1 : 0, j: JET.on ? 1 : 0, hp: P.hp, sp: P.spp ? 1 : undefined, cd: P.cd ? 1 : 0, rv: P.cd ? Math.round((P.rvT || 0) / NETRV.t * 100) : undefined, cs: csSend ? cs : undefined, /* (963) her cosmetics loadout (07d): every 15th state + on a change */
    a: a ? [r4(a.x), r4(a.y), r4(a.z)] : [r4(Math.sin(P.yaw)), 0, r4(Math.cos(P.yaw))], ...netShieldOut(), P: Pw, H: hb ? [r4(hb.x), r4(hb.y), r4(hb.z)] : null, B: btoa(bin), G, R, K: NET.kicks.splice(0, 16), bk: typeof BIKE !== 'undefined' && BIKE.ride && BIKE.root ? bkNetOut() : undefined, x: netxOut() }); /* (city bikes) her bike's pose while riding (05m bkPuppets) */
  NET.kicks.length = 0; }
// ---- hooks from the game: a shot (09 fireBullet), a blast going off (05 rockets / grenades), a grid kick (03b warpHit / warpBlast)
function netShot(from, dir, GN, t = null) { mapPing(from, from.distanceTo(player.pos) < 2.5 ? MAP.col.me : MAP.col.ping); if (!NET.on || NET.myId == null || NET.replay) return; let g = 'pistol'; for (const k in GUNS) if (GUNS[k] === GN) g = k;
  const ev = { a: [r4(from.x), r4(from.y), r4(from.z)], d: [r4(dir.x), r4(dir.y), r4(dir.z)], g }; if (t && t !== 'classic') ev.t = t; netEv('sh', ev); }
// (build 617) THE SLIDE TUNNEL online: the cells a slide broke (i, j, k triplets), sent as one event per frame of breaking; the others break the same cells
// (debris, the collapse of what they held up) -- no damage, no loot roll
function netTunnel(L) { if (!NET.on || NET.myId == null || NET.replay) return; netEv('tn', { c: L.slice(0, 300) }); }
function netTunnelFx(m) { const c = m.c || [], sids = new Set(); for (let q = 0; q + 2 < c.length; q += 3) { const cl = cells.get(key(c[q], c[q + 1], c[q + 2])); if (!cl) continue;
    if (Math.random() < .5) spawnDebris((c[q] + .5) * CELL, (c[q + 1] + .5) * CELL, (c[q + 2] + .5) * CELL, rand(-2, 2), rand(1.5, 4), rand(-2, 2), cl.color, CELL * rand(.25, .45), rand(1.5, 3), 10, cl.fam);
    sids.add(cl.sid); removeCell(cl); }
  if (sids.size) { collapse(sids); markHit([...sids]); cellsDirty(); } }
function netBoom(p, R, w, s) { if (!NET.on || NET.myId == null || NET.replay) return; netEv('bm', { p: [r4(p.x), r4(p.y), r4(p.z)], R, w, s }); if (NET.vs) netBlastHit(p, R); }
function netKick(k) { if (!NET.on || NET.myId == null || NET.replay || selecting) return; if (NET.kicks.length < 24) NET.kicks.push(k.map(v => typeof v === 'number' ? r4(v) : v)); }
function netKicks(K) { NET.replay = 1; try { for (const k of K) { const p = new THREE.Vector3(k[1], k[2], k[3]);
  if (k[0] === 'h') warpHit(p, new THREE.Vector3(k[4], k[5], k[6]), k[7] || null); else if (k[0] === 'b') warpBlast(p, k[4], k[5], k[6] || null, k[7] || 'boom', k[8]); } } finally { NET.replay = 0; } }

// ---- THEIR SHOTS, visual only: a tracer flies from their muzzle the same way and puffs where it lands here (no damage, no grid kick: theirs comes in the stream)
const NGB = [];
function netGhostShot(P, m) { const GN = GUNS[m.g] || GUNS.pistol, a = new THREE.Vector3(...m.a), d = new THREE.Vector3(...m.d).normalize();
  const b = new THREE.Mesh(bulGeo, netTracerMat(P.pw)); b.position.copy(a); b.lookAt(a.clone().add(d)); scene.add(b); NGB.push({ m: b, o: a.clone(), v: d.clone().multiplyScalar(GN.speed), age: 0 });
  puff(a, d.clone().multiplyScalar(2), .08, .22, .05, 0xfff0c0, 0xffa040, true); puff(a, d.clone().multiplyScalar(2.5).add(new THREE.Vector3(0, .4, 0)), .35, .05, .22, 0xd8d4cc, 0x9a958c, false, .35, 2.5);
  const dist = a.distanceTo(player.pos), v = clamp(1 - dist / 45, 0, 1); if (v > .05) { if (m.t && typeof sfxGun === 'function') sfxGun(m.t, 'fire', { d: dist }); else if (typeof gsynFire === 'function' && gsynFire(GN, v)) {} /* (build 828) SYNTH */ else if (GN === GUNS.pistol && dist < 20) sfxPistol(); else sfxSet(GN.snd, GN.vol * v, .96, 1.05); } } /* (pistol types) the shooter's type */
function netGhostTick(dt) { for (let i = NGB.length - 1; i >= 0; i--) { const U = NGB[i]; U.age += dt; const n = Math.ceil(U.v.length() * dt / .25); _nV.copy(U.v).multiplyScalar(dt / n); let hit = false;
    for (let s = 0; s < n && !hit; s++) { U.m.position.add(_nV); if (solidAt(U.m.position)) hit = true; }
    if (hit) { U.m.position.sub(_nV); NET.noWarp = 1; try { impactFx(U.m.position.clone(), _nV2.copy(U.v).normalize(), 'stone'); } finally { NET.noWarp = 0; } if (U.age < .06) streak(U.o, U.m.position); }
    if (hit || U.age > PISTOL.life) { scene.remove(U.m); NGB.splice(i, 1); } } }
// ---- THEIR BLASTS, visual only (explode's fire, smoke, flash, ground scar, shake + sound; no carving, no push, no damage)
function netBoomFx(m) { const p = new THREE.Vector3(...m.p); NET.replay = 1; NET.noHurt = 1; NET.noWarp = 1;     /* their blast, replayed for real: fire, smoke, sound, the blocks it carves -- no damage, no push, no second grid kick (theirs is in the stream) */
  try { explode(p, m.R || 2.3, m.w || 1, 1, false, m.s || 'boom'); } finally { NET.replay = 0; NET.noHurt = 0; NET.noWarp = 0; } }
// ---- DRAW: each puppet at NET.delay s ago, between the two snapshots that bracket it
/* (1086, Colin: "a bot that was INVISIBLE -- I killed it and it was still invisible") a clone of HER hero (a phone's bots, a puppet wearing her hero) is a
   skClone of her live model, and skClone copies each mesh's visible flag AS IT IS: cloned while she was KO'd (netKoBurstMe hides her skin) or on a blink's
   off-frame (12 sppTick), the copy's skin stayed hidden for good (a respawn only shows its root). cloneVis: every node of the copy takes the source's
   INTENDED visibility -- the blink's saved value, shown if the KO / death hold hid it -- and none of the source's per-frame marks (blink, body cull). */
function visIntended(s, ko) { if (s.userData.sppV !== undefined) return s.userData.sppV; if (ko.has(s) || NETDH.hid.has(s)) return true; return s.visible; }
function cloneVis(src, clone) { const S = [], C = []; src.traverse(o => S.push(o)); clone.traverse(o => C.push(o)); if (S.length !== C.length) return false; const ko = new Set(NET.koHid || []);
  for (let i = 0; i < S.length; i++) { const s = S[i], c = C[i]; c.visible = visIntended(s, ko); delete c.userData.sppV; delete c.userData.bcOut; if (c.userData.bcL !== undefined) { c.layers.mask = c.userData.bcL; delete c.userData.bcL; } } return true; }
function netPuppet(P) { const rec = RECS[P.c]; if (!rec) { const d = CHARS_ALL.find(c => c.id === P.c); if (d && !LOADP[d.id]) loadChar(d).then(r => { if (WARMUP.on) wuHero(r); }).catch(() => {}); return; } /* (860) heroes load on demand now (08 HEROMEM): it draws once loaded */
  if (WARMUP.on && P.c !== charId && !rec.playWarmDone) { wuHero(rec); if (!P.wuW) P.wuW = performance.now(); if (performance.now() - P.wuW < 1000) return; } /* (1077) ...and once WARMED for play (10 wuHero, a mesh a frame): the first bot on screen compiled its whole hero in one frame. (1086) the wait is ONE SECOND at most: then it is drawn unwarmed rather than invisible */
  P.wuW = 0;
  if (P.model) { scene.remove(P.model); P.model = null; P.gear = {}; }
  const G = netGear(), held = [];     /* her own gear is lifted off the source while it is cloned (the puppet carries THEIR gear, from the stream) */
  for (const g of G) if (g && g.parent) { let o = g.parent; while (o && o !== rec.scene) o = o.parent; if (o === rec.scene) { const par = g.parent, i = par.children.indexOf(g); par.remove(g); held.push([g, par, i]); } }
  let m; try { m = skClone(rec.scene); cloneVis(rec.scene, m); } finally { for (let k = held.length - 1; k >= 0; k--) { const [g, par, i] = held[k]; par.children.splice(Math.min(i, par.children.length), 0, g); g.parent = par; } }
  if (typeof armStrip === 'function') armStrip(m); /* (HERO ARMOR, 12b) her plates are not cloned onto it: it grows its own */
  const lights = []; m.traverse(o => { if (o.isLight) lights.push(o); if (o.isMesh) o.frustumCulled = false; }); for (const l of lights) l.removeFromParent();
  m.visible = true; m.matrixAutoUpdate = true; scene.add(m); P.model = m; P.mc = P.c; P.bones = netBones(m); P.hipI = P.bones.findIndex(b => /Hips$/.test(b.name));
  P.head = P.bones.find(b => /Head$/.test(b.name)) || null; P.spine2 = P.bones.find(b => /Spine2$/.test(b.name)) || null; P.name = P.nm || rec.def.name; P.tagDirty = 1; P.gwDirty = 1; P.shS = null; netShellStrip(m); }
function netTagDraw(P) { if (!P.tag) { const cv = document.createElement('canvas'); cv.width = 256; cv.height = 64; P.cv = cv;
    P.tag = new THREE.Sprite(new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(cv), depthTest: false, transparent: true, toneMapped: false })); P.tag.scale.set(1.2, .3, 1); P.tag.renderOrder = 70; scene.add(P.tag); }
  /* (the bots' tag look, 12 botTag): a thin HP bar over the name, a white DAMAGE CHUNK trailing it (netTagTrail), red = hostile, green = my side */
  const c = P.cv.getContext('2d'), mate = netMate(P.id) || !NET.vs; c.clearRect(0, 0, 256, 64); c.font = 'bold 26px sans-serif'; c.textAlign = 'center'; c.lineWidth = 6;
  if (NET.vs && P.hp != null) { const hp = Math.max(0, P.hp); c.fillStyle = 'rgba(0,0,0,.65)'; c.fillRect(46, 4, 164, 12); c.fillStyle = 'rgba(255,255,255,.9)'; c.fillRect(48, 6, 160 * Math.max(hp, P.hpTr ?? hp) / HP.max, 8);
    c.fillStyle = hp > HP.max * .3 ? (mate ? '#5dff9a' : '#ff5a6a') : '#ff2a3a'; c.fillRect(48, 6, 160 * hp / HP.max, 8); }
  c.strokeStyle = 'rgba(0,0,0,.75)'; c.fillStyle = netTeamCol(P.id);
  const nm = (P.name || 'PLAYER') + (P.id === netHostId() ? ' (host)' : ''); c.strokeText(nm, 128, 44); c.fillText(nm, 128, 44);
  P.tag.material.map.needsUpdate = true; P.tagDirty = 0; P.tagHost = P.id === netHostId(); }
// the damage chunk: on a drop it holds a beat (.35 s), then catches up to the bar (as the bots' tags)
function netTagTrail(P, dt) { if (P.hp == null) return; const hp = Math.max(0, P.hp); if (P.hpTr == null || hp > P.hpTr) { P.hpTr = hp; P.hpTrT = 0; return; }
  if (P.hpTr > hp) { P.hpTrT = (P.hpTrT || 0) + dt; if (P.hpTrT > .35) { P.hpTr = Math.max(hp, P.hpTr - dt * 8); P.tagDirty = 1; } } else P.hpTrT = 0; }
const NGEO = { gren: new THREE.SphereGeometry(.12, 10, 8), grenM: new THREE.MeshStandardMaterial({ color: 0x3a4a3a, roughness: .5, metalness: .4, emissive: 0x204020 }) };
function netGhostMesh(k) { if (k === 'g') return new THREE.Mesh(NGEO.gren, NGEO.grenM); const g = new THREE.Group(); g.add(new THREE.Mesh(rocketGeo, k === 'h' ? homingMat : rocketMat), new THREE.Mesh(noseGeo, noseMat)); if (k === 'h') g.scale.setScalar(.6); return g; }
/* (Santa b176) NETX -- a hook for the other lanes' features on the pose stream, with no edits here: NETX.out.KEY = () => value (JSON, small; undefined =
   not sent) rides every state message as x.KEY; on the other phones NETX.in.KEY(P, value, dt) runs every frame for each peer P with its latest value
   (null once it stops sending). E.g. lane E: the sleigh's pose (x.sl), lane F: 'in the chimney pocket' (x.ch). */
const NETX = { out: {}, in: {} };
function netxOut() { let o; for (const k in NETX.out) { let v; try { v = NETX.out[k](); } catch (e) { v = undefined; } if (v !== undefined) (o || (o = {}))[k] = v; } return o; }
function netxIn(dt) { for (const id in NET.peers) { const P = NET.peers[id], x = P.x || {}; for (const k in NETX.in) { try { NETX.in[k](P, x[k] === undefined ? null : x[k], dt); } catch (e) {} } } }
function netDraw(dt, now) { netxIn(dt); const rt = now - NET.delay * 1000;
  for (const id in NET.peers) { const P = NET.peers[id], bf = P.buf; if (now - P.lastT > 8000) { netDrop(id); continue; }
    if (P.c && P.mc !== P.c) netPuppet(P); if (!P.model) continue;
    P.model.visible = bf.length > 0 && !P.hid && !P.dn && !(now - (P.dnT || 0) < 600); if (P.tag) P.tag.visible = P.model.visible; if (!P.model.visible) { if (P.acc) accHide(P.acc); continue; } /* (963) their accessories hide with them */ if (P.gwDirty) netBotGun(P);
    let a = bf[0], b = bf[bf.length - 1], u = 1; for (let i = 0; i < bf.length - 1; i++) if (bf[i].t <= rt && bf[i + 1].t >= rt) { a = bf[i]; b = bf[i + 1]; u = (rt - a.t) / Math.max(1, b.t - a.t); break; }
    if (rt < bf[0].t) { a = b = bf[0]; u = 0; }
    const A = a.P, Bp = b.P, M = P.model; M.position.set(A[0] + (Bp[0] - A[0]) * u, A[1] + (Bp[1] - A[1]) * u, A[2] + (Bp[2] - A[2]) * u);
    _nq1.set(A[3], A[4], A[5], A[6]); _nq2.set(Bp[3], Bp[4], Bp[5], Bp[6]); M.quaternion.slerpQuaternions(_nq1, _nq2, u); M.scale.setScalar(A[7] + (Bp[7] - A[7]) * u);
    const n = Math.min(P.bones.length, a.Q.length / 4, b.Q.length / 4);
    for (let i = 0; i < n; i++) { const k = i * 4; _nq1.set(a.Q[k], a.Q[k + 1], a.Q[k + 2], a.Q[k + 3]).normalize(); _nq2.set(b.Q[k], b.Q[k + 1], b.Q[k + 2], b.Q[k + 3]).normalize(); P.bones[i].quaternion.slerpQuaternions(_nq1, _nq2, u); }
    if (P.hipI >= 0 && a.H && b.H) P.bones[P.hipI].position.set(a.H[0] + (b.H[0] - a.H[0]) * u, a.H[1] + (b.H[1] - a.H[1]) * u, a.H[2] + (b.H[2] - a.H[2]) * u);
    if (!P.bot) accPuppet(P, M, dt); /* (963) their accessories on their sockets (07d), from their loadout (P.cs) */
    // their gear, as drawn on their phone (cloned from this phone's own copy of the same object; re-cloned when its part count changes -- a gun model landing)
    const seen = {}, src = netGear();
    for (const g of a.G) { const i = g[0], h = b.G.find(x => x[0] === i) || g, s = src[i]; if (!s) continue; let C = P.gear[i];
      if (!C || C.n !== g[9].length) { if (C) M.remove(C.o); const o = s.clone(true), L = []; o.traverse(x => { if (x.isLight) L.push(x); }); for (const l of L) l.removeFromParent(); o.matrixAutoUpdate = true; M.add(o); let c = 0; o.traverse(() => c++); C = P.gear[i] = { o, n: Math.min(c, 160) }; }
      let k = 0; C.o.traverse(x => { if (k < g[9].length) x.visible = g[9][k] === '1'; k++; });
      C.o.position.set(g[1] + (h[1] - g[1]) * u, g[2] + (h[2] - g[2]) * u, g[3] + (h[3] - g[3]) * u); _nq1.set(g[4], g[5], g[6], g[7]); _nq2.set(h[4], h[5], h[6], h[7]); C.o.quaternion.slerpQuaternions(_nq1, _nq2, u); C.o.scale.setScalar(g[8]);
      seen[i] = 1; }
    for (const i in P.gear) if (!seen[i]) P.gear[i].o.visible = false;
    if (P.sh > 0 || (P.shS && P.shS.was)) { if (!P.shS) P.shS = netShellMake(M); netShellTick(P.shS, P.sh > 0, P.sh, P.shHit, M); P.shHit = null; }
    // their rockets + grenades, from the stream
    const live = new Set();
    for (const r of a.R) { const r2 = b.R.find(x => x[0] === r[0]) || r; let g = P.ghosts.get(r[0]); if (!g) { g = netGhostMesh(r[1]); scene.add(g); P.ghosts.set(r[0], g); }
      g.position.set(r[2] + (r2[2] - r[2]) * u, r[3] + (r2[3] - r[3]) * u, r[4] + (r2[4] - r[4]) * u); live.add(r[0]);
      if (r[1] !== 'g') { _nV.set(r[5], r[6], r[7]); if (_nV.lengthSq() > .01) g.lookAt(_nV.add(g.position)); if (Math.random() < .9) puff(g.position.clone(), new THREE.Vector3(rand(-.3, .3), rand(0, .4), rand(-.3, .3)), rand(.5, 1), .18, .7, 0xddd6cc, 0x8a857e, false, .55, 1.5, .6); puff(g.position.clone(), new THREE.Vector3(), .06, .22, .1, 0xfff0a0, 0xff6010, true); } }
    for (const [k, g] of P.ghosts) if (!live.has(k)) { scene.remove(g); P.ghosts.delete(k); }
    // their jetpack's flame
    if (P.j && P.spine2) { P.spine2.getWorldPosition(_nV); _nV2.set(0, 0, -1).applyQuaternion(M.quaternion); _nV.addScaledVector(_nV2, .25).y -= .25; puff(_nV.clone(), new THREE.Vector3(rand(-.4, .4), -rand(4, 7), rand(-.4, .4)), rand(.15, .3), .12, .02, 0xbff4ff, 0x3a8cff, true, 1, 2); }
    // the name tag over their head
    netTagTrail(P, dt); if (P.tagDirty || P.tagHost !== (P.id === netHostId())) netTagDraw(P);
    if (P.head) { M.updateMatrixWorld(true); P.head.getWorldPosition(P.tag.position); P.tag.position.y += .5; } else P.tag.position.copy(M.position).y += 2.1; } }

// ---- THE LOOP (10_update, after the rockets)
function netStep(dt) { try { mapStep(dt); beaconStep(); bigStep(dt); mapXPlace(); } catch (e) { MAP.err = String(e && e.message || e); } if (NET.koHid && !player.down) netKoShow(); netBotShields(dt); if (NET.urlQuick && model) { const mo = NET.urlQuick; NET.urlQuick = ''; netQuick(mo); } netQmStep(); if (!NET.on && NET.autoRoom && model) { if (NET.urlMode) netMode(NET.urlMode, false); netJoin(NET.autoRoom, 0); NET.autoRoom = ''; }
  netGhostTick(dt); const now = performance.now(); if (now - (NET.chipT || 0) > 250) { NET.chipT = now; netChip(); }
  if (!NET.on) return; if (now - NET.rxT > 1000) { NET.rx = NET.rxN; NET.rxN = 0; NET.rxT = now; }
  if (NET.myId != null && !selecting && model && now - NET.sendT >= 1000 / NET.hz) { NET.sendT = now; netSendPose(); }
  if (selecting) NET.kicks.length = 0;
  if (NET.myId != null && now - (NET.pingT || 0) > 2000) { NET.pingT = now; netEv('pg', { t: now, jt: NET.jt, cr: NET.creator }); }
  netDraw(dt, now); if (typeof netStep2 === 'function') netStep2(dt, now); }

// ---- THE PERF PANEL: ONLINE: HOST ROOM / JOIN (type a code) / the status chip (connecting / waking the server / in room, players, ping)
function netStatus() { if (NETQ.find) return netQmStatus(); if (!NET.on) return ''; const n = netHumanIds().length + 1, open = NET.ws && NET.ws.readyState === 1, el = Math.round((performance.now() - NET.t0) / 1000);
  if (!open) return el >= 4 ? 'waking the server... ' + el + ' s (a sleeping free server takes up to ~1 min)' : 'connecting to ' + NET.room + '...';
  if (NET.myId == null) return 'joining ' + NET.room + '...';
  return 'in room ' + NET.room + ' · ' + n + ' player' + (n > 1 ? 's' : '') + (n > 1 ? ' · ping ' + (NET.ping || '?') + ' ms' : ' (waiting for a friend)') + ' · ' + (netIsHost() ? (NET.coop && !NET.match ? 'HOST' : 'HOST (you run the match + enemies)') : (NET.coop && !NET.match && NETCO.zones ? 'GUEST (each of us runs the enemies round us)' : 'GUEST (the host runs the enemies)')) +
    (typeof netStatus2 === 'function' ? netStatus2() : '') + (NET.err ? ' · ERR ' + NET.err : ''); }
function netChip() { if (!NET.chip) return; const t = netStatus(); NET.chip.style.display = t ? 'block' : 'none'; if (NET.chip.textContent !== t) NET.chip.textContent = t; }
function netUi() { if (!NET.bHost) return; if (NET.bSrv) NET.bSrv.textContent = 'ONLINE SERVER: ' + (NET.srv === 'cf' ? 'CLOUDFLARE (ours, never sleeps)' : 'ROBITS (his Render relay; sleeps)') + ' (tap = switch)'; if (NETQ.btn) { NETQ.btn.textContent = NETQ.find ? 'ONLINE: QUICK MATCH -- finding... (tap = stop)' : 'ONLINE: QUICK MATCH ' + (NETMATCH[NET.mode] ? NET.mode.toUpperCase() : 'FFA4') + ' (no code: drops you in)'; NETQ.btn.style.display = NET.on && !NET.pub ? 'none' : ''; } NET.bHost.textContent = NET.on ? 'ONLINE: LEAVE ROOM ' + NET.room : 'ONLINE: HOST ROOM (makes a code)'; NET.bJoin.style.display = NET.on ? 'none' : ''; if (typeof netUi2 === 'function') netUi2(); netChip(); }

// ---------------------------------------------------------------- STAGE 2: VERSUS (his: "co-op or versus"). A room-wide switch on the perf panel. Fair + simple, as KORAJIN:
// the SHOOTER decides hits -- my bullets / blade / blasts test THEIR PUPPET as it is drawn here and send a `hit`; THEIR phone applies it through the
// normal player-hurt path (hitN / hitDmg -> hpTick: the knock-back, the shield flash, the i-frames; GOD MODE is ignored for these hits). At 0 HP: a KO
// (the knock-down), back up after NETVS.downT s at a spawn point away from the others, full health; the KO counts for whoever landed the last hit.
const NETVS = { r: .45, tall: 1.8, downT: 3, dmg: { bullet: 1, melee: 2, blast: 3 }, push: { bullet: 3, melee: 9, blast: 12 }, spawnR: 7 };
function netPupAt(p, pad = 0) { for (const id in NET.peers) { const P = NET.peers[id]; if (!P.model || !P.model.visible || P.down) continue; if (BOT.shooter ? !botHostile(BOT.shooter, netHumanRec(id)) : netMate(id)) continue; const M = P.model.position;
  if (p.y > M.y - .1 && p.y < M.y + NETVS.tall && Math.hypot(p.x - M.x, p.z - M.z) < NETVS.r + pad) return P; } return null; }
function netHit(P, kind, dmg, dir, xt) { if (P.spp) { if (P.model) rshHit(P.model.position, dir); return; } /* (RESPAWN SHIELD) a shielded player: the shell takes it */ const now = performance.now(); if (now - (P.hitOutT || 0) < 120) return; P.hitOutT = now; const l = Math.hypot(dir.x, dir.z) || 1;
  netEv('hit', { to: P.id, k: kind, dmg: Math.max(1, Math.round(dmg)), d: [r4(dir.x / l), r4(dir.z / l)], by: BOT.shooter && BOT.shooter.i != null ? netBotKey(BOT.shooter) : undefined, st: xt && xt.st || undefined, ln: xt && xt.ln ? [VSM.launch, VSM.up] : undefined }); /* (L) st = hitstun s, ln = the string's LAUNCH */ NET.hitsOut = (NET.hitsOut || 0) + 1; P.flashT = .15; onHit(P._hfxT || (P._hfxT = { type: 'puppet', ref: P }), dmg, dir, kind, null, { mine: !BOT.shooter }); /* HIT FEEDBACK (12b) */ }
function netPupShot(p, dir, dmg) { const P = netPupAt(p); if (!P) return false; netHit(P, 'bullet', Math.max(NETVS.dmg.bullet, dmg) * (typeof VSA !== 'undefined' ? VSA.dmg : 1), dir); return true; } /* (12 VSA) versus damage x */
function netPupMelee(a, b, m, push) { for (const id in NET.peers) { const P = NET.peers[id]; if (!P.model || !P.model.visible || netMate(id)) continue; const M = P.model.position;
    _nV.set(M.x, M.y + .9, M.z); if (segDist(_nV, a, b) > NETVS.r + .3) continue; const lt = m.hitT.get(P); if (lt !== undefined && m.t - lt < MEL.rehit) continue; m.hitT.set(P, m.t);
    const X = vsmBlow(P, m, P.hp); netHit(P, 'melee', X.dmg, push, X); if (X.ln) vsmBoom(_nV, push); return _nV.clone(); } return null; } /* (12 MELV) versus melee x */
function netBlastHit(p, R) { for (const id in NET.peers) { const P = NET.peers[id]; if (!P.model || !P.model.visible || netMate(id)) continue; const M = P.model.position;
  if (Math.hypot(M.x - p.x, M.y + .9 - p.y, M.z - p.z) < R + .9) netHit(P, 'blast', NETVS.dmg.blast, _nV2.set(M.x - p.x, 0, M.z - p.z)); } }
function netHurt(m) { const P = player; NET.hitsIn = (NET.hitsIn || 0) + 1; if (!NET.vs || P.down || selecting || WARMUP.hold) return; /* (1059) behind her warm-up: no hits */ if (P.spp) { rshHit(P.pos, { x: -(m.d || [0, 0])[0], z: -(m.d || [0, 0])[1] }); return; } /* (RESPAWN SHIELD) */
  const caught = P.mstunT > clock; /* (L) once caught in a string, a dodge no longer counters */
  if (m.k !== 'bullet' && !caught && typeof MELV !== 'undefined' && MELV.block && melDodgeMe()) { netEv('mpar', { to: m.by || m.id }); sfxSet('clang', .5, .6, .7); try { hiveToast('DODGED', 'COUNTER'); } catch (e) {} return; } /* (12 MELV) a dodge mid-blow: nothing lands, the attacker staggers */
  const k = m.ln ? m.ln[0] : m.st ? 2 : NETVS.push[m.k] || 4, d = m.d || [0, 0]; P.vel.x += d[0] * k; P.vel.z += d[1] * k; if (m.k !== 'bullet') { P.vel.y = Math.max(P.vel.y, m.ln ? m.ln[1] : m.st ? 2.5 : m.k === 'blast' ? 7 : 4); P.grounded = false; P.blastT = .3; }
  if (m.st) { P.mstunT = clock + m.st; P.melLockT = Math.max(P.melLockT || 0, clock + m.st * .6); }
  if (m.ln) { if (!P.kd) P.kd = { ph: 'fly', t: 0, back: true }; P.mstunT = 0; shk('hurt', .5); haptic(60); } /* (L) LAUNCHED: flies on her back */
  P.hitT = .55; P.hitN = (P.hitN || 0) + 1; P.hitDmg = Math.max(P.hitDmg || 0, m.dmg || 1); P.netHit = 1; P.hitKind = m.k; NET.lastBy = m.by || m.id; NET.lastByT = performance.now();
  { const S = NET.peers[String(m.by || m.id)] || NET.peers[String(m.id)]; if (S && S.model) { P.hitFrom = (P.hitFrom || new THREE.Vector3()).copy(S.model.position); P.hitFrom.y += 1.1; P.hitFromT = performance.now(); } } /* (12b 454) the damage arc points at the real shooter: their puppet (or the host bot's) */ }
// (04 hpTick) her HP hit 0: online versus = a KO for whoever hit her last, down NETVS.downT s, then up at the spawn point furthest from the others
function netKO() { if (!NET.on || !NET.vs) return; const P = player; P.down = NETVS.downT; netKoBurstMe(); /* her body bursts apart here; the others see the same from their copy (the 'ko' event) */ NET.deaths++;
  let by = NET.lastBy != null && performance.now() - NET.lastByT < 6000 ? String(NET.lastBy) : null; if (BOT.lastBy && BOT.list.includes(BOT.lastBy) && performance.now() - BOT.lastByT < 6000 && BOT.lastByT > (NET.lastByT || 0)) by = netBotKey(BOT.lastBy); netEv('ko', { by }); if (NET.match && netIsHost()) netMatchKO(String(NET.myId), by); NET.lastBy = null; P.safe = netSpawnPick(); }
function netSpawnPick() { if (typeof spnHerSpot === 'function' && !(NET.match && NET.match.teams)) { const sp = spnHerSpot(); if (sp) return sp; } /* SPAWN POINTS (12): the farthest from her foes, out of sight (team matches keep their own side) */ const S = SLICE.spawn, t = netTeam(NET.myId), teams = NET.match && NET.match.teams; let best = null, bd = -1;
  for (let i = 0; i < 8; i++) { const a = teams && t >= 0 ? (t ? Math.PI / 2 : -Math.PI / 2) + (Math.random() - .5) * 1.2 : i / 8 * Math.PI * 2 + Math.random() * .5, R = teams ? NETVS.spawnR * 1.6 : NETVS.spawnR;
    const x = S[0] + Math.sin(a) * R, z = S[2] + Math.cos(a) * R; let d = 1e9;
    for (const id in NET.peers) { const Q = NET.peers[id]; if (Q.model && !netMate(id)) d = Math.min(d, Math.hypot(Q.model.position.x - x, Q.model.position.z - z)); }
    if (d > bd) { bd = d; best = [x, z]; } }
  const y = Math.max(S[1], groundUnder(best[0], best[1], S[1] + 6)); return new THREE.Vector3(best[0], y + .05, best[1]); }
// THE ROOM'S MODE (perf panel, room-wide; the host's word wins -- it rides in the host's packets): CO-OP (the host runs the enemies, below), VERSUS, FREE (each phone its own world)
const NETMODES = ['coop', 'ffa4', '1v1', '2v2', '3v3', 'vs', 'free'], NETMODE_NAME = { coop: 'CO-OP (host runs the enemies)', ffa4: 'MATCH: 4-PLAYER FREE-FOR-ALL', '1v1': 'MATCH: 1v1', '2v2': 'MATCH: 2v2', '3v3': 'MATCH: 3v3', vs: 'VERSUS (casual, no rounds)', free: 'FREE (each our own world)' };
function netMode(mo, tell) { if (!NETMODES.includes(mo)) return; NET.mode = mo; NET.match = NETMATCH[mo] || null; if (!NET.match) NET.ms = null; NET.vs = mo === 'vs' || NET.match ? 1 : 0; NET.coop = mo !== 'free' ? 1 : 0; /* (his first phone + desktop match: the phone saw the desktop player batted about by enemies it could not see -- in a MATCH each phone ran its own) ONE world in every online mode but FREE: the host runs the enemies, hives and crates, the guests draw its copies (stage 3) */ for (const id in NET.peers) NET.peers[id].tagDirty = 1;
  try { localStorage.setItem('santa.netmode', mo); } catch (e) {} if (tell) netEv('mode', { mo }); netUi(); }
function netEvent2(P, m) {
  if (m.e === 'hit') { if (String(m.to) !== String(NET.myId)) { netBotHit(m); return; } netHurt(m); return; }
  if (m.e === 'ko') { { const V = NET.peers[String(m.id)]; if (V && V.model && V.model.visible) { V.dnT = performance.now(); netLater(() => { netBodyBurst(V.model, false); netDeathGun(V.w, V.model.position, null); }); } } /* (N) their gun drops as a pickup */ if (m.by != null && String(m.by) === String(NET.myId)) { NET.kills++; try { const V2 = NET.peers[String(m.id)]; kfKill(V2 && V2.name, String(m.id)); } catch (e) {} /* KILL CALLOUT (12b) */ sfxSet('clang', .8, .6, .7); haptic(40); hitKill(); /* the kill marker (12b) */ } if (NET.match && netIsHost()) netMatchKO(String(m.id), m.by != null ? String(m.by) : null); return; }
  if (m.e === 'mt') { if (String(m.id) === netHostId()) netMatchIn(m.ms); return; }
  if (m.e === 'wu') { if (m.on) WARMUP.peers.set(String(m.id), performance.now()); else WARMUP.peers.delete(String(m.id)); return; } /* (1059) a phone warming up / done (10 WARMUP) */
  if (m.e === 'mode') { if (netIsHost() || String(m.id) === netHostId()) netMode(m.mo, false); return; }
  if (typeof netEvent3 === 'function') netEvent3(P, m); }
function netStatus2() { if (NET.match) return netMatchStatus(); return ' · ' + (NET.vs ? 'VERSUS  KOs ' + NET.kills + ' : ' + NET.deaths + ' downs' : NET.coop ? 'CO-OP' + (NET.freeze ? '  WAITING FOR HOST...' : NET.mir.size ? '  ' + NET.mir.size + ' enemies mirrored' : '') : 'FREE'); }
function netUi2() { if (!NET.bVs) { const row = document.querySelector('#perf .prow'); if (!row) return; const b = NET.bVs = document.createElement('button'); row.insertBefore(b, NET.chip);
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); netMode(NETMODES[(NETMODES.indexOf(NET.mode) + 1) % NETMODES.length], true); }); }
  NET.bVs.style.display = ''; NET.bVs.textContent = 'ONLINE MODE: ' + NETMODE_NAME[NET.mode] + ' (tap = next)'; }

// ---------------------------------------------------------------- STAGE 3: CO-OP, host-authoritative (COOP.md). The HOST (the room's creator) simulates every enemy body --
// mechs, robots, kasas, wasps, flyers -- the hives, the crates. It streams ENEMY SNAPSHOTS at NETCO.hz (net id, kind, position, facing, hp) and EVENTS (a death, a hive
// hub destroyed, a crate smashed); a joiner gets a SYNC (what is already smashed / dead). The GUEST keeps none of its own: every body it spawned is culled, and for each of
// the host's it spawns one of the same kind (its own model, its own animation) and puts it exactly where the host's is, NETCO.delay s behind, after its own enemy step.
// The guest's hits on them -- bullets, blade, blasts, on enemies, hubs or crates -- go to the host as INTENTS (net id, damage, push), which the host applies through the
// normal damage path (hurtGolem / hiveHurt / hurtProp); deaths come back as events and play the same death on the guest (its die path: deathFx, power, loot of its own).
// Enemy attacks on the guest are judged on the guest's phone (it owns its body): the guest's copies swing / shoot at it from where the host's bodies are.
// Blasts carve the blocks on both phones (each blast is replayed for real, hurting nothing twice). If the host drops: everything freezes, the chip says WAITING FOR HOST.
// Not yet mirrored: the centipede (host-only for now; the guest's is switched off while it is a guest), and the guest's loot is its own roll.
// (CO-OP step 3, docs/COOP.md 1.2: "enemies around EVERY player") ZONES. The host only has the chunks round ITSELF loaded, so a guest who walked off saw an
// empty city. Now every enemy has an OWNER: the player who comes first in the host order (netRank: the creator, then the earliest join) among the players
// within NETCO.ownR m of it -- the host whenever it is near, else whoever is (and the phone that has it, when nobody is). Each phone RUNS the bodies it owns
// (its own chunks, its own hives spawn them) and streams them (`sn`, its own net ids); every other phone MIRRORS them (key `owner|n`). A hit on a mirror goes
// to its owner as an intent; deaths come back from the owner. HANDOVER: when the owner walks off and the zone is mine, its mirror (no longer in its stream)
// becomes MY body where it stands -- no pop. Hives: the zone's owner spawns, takes the hits and tells the room when a hub dies. Crates stay the host's.
// Perf ONLINE: CO-OP ZONES: SHARED (each player runs the enemies round them) / HOST ONLY (the old way: only the host runs them; then the LEASH holds the
// guests within NETCO.leash m of the host, with a REGROUP pill), CO-OP ZONE RADIUS m, CO-OP LEASH m.
const NETCO = { hz: 10, delay: .13, keep: 6, lostT: 2500, zones: true, ownR: 60, leash: 80 };
try { const o = JSON.parse(localStorage.getItem('santa.netco') || 'null'); if (o) { if (o.zones != null) NETCO.zones = !!o.zones; if (o.ownR >= 20 && o.ownR <= 150) NETCO.ownR = +o.ownR; if (o.leash >= 30 && o.leash <= 200) NETCO.leash = +o.leash; } } catch (e) {}
NET.mir = new Map(); NET.hostLive = new Map(); NET.snapsBy = new Map(); NET.nid = 0;
function netGuest() { return !!NET.guest; }
const netKindOf = G => G.piece ? 'p:' + G.piece /* 12p */ : G.robot ? 'r' : G.kasa ? 'k' : G.wasp ? 'w' : G.flyer ? 'f' : G.centi ? '' : G.spider ? 's' : 'm';
const netBody = G => G.robot ? G.robot.root : G.kasa ? G.kasa.root : G.wasp ? G.wasp.root : G.flyer ? G.flyer.root : G.m;
const r3 = v => Math.round(v * 1e3) / 1e3;
// the host order (as netHostId): -1 = a before b
function netRankCmp(a, b) { if (a.cr !== b.cr) return a.cr > b.cr ? -1 : 1; if (a.jt !== b.jt) return a.jt < b.jt ? -1 : 1; return a.id < b.id ? -1 : a.id > b.id ? 1 : 0; }
// who is where (refreshed once a frame): me + every human peer with a known join time and a pose
function netWho() { const now = performance.now(); if (NET.whoT === now && NET.who) return NET.who; NET.whoT = now; const L = [{ id: String(NET.myId), cr: NET.creator, jt: NET.jt, x: player.pos.x, z: player.pos.z }];
  for (const id of netHumanIds()) { const P = NET.peers[id], b = P.buf[P.buf.length - 1]; if (P.jt == null || !b) continue; L.push({ id, cr: P.cr || 0, jt: P.jt, x: b.P[0], z: b.P[2] }); }
  L.sort(netRankCmp); return NET.who = L; }
// the OWNER of a spot: the first in the host order within NETCO.ownR m (HOST ONLY: always the host); nobody near = me (it is in my chunks)
function netOwner(x, z) { if (!NET.on || !NET.coop || NET.myId == null) return String(NET.myId); if (!NETCO.zones || (typeof rbgZone === 'function' && rbgZone(x, z))) return netHostId(); /* ROBUGS: the run's sector is the host's (05p) */
  for (const R of [NETCO.ownR, NETCO.ownR + 40]) { const R2 = R * R; for (const w of netWho()) { const dx = w.x - x, dz = w.z - z; if (dx * dx + dz * dz < R2) return w.id; } } return String(NET.myId); } /* the ownR ring first, then the mirror ring (so the band both phones draw has ONE owner) */
function netMineAt(x, z) { return netOwner(x, z) === String(NET.myId); }
// near enough to matter here: a mirror is only drawn within NETCO.ownR + 40 m of me (my own chunks' reach); a body is only streamed if a peer is that near
function netNearMe(x, z) { const R = NETCO.ownR + 40, dx = player.pos.x - x, dz = player.pos.z - z; return dx * dx + dz * dz < R * R; }
function netNearPeer(x, z) { const R = NETCO.ownR + 40, R2 = R * R, me = String(NET.myId); for (const w of netWho()) { if (w.id === me) continue; const dx = w.x - x, dz = w.z - z; if (dx * dx + dz * dz < R2) return true; } return false; }
// a hive / hub / thruster runs here (spawns, takes hits) only when its zone is mine -- what the hive code asks instead of "am I a guest" (05d)
function netZoneGuest(p) { if (!NET.on || !NET.coop || NET.myId == null) return false; if (!p) return !!NET.guest; return !netMineAt(p.x, p.z); }
function netHubAt(H) { return H.c || H.b0 || (H.S && H.S.c) || null; }
// a body that is somebody else's copy (its owner runs it): no strays, no shots of its own
function netMirrored(G) { return !!(G && G.nsrc != null); }
// a hit on a body (04 hurtGolem): mine = applied here; a mirror = an intent to its owner (nothing applied here unless it is the owner's word coming back, NET.authOK)
function netCoopHurt(G, dmg, push, at) { if (!NET.on) return false; if (G.nsrc == null) { if (push) G.lastPush = push.clone(); return false; }
  if (NET.authOK) return false; if (!NET.replay && G.nnid != null) { NET.huOut = (NET.huOut || 0) + 1; netEv('hu', { to: G.nsrc, n: G.nnid, d: dmg, p: push ? [r3(push.x), r3(push.y), r3(push.z)] : null, a: at ? [r3(at.x), r3(at.y), r3(at.z)] : null }); }
  G.flash = .15; return true; }
function netCoopProp(R, how, dmg, push) { if (!NET.on) return false; if (!NET.guest) { if (how === 's') netPropTold(R); return false; } if (NET.authOK) return false; const i = R.nsid; if (i == null) return false; /* (CO-OP step 2) its stable id; a local-only crate (no id) breaks here */
  if (!NET.replay) netEv('pr', { to: netHostId(), i, h: how, d: dmg, p: push ? [r3(push.x), 0, r3(push.z)] : null }); return true; }
// a hit on a hive part: its zone's owner applies it (here, or as an intent sent to them)
function netCoopHive(H, dmg, p) { if (!NET.on || NET.authOK || NET.myId == null) return false; const at = netHubAt(H), own = at ? netOwner(at.x, at.z) : netHostId(); if (own === String(NET.myId)) return false;
  if (!NET.replay) netEv('hh', { to: own, s: H.S.D.id, i: H.i, d: dmg, a: [r3(p.x), r3(p.y), r3(p.z)] }); return true; }
function netCoopHubDie(H) { if (NET.on && NET.coop && NET.myId != null && !NET.replay) netEv('hd', { s: H.S.D.id, i: H.i }); }
function netHub(sid, i) { for (const S of HIVE.live) if (S.D.id === sid) return (i === -1 ? S.B : i < -1 ? S.thr && S.thr[-2 - i] : S.hubs[i]) || null; return null; } /* (build 557) i = -1: the beacon's core (05d) */
function netAuth(f) { NET.authOK = 1; NET.replay = 1; try { f(); } finally { NET.authOK = 0; NET.replay = 0; } }
function netCoopSync(to) { if (!NET.coop || NET.myId == null || !NET.on) return; const pr = [], hd = [];
  for (const R of PROPS) if (!R.alive && R.nsid != null) pr.push(R.nsid); for (const S of HIVE.live) { for (const H of S.hubs) if (!H.alive && H.i != null) hd.push([S.D.id, H.i]); if (S.B && !S.B.alive) hd.push([S.D.id, -1]); for (const T of S.thr || []) if (!T.alive) hd.push([S.D.id, T.i]); } /* (build 562) + the beacon's core (05d) */
  const mem = {}; for (const id in HIVE.mem) { const M = HIVE.mem[id]; if (M.dead.length || M.open || M.taken || M.armed) mem[id] = { d: M.dead.slice(), o: M.open ? 1 : 0, t: M.taken ? 1 : 0, a: M.armed ? 1 : 0 }; }
  netEv('sy', { to, pr, hd, mem, mo: NET.mode }); }
// (CO-OP step 4, docs/COOP.md 1.3) SHARED SECTOR PROGRESS. HIVE.mem (dead hubs, an opened core, a taken crystal, an armed beacon) is the ROOM's: every change
// is told to everyone (`hd` a hub / core, `ct` the crystal, `sa` the beacon armed) and lands the same way here -- through the real code under netAuth when
// the sector is loaded (the hub shatters, the core blows, the beacon's pulse + beam + dome + radio play), or into HIVE.mem when it is not (it comes back that
// way when its chunk loads: 05d hiveBuild / 05o secHost read the memory). A newcomer gets everyone's memory in the SYNC (`sy.mem`), merged (a union).
function netSecLive(id) { for (const S of HIVE.live) if (S.D.id === id) return S; return null; }
function netHdIn(sid, i) { const H = netHub(sid, i); if (H) { if (H.alive) netAuth(() => hubDie(H)); return; } if (netSecLive(sid)) return; const M = hiveMem(sid); if (i === -1) M.open = true; else if (i >= 0 && !M.dead.includes(i)) M.dead.push(i); }
// the crystal, taken on another phone: here it just goes (no hold-up beat, no power -- that was theirs), the sector is CLEARED, a toast says who
function netCrystalIn(sid, who) { const S = netSecLive(sid), M = hiveMem(sid); if (M.taken) return; M.taken = true; if (!S) return;
  if (S.gem) S.gem.visible = false; if (S.bst === 'open') S.bst = 'clear'; if (typeof hiveSegs === 'function' && S.segs) try { hiveSegs(S); } catch (e) {} hiveToast('POWER CRYSTAL', (who || 'A TEAMMATE') + ' TOOK IT'); }
function netCrystalOut(S) { if (NET.on && NET.coop && NET.myId != null && !NET.replay) netEv('ct', { s: S.D.id, w: netName() }); }
// the beacon, armed on another phone: every segment lit, then the real ARMED (the pulse, the beam, the dome, the radio) here too
function netArmIn(sid) { const S = netSecLive(sid), M = hiveMem(sid); if (M.armed) return; const B = S && S.secB; if (!B) { M.armed = true; return; } if (B.armed) return;
  netAuth(() => { B.bases.forEach((b, i) => secLightQuiet(B, i)); B.ready = true; B.rim.visible = true; secArmed(B); }); M.armed = true; }
function netArmOut(B) { if (NET.on && NET.coop && NET.myId != null && !NET.replay && B.S) netEv('sa', { s: B.S.D.id }); }
// (CO-OP step 5, docs/COOP.md 1.4) LOOT: PER PLAYER (Colin). Every crate, barrel, hub and supply drop already rolls on each phone through its own code, so
// nobody takes a friend's ammo. GUN BEACONS are world objects: first touch wins -- the taker's phone tells the room (`gt`, the beacon's stable id) and
// the gun leaves every other pedestal at once; each phone's respawn timer starts then (its re-roll is its own).
function netGbTaken(B) { if (NET.on && NET.coop && NET.myId != null && B.sid) netEv('gt', { g: B.sid }); }
function netGbIn(sid) { for (const B of GB.list) if (B.sid === sid) { if (B.D) { const d = drops.indexOf(B.D); if (d >= 0) drops.splice(d, 1); scene.remove(B.D.m); B.D = null; B.t = GB.respawn; } return; } }     /* (no shatter here: that flies into the taker) */
function netMemIn(mem) { for (const id in mem || {}) { const o = mem[id]; for (const i of o.d || []) netHdIn(id, i); if (o.o) netHdIn(id, -1); if (o.t) netCrystalIn(id, null); if (o.a) netArmIn(id); } }
function netEvent3(P, m) { const e = m.e, src = String(m.id);
  if (e === 'sn') { let S = NET.snapsBy.get(src); if (!S) NET.snapsBy.set(src, S = []); S.push({ t: performance.now(), L: m.L }); if (S.length > NETCO.keep) S.shift(); if (src === netHostId()) NET.hostT = performance.now(); return; }
  if (e === 'hu') { NET.huIn = (NET.huIn || 0) + 1; const G = NET.hostLive.get(m.n); if (G && G.alive && G.nsrc == null) hurtGolem(G, m.d, m.p ? new THREE.Vector3(...m.p) : new THREE.Vector3(), m.a ? new THREE.Vector3(...m.a) : G.pos.clone()); return; }
  if (e === 'pr' && !NET.guest) { const R = netPropBy(m.i); if (R && R.alive) { const pv = m.p ? new THREE.Vector3(...m.p) : new THREE.Vector3(); if (m.h === 's') smashProp(R, pv); else hurtProp(R, m.d, pv); } return; }
  if (e === 'hh') { const H = netHub(m.s, m.i); if (H && H.alive) hiveHurt(H, m.d, new THREE.Vector3(...m.a)); return; }
  if (e === 'die') { const k = src + '|' + m.n, G = NET.mir.get(k); if (G) { netMirKill(G, m.p ? new THREE.Vector3(...m.p) : new THREE.Vector3(rand(-1, 1), 0, rand(-1, 1))); NET.mir.delete(k); } return; }
  if (e === 'pk' && NET.guest) { const R = netPropBy(m.i); if (R && R.alive) netAuth(() => smashProp(R, m.p ? new THREE.Vector3(...m.p) : null)); return; }
  if (e === 'hd') { netHdIn(m.s, m.i); return; }
  if (e === 'ct') { netCrystalIn(m.s, m.w); return; }
  if (e === 'sa') { netArmIn(m.s); return; }
  if (e === 'gt') { netGbIn(m.g); return; }
  if (e === 'mpar') { if (String(m.to) === String(NET.myId) && typeof melStagger === 'function') { const Q = NET.peers[src]; melStagger(Q && Q.model ? Q.model.position : null); } return; }     /* my blow was countered on their phone (12 MELV) */
  if (e === 'rb') { if (typeof rbgNetIn === 'function') rbgNetIn(src, m); return; }
  if (e === 'rbc') { if (typeof rbgTeam === 'function' && typeof RBG !== 'undefined' && RBG.on && !RBG.guest && (m.c === 'repair' || m.c === 'pulse')) rbgTeam(m.c); return; }     /* ROBUGS: a guest's TEAM card (05p) */     /* ROBUGS: the host's run state (05p) */
  if (e === 'sy') { for (const i of m.pr || []) {     /* (step 8) a smashed crate is smashed for good: anyone's word, so a host coming back after a migration catches up */ const R = netPropBy(i); if (R && R.alive) netAuth(() => smashProp(R, null)); } for (const [sid, i] of m.hd || []) netHdIn(sid, i); netMemIn(m.mem); return; } }
// a host smash of a crate (host-side, its own or a guest's intent) tells the guests
function netPropTold(R) { if (!NET.on || !NET.coop || NET.guest || NET.myId == null || NET.replay) return; if (R.nsid != null) netEv('pk', { i: R.nsid }); }
// (CO-OP step 2) a prop by its stable net id ('p<n>', fixed at boot in 01): never a PROPS index, which differs between phones once one has spliced it
function netPropBy(id) { if (typeof id !== 'string') return null; for (const R of PROPS) if (R.nsid === id) return R; return null; }
// a mirror plays its owner's death (its own die path: the burst, the bits, the power)
function netMirKill(G, push) { netAuth(() => { const X = G.robot || G.kasa || G.wasp || G.flyer;
  if (G.robot) robotDie(G.robot, push); else if (G.kasa) kasaDie(G.kasa, push); else if (G.wasp) waspDie(G.wasp, push); else if (G.flyer) flyerDie(G.flyer, push); else hurtGolem(G, 999, push, G.pos.clone()); if (X) X.alive = false; }); }
// a body gone, quietly (somebody else runs this zone)
function netCull(G) { G.alive = false; const i = golems.indexOf(G); if (i >= 0) golems.splice(i, 1);
  const X = G.robot || G.kasa || G.wasp || G.flyer; if (X) { X.alive = false; X.deadT = 0; if (X.root) X.root.visible = false; } else if (G.m) scene.remove(G.m); }
function netMirSpawn(src, e) { const [n, k, x, y, z] = e; let G = null;
  if (k === 'r') { const R = spawnRobot(x, z); G = R && R.G; } else if (k === 'k') { const K = spawnKasa(x, z); G = K && K.G; } else if (k === 'w') { const W = spawnWasp(x, z, [x, z]); G = W && W.G; }
  else if (k === 'f') { const F = spawnFlyer(x, z, [x, z]); G = F && F.G; } else if (k === 'm' || k === 's') { G = addGolem(x, z, 0); if (G && k === 's' && typeof spiderSkin === 'function') spiderSkin(G); }
  if (G) { G.nnid = n; G.nsrc = src; NET.mir.set(src + '|' + n, G); } return G; }
// MINE: the snapshot of the bodies I own (10 Hz) + the deaths since the last one. A body whose zone is somebody else's is culled quietly (no death:
// they adopt their copy of it)
function netCoopHost(now) { if (now - (NET.snapT || 0) < 1000 / NETCO.hz) return; NET.snapT = now; const L = [], me = String(NET.myId);
  for (const G of golems.slice()) { const k = netKindOf(G); if (!k || !G.alive || G.nsrc != null) continue; const o = netBody(G); if (!o) continue;
    if (!NET.freeze && !G.roam /* 12pg: a flyer that crosses zones stays with the phone that started it */ && netOwner(o.position.x, o.position.z) !== me) { if (G.nid != null) NET.hostLive.delete(G.nid); netCull(G); continue; }
    if (G.nid == null) G.nid = ++NET.nid; NET.hostLive.set(G.nid, G); if (!netNearPeer(o.position.x, o.position.z)) continue;
    L.push([G.nid, k, r3(o.position.x), r3(o.position.y), r3(o.position.z), r3(o.quaternion.x), r3(o.quaternion.y), r3(o.quaternion.z), r3(o.quaternion.w), Math.round((G.robot ? 1 : G.hp || 0) * 10) / 10, ...(G.piece ? [pcNetOut(G)] : [])]); }
  for (const [n, G] of NET.hostLive) if (!G.alive || !golems.includes(G)) { NET.hostLive.delete(n); const p = G.lastPush; netEv('die', { n, p: p ? [r3(p.x), r3(p.y), r3(p.z)] : null }); }
  if (Object.keys(NET.peers).length && (L.length || NET.snapN)) netEv('sn', { L }); NET.snapN = L.length; }
let _netCenSaved = null;
function netStep2(dt, now) { const me = String(NET.myId), hid = netHostId(), coop = NET.on && NET.coop && NET.myId != null;
  /* (CO-OP step 8, docs/COOP.md 5.2) HOST MIGRATION: no latch any more -- the host is always netHostId(), so when it leaves (player_left, or 8 s silent and dropped)
     the next in the host order simply IS the host. Nothing needs handing over: every phone already runs its own zone's enemies (step 3), every phone holds the
     room's sector memory (step 4), and the old host's bodies are adopted where they stand by whoever's zone they are in (netCoopAfter). A toast says who. */
  const guest = coop && hid !== me;
  if (coop && NET.lastHid && NET.lastHid !== hid && NET.peers[NET.lastHid] == null) hiveToast(hid === me ? 'YOU ARE THE HOST' : 'NEW HOST', hid === me ? 'THE HOST LEFT' : ((NET.peers[hid] && NET.peers[hid].name) || '').toUpperCase());
  NET.lastHid = coop ? hid : null;
  { const H = NET.peers[hid], bf = H && H.buf; const ht = H ? Math.max(H.lastT || 0, bf && bf.length ? bf[bf.length - 1].t : 0, NET.hostT || 0) : NET.hostT || now;     /* (step 3) ANY word from the host counts (a far host streams no enemies) */
    NET.freeze = guest && !NETCO.zones && now - ht > NETCO.lostT ? 1 : 0; }     /* HOST ONLY zones: hold everything while the host is silent; SHARED zones: my own zone runs on, its mirrors just hold */     /* the host is gone (or silent): hold everything, wait */
  if (guest !== !!NET.guest) netGuestSet(guest);
  if (coop && !NET.freeze) netCoopHost(now);
  if (coop) netReviveStep(dt); else if (NETRV.el) netRvPill('');
  if (coop && guest && !NETCO.zones) netLeash();
  else netLeashPill(false);
  if (NET.match && NET.on && NET.myId != null && netIsHost()) { netMatchHost(now); netSendBots(now); } else netMatchBotsOff(); }
function netGuestSet(on) { NET.guest = on ? 1 : 0; NET.snapsBy.clear(); NET.hostT = performance.now();
  if (on) { try { _netCenSaved = CEN.on; const sv = localStorage.getItem('santa.centi'); cenSetOn(false); if (sv != null) localStorage.setItem('santa.centi', sv); } catch (e) {} }
  else { NET.freeze = 0; try { if (_netCenSaved != null) { const sv = localStorage.getItem('santa.centi'); cenSetOn(_netCenSaved); if (sv != null) localStorage.setItem('santa.centi', sv); } } catch (e) {} _netCenSaved = null; } }
// EVERY PHONE, every frame after its own enemy step (10_update): cull its own bodies in zones it does not own, mirror every owner's stream (each body put
// where its owner had it NETCO.delay s ago), and adopt a mirror whose owner stopped sending it while its zone is now mine
function netCoopAfter(dt) { if (!NET.on || !NET.coop || NET.myId == null) { if (NET.mir.size) { for (const G of NET.mir.values()) { G.nnid = undefined; G.nsrc = undefined; } NET.mir.clear(); } return; }
  const me = String(NET.myId), now = performance.now(), rt = now - NETCO.delay * 1000;
  if (!NET.freeze) for (let i = golems.length - 1; i >= 0; i--) { const G = golems[i]; if (G.nsrc != null || G.centi || G.roam) continue; const o = netBody(G); if (o && !netMineAt(o.position.x, o.position.z)) { if (G.nid != null) NET.hostLive.delete(G.nid); netCull(G); } }
  const seen = new Set();
  for (const [src, S] of NET.snapsBy) { if (!NET.peers[src]) { NET.snapsBy.delete(src); continue; } if (!S.length) continue; const last = S[S.length - 1];
    let a = S[0], b = last, u = 1; for (let i = 0; i < S.length - 1; i++) if (S[i].t <= rt && S[i + 1].t >= rt) { a = S[i]; b = S[i + 1]; u = (rt - a.t) / Math.max(1, b.t - a.t); break; } if (rt < S[0].t) { a = b = S[0]; u = 0; }
    const B = new Map(); for (const e of b.L) B.set(e[0], e);
    for (const e of last.L) { const k = src + '|' + e[0]; seen.add(k); if (!NET.freeze && !NET.mir.has(k) && netNearMe(e[2], e[4]) && (e[1] === 'p:cutter' || !netMineAt(e[2], e[4]))) { const T = NET.spawnT || (NET.spawnT = {}); if (now - (T[k] || 0) > 1000) { T[k] = now; netMirSpawn(src, e); } } }
    for (const e of a.L) { const G = NET.mir.get(src + '|' + e[0]); if (!G || !G.alive) continue; const f = B.get(e[0]) || e, o = netBody(G); if (!o) continue;
      o.position.set(e[2] + (f[2] - e[2]) * u, e[3] + (f[3] - e[3]) * u, e[4] + (f[4] - e[4]) * u); _nq1.set(e[5], e[6], e[7], e[8]); _nq2.set(f[5], f[6], f[7], f[8]); o.quaternion.slerpQuaternions(_nq1, _nq2, u);
      if (G.pos !== o.position) G.pos.copy(o.position); if (G.vel) G.vel.set(0, 0, 0); if (G.piece) pcNetIn(G, e[9], e[10]); else if (!G.robot) G.hp = Math.max(.1, e[9]); } }
  for (const [k, G] of NET.mir) { if (seen.has(k) || !G.alive) { if (!G.alive) NET.mir.delete(k); continue; } const src = k.split('|')[0], S = NET.snapsBy.get(src), last = S && S[S.length - 1];
    if (last && now - last.t > 1000) continue;     /* its owner is quiet: hold it (the freeze / a hiccup), decide when it speaks again */
    NET.mir.delete(k); const o = netBody(G);
    if (o && !NET.freeze && (G.roam ? !NET.peers[src] && netIsHost() : netMineAt(o.position.x, o.position.z))) { G.nnid = undefined; G.nsrc = undefined; if (G.vel) G.vel.set(0, 0, 0); }     /* HANDOVER: the zone is mine now -- it is my body, where it stands */
    else if (G.alive) netCull(G); } }
// (CO-OP step 7, docs/COOP.md 1.5) DOWNED + REVIVE. In co-op with a teammate in the room, 0 HP = DOWNED, not out: she lies where she fell (the knock-down's
// landing, held) for NETRV.bleed s. A teammate standing within NETRV.r m of her for NETRV.t s (in total -- stepping off pauses it, it does not reset) gets
// her up with NETRV.hp of her health, where she lies. Bled out = she comes back at the team's NEAREST ARMED BEACON, else beside the nearest teammate, else
// her own safe spot. Her phone does the counting (the teammates' positions are in their pose stream); the pose carries `cd` (downed) + `rv` (the revive %),
// which draw the red arrow / dot (11b, step 6) and the reviver's pill. Solo, versus or switched off: the story's KO, as before.
// Perf ONLINE: CO-OP REVIVE ON / OFF, BLEED-OUT s, REVIVE s.
const NETRV = { on: true, bleed: 20, t: 2.5, r: 2.4, hp: .4 };
try { const o = JSON.parse(localStorage.getItem('santa.netrv') || 'null'); if (o) { if (o.on != null) NETRV.on = !!o.on; if (o.bleed >= 5 && o.bleed <= 60) NETRV.bleed = +o.bleed; if (o.t >= 1 && o.t <= 8) NETRV.t = +o.t; } } catch (e) {}
function netDownT() { if (!NET.on || !NET.coop || NET.vs || !NETRV.on || NET.myId == null || !netHumanIds().length) return 0; const P = player; P.cd = 1; P.rvT = 0; return NETRV.bleed; }
function netRespawnAt() { if (!player.cd || !NET.on) return null; const P = player; let best = null, bd = 1e9;
  if (typeof SEC !== 'undefined') for (const B of SEC.list) if (B.armed) { const d = Math.hypot(B.c.x - P.pos.x, B.c.z - P.pos.z); if (d < bd) { bd = d; best = B.c.clone().add(new THREE.Vector3(2.5, .2, 2.5)); } }
  if (!best) for (const id of netHumanIds()) { const Q = NET.peers[id], b = Q.buf[Q.buf.length - 1]; if (!b || Q.cd) continue; const d = Math.hypot(b.P[0] - P.pos.x, b.P[2] - P.pos.z); if (d < bd) { bd = d; best = new THREE.Vector3(b.P[0] + 1.5, b.P[1] + .2, b.P[2] + 1.5); } }
  return best; }
function netReviveStep(dt) { const P = player;
  if (P.cd && P.down > 0) { if (P.kd) { if (P.kd.ph === 'up') P.kd.t = 0; } else P.kd = { ph: 'up', t: 0, back: true };     /* held on the ground */
    let near = null; for (const id of netHumanIds()) { const Q = NET.peers[id], b = Q.buf[Q.buf.length - 1]; if (!b || Q.cd || !Q.model) continue; if (Math.hypot(b.P[0] - P.pos.x, b.P[2] - P.pos.z) < NETRV.r && Math.abs(b.P[1] - P.pos.y) < 2) { near = Q; break; } }
    if (near) P.rvT = (P.rvT || 0) + dt;
    if ((P.rvT || 0) >= NETRV.t) { P.down = 0; P.cd = 0; P.rvT = 0; try { setTimeout(() => voicePlay('revive', .8), 350); } catch (e) {} /* (VO) the revive thanks */ P.kd = { ph: 'up', t: .01, back: P.kd ? P.kd.back : true }; P.hp = Math.max(1, Math.round(HP.max * NETRV.hp)); P.grace = HP.respawnGrace; P.vel.set(0, 0, 0);
      try { hpVeil.style.opacity = 0; hpDraw(); } catch (e) {} if (!sfxSet('powerup', .6, 1.1, 1.15)) sfxPickup(); hiveToast('REVIVED', (near.name || 'A TEAMMATE')); if (typeof rbgScore === 'function') rbgScore('coop_revive', { who: near.name || '' }); haptic(40); netRvPill(''); return; }
    netRvPill(near ? 'BEING REVIVED ' + Math.round(P.rvT / NETRV.t * 100) + '%' : 'DOWN ' + Math.ceil(P.down) + ' s -- A TEAMMATE CAN REVIVE YOU', true); return; }
  if (P.cd && !P.down) P.cd = 0;
  let who = null; for (const id of netHumanIds()) { const Q = NET.peers[id], b = Q.buf[Q.buf.length - 1]; if (!b || !Q.cd) continue; if (Math.hypot(b.P[0] - P.pos.x, b.P[2] - P.pos.z) < NETRV.r + .6) { who = Q; break; } }
  if (NETRV.who && NETRV.who !== who && !NETRV.who.cd && (NETRV.whoRv || 0) >= 50) { try { window.dispatchEvent(new CustomEvent('cy:score', { detail: { id: 'coop_revive', by: 'me', who: NETRV.who.name || '', t: Date.now() } })); } catch (e) {} } /* (earning) the REVIVER scores it: the one I was getting up just stood */
  NETRV.who = who; NETRV.whoRv = who ? who.rv || 0 : 0;
  netRvPill(who ? 'REVIVING ' + (who.name || 'TEAMMATE') + ' ' + (who.rv || 0) + '%' : ''); }
function netRvPill(t, red) { let el = NETRV.el; if (!el) { if (!t) return; el = NETRV.el = document.createElement('div');
    el.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 120px);transform:translateX(-50%);z-index:20;pointer-events:none;padding:4px 12px;border-radius:999px;background:rgba(8,24,40,.7);border:1px solid #5dff9a;color:#e6fff0;font:900 10px system-ui,sans-serif;letter-spacing:.08em;display:none;white-space:nowrap'; document.body.appendChild(el); }
  if (!t || selecting) { el.style.display = 'none'; return; } el.style.display = 'block'; if (el.textContent !== t) el.textContent = t; el.style.borderColor = red ? '#ff3a4a' : '#5dff9a'; }
setTimeout(() => { if (typeof perfRow !== 'function') return; const save = () => { try { localStorage.setItem('santa.netrv', JSON.stringify({ on: NETRV.on, bleed: NETRV.bleed, t: NETRV.t })); } catch (e) {} };
  const b = document.createElement('button'), lb = () => b.textContent = 'CO-OP REVIVE ' + (NETRV.on ? 'ON (downed, a teammate gets you up)' : 'OFF (the story KO)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NETRV.on = !NETRV.on; lb(); save(); }); perfRow('ONLINE', b);
  for (const [lab, k, lo, hi, st] of [['CO-OP BLEED-OUT', 'bleed', 5, 60, 1], ['CO-OP REVIVE TIME', 't', 1, 8, .5]]) { const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
    const t = document.createElement('span'), inp = document.createElement('input'); t.style.minWidth = '118px'; inp.type = 'range'; inp.min = lo; inp.max = hi; inp.step = st; inp.value = NETRV[k]; inp.style.flex = '1';
    const l = () => t.textContent = lab + ' ' + NETRV[k] + ' s'; l(); for (const ev of ['pointerdown', 'touchstart']) inp.addEventListener(ev, e => e.stopPropagation());
    inp.addEventListener('input', () => { NETRV[k] = +inp.value; l(); save(); }); r.append(t, inp); perfRow('ONLINE', r); } }, 0);
// HOST ONLY zones (the fallback): the LEASH -- a guest past NETCO.leash m from the host is held at that ring, with a REGROUP pill
function netLeash() { const H = NET.peers[netHostId()], b = H && H.buf[H.buf.length - 1]; if (!b) { netLeashPill(false); return; } const P = player, dx = P.pos.x - b.P[0], dz = P.pos.z - b.P[2], d = Math.hypot(dx, dz);
  netLeashPill(d > NETCO.leash - 10); if (d > NETCO.leash) { const k = NETCO.leash / d; P.pos.x = b.P[0] + dx * k; P.pos.z = b.P[2] + dz * k; const vr = (P.vel.x * dx + P.vel.z * dz) / d; if (vr > 0) { P.vel.x -= vr * dx / d; P.vel.z -= vr * dz / d; } } }
function netLeashPill(show) { let el = NET.leashEl; if (!el) { if (!show) return; el = NET.leashEl = document.createElement('div'); el.textContent = 'REGROUP -- TOO FAR FROM THE HOST';
    el.style.cssText = 'position:fixed;left:50%;top:calc(env(safe-area-inset-top) + 92px);transform:translateX(-50%);z-index:20;pointer-events:none;padding:4px 12px;border-radius:999px;background:rgba(8,24,40,.7);border:1px solid #5affe0;color:#d6fff6;font:900 10px system-ui,sans-serif;letter-spacing:.08em;display:none'; document.body.appendChild(el); }
  el.style.display = show && !selecting ? 'block' : 'none'; }
// the perf panel (ONLINE): the zones switch + its two numbers
setTimeout(() => { if (typeof perfRow !== 'function') return; const save = () => { try { localStorage.setItem('santa.netco', JSON.stringify({ zones: NETCO.zones, ownR: NETCO.ownR, leash: NETCO.leash })); } catch (e) {} };
  const b = document.createElement('button'), lb = () => b.textContent = 'CO-OP ZONES: ' + (NETCO.zones ? 'SHARED (each player runs the enemies round them)' : 'HOST ONLY + LEASH (the host runs them all)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NETCO.zones = !NETCO.zones; lb(); save(); }); perfRow('ONLINE', b);
  for (const [lab, k, lo, hi, st] of [['CO-OP ZONE RADIUS m', 'ownR', 20, 150, 5], ['CO-OP LEASH m', 'leash', 30, 200, 5]]) { const r = document.createElement('label'); Object.assign(r.style, { display: 'flex', alignItems: 'center', gap: '6px', color: '#cff', font: '800 10px system-ui, sans-serif', padding: '2px 0' });
    const t = document.createElement('span'), inp = document.createElement('input'); t.style.minWidth = '118px'; inp.type = 'range'; inp.min = lo; inp.max = hi; inp.step = st; inp.value = NETCO[k]; inp.style.flex = '1';
    const l = () => t.textContent = lab.replace(' m', '') + ' ' + NETCO[k] + ' m'; l(); for (const ev of ['pointerdown', 'touchstart']) inp.addEventListener(ev, e => e.stopPropagation());
    inp.addEventListener('input', () => { NETCO[k] = +inp.value; l(); save(); }); r.append(t, inp); perfRow('ONLINE', r); } }, 0);

// ---------------------------------------------------------------- MATCHES (MULTIPLAYER.md step 2: humans only, bots next). A match is a room MODE: FFA4 / 1v1 / 2v2 / 3v3.
// The HOST owns the MATCH STATE -- the slots (who, which team, KOs, downs), the team scores, the round clock, the round number -- and sends it to the
// room twice a second (`mt`); everyone draws it in the status chip. Teams fill the smaller side as people arrive; no friendly fire; you respawn on your
// team's side. Every KO is told to the whole room (`ko`, with who landed it) and the host scores it. A round ends at the score limit or the clock:
// NETMATCH.over s of ROUND OVER (the winner in the chip), then the next round -- scores to zero, everyone back on their side at full health.
// A private match: HOST ROOM with a match mode picked (ONLINE MODE), or the invite link `?match=CODE&mode=2v2`.
const NETMATCH = { ffa4: { n: 4, teams: 0, lim: 15, dur: 300 }, '1v1': { n: 2, teams: 2, lim: 7, dur: 300 }, '2v2': { n: 4, teams: 2, lim: 15, dur: 360 }, '3v3': { n: 6, teams: 2, lim: 20, dur: 420 } };
NETMATCH.over = 10; NETMATCH.send = 500;
const NETTEAM = { col: ['#5affe0', '#ffa040'], name: ['BLUE', 'ORANGE'] };
function netTeam(id) { const S = NET.ms && NET.ms.P[String(id)]; return S && NET.match && NET.match.teams ? S.t : -1; }
function netMate(id) { const a = netTeam(id), b = netTeam(NET.myId); return a >= 0 && a === b; }
function netTeamCol(id) { const t = netTeam(id); return t >= 0 ? NETTEAM.col[t] : '#5affe0'; }
function netMatchNew(round) { const D = NET.match; return { mo: NET.mode, round, st: 'play', end: Date.now() + D.dur * 1000, left: D.dur, sc: [0, 0], win: null, P: {} }; }
// HOST, every frame: seat new people, drop gone ones, run the clock, end + restart rounds, send the state
function netMatchHost(now) { const D = NET.match; let M = NET.ms; if (!M || M.mo !== NET.mode) M = NET.ms = netMatchNew(1);
  const here = [String(NET.myId), ...netHumanIds()]; let ch = 0;
  for (const id of here) if (!M.P[id]) { const ev = netBotEvict(M, here.length); if (ev) { const Q = id === String(NET.myId) ? null : NET.peers[id]; M.P[id] = { t: ev.t, k: ev.k, d: ev.d, n: Q ? Q.name || 'PLAYER' : netName() }; ch = 1; continue; } let t = -1; if (D.teams) { const c = [0, 0]; for (const k in M.P) if (M.P[k].t >= 0) c[M.P[k].t]++; t = c[0] <= c[1] ? 0 : 1; }
    const Q = id === String(NET.myId) ? null : NET.peers[id]; M.P[id] = { t, k: 0, d: 0, n: Q ? Q.name || 'PLAYER' : netName() }; ch = 1; }
  for (const id in M.P) if (!M.P[id].bot && !here.includes(id)) { delete M.P[id]; ch = 1; }
  for (const id in M.P) { const Q = NET.peers[id]; if (Q && Q.name && M.P[id].n !== Q.name) M.P[id].n = Q.name; }
  if (netMatchBots(M)) ch = 1;
  { const hold = M.st === 'play' && WARMUP.on && NET.match.dur - M.left < 30 && wuNetBusy(); if (hold && NET.wuT) M.end += Date.now() - NET.wuT; NET.wuT = hold ? Date.now() : 0; } /* (1059) a match START waits (the clock holds) while a phone still warms up, WARMUP.netMax s at most */
  M.left = Math.max(0, Math.round((M.end - Date.now()) / 1000));
  if (M.st === 'play' && M.left <= 0) netMatchEnd(M);
  if (M.st === 'over' && Date.now() > M.next) { const old = M; NET.ms = M = netMatchNew(old.round + 1); for (const id in old.P) M.P[id] = { t: old.P[id].t, k: 0, d: 0, n: old.P[id].n, bot: old.P[id].bot }; ch = 1; }
  if (ch || now - (NET.msT || 0) > NETMATCH.send) { NET.msT = now; netEv('mt', { ms: M }); netMatchIn(M, true); } }
function netMatchEnd(M) { const D = NET.match; M.st = 'over'; M.next = Date.now() + NETMATCH.over * 1000;
  if (D.teams) M.win = M.sc[0] === M.sc[1] ? 'DRAW' : NETTEAM.name[M.sc[0] > M.sc[1] ? 0 : 1] + ' WINS';
  else { let b = null; for (const id in M.P) if (!b || M.P[id].k > M.P[b].k) b = id; M.win = b ? M.P[b].n + ' WINS' : 'DRAW'; M.winId = b; } if (D.teams) M.winT = M.sc[0] === M.sc[1] ? -1 : M.sc[0] > M.sc[1] ? 0 : 1; }
function netMatchKO(victim, by) { const M = NET.ms; if (!M || M.st !== 'play') return; const V = M.P[victim]; if (V) V.d++;
  const K = by != null && by !== victim ? M.P[by] : null; if (K && !(NET.match.teams && V && K.t === V.t)) { K.k++; if (NET.match.teams && K.t >= 0) M.sc[K.t]++; }
  const D = NET.match; if ((D.teams ? Math.max(M.sc[0], M.sc[1]) : Math.max(0, ...Object.values(M.P).map(p => p.k))) >= D.lim) netMatchEnd(M);
  NET.msT = 0; }
// EVERYONE: the host's state arrives; a new round puts me back on my side, whole
function netMatchIn(ms, mine) { const old = NET.ms; NET.ms = ms; NET.msAt = performance.now(); if (!NET.match) return;
  if (ms.st === 'over' && NET.winKey !== ms.round + ':' + ms.end) { NET.winKey = ms.round + ':' + ms.end; const me = String(NET.myId), S = ms.P[me], won = NET.match.teams ? S && ms.winT === S.t : ms.winId === me;     /* (earning) the winner's phone scores the match */
    if (won) try { window.dispatchEvent(new CustomEvent('cy:score', { detail: { id: 'match_win', mode: NET.mode, round: ms.round, t: Date.now() } })); } catch (e) {} }
  const teamWas = old && old.P[String(NET.myId)] ? old.P[String(NET.myId)].t : null, teamNow = ms.P[String(NET.myId)] ? ms.P[String(NET.myId)].t : null;
  if (old && old.round !== ms.round || (!mine && teamWas !== teamNow && teamNow != null)) netRoundReset();
  if (!old || JSON.stringify(Object.keys(old.P).map(k => old.P[k].t)) !== JSON.stringify(Object.keys(ms.P).map(k => ms.P[k].t))) for (const id in NET.peers) NET.peers[id].tagDirty = 1; }
function netRoundReset() { if (netIsHost()) for (const B of BOT.list) { botSpawn(B); B.k = B.d = 0; B.dSeen = 0; } const P = player; NET.kills = NET.deaths = 0; P.down = 0; P.kd = null; P.hp = HP.max; P.grace = HP.respawnGrace; if (SPP.on) { P.grace = Math.max(P.grace, SPP.t); P.spp = 1; P.sprT = clock; } /* the match start wears the RESPAWN SHIELD too */ P.pos.copy(netSpawnPick()); P.vel.set(0, 0, 0); P.safe = P.pos.clone(); GF.tpTag = 'match round';
  try { hpDraw(); } catch (e) {} }
function netMatchStatus() { const M = NET.ms, D = NET.match; if (!M) return ' · ' + NETMODE_NAME[NET.mode] + ' (waiting for the host)';
  const left = Math.max(0, M.left - Math.floor((performance.now() - (NET.msAt || 0)) / 1000)), clk = Math.floor(left / 60) + ':' + String(left % 60).padStart(2, '0');
  let t = ' · ' + NET.mode.toUpperCase() + ' round ' + M.round + ' · ' + (M.st === 'over' ? 'ROUND OVER: ' + M.win + ' (next in ' + Math.max(0, Math.ceil((M.next - Date.now()) / 1000)) + ' s)' : clk + ' left, first to ' + D.lim);
  if (D.teams) t += ' · BLUE ' + M.sc[0] + ' - ' + M.sc[1] + ' ORANGE';
  const me = String(NET.myId), rows = Object.keys(M.P).sort((a, b) => (M.P[a].t - M.P[b].t) || (M.P[b].k - M.P[a].k));
  for (const id of rows) { const S = M.P[id]; t += '\n  ' + (S.t >= 0 ? NETTEAM.name[S.t][0] + ' ' : '') + S.n + (S.bot ? ' [BOT]' : '') + (id === me ? ' (you)' : '') + '  ' + S.k + ' KO / ' + S.d + ' down'; }
  const free = D.n - rows.length; if (free > 0) t += '\n  ' + free + ' open slot' + (free > 1 ? 's' : '');
  return t; }

// ---- BOTS IN THE OPEN SLOTS (12_bots: the bot worker's bodies + brains). The HOST runs one bot per slot no human holds (botMatch), each a slot in the
// match state under `<host id>:b<i>` with its team; a joining human TAKES the last bot's slot (its team and its score); one leaving gives a bot the slot back.
// Each bot is streamed like a player (netSendBots: its pose, its gun, hidden while down) so every phone draws it as a puppet tagged [BOT]; a guest's hit
// on it comes to the host as a `hit` to that key and lands through botHurt; a bot's shot at a remote human goes out as that human's `hit` (with `by`).
// Bots see remote humans as targets (netBotCands, from 12 botCands). The host scores every KO a bot takes or makes.
function netBotKey(B) { return String(NET.myId) + ':b' + B.i; }
function netHumanIds() { return Object.keys(NET.peers).filter(k => !k.includes(':')); }
function netHumanRec(id) { const R = NET.hrec || (NET.hrec = {}); return R[id] || (R[id] = { net: id, k: 0, d: 0, hits: 0, get team() { const t = netTeam(id); return t >= 0 ? t : 100 + (parseInt(String(id).replace(/\D/g, '').slice(-6), 10) || 7) % 9000; } }); }
function netBotEvict(M, humans) { const D = NET.match, bots = Object.keys(M.P).filter(k => M.P[k].bot); if (!bots.length || humans + bots.length <= D.n) return null;
  bots.sort((a, b) => +a.split(':b')[1] - +b.split(':b')[1]); const k = bots[bots.length - 1], S = M.P[k]; delete M.P[k]; return S; }
function netMatchBots(M) { const D = NET.match, me = String(NET.myId), humans = Object.keys(M.P).filter(k => !M.P[k].bot).length; let ch = 0;
  const want = Math.max(0, D.n - humans), keys = i => me + ':b' + i;
  for (const k in M.P) if (M.P[k].bot && (!k.startsWith(me + ':') || +k.split(':b')[1] >= want)) { delete M.P[k]; ch = 1; }
  for (let i = 0; i < want; i++) if (!M.P[keys(i)]) { let t = -1; if (D.teams) { const c = [0, 0]; for (const k in M.P) if (M.P[k].t >= 0) c[M.P[k].t]++; t = c[0] <= c[1] ? 0 : 1; }
    M.P[keys(i)] = { t, k: 0, d: 0, n: BOTX.names[i % BOTX.names.length], bot: 1 }; ch = 1; }
  // the bodies: how many, which team (FFA: every bot its own), the host's own team
  const teams = []; for (let i = 0; i < want; i++) { const S = M.P[keys(i)]; teams.push(D.teams ? S.t : i + 1); }
  const sig = want + '|' + teams.join(',') + '|' + (D.teams ? netTeam(me) : 0);
  if (sig !== NET.botSig) { NET.botSig = sig; botMatch(want, { teams, youTeam: D.teams ? Math.max(0, netTeam(me)) : 0 }); }
  for (const B of BOT.list) { const S = M.P[netBotKey(B)]; if (!S) continue; if (S.n !== B.name) { S.n = B.name; ch = 1; }
    if ((B.d || 0) > (B.dSeen || 0)) { B.dSeen = B.d; const by = B.lastBy, bk = by === BOT.you ? me : by && by.i != null && BOT.list.includes(by) ? netBotKey(by) : by && by.net ? by.net : null; netMatchKO(netBotKey(B), bk); ch = 1; } }
  return ch; }
function netMatchBotsOff() { if (NET.botSig != null) { NET.botSig = null; botMatch(null); } }
// a guest's hit on one of my bots
function netBotHit(m) { if (!netIsHost()) return; const i = +String(m.to).split(':b')[1], B = BOT.list.find(x => x.i === i); if (!B) return;
  const d = m.d || [0, 0]; const dv = new THREE.Vector3(d[0], 0, d[1]); botHurt(B, m.dmg || 1, dv, netHumanRec(String(m.id)), m.k || 'bullet', B.pos.clone().setY(B.pos.y + 1)); if (m.st || m.ln) vsmBot(B, { st: m.st || 0, ln: !!m.ln }, dv); } /* (L) a remote player's string on a host bot */
// bots aim at remote humans too (12 botCands)
function netBotCands(B, out) { if (!NET.on || !NET.vs) return; for (const id of netHumanIds()) { const P = NET.peers[id], R = netHumanRec(id); if (!P.model || !P.model.visible || P.spp || !botHostile(B, R)) continue; /* (H) not a spawn-protected player */
  out.push({ ref: R, p: P.model.position, v: P.vel || _bZero, hp: P.hp != null ? P.hp : HP.max, h: 1.15 }); } }
// stream my bots (10 Hz each, the same packet as a player's pose + who / which gun / hidden)
function netSendBots(now) { if (now - (NET.botT || 0) < 100) return; NET.botT = now;
  for (const B of BOT.list) { const base = { type: 'state', bid: 'b' + B.i, nm: B.name + ' [BOT]', gw: B.gunKind || '', c: B.rec.def.id, sp: B.grace > 0 ? 1 : undefined };
    if (!B.root.visible) { netSend(Object.assign(base, { hid: 1, ko: B.koT && performance.now() - B.koT < 1500 ? 1 : undefined })); continue; }     /* ko: it just died (its puppet shatters on every phone) */
    const bones = B.netBones || (B.netBones = netBones(B.m)), hipI = B.netHip != null ? B.netHip : (B.netHip = bones.findIndex(b => /Hips$/.test(b.name))); B.root.updateWorldMatrix(true, true);
    const q = new Int16Array(bones.length * 4); for (let i = 0; i < bones.length; i++) { const b = bones[i].quaternion; q[i * 4] = Math.round(b.x * 32767); q[i * 4 + 1] = Math.round(b.y * 32767); q[i * 4 + 2] = Math.round(b.z * 32767); q[i * 4 + 3] = Math.round(b.w * 32767); }
    const u8 = new Uint8Array(q.buffer); let bin = ''; for (let i = 0; i < u8.length; i++) bin += String.fromCharCode(u8[i]);
    B.m.matrixWorld.decompose(_nP, _nQ, _nS); const hb = hipI >= 0 ? bones[hipI].position : null;
    netSend(Object.assign(base, { hp: B.hp, j: B.jetOn ? 1 : 0, sh: B.shT > 0 ? Math.round(B.shT * 10) / 10 : 0, shn: B.shN || 0, shp: B.shP || null, P: [r4(_nP.x), r4(_nP.y), r4(_nP.z), r4(_nQ.x), r4(_nQ.y), r4(_nQ.z), r4(_nQ.w), r4(_nS.x)], H: hb ? [r4(hb.x), r4(hb.y), r4(hb.z)] : null, B: btoa(bin), G: [], R: [] })); } }
// a bot puppet's gun, built as the bot builds its own (12 botGunSet) on the puppet's weapon joint
function netBotGun(P) { P.gwDirty = 0; if (P.gun) { P.gun.removeFromParent(); P.gun = null; } const rec = RECS[P.c], want = P.gw; if (!want || !rec || !rec.wR) return;
  const wr = P.bones.find(b => b.name === rec.wR.name); if (!wr) return; const g = new THREE.Group();
  if (want === 'pistol') { for (const c of pistol.children) if (c !== muzzleFlash && !c.isLight) g.add(c.clone(true)); if (gmStd()) gunMountP().decompose(g.position, g.quaternion, g.scale); } else if (LONG[want]) { const o = LONG[want].obj.clone(true); o.visible = true; o.traverse(x => { x.visible = true; }); g.add(o); } else return;
  g.traverse(o => { if (o.isMesh) o.frustumCulled = false; }); wr.add(g); P.gun = g; }

// ---------------------------------------------------------------- THE SHIELD ON OTHER BODIES (05g's body-shaped shell, build 399, for puppets and bots)
// Each phone sends its shield in the pose packet: `sh` = seconds left (0 = off), `shn` = its hit count, `shp` = where the last hit landed; plus `pw` = its
// other power-ups (their tracers take the first one's colour). On the other phones every puppet that has one gets ITS OWN shell -- a twin of each skinned
// mesh on the puppet's skeleton with a clone of SHL.mat (its own uniforms): the flowing lattice, a ripple where each hit landed, the flicker over the last
// 2 s, the shatter when it ends. A versus hit on a shielded player is absorbed on that player's phone by the local rule (05g holds her grace open while the
// shield is up), so no damage reaches her. Host bots pick up SHIELD drops too (12 botLootTake): B.shT seconds, hits absorbed with a ripple (12 botHurt).
function netShieldOut() { const S = PW.on.shield, o = { sh: S && !selecting ? Math.round(S.t * 10) / 10 : 0, shn: SHL.hits };
  if (SHL.hits) { const h = SHL.mat.uniforms.uHit.value[(SHL.hits - 1) % 4]; o.shp = [r4(h.x), r4(h.y), r4(h.z)]; }
  const ks = Object.keys(PW.on).filter(k => k !== 'shield'); if (ks.length) o.pw = ks; return o; }
function netShellStrip(root) { const L = []; root.traverse(o => { if (o.material === SHL.mat) L.push(o); }); for (const o of L) o.removeFromParent(); }     /* my own shell, cloned along with my body */
function netShellMake(root) { netShellStrip(root); const mat = SHL.mat.clone(); mat.uniforms.uHit.value = [0, 1, 2, 3].map(() => new THREE.Vector4(0, -999, 0, -99)); const src = [], list = [];
  root.traverse(o => { if (o.isSkinnedMesh && o.skeleton && o.geometry && o.geometry.attributes.normal && !o.userData.xray && !o.userData.shl) src.push(o); });
  for (const o of src) { const m = new THREE.SkinnedMesh(o.geometry, mat); m.bind(o.skeleton, o.bindMatrix); m.bindMode = o.bindMode; m.position.copy(o.position); m.quaternion.copy(o.quaternion); m.scale.copy(o.scale);
    m.frustumCulled = false; m.renderOrder = 6; m.visible = false; m.userData.shl = 1; m.userData.src = o; o.parent.add(m); list.push(m); }
  return { mat, list, hits: 0, was: false, root }; }
function netShellTick(S, on, t, hitP, root) { const U = S.mat.uniforms; U.uT.value = clock;
  if (on) U.uK.value = t < 2 ? (Math.sin(t * (14 + (2 - t) * 10)) > -.2 ? .9 : .15) : 1;
  if (on && hitP) { U.uHit.value[S.hits++ % 4].set(hitP[0], hitP[1], hitP[2], clock); _nV.set(hitP[0], hitP[1], hitP[2]);
    for (let q = 0; q < 10; q++) spark(_nV.clone(), new THREE.Vector3(rand(-3, 3), rand(-.5, 2.5), rand(-3, 3)), rand(.2, .35), rand(.08, .15), 8 + (q % 4), q % 3 ? [.4, 1.8, 2.6] : [2.2, .5, 1.9], { drag: 3 });
    const dCam = player.pos.distanceTo(_nV); if (dCam < 30) { if (LASERFIX.on) sfxSet('imp_metal', .25 * (1 - dCam / 30), 1.15, 1.35); else if (!sfxSet('plasmaHit', .25 * (1 - dCam / 30), 1.6, 1.85)) sfxSet('ping', .2, 1.4, 1.6); } }
  for (const m of S.list) m.visible = on && m.userData.src.visible && root.visible;
  if (S.was && !on && root.visible) { root.updateMatrixWorld(true); root.getWorldPosition(_nV2); _nV2.y += 1;     /* it ran out (or broke): it shatters off the silhouette */
    for (const m of S.list) { if (!m.userData.src.visible) continue; m.visible = true; const n = m.geometry.attributes.position.count;
      for (let q = 0; q < Math.max(8, Math.round(48 / S.list.length)); q++) { m.getVertexPosition(Math.floor(Math.random() * n), _nV); _nV.applyMatrix4(m.matrixWorld);
        const out = _nV.clone().sub(_nV2).normalize(); spark(_nV.clone(), out.multiplyScalar(rand(1.5, 4.5)).add(new THREE.Vector3(0, rand(.5, 2), 0)), rand(.45, .8), rand(.12, .22), 8 + (q % 4), q % 4 ? [.4, 1.8, 2.6] : [2.2, .5, 1.9], { drag: 2, rise: -4 }); }
      m.visible = false; }
    if (player.pos.distanceTo(_nV2) < 35) sfxSet('imp_glass', .35, 1.1, 1.3); }
  S.was = on; }
// host bots with a shield (picked up in 12 botLootTake): its clock, its shell, its ripples
function netBotShields(dt) { for (const B of BOT.list) { if (!B.shStr) { B.shStr = 1; netShellStrip(B.m); } if (!(B.shT > 0) && !(B.shS && B.shS.was)) continue; B.shT = Math.max(0, (B.shT || 0) - dt); if (B.down) B.shT = 0;
  if (!B.shS) B.shS = netShellMake(B.m); netShellTick(B.shS, B.shT > 0, B.shT, B.shHitP, B.root); B.shHitP = null; } }
function netBotShieldHit(B, dir) { const l = Math.hypot(dir.x, dir.z) || 1; B.shP = [r4(B.pos.x - dir.x / l * .3), r4(B.pos.y + 1.1), r4(B.pos.z - dir.z / l * .3)]; B.shHitP = B.shP; B.shN = (B.shN || 0) + 1; }
const NETTR = {};
function netTracerMat(pw) { const k = pw && pw.length && PWD[pw[0]] ? pw[0] : null; if (!k) return bulMat; return NETTR[k] || (NETTR[k] = Object.assign(bulMat.clone(), { color: new THREE.Color(PWD[k].c).multiplyScalar(1.6) })); }

// ---------------------------------------------------------------- KILLS EXPLODE (his first match: "when a player is killed their body should burst into pieces")
// A KO online: the body BURSTS -- chunks torn off her posed, skinned mesh (sampled vertices, each piece in that mesh's colour) fly out from the blow with a
// spray of sparks, a flash, a beat of hit-stop and a camera kick when near -- then she is gone until she respawns (as now). On her phone it is her own
// model (its meshes hidden while down, `dn` in her packets); on every other phone the same burst comes off her copy (the `ko` event, NET.delay late
// so it lands with the copy) and the copy stays hidden while her packets say down.
const NETKO = { pieces: 46, size: [.05, .13], life: [1.6, 2.6], push: 5, beat: .09 };
NETKO.botBurst = (() => { try { return localStorage.getItem('santa.botburst') !== '0'; } catch (e) { return true; } })();     /* (Colin) bots shatter like heroes; perf ENEMIES: BOT DEATH */
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'BOT DEATH: ' + (NETKO.botBurst ? 'SHATTER (like a hero, gun and all)' : 'FALL + SHRINK (the old way)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NETKO.botBurst = !NETKO.botBurst; lb(); try { localStorage.setItem('santa.botburst', NETKO.botBurst ? '1' : '0'); } catch (er) {} }); perfRow('ENEMIES', b); }, 0);
// (Colin, Dec 6: "when I killed the bot it did NOT shatter... after I shattered my guns seemed to drop or turn into a power-up") EVERY hero death -- hers, a
// teammate's / opponent's puppet, a BOT -- shatters the same way, on every phone, and what she CARRIED shatters with her: every gun / gear mesh that shows
// (each part of it, not just the skinned body) bursts into chunks of its own colour, then hides until the respawn. Nothing is left behind that reads as a pickup.
function netShownIn(o, root) { for (let q = o; q; q = q.parent) { if (!q.visible && q !== root) return false; if (q === root) return true; } return true; }
function netGearMeshes(root) { const L = []; root.traverse(o => { if (o.isMesh && !o.isSkinnedMesh && !o.isSprite && !o.userData.xray && !o.userData.shl && o.geometry && o.geometry.attributes.position && netShownIn(o, root)) L.push(o); }); return L.slice(0, 40); }
// (M) HERO DEATH EXPLOSION (Colin, Dec 6: "when a hero dies, a dramatic EXPLOSION like the robot deaths... on top of today's shatter"). netBodyBurst runs on
// EVERY phone for every hero death (hers, a player's puppet, a bot), so the boom rides it: the robot death's look without its damage (no carve, no push,
// no hurt) -- the ground blast + scorch, the SHOCKWAVE ring, a hot flash, a spray of sparks and metal debris, smoke, the camera kick, the boom (+ a second,
// smaller crack a beat later, as the robots do). Sparks / debris / smoke only: no glow balls. Perf ENEMIES: HERO DEATH BOOM.
const HDX = { on: (() => { try { return localStorage.getItem('santa.hdx') !== '0'; } catch (e) { return true; } })() };
function heroBoom(c, mine) { const d = c.distanceTo(player.pos), v = clamp(1.15 - d / 45, 0, 1); if (v <= 0 && d > 60) return; const g = c.clone(); g.y -= .7;
  try { ringFx(g.clone(), { kind: 'shock', r: 5.2, T: .55, normal: gravDir(new THREE.Vector3(0, 1, 0)), tint: facH([1.7, .9, .6]), sparks: 14 }); } catch (e) {}
  try { groundFx(g, 'blast', 1.3, 3.2); } catch (e) {}
  for (let q = 0; q < 26; q++) spark(c.clone(), new THREE.Vector3(rand(-1, 1), rand(-.1, 1.2), rand(-1, 1)).normalize().multiplyScalar(rand(7, 15)), rand(.35, .7), rand(.25, .45), 8 + (q % 4), q % 4 ? [2.6, 1.3, .45] : [2.4, 2.2, 1.8], { drag: 1.6 });
  for (let q = 0; q < 12; q++) spawnDebris(c.x + rand(-.3, .3), c.y + rand(-.3, .4), c.z + rand(-.3, .3), rand(-7, 7), rand(5, 11), rand(-7, 7), jitter(q % 3 ? 0x2c2c32 : 0x6a6a72, .15), rand(.08, .2), rand(1.8, 2.8), 10);
  for (let q = 0; q < 10; q++) puff(c.clone(), new THREE.Vector3(rand(-1, 1), rand(0, 1.3), rand(-1, 1)).multiplyScalar(rand(1, 3.5)), rand(1.3, 2.2), 1, 3.2, facH(0x5a5048), facH(0x2c2a28), false, .7, 1.6, 1.2);
  flash.color.setHex(0xffa040); flash.position.copy(c); flash.intensity = 70;
  shk('boom', mine ? 1 : clamp(1.1 - d / 25, .15, .9), mine ? 0 : d, mine ? 1.3 : 1); if (mine || d < 10) haptic(mine ? 80 : 40);
  if (v > 0) { if (!(typeof gsyn === 'function' && gsyn('gs_boom', .9 * v, .85, .95)) && !sfxSet('boom', .9 * v, .88, 1)) sfxBoom(1.3, d); }
  setTimeout(() => { if (selecting) return; for (let q = 0; q < 10; q++) spark(c.clone().add(new THREE.Vector3(rand(-.6, .6), rand(0, .6), rand(-.6, .6))), new THREE.Vector3(rand(-6, 6), rand(1, 7), rand(-6, 6)), rand(.25, .5), rand(.2, .35), 8 + (q % 4), [2.4, 1.2, .4], { drag: 2 });
    shk('misc', mine ? .5 : .3 * v); if (v > 0) sfxSet('boom', .45 * v, 1.1, 1.25); }, 220); }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'HERO DEATH BOOM: ' + (HDX.on ? 'ON (explosion + shatter)' : 'OFF (shatter only)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HDX.on = !HDX.on; lb(); try { localStorage.setItem('santa.hdx', HDX.on ? '1' : '0'); } catch (er) {} }); perfRow('ENEMIES', b); }, 0);
function netBodyBurst(root, mine) { if (!root) return; root.updateMatrixWorld(true); const c = root.getWorldPosition(new THREE.Vector3()); c.y += 1;
  const src = []; root.traverse(o => { if (o.isSkinnedMesh && o.visible && !o.userData.xray && !o.userData.shl && o.geometry && o.geometry.attributes.position) src.push(o); }); if (!src.length) return;
  { const _g = new THREE.Vector3(); let left = 24; /* (E) the gear chunks: never more than 24 in one burst */ for (const m of netGearMeshes(root)) { if (left <= 0) break; const mat = [].concat(m.material)[0], col = mat && mat.color ? mat.color.getHex() : 0x3a3a44, n = m.geometry.attributes.position.count;     /* her GEAR breaks apart with her */
      m.geometry.computeBoundingSphere && !m.geometry.boundingSphere && m.geometry.computeBoundingSphere(); const r = m.geometry.boundingSphere ? m.geometry.boundingSphere.radius * m.getWorldScale(_g).x : .2, k = clamp(Math.round(r * 14), 2, 7);
      for (let q = 0; q < k && left > 0; q++, left--) { m.getVertexPosition(Math.floor(Math.random() * n), _g); _g.applyMatrix4(m.matrixWorld); const out = _g.clone().sub(c); out.y = Math.max(out.y, 0); out.normalize();
        spawnDebris(_g.x, _g.y, _g.z, out.x * rand(2, 6), rand(3, 7), out.z * rand(2, 6), jitter(col, .1), clamp(r * rand(.25, .45), .05, .22), rand(...NETKO.life), 9); } } }
  const per = Math.max(4, Math.round(NETKO.pieces / src.length)), _p = new THREE.Vector3();
  for (const m of src) { const n = m.geometry.attributes.position.count, mat = [].concat(m.material)[0], col = mat && mat.color ? mat.color.getHex() : 0x8a8a96;
    for (let q = 0; q < per; q++) { m.getVertexPosition(Math.floor(Math.random() * n), _p); _p.applyMatrix4(m.matrixWorld); const out = _p.clone().sub(c); out.y = Math.max(out.y, -.2); out.normalize();
      spawnDebris(_p.x, _p.y, _p.z, out.x * rand(2, NETKO.push + 3), rand(3, 8), out.z * rand(2, NETKO.push + 3), jitter(col, .12), rand(...NETKO.size), rand(...NETKO.life), 9); } }
  for (let q = 0; q < 22; q++) spark(c.clone(), new THREE.Vector3(rand(-4, 4), rand(0, 5), rand(-4, 4)), rand(.3, .6), rand(.2, .4), 8 + (q % 4), q % 3 ? [1.6, .5, .9] : [.5, 1.6, 2.2], { drag: 2 });
  for (let q = 0; q < 8; q++) puff(c.clone(), new THREE.Vector3(rand(-2, 2), rand(0, 2), rand(-2, 2)), rand(.5, .9), .3, 1, 0xd8d0c0, 0x6a645c, false, .6, 2);
  flash.color.setHex(0xff7a9a); flash.position.copy(c); flash.intensity = 30; if (HDX.on) heroBoom(c, mine); /* (M) HERO DEATH EXPLOSION */
  const d = c.distanceTo(player.pos), v = clamp(1 - d / 40, 0, 1); if (v > 0) { shk('boom', mine ? .45 : .3 * v, mine ? 0 : d, .8); if ((mine || d < 14) && typeof KF !== 'undefined' && KF.stop > 0) HST.t = Math.max(HST.t, Math.min(NETKO.beat, KF.stop / 1000)); /* (E) the shatter's beat: only with KILL HITSTOP on, never longer than it */ sfxSlamX(.6 * v + (mine ? .3 : 0), .75, .85); sfxSet('imp_metal', .45 * v, .8, .95); } }
function netKoBurstMe() { if (!model) return; netBodyBurst(model, true); try { netDeathGun(weapon(), player.pos, player.vel); } catch (e) {} const L = NET.koHid = [], gear = netGearMeshes(model); model.traverse(o => { if (o.isSkinnedMesh && o.visible) { o.visible = false; L.push(o); } }); for (const o of gear) { o.visible = false; L.push(o); } } /* her guns hide with her (they burst above), mesh by mesh: the weapon code only toggles their groups */
function netKoShow() { for (const o of NET.koHid || []) o.visible = true; NET.koHid = null; for (const o of NETDH.hid) o.visible = true; NETDH.hid.clear(); for (const [o, v] of NETDH.li) o.intensity = v; NETDH.li.clear(); }
// (N) DEATH LEFTOVERS (Colin, Dec 6, online: "my gun and headlamps went with my invisible body as it fell"). Her guns (launcher, pistols, long gun), the
// HEADLAMPS (lenses, beams, the spot light), the blade, the back jetpack, the laser / beam and the cosmetic weapon live OUTSIDE her skinned body (GFROOT /
// the scene), so hiding the body left them riding her invisible knockdown. Now, while she is burst (NET.koHid), EVERY frame just before the draw
// (lookRender) everything hero-attached is held hidden: GFROOT's children but her body's root, her body's own non-skin parts (lights, sprites, meshes)
// and the scene-level gear -- the weapon code re-showing a gun each frame can't win. On the respawn (netKoShow) all of it comes back as it was.
// Her GUN instead flies off on an arc as a real PICKUP (NETDH.life s, then it shrinks away) -- on every phone: hers in netKO, a player's from the 'ko'
// event (their pose's gun), a bot's in botDie. Perf ONLINE: DEATH GUN DROP.
const NETDH = { hid: new Set(), drop: (() => { try { return localStorage.getItem('santa.dhdrop') !== '0'; } catch (e) { return true; } })(), life: 15 };
function netDeathGear() { const L = [], body = model, br = body && body.parent;
  for (const o of GFROOT.children) if (o !== br && !o.isCamera) L.push(o);
  if (br) for (const o of br.children) if (o !== body) L.push(o);
  if (body) body.traverse(o => { if (o !== body && !o.isBone && !o.isSkinnedMesh && (o.isLight || o.isSprite || o.isPoints || o.isLine || o.isMesh)) L.push(o); });
  for (const o of [typeof pistolL !== 'undefined' && pistolL, typeof gunLight !== 'undefined' && gunLight, typeof backJet !== 'undefined' && backJet, typeof beam !== 'undefined' && beam,
    typeof laserCore !== 'undefined' && laserCore, typeof laserHalo !== 'undefined' && laserHalo, typeof laserDot !== 'undefined' && laserDot, typeof ACCS !== 'undefined' && ACCS.wpn]) if (o) L.push(o);
  return L; }
/* (1059, FIRST-CONTACT FREEZE) a LIGHT is never hidden: three counts only VISIBLE lights into every lit shader's program key, so hiding her head-lamp spot
   (gunSpot, a GFROOT child) for the death hold / the respawn blink dropped numSpotLights 1 -> 0 and EVERY lit material on screen recompiled in one frame
   (headless: 45 programs, a 13 s frame; his "it froze 5-7 s, went black, came back and I was exploded"). gearHide: a light goes to intensity 0 (put back
   by gearShow / netKoShow); a group holding a light is not hidden itself, its children are, one by one. */
function gearHide(o, out, li) { if (o.isLight) { if (o.intensity) { if (li) { if (!li.has(o)) li.set(o, o.intensity); } else out.push([o, o.intensity]); o.intensity = 0; } return; }
  if (!o.visible) return; let lit = false; o.traverse(q => { if (q !== o && q.isLight) lit = true; });
  if (!lit) { o.visible = false; out.push([o, null]); return; } for (const c of o.children) gearHide(c, out, li); }
function gearShow(out) { for (const [o, v] of out) { if (v == null) o.visible = true; else o.intensity = v; } out.length = 0; }
NETDH.li = new Map();
function netDeathHold() { if (!NET.koHid) return; const out = []; for (const o of netDeathGear()) gearHide(o, out, NETDH.li); for (const [o] of out) NETDH.hid.add(o); }
lookRender = (f => function (sc) { if (sc === scene && NET.koHid) { try { netDeathHold(); } catch (e) {} } return f.apply(this, arguments); })(lookRender);
// the dead hero's gun: off on an arc (away from the blow, up), lands, a pickup for NETDH.life s
function netDeathGun(g, at, dir) { if (!NETDH.drop || !g || !at || typeof worldGun !== 'function') return null; try { const D = worldGun(g, new THREE.Vector3(at.x, at.y + 1.1, at.z)); const l = dir ? Math.hypot(dir.x, dir.z) : 0, a = l > .01 ? Math.atan2(dir.x, dir.z) + rand(-.5, .5) : rand(0, 6.283);
    D.v.set(Math.sin(a) * rand(2.5, 4.5), rand(5, 7), Math.cos(a) * rand(2.5, 4.5)); D.spin = rand(6, 10) * (Math.random() < .5 ? -1 : 1); D.life = NETDH.life; D.cool = .6; return D; } catch (e) { return null; } }
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'DEATH GUN DROP: ' + (NETDH.drop ? 'ON (flies off, a pickup ' + NETDH.life + ' s)' : 'OFF (it bursts with the body)'); lb();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); NETDH.drop = !NETDH.drop; lb(); try { localStorage.setItem('santa.dhdrop', NETDH.drop ? '1' : '0'); } catch (er) {} }); perfRow('ONLINE', b); }, 0);
setTimeout(() => { if (window.JAX) window.JAX.dh = { NETDH, me: () => { netKoBurstMe(); player.down = 3; }, show: () => netKoShow(), state: () => ({ hidden: NETDH.hid.size, lamps: HLAMPS.some(g => g.visible), gun: launcher.visible || pistolL.visible || longGun.visible, koHid: !!NET.koHid, drops: drops.filter(D => D.life).map(D => ({ y: +D.m.position.y.toFixed(2), rest: D.rest, t: +D.t.toFixed(1) })) }) }; }, 0);

// ---------------------------------------------------------------- QUICK MATCH (MULTIPLAYER.md step 4, option A: his relay as it is, no server change). One well-known LOBBY room per
// mode (`CY-QM-2V2` ...). The host of a quick match keeps a second, light connection in its mode's lobby and ANNOUNCES the match every NETQ.every s
// (code, mode, humans, size, open slots). QUICK MATCH = join that lobby, ask who is there, listen NETQ.listen s, then join the fullest match that has
// an open slot -- or, if none, make one and host it (and announce it). Open slots show as open until the bots land (they will take them).
// Private matches (HOST ROOM / a code / an invite link) never announce. `?quick=2v2` does the same from a link.
const NETQ = { listen: 1600, every: 3000, fresh: 8000, find: null, ws: null, btn: null };
function netLobbyClose() { if (NETQ.ws) { const w = NETQ.ws; NETQ.ws = null; NETQ.wsMo = null; try { w.close(); } catch (e) {} } }
function netLobbyOpen(mo) { netLobbyClose(); let ws; try { ws = new WebSocket(NET.url); } catch (e) { return; } NETQ.ws = ws; NETQ.wsMo = mo; NETQ.lobId = null;
  ws.onopen = () => ws.send(JSON.stringify({ type: 'join', room: NET.prefix + 'QM-' + mo.toUpperCase(), name: netName(), char: charId || '' }));
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch (er) { return; } try { netLobbyMsg(m); } catch (er) { NET.err = 'lobby ' + er.message; } };
  ws.onclose = () => { if (NETQ.ws !== ws) return; NETQ.ws = null; const need = NETQ.find || NET.pub; if (need) setTimeout(() => { if ((NETQ.find || NET.pub) && !NETQ.ws) netLobbyOpen(mo); }, 2000); }; }
function netLobbySend(o) { if (NETQ.ws && NETQ.ws.readyState === 1) { try { NETQ.ws.send(JSON.stringify(Object.assign({ type: 'event' }, o))); } catch (e) {} } }
function netLobbyMsg(m) { if (m.type === 'room_state') { NETQ.lobId = m.yourId != null ? m.yourId : m.id; if (NETQ.find) { NETQ.find.t1 = performance.now(); netLobbySend({ e: 'who' }); } if (NET.pub) netAd(); return; }
  if (m.type !== 'event' || m.id == null || String(m.id) === String(NETQ.lobId)) return;
  if (m.e === 'who' && NET.pub) { netAd(); return; }
  if (m.e === 'ad' && NETQ.find && m.mo === NETQ.find.mo && m.code) NETQ.find.ads.set(m.code, { code: m.code, hum: m.hum || 0, free: m.free || 0, t: performance.now() }); }
// the host of a public match: what it says in the lobby
// (CO-OP step 9) the open slots a public room of this mode has: a match's own count, CO-OP = 4 (2-4 players)
function netModeN(mo) { return NETMATCH[mo] ? NETMATCH[mo].n : mo === 'coop' ? 4 : 0; }
function netAd() { if (!NET.pub || !NET.on || NET.myId == null || !netModeN(NET.mode) || !netIsHost()) return; const hum = Object.keys(NET.peers).length + 1, n = netModeN(NET.mode);
  netLobbySend({ e: 'ad', code: NET.room.replace(/^SS-/, ''), mo: NET.mode, hum, n, free: Math.max(0, n - hum), round: NET.ms ? NET.ms.round : 1 }); NETQ.adT = performance.now(); }
function netQuick(mo) { if (!netModeN(mo)) mo = 'ffa4'; /* (CO-OP step 9) QUICK CO-OP too: an open co-op room with room for one more, or a new public one */ netLeave(); NETQ.find = { mo, t0: performance.now(), t1: 0, ads: new Map() }; netMode(mo, false);
  if (NET.srv === 'cf') { const F = NETQ.find; F.cf = 1; netMm('claim', { mode: mo }).then(r => { if (NETQ.find === F) { F.res = r && r.code ? r : { code: null }; F.t1 = 1; } }); }     /* CLOUDFLARE: the match list claims a slot server-side */
  else netLobbyOpen(mo); netUi(); }
// the match list on our relay (CLOUDFLARE only): POST /mm/<what>
function netMm(what, body) { const base = NET.url.replace(/^ws/, 'http').replace(/\/$/, ''); try { return fetch(base + '/mm/' + what, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }).then(r => r.json()).catch(() => null); } catch (e) { return Promise.resolve(null); } }
function netWsUrl(room) { return NET.srv === 'cf' ? NET.url.replace(/\/$/, '') + '/r/' + encodeURIComponent(room) : NET.url; }
function netQmCancel() { NETQ.find = null; netLobbyClose(); netUi(); }
function netQmStep() { const now = performance.now(), F = NETQ.find;
  if (F && F.cf) { if (F.res) { NETQ.find = null; netMode(F.mo, false); if (F.res.code) netJoin(F.res.code, 0); else { netJoin(netCode(), 1); NET.pub = 1; NETQ.adT = 0; } netUi(); }
    else if (now - F.t0 > 15000) { NETQ.find = null; netMode(F.mo, false); netJoin(netCode(), 1); NET.pub = 1; NETQ.adT = 0; netUi(); } return; }
  if (NET.pub && NET.srv === 'cf') { if (!NET.on || !netIsHost() || !netModeN(NET.mode)) { netMm('end', { code: NET.room.replace(/^SS-/, '') }); NET.pub = 0; netUi(); }
    else if (NET.myId != null && now - (NETQ.adT || 0) > NETQ.every) { NETQ.adT = now; const hum = Object.keys(NET.peers).length + 1, n = netModeN(NET.mode); netMm('announce', { code: NET.room.replace(/^SS-/, ''), mode: NET.mode, hum, bots: 0, n, free: Math.max(0, n - hum), round: NET.ms ? NET.ms.round : 1 }); } return; }
  if (F && F.t1 && now - F.t1 > NETQ.listen) { let best = null; for (const A of F.ads.values()) if (now - A.t < NETQ.fresh && A.free > 0 && (!best || A.hum > best.hum)) best = A;
    NETQ.find = null; netMode(F.mo, false);
    if (best) { netLobbyClose(); netJoin(best.code, 0); } else { netJoin(netCode(), 1); NET.pub = 1; NETQ.adT = 0; }     /* nobody open: this phone hosts a new one and announces it (the lobby connection stays) */
    netUi(); return; }
  if (NET.pub) { if (!NET.on || !netIsHost() || !netModeN(NET.mode)) { NET.pub = 0; netLobbyClose(); netUi(); }
    else { if (!NETQ.ws || NETQ.wsMo !== NET.mode) netLobbyOpen(NET.mode); if (now - (NETQ.adT || 0) > NETQ.every) netAd(); } } }
function netQmStatus() { const F = NETQ.find; if (F.cf) return 'QUICK MATCH ' + F.mo.toUpperCase() + ': asking the match list...'; const el = Math.round((performance.now() - F.t0) / 1000), open = NETQ.ws && NETQ.ws.readyState === 1;
  return !open ? (el >= 4 ? 'QUICK MATCH ' + F.mo.toUpperCase() + ': waking the server... ' + el + ' s (a sleeping free server takes up to ~1 min)' : 'QUICK MATCH ' + F.mo.toUpperCase() + ': connecting...')
    : 'QUICK MATCH ' + F.mo.toUpperCase() + ': looking for an open match... (' + F.ads.size + ' seen)'; }

netMode((() => { try { return localStorage.getItem('santa.netmode') || 'coop'; } catch (e) { return 'coop'; } })(), false);

// ---- THE PERF PANEL (last: everything it reads is declared above -- a const read before its declaration = a blank page)
{ const row = document.querySelector('#perf .prow');
  if (row) { const chip = NET.chip = document.createElement('div'); chip.style.cssText = 'font:700 10px/1.35 monospace;color:#5affe0;background:rgba(0,30,40,.55);border:1px solid rgba(90,255,224,.4);border-radius:7px;padding:5px 8px;display:none;white-space:pre-wrap';
    const bh = NET.bHost = document.createElement('button'), bj = NET.bJoin = document.createElement('button'); bj.textContent = 'ONLINE: JOIN (type a code)';
    const bs = NET.bSrv = document.createElement('button'); row.insertBefore(bs, row.firstChild);
    bs.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (!NETSRV.cf && NET.srv === 'robits') { bs.textContent = 'ONLINE SERVER: ROBITS (the Cloudflare one is not deployed yet)'; return; } netLeave(); NET.srv = NET.srv === 'cf' ? 'robits' : 'cf'; if (!NET.urlFixed) NET.url = NETSRV[NET.srv]; try { localStorage.setItem('santa.netsrv', NET.srv); } catch (e) {} netUi(); });
    const bq = NETQ.btn = document.createElement('button'); row.insertBefore(chip, row.firstChild); row.insertBefore(bq, row.firstChild); row.insertBefore(bj, row.firstChild);
    bq.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (NETQ.find) netQmCancel(); else netQuick(NETMATCH[NET.mode] ? NET.mode : 'ffa4'); netUi(); }); row.insertBefore(bh, row.firstChild);
    bh.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); if (NET.on) netLeave(); else netJoin(netCode(), 1); });
    bj.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); setTimeout(() => { const c = prompt('Room code (4 letters)'); if (c && c.trim()) netJoin(c.trim(), 0); }, 0); });
    netUi(); } }
if (window.JAX) Object.assign(window.JAX, { NET, netJoin, netLeave, netHostId, netIsHost, netKO, netMode }); /* debug handles */

// NO ROBOTS (04 NOROB): the perf switch -- solo vs bots, and the HOST's room setting for versus / co-op (guests are told + adopt it on their next load)
setTimeout(() => { if (typeof perfRow !== 'function') return; const b = document.createElement('button'), lb = () => b.textContent = 'NO ROBOTS: ' + (NOROB.on ? 'ON (no enemies, no hives)' : 'OFF (robots + hives)') + ((localStorage.getItem('santa.norob') === '1') !== NOROB.on ? ' -- RELOAD TO APPLY' : '');
  lb(); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem('santa.norob', localStorage.getItem('santa.norob') === '1' ? '0' : '1'); } catch (er) {} lb(); }); perfRow('ONLINE', b); }, 0);
setTimeout(() => { if (window.JAX) { window.JAX.NET = NET; window.JAX.NETX = NETX; } }, 0); /* (Santa, the multiplayer audit) a debug handle on the net state */
