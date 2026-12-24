#!/bin/bash
# A finished character -> its stocky version: bash tools/stocky/build.sh santa   (settings: bodies.json; needs docs/NEW_CHARACTER.md's toolchain + scipy)
set -e; W=${1:-santa}; R=$(cd "$(dirname "$0")/../.." && pwd); PY=/home/user/arp/bl/bin/python; GT=/home/user/arp/gt/node_modules/.bin/gltf-transform; T=${T:-/tmp/stocky_$W}; mkdir -p $T
F=$($PY -c "import json;r=json.load(open('$R/tools/stocky/bodies.json'))['$W'];print(r['file'],r['out'])"); set -- $F
$GT copy $R/$1 $T/plain.glb >/dev/null; $PY $R/tools/stocky/build.py $W $T/plain.glb $T/solved.glb
# prune drops the old tracks, draco packs it again
$PY $R/tools/stocky/life.py $W $T/solved.glb $T/life.glb; $GT prune $T/life.glb $T/p.glb >/dev/null; $GT draco $T/p.glb $R/$2 >/dev/null; ls -la $R/$2
P=$($PY -c "import json;r=json.load(open('$R/tools/stocky/bodies.json'))['$W'];print(*r.get('poses',[]))"); [ -n "$P" ] || exit 0; set -- $P
$GT copy $R/$1 $T/poses.glb >/dev/null; $PY $R/tools/stocky/holds.py $W $T/solved.glb $T/poses.glb $T/poses2.glb; $GT prune $T/poses2.glb $R/$2 >/dev/null; ls -la $R/$2
