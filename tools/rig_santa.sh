#!/bin/bash
# Rebuild Santa's game GLB from his v1 rig (v1/ is never edited):
#   bash tools/rig_santa.sh            -> models/characters/santa_nocoat.glb  (NO-COAT Santa, the game's Santa; v1/models/santa_no_coat_rig.glb)
#   bash tools/rig_santa.sh tough      -> models/characters/santa_tough.glb   (Tough Santa, b102; v1/models/santa_tough_rig.glb)
# Steps (docs/NEW_CHARACTER.md is the same list for every character):
#  1. undo Draco + WebP (pip bpy reads neither) -> tools/rig_santa_prep.py: tails onto the joints, ARP dummy out, 1.75 m
#     -> tools/rig_santa_weights.py: hand + waist skin weights
#  2. donors re-rested (tools/rig_santa_donor.py: every tail on its main child, motion kept): the 26 Y Bot library clips (retarget-anims,
#     the list Cyanide's tools/rig_jax.sh bakes) + Cyanide's cybergirl.glb for every other clip the game asks for (katana_*, melee_*, kicks,
#     walk / jog, hit reacts, the pistol pack, tuck / flip_open / slam)
#  3. blender-addons pipeline/bake.py (rest-aligned FK + foot pass) -> tools/rig_santa_idle.py (calm / idle2, no Neutral_Idle) -> tools/rig_santa_arms.py (arm clearance; armAuto skips own-clip heroes)
#  4. tools/rig_santa_joints.mjs: weapon joints from the fist frame (Cyanide's fistFrames / GUNMOUNT), Mixamo hand order, no mount tracks
#  5. WebP + Draco -> pose check (tools/rig_santa_check.py renders + clearance, tools/rig_santa_strip.py strips)
# Needs beside this repo in /home/user: blender-addons, retarget-anims, jax (tools/skinify.mjs, models/characters/cybergirl.glb), and
# /home/user/arp/bl (pip bpy) + /home/user/arp/gt (gltf-transform) -- blender-addons/pipeline/setup.sh makes both (ARP + AI not needed).
set -e
WHO=${1:-nocoat}
S=$(cd "$(dirname "$0")/.." && pwd); U=$(dirname "$S"); P=$U/blender-addons/pipeline; LIB=$U/retarget-anims/library/clips
W=${W:-$U/work_santa}; BL=/home/user/arp/bl/bin/python; GT=/home/user/arp/gt/node_modules/.bin/gltf-transform
case $WHO in
  nocoat) SRC=$S/v1/models/santa_no_coat_rig.glb; OUT=$S/models/characters/santa_nocoat.glb; TAG=nocoat ;;
  tough)  SRC=$S/v1/models/santa_tough_rig.glb;   OUT=$S/models/characters/santa_tough.glb;  TAG=tough ;;
  *) echo "usage: rig_santa.sh [nocoat|tough]"; exit 1 ;;
esac
mkdir -p $W/donors $W/donors_r $W/$TAG; cd $W
# 1. the rig
$GT copy $SRC $TAG/p0.glb && $GT png $TAG/p0.glb $TAG/plain.glb
$BL $S/tools/rig_santa_prep.py $TAG/plain.glb $TAG/rig0.glb 1.75
# skin weights: hands smoothed along each finger + into the palm (never across fingers); the waist spread over Hips..Spine2
$BL $S/tools/rig_santa_weights.py $TAG/rig0.glb $TAG/rig.glb
# 2. donors (made once, kept in the work folder)
CLIPS="idle:Rifle_Aiming_Idle_1 run_f:Run_Forward run_fl:Run_Forward_Left run_fr:Run_Forward_Right run_l:Run_Left run_r:Run_Right
 run_b:Run_Backward_2 run_bl:Run_Backward_Left run_br:Run_Backward_Right jump:Rifle_Jump fall:Falling_Idle flip:Running_Forward_Flip
 roll:Running_Dive_Roll land:Fall_A_Land_To_Standing_Idle_01 chop:Standing_Melee_Attack_Downward sweep:Standing_Melee_Attack_Horizontal
 legs_f:Standard_Run legs_b:Running_Backward legs_l:Left_Strafe legs_r:Right_Strafe float:Floating throw:Throw toss_src:Throw_In calm_pose:Action_Idle_To_Standing_Idle calm_breath:Warrior_Idle swap:Grab_Rifle_From_Behind_Shoulder up_back:Getting_Up_2 up_belly:Getting_Up_3"
CG="katana_spin katana_slash_1 katana_combo3 katana_360h katana_slash_3 katana_down katana_jump_attack katana_idle melee_01 melee_02 melee_03 melee_05
 flying_kick hurricane_kick slide_kick walk jog float_back float_belly slide hitback hithead1 hithead2 fallroll p_idle p_run p_runb p_strl p_strr tuck flip_open slam"
