# The start page and the way back

- **`start.html`** is the first thing one sees: the main address without anything behind it goes there, and so does the little house in every page's menu. A loading picture and the box, no three.js: it has to stand in under a second. Behind it the start scene loads in the same page (see THE START IS TITLE below).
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
- Loading picture at the bus stop with a tilted camera (done, `docs/areas/waiting.md`): images/feedback/push/start/1_busstop.jpg. Rules for every loading picture from now on: tilted camera, wide low lens, three-quarter view, nobody faces the camera squarely, no thick sticker outlines, one line width.

## THE START IS TITLE (Colin, Dec 27)
- "we already had a perfect start screen. that WASN'T being used as the start screen" / "we just need an artful LOADING screen that can make sure everything loads so that that start screen can be the real 3D scene like it was"
- The main address = `start.html` = the scene of `street.html?opening=1`: the sign, the grumpy snowman, Santa with the milk crate; the arrow's bulbs run; a tap, the sign dies, the camera goes behind him, he plays. Nothing about the scene was changed.
- In front of it only a LOADING PICTURE (the dark walk, `images/load/start.webp`: snow falls, the F goes out, `start_f.webp`). No button, no words; taps and keys do nothing. The box works meanwhile, the loading goes on behind it. It goes with the tap that starts the game.
- `title/cover.js` decides when the picture goes: people, monsters, weapons, Roger, his way out, sounds, the files of the first fight (`title/later.js`), then every thing is drawn once behind the picture, also with the paint that has holes (`santa/clear.js`). So nothing is prepared after the tap. Something new that is fetched only in the first minute goes into `later.js`. After 60 seconds it opens in any case.
- While `window.COVER` is on, nothing is made in slices and nothing waits for a drawn frame: only one frame in fifteen is drawn. New loading code that counts frames has to ask for it (as `assets/home/inside.js` does).
- Check: `COVER=1 node tools/street_opening.mjs` plays from the picture to the first monster and lists the longest frames.

## THE WALK, now in the box (was the start on Dec 26; built Dec 26; target images/feedback/push/start/2_start.jpg)
- With `where()` = `walk`, `start.html` shows `images/load/start.webp` and a small button. `title/begin.js` then loads street.html's own script **into the same page** (address `?start=1`): the picture melts into the same living shot, a tap is the game. No second page, no second loading. Pressed too early: the button stays in and he goes as soon as he can. `street.html?start=1` alone does the same without the button.
- **Which scene it is: `title/where.js`, only there** (`where()` names a row in `SCENES`). Later the saved place answers. Another scene = a row there, a shot in `SHOTS` (first.js), a picture (load_scenes.mjs, `PICS` in wait.js).
- The shot is `SHOTS.start` in `title/first.js`, what goes on in it `title/walk.js`: he walks 7 to 15 seconds, stops, looks at us, draws on the cigar, goes on; after about 40 seconds he stays where he is and only looks and smokes (further on it is too much for a phone). The sign rides along at the same distance and is gone for good once nobody sees it.
- Styles in start.html are written for things inside `main` only: the game lives in the same page. An open box holds the game behind it still.
- In the box: "The walk" (`street.html?start=1`) and "The opening" (`street.html?opening=1`, the start without its loading picture).
