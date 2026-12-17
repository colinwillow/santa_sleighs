#!/bin/bash
# Rebuild models/guns/gatling.glb from v1/models/weapons/guns_rigged.glb (never edited) and render it on Santa:
#   bash tools/rig_gatling.sh            (needs /home/user/arp/bl + /home/user/arp/gt as tools/rig_santa.sh, and work_santa/nocoat/joints.glb from it)
set -e
S=$(cd "$(dirname "$0")/.." && pwd); U=$(dirname "$S"); W=${W:-$U/work_santa}; BL=/home/user/arp/bl/bin/python; GT=/home/user/arp/gt/node_modules/.bin/gltf-transform
mkdir -p $W; cd $W
$GT copy $S/v1/models/weapons/guns_rigged.glb g0.glb && $GT png g0.glb guns_plain.glb
$BL $S/tools/rig_gatling.py guns_plain.glb gat_plain.glb 1.35
$GT webp gat_plain.glb gat_t.glb --quality 88 && $GT resize gat_t.glb gat_r.glb --width 1024 --height 1024 && $GT draco gat_r.glb $S/models/guns/gatling.glb
ls -la $S/models/guns/gatling.glb
$BL $S/tools/rig_gatling_check.py nocoat/joints.glb gat_plain.glb gatcheck && cp gatcheck/strip.jpg $S/images/feedback/gatling_on_santa.jpg
