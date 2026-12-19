#!/bin/bash
# SANTA SLAYS (lane G) FRACTURE houses: fracture offline (houses.py, plain python3) + Draco (gltf-transform).
# gltf-transform: GT=/path/to/node_modules/.bin/gltf-transform bash tools/fracture/build.sh   (npm i @gltf-transform/cli@4 anywhere; default: npx)
# Writes models/fracture/<name>.{glb,json}; work/ holds the raw glbs (not committed). Args = house names (default: all).
set -e
J=$(cd "$(dirname "$0")/../.." && pwd); GT=${GT:-"npx -y @gltf-transform/cli@4"}
python3 -I $J/tools/fracture/houses.py "$@"
for f in $J/work/fracture/*.glb; do
  n=$(basename $f)
  # positions are chunk-relative (small ranges): 14 bits is sub-millimetre; the ids (_CHUNK) must survive exactly: generic at 16 bits
  $GT draco $f $J/models/fracture/$n --quantize-position 14 --quantize-normal 8 --quantize-texcoord 12 --quantize-color 8 --quantize-generic 16 >/dev/null
  echo "$n $(du -k $f | cut -f1) KB -> $(du -k $J/models/fracture/$n | cut -f1) KB"
done
