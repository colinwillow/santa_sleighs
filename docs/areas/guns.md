# ALL GUNS HAVE TO FEEL LIKE GUNS (Colin, Dec 28): what we have

**State, Dec 28 (build 404, shipped unverified). What was mended, against the table below (that is how it was BEFORE):**
- The mounted guns of the sleigh and the titan (twin, small) have ONE running roar: `assets/fx/roar.js`. Shots, a low blow, a crack, a start, a tail, the motor up / running / down, cases. **One number per layer: `LAYER`; pitch and weight per gun: `GUNS`.** It ends the moment he lets go, reloads or the game stands still. In the game now 2 to 4 dB under the shotgun's loudest blow, but without a pause (before: 23 to 26). The truck's gun belongs to the chase; its lines are handed over.
- Candy Gatling: the same roar, higher; every round kicks, long fire, smoke, motor loud up and down.
- Bauble and wreath launchers: fire, smoke, a kick that pushes him, latch and spring; the wreath's hit is a real blast that throws whoever stands within 1.8 m (the direct hit is as strong as before).
- Clock cannon: a crack on top. Crossbow: string, limbs, ratchet.
- Muzzle fire (`assets/fx/muzzle.js`) on all of them, `fire: [how strong, how far to the sides, length of the gun in metres]` in `list.js`. **Colin, Dec 28** ("two muzzle flashes ... the longer ones are just too much ... I like them going outward and I want a little bit of one going forward"): one fire of rolling balls, no torn tongue; short flames out of the sides, others every shot; forward at most half the gun; never wider than 15 % of the picture (minigun), 13 % the others. Place and direction are the barrel as it is drawn in that picture (`BK.fires()` is the last thing in `ARM.step`), so it stays on the mouth through the kick.
- Fire balls near the camera are drawn lumpy, shaded and tearing open (`rough()` in `assets/weapons/fx.js`); all blasts through that file have it. `flash` and `jet` there are rows of such balls. Small blasts (1 to 3 m): more and smaller balls (`boom.js`).
- The gun sounds are final (Colin, Dec 28: "all the sounds were good").
- Not touched, Colin decides whether they go: sewing machine, tape gun.


"Tink, pink, mini sounds ... The guns need to be big, loud and effective: recoil, shock, sounds, muzzle flash, smoke, mechanical noises, wind down, charge up."
Measured from the files as the game mixes them (volume, speed, layers), one shot. **Quieter** = loudest tenth of a second against the shotgun; 10 dB less sounds about half as loud. **Low** = share of the energy below 200 Hz. Read from the code, not heard on a phone.

| gun | quieter | low | sound files | recoil | muzzle fire | smoke | mechanics | a hit | |
|---|---|---|---|---|---|---|---|---|---|
| **SHOTGUN** (yardstick) | 0 | 45 % | sg_shot + sg_low + xboom + echo, 1.2 s long | whole body, pushed back | big | yes | open, cases out, in, shut, cock | he flies, holes, splinters | good |
| automatic rifle | 5 dB | 25 to 29 % | ar_shot, sg_low every third, echo at the end | shoulder, small | middle | a little | magazine out, in, bolt | flesh, stagger | good |
| belt gun | 5 dB | 27 to 35 % | mb_shot, sg_low, own echo | strong, pushes him | middle | yes, hot barrel | lid, chain, bolt | flesh, stagger | good |
| fat pistols | 3 dB | 32 % | fp_shot, a little sg_low, echo | arm up | middle | little | magazine out, in, slide | flesh | good |
| snow cannon | 3 dB | 35 % | sc_shot + sg_low | yes | snow, on purpose | snow | motor up and down | freezes, bursts | good |
| clock cannon | 3 dB | 76 % | ob_bang + sa_thump + a bell on top | arm far up, pushed | middle | yes | clack, clack | he flies | nearly: a bang without a crack, and the bell makes it small |
| wreath launcher | 8 dB | 76 % | launch + sa_thump | pushed a little | small | none, a few leaves | hardly any | weak: flesh, thump, no blast | WEAK |
| bauble launcher | 9 dB | 73 % | launch + sa_thump | pushed a little | small | none, a few crumbs | hardly any | glass burst | WEAK |
| crossbow | 11 dB | 60 % | rs_snap + sa_thump | hardly | none, right for it | none | snap | pins him with ice | middle: string and bolt are missing |
| candy Gatling | 17 dB | 67 % | mg_b loop at .6 | next to none | small | none | spin up, spin, spin down, all at .3 or less | small slap, small paper crumbs | VERY WEAK |
| sewing machine | 11 dB | 3 % | pistol_shot + ms_clack | next to none | tiny | none | clack | very small | VERY WEAK, "tink" |
| tape gun | 19 dB | 0 % | rs_snap alone | none | none | none | none | tape sticks to him | VERY WEAK, "tink" |
| minigun on the truck | 23 dB | 34 % | gat_shot at .34, .04 s long | gun 3 cm | was small, new kit ready | none | spin, cases | limbs come off | VERY WEAK in sound |
| the sleigh's gun in the street | 23 dB | 34 % | the same at .34 | none | small | none | a drill | snow, splinters | VERY WEAK |
| titan: twin gun | 23 dB | 38 % | the same at .34 | barrel 10 cm | one tongue | none | cases | sparks | VERY WEAK in sound |
| titan: small guns in front | 26 dB | 33 % | the same at .26 | none | one tongue | none | none | sparks | VERY WEAK |
| titan: rocket | 8 dB | 64 % | launch + sc_shot | strong | tongue backwards | yes | latch | big explosion | good, could be louder |

Cyanide beside it (each file at full volume): pistol 3 dB, rifle 4 dB, automatic 5 dB, machine gun loop 13 dB, launch 12 dB quieter than our shotgun. Its shots are long (.3 to .8 s); of ours only the shotgun's is.

What it comes down to:
1. All four mounted guns (truck, sleigh, both of the titan) use one short recording, .04 s long, at a third of its volume. One sound for all four, built like the shotgun (crack + low blow + body + echo), mends four guns at once.
2. The candy Gatling plays a loop that is 17 dB under the shotgun; it could get the belt gun's way: every round its own shot, a low blow every third, the echo at the end, motor up and down loud.
3. Not guns, left out: toaster, grapple, snowballs, throwing star, bag, all blows by hand.
Muzzle fire for all of them: `assets/fx/muzzle.js`.
