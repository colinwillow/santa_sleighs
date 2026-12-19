#!/bin/bash
# Rebuild lane D's game GLBs from v1's rigs (v1/ is never edited), the docs/NEW_CHARACTER.md recipe (Santa's, tools/rig_santa.sh):
#   bash tools/rig_elf.sh red       -> models/characters/elf_red.glb    (v1/models/elf_girl_red_rig.glb: jiggle_L/R + mounts)
#   bash tools/rig_elf.sh brown     -> models/characters/elf_brown.glb  (v1/models/elf_girl_brown_rig.glb: jiggle_L/R + mounts)
#   bash tools/rig_elf.sh snowman   -> models/enemies/snowman.glb       (v1/models/enemies/snowman_monster_rig.glb, ARP)  (= tools/rig_snowman.sh)
# Steps:
#  1. undo Draco + WebP -> tools/rig_santa_prep.py (tails onto the joints, ARP dummy out, scaled to the cast: Santa 1.75 m = v1's 2.0,
#     so the elves (v1 1.8) 1.575 m and the snowman (v1 2.6) 2.275 m -- an own-clip hero is NOT resized by the row's headY, the file is the size)
#  2. weights: (brown only) tools/rig_elf_fingers.py, then tools/rig_santa_weights.py (lane B's hand + finger smoothing + waist) -> tools/rig_elf_torso.py (the Hips..Spine2 share of every
#     torso vertex re-dealt by height: no waist pinch under the aim layer's twist)
#  3. donors re-rested (tools/rig_santa_donor.py), the SAME set lane B bakes on Santa (b111: never Neutral_Idle; calm = the action idle
#     stance held + a made breath, idle2 = Warrior_Idle, tools/rig_santa_idle.py); the snowman also gets v1's snowman roles as e_*
#     (Mutant set, hit, scoop, throw, get-up)
#  4. blender-addons pipeline/bake.py -> tools/rig_santa_idle.py -> tools/rig_santa_toss.py (rescue_toss) -> tools/rig_santa_arms.py (arm clearance on the free-arm clips)
#  4b. (elves) the gun poses: cybergirl_poses baked on, the chest stood upright (tools/rig_elf_upright.py), the rifle's support hand re-solved (tools/rig_elf_support.py) -> <tag>_poses.glb
#  5. tools/rig_santa_joints.mjs: weapon joints from the fist frame, Mixamo hand order, no mount tracks (jiggle bones kept)
#  6. WebP + Draco -> checks: pose strips, hand close-ups, the fist test (tools/rig_elf_fist.py), the twist strip (tools/rig_elf_twist.py)
# Needs beside this repo in /home/user: blender-addons, retarget-anims, jax, and /home/user/arp/{bl,gt} (blender-addons/pipeline/setup.sh).
set -e
WHO=${1:-red}
S=$(cd "$(dirname "$0")/.." && pwd); U=$(dirname "$S"); P=$U/blender-addons/pipeline; LIB=$U/retarget-anims/library/clips
W=${W:-$U/work_chars}; BL=/home/user/arp/bl/bin/python; GT=/home/user/arp/gt/node_modules/.bin/gltf-transform
case $WHO in
  red)     SRC=$S/v1/models/elf_girl_red_rig.glb;   OUT=$S/models/characters/elf_red.glb;   H=1.575; TAG=elf_red;   LABEL='RED ELF'
           RGAME=-0.1934,0.1055,0.0086,0.7273,0.4773,-0.3668,0.3257 ;;
  brown)   SRC=$S/v1/models/elf_girl_brown_rig.glb; OUT=$S/models/characters/elf_brown.glb; H=1.575; TAG=elf_brown; LABEL='BROWN ELF'; FING=1
           RGAME=-0.1617,0.1087,0.0194,0.7916,0.4168,-0.2577,0.3616 ;;
  snowman) SRC=$S/v1/models/enemies/snowman_monster_rig.glb; OUT=$S/models/enemies/snowman.glb; H=2.275; TAG=snowman; LABEL='SNOWMAN MONSTER'; FING=snow ;;
  *) echo "usage: rig_elf.sh [red|brown|snowman]"; exit 1 ;;
