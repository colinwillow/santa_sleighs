# SANTA SLAYS v2 -- the game (his words first, Dec 17)

## The world
A haunted, dystopian Christmas: Cyanide's neon city under snow, overrun by snow monsters. Santa (no-coat, Gatling, cigar, milk-drunk)
fights through it on foot and from the sleigh. His elves are playable or fight beside him as helper bots. Cookies are the collectible;
milk jugs are the grenades (thrown like Molotovs).

## The loop: RESCUE + DELIVER, in the same night
His idea: "sometimes there's children that need rescuing ... and some places where the parents and kids are inside and there's nothing
wrong, so you drop presents off there -- that way you can kind of do both."

Two kinds of house:
- **SIEGED houses**: snow monsters camped around them, children trapped or wandering outside. Fight on the ground and rescue the kids.
- **SAFE houses**: lit windows, a family inside, nothing wrong. Deliver a present.

### Rescue = the BALLOON CARABINER
"Do you throw them in your bag? But your bag has presents in it." So, instead: walk up to a child, press a button, and Santa clips a
little carabiner with a balloon onto them and tosses them up. The balloon floats the child up into the sky. You keep shooting the monsters
on the ground. Later you come round in the sleigh and fly through the floating children to collect them.
- Stand-ins first: a simple child model, a balloon on a string, a carabiner snap sound, and a slow rise that sways in the wind.
- The kids hang at a safe height (above the monsters' snowballs?) until collected. A ring or beacon shows where they are.
- Open: can monsters pop balloons? Is there a timer before a balloon drifts away?

### Deliver = drop presents at safe houses
From the sleigh: drop the present (the same drop as the sleigh's bombs), down the chimney or onto the doorstep. On foot: run it to the door.
A delivered house lights up and the family cheers at the window; cookies pay out.
- Open: is a chimney drop a skill shot (bonus) and a doorstep drop the easy version?

## The sleigh: Cyanide's JET BIKE controls (not v1's 3-D flight)
His: "much closer to Cyanide, how the jet bike flies."
- LEFT STICK: push forward / back / left / right to fly those ways (Cyanide scheme A: y = forward / back, x = turn).
- RIGHT STICK: hold = climb, pull down = sink; push UP = start shooting, and you can move your thumb down while shooting.
  (Cyanide's scheme A: right thumb held = elevator up, let go = slow sink, its x = strafe, pushed up = shoot, pushed down = sink faster.)
- DROP BOMBS off the sleigh (Cyanide's jet had the bomb drop planned): ornament / milk bombs on monsters, presents on safe houses.
- AUTOPILOT: set it to fly forward on its own, get out, walk around on it or jump off, and fight with the Gatling. Call it back to get on.
- Built from Cyanide's cut jet part (`05q_jet.js` in jax), re-skinned as the sleigh (v1 `models/sleighs/sleigh_01.glb`) + reindeer.
  v1's flight feel, ropes and crashes are reference only.

## Santa's weapon: the GATLING
v1's snowflake minigun (`v1/models/weapons/guns_rigged.glb`): spin-up, a long belt, the barrels spinning, huge rate of fire. It tears
blocks apart fast (v1 lesson 7: a house should come down in seconds). Held on his weapon joints. It's his signature, so it should look and
feel heavy.

## Not decided yet (his call)
- What ends a night (v1's idea was DAWN as the clock), and the win / fail.
- Scoring: kids rescued, presents delivered, monsters slain, cookies.
- Co-op roles (v1: one drives the sleigh, one guns) and versus modes.
- The new world: a Christmas take on the city with sieged + safe houses, laid out for this loop.

## Build order (each a small slice)
1. Gatling (model + weapon joints, then the weapon). 2. The sleigh flight (jet controls, the sleigh model, get on / off).
3. Sleigh autopilot + bomb drop. 4. Balloon rescue (kid stand-in, carabiner, float, collect by sleigh).
5. Safe houses + present delivery. 6. Menu art + the new world around the loop.
