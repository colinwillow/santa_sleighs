// ================================================================ HELPER ELVES (SANTA b124, his: the elves are "both playable and helper bots -- get them ready for
// anything"). Offline (no online room, no bot match) the bots are the ELVES ON YOUR SIDE: Cyanide's CO-OP bot mode (12_bots: your team, the enemies are their
// targets, seen from 48 m; with nothing to fight they escort you 4-9 m off; allies never hurt each other), its seats taken by the RED + BROWN ELF -- or the
// other elf + SANTA when you play an elf. Their name tags carry their names. Wraps 12_bots (botWant / botTeamOf / botTeams / botMake), never edits it.
// HELP.n = how many (perf PLAYER & MOVES: HELPER ELVES 2 / 1 / OFF); OFF = Cyanide's own BOTS row (free-for-all) again.
const HELP = { n: (() => { try { const v = localStorage.getItem('santa.helpers'); return v === '0' ? 0 : v === '1' ? 1 : 2; } catch (e) { return 2; } })(), pool: ['elf_red', 'elf_brown', 'santa'], loading: {} };
function helpActive() { return HELP.n > 0 && BOT.match == null && !(typeof NET !== 'undefined' && NET.on); }
function helpIds() { return HELP.pool.filter(id => id !== charId && CHARS_ALL.some(c => c.id === id)).slice(0, 2); }
/* the seat's hero: its rec once loaded (null = wait; 12 botMake tries again next frame); loads it on demand, outside the title */
function helpRec(i) { const id = helpIds()[i % Math.max(1, helpIds().length)]; if (!id) return null; const R = RECS[id]; if (R && R.act && R.act.idle) return R;
  if (!HELP.loading[id] && !selecting) { HELP.loading[id] = 1; const d = CHARS_ALL.find(c => c.id === id); try { loadChar(d).then(r => { if (r && typeof wuHero === 'function') return wuHero(r); }).catch(e => console.warn('[helpers] load', id, e)); } catch (e) { console.warn('[helpers]', e); } }
  return null; }
setTimeout(() => {
  if (typeof botWant === 'function') botWant = (f => function () { return helpActive() ? HELP.n : f.apply(this, arguments); })(botWant);
  if (typeof botTeamOf === 'function') botTeamOf = (f => function (i, n) { return helpActive() ? BOT.youTeam : f.apply(this, arguments); })(botTeamOf);
  if (typeof botTeams === 'function') botTeams = (f => function () { const r = f.apply(this, arguments); if (helpActive()) BOT.pve = true; return r; })(botTeams);
  if (typeof botMake === 'function') botMake = (f => function (i) { const prev = BOT.recFn; if (helpActive()) BOT.recFn = helpRec; let B; try { B = f.apply(this, arguments); } finally { BOT.recFn = prev; }
    if (B && helpActive() && B.rec && B.rec.def) { B.name = B.rec.def.name; B.helper = true; B.tagDirty = 1; } return B; })(botMake);
  /* a helper (re)spawns BESIDE you (2.5-4 m to your side / behind), not round the level's spawn point */
  if (typeof botSpawn === 'function') botSpawn = (f => function (B) { if (!(helpActive() && B && B.helper !== false && BOT.spawnFn == null)) return f.apply(this, arguments); const P = player;
    BOT.spawnFn = () => { const side = B.i % 2 ? 1 : -1, a = P.yaw + Math.PI + side * .9, r = rand(2.5, 4), x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r; return [x, Math.max(P.pos.y, groundUnder(x, z, P.pos.y + 2)), z]; };
    try { return f.apply(this, arguments); } finally { BOT.spawnFn = null; } })(botSpawn);
  /* switching HELPERS on / off with bots out: the wrong kind are dropped (12 botsTick refills the seats) */
  setInterval(() => { try { if (!BOT.list.length) return; const want = helpActive(); if (BOT.list.some(B => !!B.helper !== want)) { while (BOT.list.length) botFree(BOT.list.pop()); BOT.teamN = -1; } } catch (e) {} }, 500);
  if (window.JAX) window.JAX.help = { HELP, active: helpActive, ids: helpIds, list: () => BOT.list.map(B => [B.name, B.team === BOT.youTeam, B.down ? 'down' : 'up', +B.pos.distanceTo(player.pos).toFixed(1)]), pve: () => BOT.pve };
  if (typeof perfRow !== 'function') return; const b = document.createElement('button'), l = () => b.textContent = 'HELPER ELVES: ' + (HELP.n ? HELP.n + ' (the elves on your side, offline: co-op vs the enemies)' : 'OFF (the BOTS row: free-for-all)'); l();
  b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); HELP.n = HELP.n === 2 ? 1 : HELP.n === 1 ? 0 : 2; try { localStorage.setItem('santa.helpers', String(HELP.n)); } catch (er) {} l(); }); perfRow('PLAYER & MOVES', b); }, 0);
