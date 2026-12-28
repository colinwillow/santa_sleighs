// WHERE THE START BEGINS, said only here (Colin, Dec 26: "just walking down the street, maybe that's where you start every time ... eventually it pulls from wherever you are in the game").
// cover: the picture is only the LOADING picture of that scene (cover.js): it stays, without a button, until everything of the scene and its first minute is there, then it melts into it, and the scene itself waits for the tap. Without it the picture is the scene's own first frame.
// loop: a film behind the wait instead of the picture (film.js): a name = images/load/<name>_t.mp4 upright and <name>_w.mp4 sideways, each with a still of the same name (.webp). '' = the picture pic.
// title: the street with the sign, and that street is one of the town (Colin, Dec 28: "now I can run down the street and keep going and go everywhere"; pieces/town/signstreet.js). ?opening=1 is the old story, a street by itself.
// Plain script, before anything else on the start page (start.html): the scene is the address it stands for, pic the picture in images/load/ that is its first frame (wait.js, first.js). Nothing is saved yet: later the saved place answers here with the name of another row.
(function () {
  var SCENES = {
    title: { q: 'town=3&begin=1', pic: 'start', cover: 1, loop: 'car' },
    walk: { q: 'start=1', pic: 'start' }
  };
  function where() { return 'title'; }
  window.START = SCENES[where()];
})();