cp $U/jax/tools/skinify.mjs /home/user/arp/gt/; args=""
for pair in $CLIPS; do a=${pair%%:*}; s=${pair#*:}
  [ -f donors/$s.glb ] || (cd /home/user/arp/gt && node skinify.mjs $LIB/$s.glb $W/donors/$s.glb)
  [ -f donors_r/$s.glb ] || $BL $S/tools/rig_santa_donor.py donors/$s.glb donors_r/$s.glb
  args="$args --donor donors_r/$s.glb *:$a"; done
if [ ! -f donors_r/cybergirl.glb ]; then
  $GT copy $U/jax/models/characters/cybergirl.glb donors/cg0.glb && $GT png donors/cg0.glb donors/cybergirl.glb
  $BL $S/tools/rig_santa_donor.py donors/cybergirl.glb donors_r/cybergirl.glb
fi
args="$args --donor donors_r/cybergirl.glb $CG"
# 3. bake + arms
$BL $P/bake.py $TAG/rig.glb $TAG/baked.glb $args
# HIS GUN POSES: CYANIDE's hand-posed stances (jax cybergirl_poses.glb: pose_rifle / pose_pistol / pose_rpg) on her skeleton (+ her mesh, for the
# re-rest), baked on his rig -> models/characters/santa_poses.glb (skeleton + 3 clips; the santa row's `poses`: they own the gun hold while a gun is up)
if [ $TAG = nocoat ]; then
  if [ ! -f donors_r/cgposes.glb ]; then cp $S/tools/rig_santa_addclip.mjs /home/user/arp/gt/; for c in pose_rifle pose_pistol pose_rpg; do
    [ -f donors/cgp.glb ] || cp donors/cybergirl.glb donors/cgp.glb; (cd /home/user/arp/gt && node rig_santa_addclip.mjs $W/donors/cgp.glb $U/jax/models/characters/cybergirl_poses.glb $c $W/donors/cgp_n.glb) && mv donors/cgp_n.glb donors/cgp.glb; done
    $GT copy donors/cgp.glb donors/cgposes.glb && $BL $S/tools/rig_santa_donor.py donors/cgposes.glb donors_r/cgposes.glb; fi
  $BL $P/bake.py $TAG/rig.glb $TAG/poses_baked.glb --donor donors_r/cgposes.glb pose_rifle pose_pistol pose_rpg
  # the rifle's SUPPORT hand: his left weapon joint put where CYANIDE's sits on the gun (measured in game), authored into pose_rifle
  $BL $S/tools/rig_santa_support.py $TAG/poses_baked.glb $TAG/poses_sup.glb
  cp $S/tools/rig_santa_poses.mjs /home/user/arp/gt/ && (cd /home/user/arp/gt && node rig_santa_poses.mjs $W/$TAG/poses_sup.glb $S/models/characters/santa_poses.glb)
fi
# stand-still clips: NEVER Neutral_Idle (CLAUDE.md) -- calm = the action idle stance + Warrior breathing, idle2 = Warrior_Idle
$BL $S/tools/rig_santa_idle.py $TAG/baked.glb $TAG/idle.glb
# rescue_toss (the balloon rescue: clip the kid on at the belt, toss it up; release at frame 24 = 1.00 s), upper body only, from Throw_In
$BL $S/tools/rig_santa_toss.py $TAG/idle.glb $TAG/toss.glb && mv $TAG/toss.glb $TAG/idle.glb
$BL $S/tools/rig_santa_arms.py $TAG/idle.glb $TAG/arms.glb
# the GATLING HOLD clips (gat_idle, gat_fire), authored offline on the Gatling's grip (tools/rig_santa_gat.py; the gun from tools/rig_gatling.py)
if [ $TAG = nocoat ]; then
  [ -f gat_plain.glb ] || { $GT copy $S/v1/models/weapons/guns_rigged.glb g0.glb && $GT png g0.glb guns_plain.glb && $BL $S/tools/rig_gatling.py guns_plain.glb gat_plain.glb 1.08; }
  $BL $S/tools/rig_santa_gat.py bake $TAG/arms.glb gat_plain.glb $TAG/gat.glb && mv $TAG/gat.glb $TAG/arms.glb
fi
# 4. weapon joints + hand order
cp $S/tools/rig_santa_joints.mjs /home/user/arp/gt/
(cd /home/user/arp/gt && node rig_santa_joints.mjs $W/$TAG/arms.glb $W/$TAG/joints.glb)
# 5. compress, check
$GT webp $TAG/joints.glb $TAG/t1.glb --quality 88 && $GT draco $TAG/t1.glb $OUT
ls -la $OUT
$GT copy $S/v1/models/weapons/guns_rigged.glb g0.glb && $GT png g0.glb guns_plain.glb
$BL $S/tools/rig_santa_check.py $TAG/joints.glb guns_plain.glb $TAG/pc
cp $TAG/pc/clearance.txt $S/models/characters/santa_${TAG}_clearance.txt
python3 $S/tools/rig_santa_strip.py $TAG/pc $S/images/feedback santa_${TAG}
# hand close-ups: Cyanide's pistol + rifle on weapon_root_right by the GUN MOUNT STANDARD
$BL -c "import PIL" 2>/dev/null || $BL -m pip install -q pillow
$BL $S/tools/rig_santa_hands.py $TAG/joints.glb $S $TAG/hands && cp $TAG/hands/hands.jpg $S/images/feedback/santa_${TAG}_hands.jpg
# the MILK JUG grenade prop, cut from his own belt bottle (his body file unchanged) -> models/props/milk_jug.glb (nocoat only)
if [ $TAG = nocoat ]; then
  $BL $S/tools/rig_santa_jug.py $TAG/rig.glb jug_plain.glb 0 && $GT webp jug_plain.glb jug_t.glb --quality 90 && $GT draco jug_t.glb $S/models/props/milk_jug.glb
fi
