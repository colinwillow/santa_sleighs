#!/bin/bash
# Santa with a weapon at the size he has on a phone (170 points tall, as in Colin's playtest picture), from the game camera behind him, from his outer side and from the front.
# phone.sh <out folder> <folder...>   -> <out folder>/<weapon>.png, one row of three
set -euo pipefail; cd "$(dirname "$0")/../../.."; O=$1; shift; mkdir -p "$O"; M=models/characters
for n in "$@"; do case $n in hookhammer|flail) H="\"$M/santa_nocoat.glb\",\"katana_idle\"";; gatling|globe|train) H="\"$M/santa_nocoat.glb\",\"gat_idle\"";; *) H="\"$M/santa_poses.glb\",\"pose_rifle\"";; esac
node pieces/weapons_nice/_tools/strip.mjs $n "$O/$n.png" '{"cols":3,"w":300,"h":260,"cam":{"dist":5,"pit":0.3,"at":[0,0.95,0.2]},"hold":["'$M'/santa_nocoat.glb",'"$H"',0.5],"shots":[{"step":0.6,"yaw":3.6},{"yaw":-1.7},{"yaw":-0.5}]}' | tail -1; done
