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

## Idea: DOWN THE CHIMNEY (his, Dec 17 -- not decided, not built)
A bit of a Santa simulator: land on a roof, go DOWN THE CHIMNEY and inside the house, in real time, no loading. Houses stay small and simple
outside but are BIG inside (a magical, beautiful Christmas interior). Watch Santa squeeze down the chimney, the chimney bulging around him.
A bad house: drop a bomb down the chimney and the monsters come running out -- or go in and BUST OUT through a wall.

How it can work (the "cave plane" trick he has seen is a portal):
- POCKET INTERIORS: each interior is built somewhere out of sight (under the city, say) at its own big scale. Going down the chimney is a seamless
  swap during the squeeze: the camera is inside the chimney with him, so the jump to the pocket can't be seen. Coming up the chimney = the reverse.
- WINDOWS from outside show the inside without it existing there: an INTERIOR-MAPPING shader (a fake room behind the glass, the trick big
  open-world games use for city windows) or a live render of the pocket room through the window. Small outside, big inside, both true.
- BUST OUT: break an interior wall and you come out through the matching outside wall, its gingerbread chunks blasting outward.
- THE SQUEEZE: the chimney is a soft mesh that bulges around Santa as he slides (a vertex bulge that follows him), plus a stuck-wiggle and a pop.
- A first slice would be ONE house: chimney in with the squeeze, one Christmas room (tree, fireplace, stockings, milk + cookies), out by the chimney
  or by busting a wall.

## Idea: COZY INTERIORS + TIPTOE (his, Dec 19 -- not decided)
He's excited to see the INSIDE of houses: go down the chimney into a cozy Christmas room. Fireplace (a real fire), stockings on the mantel,
a lit Christmas tree with presents under it, string lights, milk + cookies, snow outside the windows. PARENTS + KIDS inside: asleep upstairs,
or by the fire. Ideas he floated:
- TIPTOE: inside a good house you have to be QUIET. Sneak to the tree, leave the presents, eat the cookies, get back up the chimney without
  waking anyone (creaky floorboards, a sleeping dog, a kid peeking down the stairs). A wake-up meter, not a fail screen.
- PARENTS TURNING INTO MONSTERS: a house that looks cozy but isn't. The parents turn as you sneak, and tiptoe becomes a fight, ending in
  busting out through a wall (a fracture house, lane G).
- Interiors should be breakable later, with lane G's fracture tool (furniture, trees, walls).

