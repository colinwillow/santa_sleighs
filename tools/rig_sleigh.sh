#!/bin/bash
# The game's sleigh from his v1/models/sleighs/sleigh_01.glb (never edited) -> models/sleigh/sleigh.glb  (notes: models/sleigh/SLEIGH.md)
#   bash tools/rig_sleigh.sh [length_m=5.25]
# 1. undo Draco + WebP (pip bpy reads neither)  2. tools/rig_sleigh.py: scale, split into body / boosters (on pivots) / sack / runners,
# part ids for breaking, the empties  3. WebP + Draco  4. tools/rig_sleigh_check.py renders -> images/feedback/sleigh_{views,nodes}.jpg
# Needs /home/user/arp/{bl,gt} (blender-addons/pipeline/setup.sh).
set -e
S=$(cd "$(dirname "$0")/.." && pwd); W=${W:-$(dirname "$S")/work_sleigh}; BL=/home/user/arp/bl/bin/python; GT=/home/user/arp/gt/node_modules/.bin/gltf-transform
LEN=${1:-5.25}; OUT=$S/models/sleigh/sleigh.glb; mkdir -p $W $S/models/sleigh; cd $W
$GT copy $S/v1/models/sleighs/sleigh_01.glb s0.glb && $GT png s0.glb plain.glb
$BL $S/tools/rig_sleigh.py plain.glb out.glb $LEN
$GT webp out.glb t1.glb --quality 88 && $GT draco t1.glb $OUT && ls -la $OUT
for n in characters/santa_nocoat characters/elf_red; do b=$(basename $n); $GT copy $S/models/$n.glb $b.0.glb && $GT png $b.0.glb $b.plain.glb; done
$BL -c "import PIL" 2>/dev/null || $BL -m pip install -q pillow
$BL $S/tools/rig_sleigh_check.py out.glb santa_nocoat.plain.glb elf_red.plain.glb chk
cp chk/views.jpg $S/images/feedback/sleigh_views.jpg; cp chk/nodes.jpg $S/images/feedback/sleigh_nodes.jpg
