# THE DIRECTION (Colin, Dec 24). Read this before anything else.
Status: **Santa Slays is paused.** This is Colin's spitballing plus concept pictures, not an order to build. Pictures: `images/feedback/push/vision/` (drawn by `docs/vision/gen.py`). He has not picked any yet.

## In his words
> "I wanted to be a completely different game. Right now it's just cyanide with a shitty twist."
> "as close to realistic ... not photo realistic ... a nice cozy neighborhood"; "modelled after real houses, real homes with Christmas lights ... very cozy and good and warm"

## The tone
A washed-up, slightly drunk-on-milk Santa who secretly holds a grudge against Christmas and does the job because he should. Milk bottles and cookies everywhere. Naughty jokes are implied only, everyone clearly adult, behind `CONTENT.level`.

## The opening (about five minutes)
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