## Brainstorm: modes + keeping it fresh (not decided; he isn't sure yet what scores count toward)
The core verbs: SLAY monsters, DELIVER presents, RESCUE kids, all on one night. Ways to scale it so it doesn't get old:
- THE NIGHT AS A RUN: a clock to dawn. Each night is a new mix of good / sieged / cursed houses, and it gets harder the more nights you
  survive (v1's DAWN idea). Score = kids + presents + monsters; a "perfect house" bonus for a silent delivery.
- HOUSE TYPES change what a house asks of you: SAFE (tiptoe delivery), SIEGED (monsters outside: clear them, then deliver), CURSED (the
  family turned: bust in, fight, rescue the kids), NAUGHTY (coal + a bomb down the chimney).
- CO-OP ROLES: one flies the sleigh and catches balloon kids, one on the ground; or both inside one house, one keeping the family asleep.
- VERSUS: two Santas race for the same houses (steal deliveries, pop each other's balloons), or Santa vs Krampus team play.
- BOSSES on some nights: the abominable snowman, a giant gingerbread house that walks, Krampus.
- PROGRESSION: cookies buy Gatling upgrades, sleigh parts, suits (FROST SANTA); new elves join after rescues.

## Idea: NAUGHTY vs NICE, two factions (multiplayer) -- his, Dec 19, not decided (he liked all of it; via lane D)
- NICE: Santa + the elves. Deliver presents to safe houses, rescue kids by balloon, slay monsters.
- NAUGHTY: evil elves + other nefarious Christmas characters ("our own kind of twist", nothing copyrighted). They steal presents (from
  houses, or from the sleigh's sack mid-flight), curse houses (lights out, the parents turn into monsters), pop the rescue balloons (already
  a switch in 12x_rescue), and SUMMON monsters around a house (spend stolen presents / coal).
- Shooter AND strategy through ROLES. Nice: sleigh pilot, gunner, ground rescuer. Naughty: fast thief, summoner (spawns waves, like
  Cyanide's zombies mode), brute = play AS a monster (the snowman already has the full hero clip set).
- Score: a tug of war over houses, each lit (delivered / saved) or dark (robbed / cursed); dawn ends the night, more lit houses wins.
  Bots fill empty seats.
- Cheap first version: 2v2, Santa + an elf vs two snowmen (every model exists). Next: evil elves as dark recolours of his two elves.
- "Naughty" has a double meaning he likes (in the spirit of his haggard, cigar-smoking, milk-and-cookies "bad Santa"): a cheeky
  naughty-side character, under the CONTENT.level rule: implied only, clearly adult, off on iOS.
- Lore + copyright: Krampus (Alpine), Belsnickel (German) and Jack Frost (English) are centuries-old folklore, free to use; only specific
  film designs are owned. Avoid the Grinch (Dr. Seuss, copyrighted). He'd rather invent his own villains; folklore is just inspiration.

- THE NAUGHTY METER (his, Dec 19): "when you break a bunch of houses, kill a bunch of people, you become more naughty, maybe you
  transform ... basically GTA but Santa style."
  - Rises with naughty acts: wrecking houses (lane G fractures), hurting townsfolk / gingerfolk, stealing presents, shooting up safe
    houses. Falls with nice acts: deliveries, balloon rescues, kids cheering, cookies left alone.
  - Like a GTA wanted level, the town fights back in stars: lights go out and doors lock, kids run from you, then enforcers (elf patrol /
    workshop security / reindeer cavalry, his to design), and at the top a big hunter.
  - You TRANSFORM by tiers: Santa's look goes darker (soot, a black coat, glowing eyes, the cigar burning red, horns at the top), with naughty
    perks (more damage, summon monsters, presents turn to coal bombs) and costs (no deliveries, safe houses close).
  - Ties into Naughty vs Nice: a player whose meter tops out crosses to the naughty side mid-game. Single player: free-roam sandbox chaos.

## Idea: BRING CHEER -- decorate to drive the evil out (his, Dec 19, spitballing, not decided)
"we could be trying to bring cheer to an area ... maybe it's all dreary ... you put Christmas lights up, you put decorations ... that's what
wards off the evil anti-Christmas guys ... tools and weapons that brighten up an area and put off beacons ... snow machine ... Christmas
lights ... glitter bombs."
- Each street / block has a CHEER level: dreary (dark, grey, no lights, monsters spawn) -> festive (lit, decorated, monsters stay away).
  Like territory: lit blocks are safe ground. It ties into the lit-vs-dark houses (XLIGHTS states) and the Naughty vs Nice tug of war.
- CHEER TOOLS (weapons that decorate instead of, or as well as, kill):
  - a LIGHT GUN that shoots strings of Christmas lights onto eaves / lamp posts (XLIGHTS.addString at the hit point)
  - a SNOW MACHINE / snow cannon (fresh snow over grime; slows monsters, builds snowbanks)
  - GLITTER BOMBS (a sparkle blast that stuns, and leaves a glitter patch that keeps evil out)
  - an ornament / wreath launcher, a tinsel whip, candy-cane stakes (beacons)
  - a BEACON: a giant lit tree or star you plant; a ring of cheer around it wards off monsters, and naughty players try to knock it down
- Naughty side: lights shot out, decorations torn down, a gloom spreads back (cursed houses go dark first).

## Not decided yet (his call)
- What ends a night (v1's idea was DAWN as the clock), and the win / fail.
- Scoring: kids rescued, presents delivered, monsters slain, cookies.
- Co-op roles (v1: one drives the sleigh, one guns) and versus modes.
- The new world: a Christmas take on the city with sieged + safe houses, laid out for this loop.

## Build order (each a small slice)
1. Gatling (model + weapon joints, then the weapon). 2. The sleigh flight (jet controls, the sleigh model, get on / off).
3. Sleigh autopilot + bomb drop. 4. Balloon rescue (kid stand-in, carabiner, float, collect by sleigh).
5. Safe houses + present delivery. 6. Menu art + the new world around the loop.
