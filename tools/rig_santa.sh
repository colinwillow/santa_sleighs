#!/bin/bash
# Rebuild models/characters/santa_tough.glb from v1/models/santa_tough_rig.glb (never edited): undo Draco + WebP -> tools/rig_santa_prep.py
# (tails onto the joints so the bake's rest alignment sees his A-pose arms, scale to 1.75 m) -> bake Cyanide's hero clip set (the same list
# as jax/tools/rig_jax.sh + rig_gillie.sh: Y Bot library clips from retarget-anims) with blender-addons/pipeline/bake.py ->
# tools/rig_santa_arms.py (arm clearance off his belly + coat) -> WebP + Draco -> pose check (tools/rig_santa_check.py + rig_santa_strip.py).
# Needs, beside this repo in /home/user: blender-addons (pipeline/bake.py), retarget-anims (library/clips), jax (tools/skinify.mjs), and
# /home/user/arp/bl (pip bpy) + /home/user/arp/gt (gltf-transform) -- blender-addons/pipeline/setup.sh makes both (the ARP + AI parts are not needed).
set -e
S=$(cd "$(dirname "$0")/.." && pwd); U=$(dirname "$S"); P=$U/blender-addons/pipeline; LIB=$U/retarget-anims/library/clips
W=${W:-$U/work_santa}; BL=/home/user/arp/bl/bin/python; GT=/home/user/arp/gt/node_modules/.bin/gltf-transform
mkdir -p $W/donors; cd $W
$GT copy $S/v1/models/santa_tough_rig.glb plain0.glb && $GT png plain0.glb plain.glb
$BL $S/tools/rig_santa_prep.py plain.glb santa_rig.glb 1.75
CLIPS="idle:Rifle_Aiming_Idle_1 run_f:Run_Forward run_fl:Run_Forward_Left run_fr:Run_Forward_Right run_l:Run_Left run_r:Run_Right
 run_b:Run_Backward_2 run_bl:Run_Backward_Left run_br:Run_Backward_Right jump:Rifle_Jump fall:Falling_Idle flip:Running_Forward_Flip
 roll:Running_Dive_Roll land:Fall_A_Land_To_Standing_Idle_01 chop:Standing_Melee_Attack_Downward sweep:Standing_Melee_Attack_Horizontal
 legs_f:Standard_Run legs_b:Running_Backward legs_l:Left_Strafe legs_r:Right_Strafe float:Floating throw:Throw calm:Neutral_Idle swap:Grab_Rifle_From_Behind_Shoulder up_back:Getting_Up_2 up_belly:Getting_Up_3"
cp $U/jax/tools/skinify.mjs /home/user/arp/gt/; args=""
for pair in $CLIPS; do a=${pair%%:*}; s=${pair#*:}
  [ -f donors/$s.glb ] || (cd /home/user/arp/gt && node skinify.mjs $LIB/$s.glb $W/donors/$s.glb)
  args="$args --donor donors/$s.glb *:$a"; done
$BL $P/bake.py santa_rig.glb santa_baked.glb $args
# arm clearance baked in (Cyanide's armAuto skips heroes with their own clips)
$BL $S/tools/rig_santa_arms.py santa_baked.glb santa_arms.glb
$GT webp santa_arms.glb t1.glb --quality 88 && $GT draco t1.glb $S/models/characters/santa_tough.glb
ls -la $S/models/characters/santa_tough.glb
# pose check: renders + the clearance table (pc/), then the strips in images/feedback/ (tools/rig_santa_strip.py)
$GT copy $S/v1/models/weapons/guns_rigged.glb g0.glb && $GT png g0.glb guns_plain.glb
$BL $S/tools/rig_santa_check.py santa_arms.glb guns_plain.glb pc && cp pc/clearance.txt $S/models/characters/santa_clearance.txt
python3 $S/tools/rig_santa_strip.py pc $S/images/feedback
