# The loop, once and small (YARD)

`street.html?town=3&loop=1`, entry "One night, one present" on the start page. The order: `docs/LOOP.md`, "THE LOOP IN ONE GO". Rough first version, Dec 27, shipped unverified.

What happens, and how it is told without a word:
1. **Night.** He stands in his garage, the gate goes up by itself. Three small waves in three places along Home Street, one after the other (`NIGHT` in `assets/loop/plan.js`). One house is dark; behind its window somebody blinks with a torch.
2. **Home.** With 16 pieces in the bag, or 6 once all toys of the night are beaten, the machine whistles and rattles. Fewer than 6 after the last toy, those still lying in the snow included: a few stragglers come (`EXTRA`), so he can't get stuck. One good bag = one lamp, never two at once (`BAG`).
3. **The choice.** The machine pushes a tray out and spits two things onto it, the camera shows them side by side: the snow cannon, a present. He takes one with his hands, the other hops back into the hatch. The cannon = another night with more toys (`SECOND`), then the next bag gives the present.
4. **Day.** With the present on his arms he yawns, the light is on the chair. He sits down, the gate shuts, he sleeps with the present on his belly, the clock hits him, the gate goes up on a grey morning.
5. **The door.** The dark house still blinks. Hand button: he goes up, kicks the door, lets go of the present, turns round and walks.
6. **The light.** Seven metres away the camera goes before him: behind him the windows go on, the strings, the street lamp, a child cheers, the sun comes up. He does not turn round. He grumbles.
After that he may sit down again: another night, and no toys within 17 m of that house.

A run with a simulated thumb (`play.mjs`, not in the repo) takes about two minutes with the present, longer with the cannon. A person who looks around needs longer.

| file | what |
|---|---|
| `assets/loop/plan.js` | every number |
| `run.js` | the order of things, his walk at the door, the two pictures of the camera. `window.LOOP` |
| `waves.js` | the toys of one night (through `PL.GO.wake`) |
| `offer.js`, `tray.js` | the choice and the tray |
| `house.js` | the dark house, torch, light, lamp |

Hooks in other lanes' files, all asleep without `loop=1`: `pieces/town/index.js` (HOME: his place at the start, no Karen, no town monsters), `assets/garage/swallow.js` (MONSTERS: `S.vatRule` = what a bag is worth, what a lamp gives, nothing is saved), `assets/garage/dress.js` (HOME: no gate lever, the bag is not picked up while `S.calm`).

Film, three times as fast, played by a simulated thumb: `images/feedback/push/loop/loop_3x.mp4`, sheet beside it.

Open: with the snow cannon under sustained fire the picture goes to 200,000 to 256,000 triangles (limit 170,000; draws at most 185): the balls, the furrow and the thing itself, `assets/weapons/blizzard.js` (WEAPONS knows). Without it: at most 158,000 and 153 draws. Never more than three toys stand in the street at once (`MOST`), the fallen included.
