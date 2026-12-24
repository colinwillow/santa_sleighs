# The round by thumb
Plays the game with real touch events only (two fingers, taps, swipes, the buttons where they are drawn). The script reads where things are; it never calls a game function to play.

    CHAR=santa node tools/thumbs/game.mjs 8411 ''          # a phone-sized game; prints "ready"
    cat tools/thumbs/lib.js tools/thumbs/round.js > /tmp/all.js
    curl -s localhost:8411/bg --data-binary @/tmp/all.js     # start the round
    curl -s localhost:8411/log                               # what worked, step by step
    curl -s localhost:8411/quit

Pictures land in /tmp. The test computer runs at 5 to 8 fps, about the same as Colin's phone when it is slow, so times are not the phone's.
