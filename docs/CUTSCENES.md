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

**State Dec 28:** a first playable version is in the game (`?town=3&hats=1`, film `images/feedback/push/hats/hats.mp4`), staged BEFORE this storyboard was read. The same: beats, sounds, the drawer with the rows and the bells, 46 / 47, the look, the hat deeper. Different from the drawings: Nick stands at the vise instead of lying under the sleigh, his HAND shuts the drawer and not his boot, two drawers under the workbench instead of the cabinet, no crate under Roger, the hat sits deeper but not over his eyes, no work lamp, the hats are held side by side and seen from above instead of 47 from the front.
