# The speed test that runs on the phone
Open `index.html?speedtest=1`. Files: `src/12zzt_speedtest.js` (the test, table `T` at the top), `src/01e_speedshader.js` (two switches in the lit materials), a few lines at the top of `index.html`. Without the query none of it does anything.

- It goes into play by itself, waits until nothing has been built or loaded for a moment, then fixes the camera, Santa and the resolution (1.0), takes the frame cap off, and measures.
- One thing off at a time, about 2.3 s each. After every four things everything is on again: each thing is compared with the "everything on" before and after it, so a phone getting warm does not count against the later ones.
- Frames in which a shader was built or a picture uploaded are thrown away. The number is the mean of the frames without the slowest and fastest tenth (Safari's clock and the screen's rhythm make a median jump between whole steps).
- `ms` = what a frame gains without that thing. Things overlap, so they do not add up. Pale rows are smaller than the wobble between the "everything on" rounds.
- Nothing is saved: the page writes into a pretend storage that is gone when it closes. His real settings are read, never written.
- MSAA is only listed when it is in use; with the drawn outlines (TOON) the game uses FXAA instead. Shadows are turned off completely (drawing and reading); every shader is rebuilt for that, and those frames are not counted.
- Rows with a + are savings we already have: what a frame would cost more without them (near things drawn first, lean picture passes). List shared with HANDS ON.
- The screen stops at 60 frames a second at best: a phone that already reaches it shows small costs as 0.
