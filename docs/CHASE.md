# THE TRUCK CHASE (Colin, Dec 28): Roger drives, Nick is in the bed at the minigun
**Colin:** "A turret in the back of the truck, and Roger drives one of the country roads, and there's just toys, like those old Jurassic Park games where you're in the back of a truck and there's a minigun in the bed and you're mowing down things that are running after your car and you're trying to keep them from catching you. Crazy massive toys running after you, you're shooting them and pieces are falling off, and when you shoot their legs out they topple, and then more come."
Only the feeling of such a chase; own monsters, own scenes, nothing copied from any film or game.
Pictures: images/feedback/push/chase/2_upright (THE view), 1_from_the_bed, 3_roger_drives, 4_legs. Script docs/vision/gen_chase.py.

## How it plays
- View: behind Nick, over the tailgate, looking BACK. The road runs away from us. He never walks; the truck drives by itself on the country road (?country=1), Roger steers, screams, swerves.
- Left stick: Nick leans and shifts left / right in the bed (dodge). Right stick: aim, up = fire, down & hold = second thing (throw an ornament over the tailgate). Aim help as in the game. Milk button works. Gun gets hot: short pauses, it glows, he blows on it.
- **LEGS:** every giant has legs or wheels with their own strength. One gone = limps, falls back. Two gone = topples, ploughs snow, others stumble over it. That is the main trick. Pieces come off all the time, underneath: springs, cogs.
- **DISTANCE is the only life:** no health bar. Who reaches the tailgate bites a piece off the truck (tailgate, tail light, bumper, side wall, spare wheel). Kick (swipe) gets rid of him. All gone: the axle breaks, truck slides into the snow, Roger looks at him, again.
- Waves: small ones on the tailgate (gnomes, windup mice) / spider presents that jump / nutcracker on all fours / snowman rolling, grows / the tin tyrannosaur, last, fills the picture. In between a breath of 3 s with a line of Roger's.
- The road helps: low bridge that takes a head off, frozen lake that cracks, jump, log pile to shoot loose, tunnel with only muzzle light.
- Replayable, docs/ARCADE.md: road pieces and waves dealt from a seed, level, score, streak.
- For two (docs/TWO.md): one drives, one shoots. Not now, only leave room for it.
Limits: about 200 draws, 170,000 triangles, textures below 150 MB; giants at most 3 near.

## Steps
1. The truck drives itself, Nick at the gun, ONE giant (the nutcracker we have) that loses pieces and legs and topples. Film. It has to feel great already.
2. Three kinds, waves, truck loses parts, Roger's face in the mirror.
3. The tin tyrannosaur (Colin models him or we build him of tin plates), bridge and lake, score.
