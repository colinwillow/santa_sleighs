# THE TRAILER (Colin asked, Dec 28; first cut)
**Colin:** "film some momentous scenes, a few little segments, and stitch it all together to highlight ... the more interesting parts, whether it's game mechanics, weapons, dynamics, strip club, characters, buildings, cars, shop, house, cookies, bag ... in an interesting way to showcase a little game trailer."

**Idea:** calm, then completely insane, then calm again. The joke is his face: the world explodes, he is mildly annoyed. 60 to 80 seconds, sideways 1920x1080, 30 pictures a second. Everything is really filmed in the game, nothing drawn, no helper UI in the picture (buttons off).

| time | what | sound |
|---|---|---|
| 0-3 | black, only the sound of snow and a bag dragged through it | wind, bag |
| 3-13 | CALM: long slow pictures. Snowy street, lamp. He drags the bag past, small in the picture. His face, cigar. Garage: machine puts the cookie into his mouth, milk | wind, a crackling radio with the lounge music |
| 13-17 | Karen: "Morning, Nick!" He: grumble | their voices |
| 17-19 | something small with yellow eyes stands in the snow. He looks. Pause. Dead silent | nothing |
| 19-48 | INSANE, cut on the beat, 0.4 to 1.8 s a shot, getting faster: gate up, shotgun kick with flying hat, boxing gloves send toys flying, cane whirl, slam with snow wave, double pistols in the air, snow cannon freezes and bursts one, toy army of 80, Molotov, nutcracker bursting into pieces, bag as parachute; jet car unfolds and lifts off, drift on ice, jump over the gorge, plow through a crowd, truck, rocket sleigh low over the roofs | the brawl music, real game sounds |
| 48-52 | hard cut to QUIET: the club. He sits at the bar with a milk. Gloria on stage waves. He nods once | club song, muffled by nothing, simply lower in the mix |
| 52-62 | INSANE again, shorter and bigger: three or four of the very best shots, each larger than the one before; he walks away from an explosion and lights the cigar on something burning | music at its loudest |
| 62-72 | CALM: grey morning, he leaves a present at the dark house, walks off, behind him all the lights come on, a child cheers, he grumbles | only wind, the child, the grumble |
| 72-76 | neon sign SILENT NIGHT SHIFT flickers on, one letter keeps failing | buzzing |

**Filming rules**
- Fixed time steps (every picture drawn at 1/30 s), full sharpness (density 1 at 1920x1080 or better), best quality of everything (near models, no far versions in front).
- A film camera of its own, not the game camera: low, close, wide for action; long and still for calm. Every action shot reads in half a second: one thing, in the middle, from left to right OR right to left, neighbours in the cut alternating.
- Start a shot in the middle of the movement and cut before it ends.
- Real mechanics only, no cheating with things the game can't do. Showing off the best try out of ten is not cheating.
- Sound: every sound the game wants to play is written down with its time (hook in assets/sound.js) and mixed from the same files afterwards. Voices never faded or muffled.
- Look at every shot enlarged before it goes in: hands, faces, holes, things passing through each other. Bad shot = out, however good the idea.
- The club: funny and covered, as in docs/CLUB.md.
- No name of another game, no store badge, no date. The name on the sign is a working title.
- Shots are kept in full with their recipe (address, script, seconds), so that they can be filmed again when something looks better: tools/trailer/shots/*.mjs. Films themselves NOT all into the repository: only the finished cut (under 40 MB) and a contact sheet.
