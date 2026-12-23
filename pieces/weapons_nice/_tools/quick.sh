#!/bin/bash
# three looks at once: quick.sh <folder> <outdir> '<shots json>' <clip file> <clip> '<cam json>'
cd "$(dirname "$0")/../../.."; H='[{"yaw":0.6,"step":0.1},{"yaw":-1.57},{"yaw":-2.6},{"yaw":2.2}]'
node pieces/weapons_nice/_tools/strip.mjs $1 $2/a.jpg '{"cols":4,"cam":'"$6"',"shots":'"$3"'}' &
[ -z "$4" ] || node pieces/weapons_nice/_tools/strip.mjs $1 $2/h.jpg '{"cols":4,"cam":{"dist":2.9,"at":[0,0.95,0.1]},"hold":["models/characters/santa_nocoat.glb","'$4'","'$5'",0.3],"shots":'"$H"'}'; wait
