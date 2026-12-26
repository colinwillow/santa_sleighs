# The start page and the way back

- **`start.html`** is the first thing one sees: the main address without anything behind it goes there, and so does the little house in every page's menu. Plain HTML, no script, no three.js: it has to stand in under a second.
- **Something new to play gets an entry there, in the same push.** Copy one of the entries (`<a ...>` to `</a>`) and change:
  1. `href`: the address; `<b>`: the name; `<span>`: one short line (words are fine here, it is a menu, not the game),
  2. `data-pic`: a name for the picture,
  3. `data-shot`: how the picture is taken, for example `{"wait":2,"js":"return look([1.5,1.3,-12.6],[-0.3,1.45,-9.4])","fov":44}` = play for two seconds, then look from the first point to the second. All of it is explained at the top of `tools/start_pics.mjs`.
  Then `node tools/start_pics.mjs <data-pic>`: it plays that page and writes `images/start/<data-pic>.webp`. Without a name it renews all pictures. Every picture is a real shot from the game, never drawn or touched up.
- An entry that is gone from the game goes from the page too, with its picture.
- **`pieces/corner/menu.js`** is the way back. In `street.html` a round button at the top left stops the game and its sounds and shows three pictures: again from the start, go on, start page (Escape does the same). The top left corner is taken, please keep buttons out of it (52 x 52 points). A new page of its own: `import { back } from './pieces/corner/menu.js'; back();` gives it the little house. `?shot=1` has no button.
- Sound in new code: make it the usual way (`new AudioContext()`); the menu holds and lets go every one of them by itself.

## Colin, Dec 26, night: the start is a scene, the test scenes hide
- "The start screen should be very graphical, visual, an actual screen ... just standing there and then you can literally just hit start. Just walking down the street, maybe that's where you start every time ... eventually it pulls from wherever you are in the game. Tuck all the little game modes under a little box somewhere that you expand, those are just sandboxes for me as a dev."
- Done: start.html is one full-screen picture (upright `title`, sideways `title_wide`) and one button; every entry sits in the glass box at the bottom right (`<details class="box">`, remembers whether it was open).
- Next: the picture becomes the living scene, images/feedback/push/start/2_start.jpg. Loading picture at the bus stop with a tilted camera: 1_busstop.jpg. Rules for every loading picture from now on: tilted camera, wide low lens, three-quarter view, nobody faces the camera squarely, no thick sticker outlines, one line width.