esac
mkdir -p $W/donors $W/donors_r $W/$TAG; cd $W
# 1. the rig  2. the torso
$GT copy $SRC $TAG/p0.glb && $GT png $TAG/p0.glb $TAG/plain.glb
$BL $S/tools/rig_santa_prep.py $TAG/plain.glb $TAG/prep.glb $H
# (brown: her v1 finger weights are thin -- whole knuckle segments empty -- so they are re-dealt by geometry first, tools/rig_elf_fingers.py)
# (snowman: v1's ARP finger joints don't follow his glove, so the fingers are RE-RIGGED from the mesh, tools/rig_snowman_fingers.py)
case "$FING" in
  1)    $BL $S/tools/rig_elf_fingers.py $TAG/prep.glb $TAG/fing.glb ;;
  snow) $BL $S/tools/rig_snowman_fingers.py $TAG/prep.glb $TAG/fing.glb ;;
  *)    cp $TAG/prep.glb $TAG/fing.glb ;;
esac
$BL $S/tools/rig_santa_weights.py $TAG/fing.glb $TAG/hands.glb
# (snowman: NOT run -- his twist strip showed this pass shearing the floating coal buttons on his belly; lane B's waist band alone twists him clean)
if [ $WHO = snowman ]; then cp $TAG/hands.glb $TAG/rig.glb; else $BL $S/tools/rig_elf_torso.py $TAG/hands.glb $TAG/rig.glb; fi
# 3. donors (made once, shared by all three in the work folder)
CLIPS="idle:Rifle_Aiming_Idle_1 run_f:Run_Forward run_fl:Run_Forward_Left run_fr:Run_Forward_Right run_l:Run_Left run_r:Run_Right
 run_b:Run_Backward_2 run_bl:Run_Backward_Left run_br:Run_Backward_Right jump:Rifle_Jump fall:Falling_Idle flip:Running_Forward_Flip
 roll:Running_Dive_Roll land:Fall_A_Land_To_Standing_Idle_01 chop:Standing_Melee_Attack_Downward sweep:Standing_Melee_Attack_Horizontal
 legs_f:Standard_Run legs_b:Running_Backward legs_l:Left_Strafe legs_r:Right_Strafe float:Floating throw:Throw toss_src:Throw_In calm_pose:Action_Idle_To_Standing_Idle calm_breath:Warrior_Idle swap:Grab_Rifle_From_Behind_Shoulder up_back:Getting_Up_2 up_belly:Getting_Up_3"
[ $WHO = snowman ] && CLIPS="$CLIPS e_idle:Mutant_Breathing_Idle e_roar:Mutant_Roaring e_hit:Hit_Reaction e_die:Mutant_Dying e_walk:Mutant_Walking
 e_run:Mutant_Run e_swipe:Mutant_Swiping e_punch:Mutant_Punch e_jump:Mutant_Jump_Attack e_flex:Mutant_Flexing_Muscles_1 e_scoop:Pick_Up_Item e_throw:Throw e_getup:Getting_Up
 e_look:Unarmed_Idle_Looking_Ver_1 e_stumble:Walking_Hit_Reaction"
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
# 4. bake + arms
$BL $P/bake.py $TAG/rig.glb $TAG/baked.glb $args
# THE GUN POSES (the elves only; lane B's Santa recipe, b218): CYANIDE's hand-posed stances (jax cybergirl_poses.glb: pose_rifle / pose_pistol /
# pose_rpg) baked on her rig -> models/characters/<tag>_poses.glb (the row's `poses`), with the RIFLE SUPPORT HAND re-solved onto CYANIDE's grip
# (tools/rig_elf_support.py; RGAME = her left joint in her right joint's frame measured in game on the UPRIGHT poses before the support pass,
# tools/rig_santa_relmeasure.mjs). First the chest is stood upright (tools/rig_elf_upright.py): the game's spineStab straightens Spine2 -> Neck while a
# gun is up, and the bake left the elves' chests leaning back (red -26, brown -52 deg), so the stab tipped them and the gun forward ~20 deg (lane B found it)
if [ -n "$RGAME" ]; then
  if [ ! -f donors_r/cgposes.glb ]; then cp $S/tools/rig_santa_addclip.mjs /home/user/arp/gt/; for c in pose_rifle pose_pistol pose_rpg; do
    [ -f donors/cgp.glb ] || cp donors/cybergirl.glb donors/cgp.glb; (cd /home/user/arp/gt && node rig_santa_addclip.mjs $W/donors/cgp.glb $U/jax/models/characters/cybergirl_poses.glb $c $W/donors/cgp_n.glb) && mv donors/cgp_n.glb donors/cgp.glb; done
    $GT copy donors/cgp.glb donors/cgposes.glb && $BL $S/tools/rig_santa_donor.py donors/cgposes.glb donors_r/cgposes.glb; fi
  $BL $P/bake.py $TAG/rig.glb $TAG/poses_baked.glb --donor donors_r/cgposes.glb pose_rifle pose_pistol pose_rpg
  $BL $S/tools/rig_elf_upright.py $TAG/poses_baked.glb $TAG/poses_up.glb
  $BL $S/tools/rig_elf_support.py $TAG/poses_up.glb $TAG/poses_sup.glb --rgame $RGAME
  cp $S/tools/rig_santa_poses.mjs /home/user/arp/gt/ && (cd /home/user/arp/gt && node rig_santa_poses.mjs $W/$TAG/poses_sup.glb $S/models/characters/${TAG}_poses.glb)
