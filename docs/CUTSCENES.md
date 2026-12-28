# HOW WE MAKE A CUT SCENE (Colin's idea, Dec 28; trial with THE HATS)
**Colin:** "Storyboard the beats, make images with the image generator of the beats, then animate the images with something like Kling or Seedance to get the literal movement, and then have Claude rebuild the movement with the actual in-game rigs and characters. I've also seen people do this for game character motions: a move, a jump, a flip, an attack."
1. **Beats** in words, one line each (who, what, camera).
2. **Storyboard:** one picture per beat, with the real character sheets and a real picture of the place as reference. Colin says yes here, it is cheapest here.
3. **Moving reference:** first and last frame from the storyboard, 5 s, lowest resolution. Colin's Suno account has the video models (Kling 4.5 at 480p: 15 credits a second; first and last frame are kept exactly). SPENDS HIS CREDITS: only with his word, price first.
4. **Rebuild:** read the film frame by frame (key poses, their seconds, weight, pauses), set these poses on our rig, then check side by side at the same second. The film is a reference for timing and poses only, never shipped.
5. **In the game** with camera, light, sound.
The same for single moves: hit, flip, throw, with a side view and a front view.

## THE HATS
images/feedback/push/hats/1..6.jpg, storyboard.jpg (docs/vision/gen_hats.py). Sound images/feedback/push/dark/1_hats.mp3.
1 wide, Roger rummages, Nick under the sleigh. 2 he opens the next drawer, stops. 3 over his shoulder: hats, 46, 45, 44. 4 he looks into his own: 47. 5 "Nick?... What's this?" 6 "Laundry." Boot shuts the drawer, Roger pulls the hat down over his eyes.

**State Dec 28:** the first version (23 s, screws, boot) is gone from the game. Version 3 plays, see below.

**VERSION 3 COUNTS: docs/BEATS.md, 9.85 s, no boot, no slam, no plate (Colin).** Version 2, only for history: images/feedback/push/hats/animatic.mp4, 22.9 s (tools/trailer/cuts/hats_animatic.py). Start of each picture: 1 rummages 0.0 | 2 next drawer 2.2 | 3 hats 3.6 | 3b 44 burnt, 45 bitten, 46 stepped on, EMPTY PLACE already labelled 47: 5.3 | 4a hat off 7.9 | 4 his own: 47, push in 8.8 | 4b only the eyes 10.6 | 5 "Nick... what's this?" 12.2 | Nick alone, nothing 15.5 | "Laundry." 17.2 | 6a boot 18.15 | 6b plate on the shut drawer: HELPERS 18.6 | 6 hat over the eyes 20.7. The empty place and the plate explain the joke without a word.

## THE BEATS ARE CRUCIAL (Colin, Dec 28, on the first version of THE HATS)
"If I hadn't already read the script I don't know that I would have got it at all. Completely redo it, use the storyboard, really emphasize the beats. We're looking for Family Guy, Rick and Morty level storytelling beats."
1. TEST: somebody who knows nothing tells the joke back after one viewing WITHOUT sound. If not, it isn't done.
2. One beat = one picture = one thing. What it is about is the biggest and brightest thing in it. A number that matters fills a third of the picture and stays 1.2 s.
3. Setup, turn, hold, button. The HOLD is the joke: nobody moves, one lamp hums. At least 1.5 s before the answer.
4. Cut on the look: he looks, cut to what he sees, cut back to his face. Never both in one picture.
5. Poses one reads as a silhouette. Anticipate, act, settle; no small fumbling in between.
6. Storyboard first, then a film of the drawings with sound (animatic) for the timing, only then the acting in 3D.

**State of version 4 in the game (Dec 28, Colin's own shot list, docs/BEATS.md):** plays, 13.2 s, shipped unverified: `street.html?town=3&gag=hats`, start page "The drawer", debug menu "The hats"; `&beat=1..7` holds one picture. A second of holding skips it. Files: `assets/garage/hats.js` (one line per picture: BEATS; what happens when inside a picture: DOES; his word: ASK, LOUD, and END is the end of that word), `hatset.js` (the two drawers, screwdrivers, hats). All seven pictures play with his new head (rogerhead.js); in 6 only `brow` moves. In 5 he holds a hat of its own (`hs_own`, its brim `hs_brim` folds up and shows the label): same make, green and label place as in the drawer, so picture 3 and picture 5 answer each other. Memory on a phone: 132 MB.
**Learned:** a hand that travels goes in one bow of the whole arm (rest, out to the side, grip); solving the arm for every point on the way flips the wrist. A grip is made once, outside the loop, and worked out once with the thing where he ends up holding it (first frame of the picture); fingers told to close before the hand has arrived stay open. A thing under 3 cm across (a screwdriver) must be drawn twice as thick as real to be read on a phone.

**A NEW GAG:** one entry in `assets/gags/index.js` and one file with place, figures and BEATS; clock, cameras for upright and sideways, sounds, lines, skipping, hidden thumbs and putting everything back are in `assets/gags/gag.js` (its head explains the fields). By name: `?town=3&gag=<name>`.
