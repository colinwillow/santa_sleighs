# THE BIG PUSH (Dec 23 evening to Dec 25 2026, 06:00 UTC): many workers, small finished pieces

Every worker reads this, `docs/STYLE.md` and its own `docs/areas/<area>.md` (you write that one) before anything else.
Colin has a lot of allowance to use in about a day and a half. Until now Santa Slays is mostly a port of Cyanide; this push gives it its own body: places, houses, weapons, enemies, sleighs, bases, effects. We will piece them together later.

## The one rule
**ONE SMALL PIECE, FINISHED, then the next.** Colin has seen the other way fail: "when the scope is too broad, a landscape or a level or a region, we're spread out and it doesn't have enough logical cohesion. Work modular, one smaller area at a time, do a bunch of passes on that one area, make the logic really good, the visuals really good and very unique, and then you move on, so things can Lego together."
Never a world, never a story, never a system nobody asked for. A piece stands on its own, looks finished from the player's camera, moves, reacts, breaks, and can be placed anywhere later. The biggest thing anyone builds is ONE place of 15 to 40 m.

## Where pieces live
`pieces/<area>/<id>/piece.json` + `index.js` (+ your own sheet, `.webp`). Nothing of a piece touches the game: no lines in `src/`, `index.html` or `PARTS.txt`. The game will `import()` pieces later; it shares the same Three.js.
Copy `pieces/kit/present/` to start. The contract:
```js
import { THREE, Build, C, tex, span, settle } from '../../_kit/kit.js';
export async function make(ctx) {        // ctx: { showroom, quality: 'HIGH' | 'LOW', time: 'DAY' | 'EVENING' | 'NIGHT' }
  return { root,                         // Object3D, feet at y 0, front to +z, metres
    moves: ['OPEN', 'FIRE'], play(move) {},   // what it can do, as buttons in the showroom
    tick(dt) {},                         // all motion lives here, driven by dt only (no Date, no timers): the tools step it
    hit(point, dir, power) {},           // a shot or a kick: always answer (rock, spark, ring, drop snow), break when it has had enough
    solids: [{ min: [x, y, z], max: [x, y, z] }],   // simple boxes for walking and shooting; places: also `mouths`, `spots`
    light(model) { return undo; },       // places and rooms, optional: gives whoever walks in the place's light (see below)
    time(name) {}, dispose() {} }; }     // optional: react to the time of day; free your own geometry
```
**Nobody goes black in a dark place**: a place adds no scene lights (the game would recompile everything). It returns `light(model)` instead: call it when a character enters, call the `undo()` it returns when they leave. Ready-made: `placeLight(root, { lamps, up, down })` in `pieces/interiors/_lib/actorlight.js`; at most six lamps, plus a soft fill and a warm rim.
`piece.json`: `{ "id": "nice-bellgun", "name": "THE BELL GUN", "kind": "WEAPONS", "side": "nice" | "naughty" | "any", "size": 1.1, "state": "wip" | "done", "note": "one line" }`. `size` = metres, longest side. Kinds: WEAPONS, THROWABLES, POWER-UPS, ENEMIES, VEHICLES, HOUSES, INTERIORS, PLACES, BASES, PROPS, MACHINES, EFFECTS, SURFACES, LAYOUTS. `pieces/index.json` is generated and not in git.
Weapons also return `grip: { right: [x, y, z], left: [x, y, z] | null, muzzle: [x, y, z] }` (barrel along +z, right hand at the origin). Enemies return named `parts` so they can break apart, and every state as a move (IDLE, WALK, ATTACK, HURT, BREAK).

## See it
- `node tools/piece_shot.mjs <id> out.jpg [MOVE]`: a contact sheet beside Santa in about 5 seconds, page errors and cost printed. LOOK at it (Read the picture) after every change.
- `showroom.html?piece=<id>` (live: https://colinwillow.github.io/santa_sleighs/showroom.html). That page is where Colin judges your work.

## The loop, per piece
1. **A picture.** `images/style/gear.webp`, `place.webp`, `sides.webp` are the bar. Need a design of your own? `python3 tools/paint.py images/reference/<area>/<piece>.webp "..." --ref images/style/gear.webp`. At most 4 pictures per worker in total, painted sheets included: they cost money. Ask the producer if a piece truly needs more.
2. **Shape** in flat colours: silhouette and proportions beside the picture, at the size a player sees it. Wrong here = start again, don't decorate it.
3. **Look**: big, medium, small forms; painted surfaces (`pieces/surfaces/`, see its doc) instead of flat colour; wear, snow on upward faces, bulbs, rivets, patches. Beside the picture again.
4. **Life**: idle, its moves, reaction to hits, how it breaks. Transforms fold for REAL: hinges, slides, telescopes, locks, every part inside at its true size, with a beat and a settle. Never a scale-up, never a fade-in.
5. **Critique**: look at your sheet as a stranger with a phone would. Write down the three worst things, fix them, repeat. At least 3 rounds, at most 6. Still weak after 6: set it aside, say so, go on. No filler.
6. **Lean**: merge what doesn't move, share materials, `quality: 'LOW'` drops ink and small parts. Numbers in your doc. Budgets: hand-held 6k triangles, 4 draws. Enemy 8k, 6 draws. Vehicle 20k, 10. House 25k, 12. Place 120k, 60.
7. `state: "done"`, ship, report, next piece OF THE SAME KIND, best idea first. Three great pieces beat ten okay ones.

## Rules that keep about 18 workers out of each other's way
- Work ONLY in your own folders: `pieces/<area>/`, `docs/areas/<area>.md`, `images/reference/<area>/`, `images/feedback/push/<area>/`. Need a change in the kit, the surfaces or the game? Message its owner (sessions are named by area; ListAgents shows them) or the producer.
- Push ONLY with `git add <your files>` then `bash tools/ship.sh "area: what"`. No branches, no pull requests, no force-push, no `git stash`, never `git add -A`. Push finished steps, about once per piece or every hour or two; commit locally as often as you like.
- No subagents: Colin wants to see the work in the sessions he can open.
- Sounds: recorded CC0 files only, never synthesised. The game has many already (`audio/`, `audio/CREDITS.txt`): name the one you'd use in your doc. Don't add sound files in this push.
- Nothing copied from an existing film, game, book or brand: no known characters, no known designs, no real logos. Old folklore is fine as a seed; our own twist is better.
- Everything stays tasteful for a public repo. Naughty means mean, greedy, funny; nothing sexual.
- People (families, kids, elves) are Colin's: he makes those models. Don't model humans. Robots, toys, snow and gingerbread things are ours.
- Phones: at most 16 textures per shader, no non-constant uniform array indexing, no camera shake, no big flat glow discs.
- Short tests, one headless browser at a time.

## Reports
One message to the producer per FINISHED piece (`send_message`, session_id "@parent"), at most 8 lines: id, what it is, what it does, what is weak, what you did not check, and ONE contact sheet path (`images/feedback/push/<area>/<id>.jpg`, pushed). Not one per round. Ask only when truly stuck; otherwise choose, write the choice down, go on.
Colin checks things himself on his phone: say "not checked on a phone", don't claim more.
Push before a long pause: a session can stop when the allowance runs out. At Dec 25 06:00 UTC finish the round you're in, write the handover in your area doc (what exists, numbers, what was tried and dropped, what's next), report, stop.
