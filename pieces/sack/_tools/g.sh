#!/bin/bash
# THE GAME IN YOUR HAND: g.sh start [1 = lying phone] | g.sh "$(cat off_sleigh.js)" | g.sh quit.  A script gets p (the page), shot(name), T(touch type, x, y), log(...). Pictures: $SACKOUT/s (default /tmp/sacktools/s)
D=$(cd "$(dirname "$0")" && pwd); S=${SACKOUT:-/tmp/sacktools}
if [ "$1" = start ]; then curl -s -m 3 --noproxy '*' -d quit localhost:7600 >/dev/null; sleep 1; mkdir -p $S/s; (LAND=$2 nohup node $D/game.mjs $D/repl.mjs $S/s > $S/repl.log 2>&1 &); for i in $(seq 1 110); do curl -s -m 2 --noproxy '*' -d 'return 1' localhost:7600 >/dev/null && break; sleep 1; done; cat $S/repl.log; else curl -s -m 110 --noproxy '*' --data-binary "$1" localhost:7600; tail -n +4 $S/repl.log | tail -5; fi
