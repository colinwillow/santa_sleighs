// WHERE THE START BEGINS, said only here (Colin, Dec 26: "just walking down the street, maybe that's where you start every time ... eventually it pulls from wherever you are in the game").
// Plain script, before anything else on the start page (start.html): the scene is the address it stands for, pic the picture in images/load/ that is its first frame (wait.js, first.js). Nothing is saved yet: later the saved place answers here with the name of another row.
(function () {
  var SCENES = {
    walk: { q: 'start=1', pic: 'start' }
  };
  function where() { return 'walk'; }
  window.START = SCENES[where()];
})();
