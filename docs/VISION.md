# THE DIRECTION (Colin, Dec 24). Read this before anything else.

## FANTASTIC FIRST, LOGIC LAST (Colin, Dec 28)
His words: "I try to make it too logically coherent ... most video games are so fantastical, the story is just a loose threading ... I have a hard time bending that ... I want this game to be fantastic as fuck, very very fun, crazy, flashy, show, wild, mixed in with the low doldrum calmness ... I want the action to be really fun ... fast flying dynamics ... maybe a little bit of shock, like shooting a reindeer, and then silly stuff like the strip club and his humor."
So: nobody asks "why would that be there" or "how would that work". The question is: is it fun, fast, big, funny? A reason may come afterwards in half a sentence, or never. Santa himself is the calm in it: the crazier the picture, the less he is impressed. Workers: if you are about to tone an idea down because it isn't plausible, don't.

**Dec 26: the game starts and grows out of ONE place, the workshop under his garage: docs/WORKSHOP.md. The town around it: docs/MAP.md.**
Status: **Santa Slays is paused.** This is Colin's spitballing plus concept pictures, not an order to build. Pictures: `images/feedback/push/vision/` (drawn by `docs/vision/gen.py`). He has not picked any yet.

## In one sentence (Colin, Dec 26)
Santa hates Christmas, and nobody is better at it. Calm and cozy, then completely insane, then calm again. More: top of docs/STORY.md.

## In his words
> "I wanted to be a completely different game. Right now it's just cyanide with a shitty twist."
> "as close to realistic ... not photo realistic ... a nice cozy neighborhood"; "modelled after real houses, real homes with Christmas lights ... very cozy and good and warm"

## The name (Dec 24)
Colin's favourite: **Silent Night Shift** (possibly "Silent Night Shift: A Santa Story"). Not final: nothing is renamed, and no logo or loading screen carries a name yet. Santa Slays is only the working name: it is a registered US trademark for online games (no. 7429797, another owner), so not for release. No exact match for Silent Night Shift was found on Steam, in the App Store search or among US trademarks; "Night Shift" alone has several owners, one of them in a class with games and toys. A lawyer should look before release. Another idea from Colin, Dec 25: **Sleigh Daddy** ("kind of a funny name").

## The tone
A washed-up, slightly drunk-on-milk Santa who secretly holds a grudge against Christmas and does the job because he should. Milk bottles and cookies everywhere. Naughty jokes are implied only, everyone clearly adult, behind `CONTENT.level`.

**DECIDED (Colin, Dec 24): "Yes, toy shop it is."** The direction is the creepy clockwork toy shop, as in `images/feedback/push/vision3/`. Santa Slays stays paused until characters and game loop are settled.

## THE LOOK (Colin's style picture, Dec 24; described, the picture itself is not ours)
> "weird ... charmingly dystopian bad Santa ... really pushing the exaggerated interesting features"
> "weird, crazy mechanical, fantastic, somewhat creepy but charmingly creepy, stylized exaggerated toy shop"

- Drawing: flat cel shading, hard-edged shadow shapes, two or three tones, thin black ink lines, glossy blocky highlights. Dirty teal-green shadows, sickly white tube light, one hard teal rim light; mustard yellow and worn red are the only strong colours. No holograms, no pink neon.
- Faces: heavy lids, bored, unimpressed. Proportions pushed hard (forearms, noses, chins, boots).
- Content: a clockwork toy shop gone wrong. Wind-up keys, porcelain faces, glass eyes, jack-in-the-boxes, tin, bellows, puppet strings, tape. "Santa sitting in his area" is too tame (his words on round 2): the machine is the star.
- Producer's suggestion, not decided: the neighbourhood stays normal and cosy, and the toy machinery breaks into it. The contrast is the joke and the scare.
- Pictures: round 2 = the drawing style (`images/feedback/push/vision2/`), round 3 = style plus weird content (`vision3/`). Round 1 (`vision/`) is only for the story beats; its painted look is out.

## Characters (proposals, Dec 24; Colin has not chosen yet)
`images/feedback/push/characters/`, front view, arms out, plain background, meant as input for his Tripo models: Santa redrawn, elf mechanic, the old man, present monster, tin soldier, carol singer. The three toys are hard-edged and could be modelled by us instead.

## THE MACHINES: a tinkerer's garage, not a laboratory (Colin, Dec 25)
Colin: "old-school retro but also like they're doing inventor stuff ... mechanical things popping out, big boosters ... retro futuristic, just little contraption mechanical stuff. I love that vibe for this game." He named a clay-animated inventor and his dog, and the scientist with the time-travelling car, as the FEELING he means. Take the feeling only: never their characters, machines, vehicles or scenes.
What it means here:
1. Somebody BUILT this, at home, over forty years, out of what was lying around: a toaster, a bicycle chain, a vacuum cleaner, a hair dryer hood, an egg timer, garden hose, a record player, a typewriter, brass and Bakelite, one wrong screw. You can tell what every part used to be.
2. Big effort, small result. A machine with nine steps butters a cookie. Or the other way round: a small hatch, and something far too big unfolds out of it.
3. You SEE how it works: lever, cable, cog, ball, flap, bell. One thing sets off the next, slowly enough to follow with the eye. No screens, no holograms, no magic glow. Lights are bulbs, dials and tubes.
4. It nearly works. It coughs, sticks, needs a kick, does one thing too many, and is terribly proud at the end (a little bell).
5. Everything has a rhythm: wait, click, wait, then all at once. The pause before is the joke.
6. The naughty side has the same machines, but nobody knows any more who built them, and they go on working without anybody.
Colours, ink lines and dirt stay as they are. It is not neon cyberpunk and not polished steampunk with goggles on everything.

## The opening (about five minutes)
**Newer and fuller (Colin, Dec 24, evening): `docs/OPENING.md` with a storyboard. Where they differ, that one wins.**
1. It is just a neighbourhood. Fly in, land, walk through yards. An old man yells at him. Maybe stealth. Nothing strange.
2. The first monster. Santa reacts ("what the hell"), no real cutscene.
3. It comes slowly and teaches the controls one at a time: evade (swipe), block (hold), punch, throw the milk he was drinking.
Explaining happens in the game (Santa's voice, the monster's slowness), never as text boxes.

## Neighbourhood
Real homes in ordinary rows, believable size, warm lights, toon shaded. Not block houses, not crooked "Christmas" houses. He preferred the earlier destructible houses that looked like houses. "Two scale" idea: tiny from the sleigh, full size when landed; not worked out.

## Still Cyanide, to be replaced
- Studio logo intro (`splash.js`, `images/splash/majia_*.mp4`): made in Cyanide's robot-arm room.
- Loading screen (`index.html` #load and the emblem, `images/ui/loading_word.webp`): triangle, neon frame, word, bar. The painting behind may stay for now; he doesn't love it.
- Character selection (`src/08_select.js`, title_* images, select_btn, select_title_neon): robot arms, neon arrows, "CHOOSE YOUR BADDIE".
- Music (`audio/music/chopped_classical_funk.mp3`) and part of the sound effects.
- The old city generator is still in the code (`src/01_world.js`, `src/02_mega.js`), though the game starts in our street.

## What he does not like in our own work
- New bullet sounds and how the bullets look. The present on Santa's back. The guns' design, and how he holds them ("horrendous").
- The irregular Christmas buildings ("gross").
- Slow motion under 20 fps is not fixed (plan in `docs/areas/stocky.md`).

## How to build it when he says go
One alley-sized place at a time (Cyanide's alley is the measure): one house, its yard, a bit of street. One worker on it, many passes, smooth on his phone, then the next.