fi
$BL $S/tools/rig_santa_idle.py $TAG/baked.glb $TAG/idle.glb
# rescue_toss (lane B b171, the balloon rescue: clip the kid on at the belt, toss it up; release at frame 24 = 1.00 s), upper body only, from Throw_In
$BL $S/tools/rig_santa_toss.py $TAG/idle.glb $TAG/toss.glb && mv $TAG/toss.glb $TAG/idle.glb
$BL $S/tools/rig_santa_arms.py $TAG/idle.glb $TAG/arms.glb
# 5. weapon joints + hand order
cp $S/tools/rig_santa_joints.mjs /home/user/arp/gt/
(cd /home/user/arp/gt && node rig_santa_joints.mjs $W/$TAG/arms.glb $W/$TAG/joints.glb)
# 6. compress, check
$GT webp $TAG/joints.glb $TAG/t1.glb --quality 88 && $GT draco $TAG/t1.glb $OUT
ls -la $OUT
[ -f guns_plain.glb ] || { $GT copy $S/v1/models/weapons/guns_rigged.glb g0.glb && $GT png g0.glb guns_plain.glb; }
$BL -c "import PIL" 2>/dev/null || $BL -m pip install -q pillow
$BL $S/tools/rig_santa_check.py $TAG/joints.glb guns_plain.glb $TAG/pc
CL=$(dirname $OUT)/${TAG}_clearance.txt; cp $TAG/pc/clearance.txt $CL
python3 $S/tools/rig_santa_strip.py $TAG/pc $S/images/feedback $TAG
sed "s/NO-COAT SANTA/$LABEL/" $S/tools/rig_santa_hands.py > hands_$TAG.py
[ $WHO != snowman ] || sed -i "s/ortho_scale = .5/ortho_scale = .9/; s/clip_start = 2 - .18; cam.data.clip_end = 2 + .18/clip_start = 2 - .3; cam.data.clip_end = 2 + .3/; s/a 36 cm slab/a 60 cm slab/" hands_$TAG.py
# (snowman: no gun close-up -- at his size the slab round the fist is full of his head and hat; the fist test shows his hands)
if [ $WHO != snowman ]; then $BL hands_$TAG.py $TAG/joints.glb $S $TAG/hands && cp $TAG/hands/hands.jpg $S/images/feedback/${TAG}_hands.jpg; fi
$BL $S/tools/rig_elf_fist.py $TAG/joints.glb $S/images/feedback/${TAG}_fist.jpg "$LABEL"
[ $WHO = snowman ] || $BL $S/tools/rig_elf_twist.py $TAG/hands.glb $TAG/rig.glb $S/images/feedback/${TAG}_twist.jpg "$LABEL"
