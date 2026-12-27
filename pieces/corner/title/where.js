// WHERE THE START BEGINS, said only here (Colin, Dec 26: "just walking down the street, maybe that's where you start every time ... eventually it pulls from wherever you are in the game").
// cover: the picture is only the LOADING picture of that scene (cover.js): it stays, without a button, until everything of the scene and its first minute is there, then it melts into it, and the scene itself waits for the tap. Without it the picture is the scene's own first frame.
// Plain script, before anything else on the start page (start.html): the scene is the address it stands for, pic the picture in images/load/ that is its first frame (wait.js, first.js). Nothing is saved yet: later the saved place answers here with the name of another row.
(function () {
  var SCENES = {
    title: { q: 'opening=1', pic: 'start', cover: 1 },
    walk: { q: 'start=1', pic: 'start' }
  };
  function where() { return 'title'; }
  window.START = SCENES[where()];
})();
