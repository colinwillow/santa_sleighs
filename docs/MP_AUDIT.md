# Multiplayer audit (lane A, Dec 18)

Everything new since the Cyanide port, checked against the ported net layer (`src/11_net.js`: each phone streams its FINISHED POSE + drawn gear;
co-op enemies are owner-authoritative per zone, mirrored on the others; events for shots / blasts / deaths). Tested with **two headless clients**
(host + guest, co-op) on a local copy of the relay protocol (`server/worker.js`: join -> room_state, everything else relayed with the sender's id).

| feature | owner | before the audit | now | how |
|---|---|---|---|---|
| hero choice (Santa / elves) | A | **syncs** | syncs | the pose stream carries `c` (hero id); the far phone loads that hero for the puppet |
| clips (incl. the Gatling hold clips) | A / B | **syncs** | syncs | every bone's rotation is streamed, so any clip shows as drawn |
| hat chain (lane B's hairChains) | B | **syncs** | syncs | the hat bones are bones: streamed with the rest |
| the Gatling on the puppet | A | **missing** (remote Santa empty-handed) | **syncs** (b176) | GATM.root is gear #9 (`netGear`); the barrels spin on the puppet while that player fires |
| Gatling brass | A | local | local (cosmetic) | casings fly only on the shooter's phone; the others see the shot tracers |
| helper elves | A | local, **off online** | same (by design) | `helpActive()` is false while NET.on: the open slots are the net layer's bots |
| milk-jug grenade in flight | A | **desync** (a plain grenade) | **syncs** (b176) | `netGhostMesh('g')` draws the jug |
| jug shatter + burning puddle | A | **local** (others saw a blast only) | **syncs** (b176) | event `jg`: shards, splash, sounds and the puddle replay; a remote puddle is visual only (it burns on its thrower's phone) |
| cookies (pickups) | A | local (inherited: Cyanide never synced volt pickups) | **syncs** (b179) | the dropping phone owns a cookie and announces it ('ck': id, where, launch); a replayed smash / kill drops none; a take ('cx') removes it everywhere; count per player, TEAM total by the cookie frame in team play ('cn') |
| snowmen | A | **syncs** (positions, health, deaths) | same | Cyanide's mech mirroring; NOTE each phone runs a mirror's AI, so its snowballs are simulated per phone (Cyanide's mech rule) |
| rescue kids | A | **desync** (every phone had its own kids) | **syncs** (b176) | each phone owns the kids it puts down (near its own snowmen), streams `rk` at 5 Hz; the others draw mirrors |
| clip + balloon + float | A | local | **syncs** (b176) | the balloon + state ride `rk`; a RESCUE tap on a mirror asks its owner (`rc`) |
| collect by sleigh | A | local | **syncs** (b176) | a sleigh near a mirror claims it (`rv`): the claimer is credited, the owner sacks it |
| RESCUED counter | A | local | per player in co-op; **team total** in team play (b176) | each phone tells its count (`rn`); the chip sums teammates when the match has teams |
| sleigh (riding, autopilot, bombs, bells) | E | rider's pose syncs, **sleigh missing**; bomb blasts sync (netBoom) | needs lane E | see the list below |
| chimney | F | local; the rider's puppet is drawn at the pocket (y 480) | needs lane F | see the list below |
| present delivery / safe houses | E | **desync** | needs lane E | see the list below |

## The hook for lanes E / F (no edits to 11_net needed)
`NETX.out.KEY = () => value` (small JSON; `undefined` = not sent) rides every state message as `x.KEY`; on the other phones
`NETX.in.KEY(P, value, dt)` runs every frame for each peer `P` (its puppet is `P.model`), with `null` once that peer stops sending it.
Events: `netEv('name', {...})` from your file, received by wrapping `netEvent3` (see 09j / 12x for the pattern: handle your `m.e`, else call through).

**Lane E (05q_sleigh\*, 12w_deliver):**
1. The sleigh: `NETX.out.sl` = its pose while ridden (x, y, z, yaw, pitch, bank, + the reins / runner springs if wanted); `NETX.in.sl` draws a sleigh
   clone under that peer's puppet (hide it on null). Autopilot / call: the same stream (it is a pose).
2. Bombs: blasts already sync (netBoom); the falling ornaments / jugs / presents themselves don't. Event at release (p, v, kind) so the others draw them.
3. Bells / engine: play from the remote sleigh's speed on the far side (the same `sl` value).
4. Safe houses: picked randomly per phone, so the two phones disagree. Pick them by a seed from the building's id / position so every phone picks the
   same houses, or let the host announce them.
5. Deliveries: event (house id, chimney or door) so a delivered house lights up on every phone; the PRESENTS count per player (or a team total, as
   the RESCUED chip does).

**Lane F (05zz_chimney):**
1. While a player is in the chimney / pocket, `NETX.out.ch = 1`; `NETX.in.ch` hides that peer's puppet (or draws it at the house's door), so they
   don't hang in the sky at y 480.
2. The squeeze (the bulging chimney) is local only; an event at the start (`ch`, house id) would let the others see the bulge.
