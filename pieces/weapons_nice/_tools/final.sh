#!/bin/bash
# the one contact sheet of a finished weapon: the showroom sheet + a row in Santa's hands.  final.sh <id> <folder> <MOVE> <clip file> <clip> [shots json]
set -euo pipefail; cd "$(dirname "$0")/../../.."; O=images/feedback/push/weapons_nice/$1.jpg; D=$(mktemp -d)
S=${6:-'[{"step":0.1,"yaw":0.5},{"yaw":-1.57},{"play":"'$3'","step":0.9,"yaw":-2.6},{"yaw":0.2,"step":0.05}]'}
node tools/piece_shot.mjs $1 $D/a.jpg $3; node pieces/weapons_nice/_tools/strip.mjs $2 $D/b.jpg '{"cols":4,"cam":{"dist":3.3,"at":[0,0.95,0.2]},"hold":["models/characters/santa_nocoat.glb","'$4'","'$5'",0.5],"shots":'"$S"'}'
python3 -I -c "
import sys
from PIL import Image
a,b=[Image.open(x) for x in sys.argv[1:3]];s=Image.new('RGB',(1920,a.height+b.height));s.paste(a,(0,0));s.paste(b,(0,a.height));s.save(sys.argv[3],quality=84)" $D/a.jpg $D/b.jpg $O; rm -r $D; echo $O
