# RULE FOR EVERY NEW CHARACTER: MOUTH OPEN (Colin, Dec 26)
"We should generate all of our characters in the future with mouths open, that way we can make them talk better." The front picture shows a relaxed face with the mouth open about a finger's width: dark inside, upper teeth just to be seen, lips clear of each other, nothing (beard, cigar, scarf) in front of it. Closing an open mouth is easy, cutting a closed one open is not. Already so: Pat. Still closed: Karen, Gloria, the waitress and the rest; their mouths are cut open when they get lines.

# New Santa and the mailman (Dec 24)
Colin's own Tripo models, rigged with Auto-Rig Pro. `santa2_rig.glb` (1.75 m with hat) and `mailman_rig.glb` (1.92 m with cap).
- Mixamo names (`mixamorig_*`), all fingers, T-pose rest, faces +Z, feet on 0, bone `root` at the origin over the hips. No clips inside.
- Santa: `hat_01, hat_02, hat_03, hat_tip` for the tail and bobble (the bobble hangs wholly on `hat_03`).
- Mailman: `bag_01, bag_tip` (child of the hips): the bag is stiff and swings on `bag_01`. When he sits, swing it to his side or it goes through his thigh.
- Both hands: `weapon_root_right/left`, `weapon_tip_2 / weapon_tip` (along a handle in the fist), `gun_tip_right/left` (the way the fingers point).
- No milk jugs on Santa's belt: they are to be things of their own; Colin sees him with a bottle in one hand, or nothing.
- `tools/rig/finish.py` did the last step (size, root, hat, bag). The step before (Auto-Rig Pro) lives in Colin's private blender-addons repository.
- **Finger direction (Dec 24):** on both new rigs the hand and finger bones are rolled half a turn from Mixamo's own. Fingers close about local **-X** on both sides (Mixamo clips: +X). Copying local rotations bends them backwards: transfer in world space, or as a change from the rest pose turned into our bone's frame. The rig itself closes into a clean fist.
- Mailman: the thighs under his coat had orange patches in the texture; painted as trousers in our copy (`tools/rig/mail_legs_*.py`), his original is untouched.

# The neighbour and the old man (Dec 24, evening)
Colin's own Tripo models, rigged the same way. `neighbor_rig.glb` (1.84 m with hair) and `oldman_rig.glb` (1.80 m with hair). Same names, T-pose, weapon bones, fingers closing about local -X. Self-illuminated texture in the file. No clips inside.
- Neighbour: clean in walking, sitting and fist poses.
- Old man: his bathrobe hangs on hips and thighs. With a leg far back a small piece of pyjama comes through the robe behind; sitting, the front corner of the robe is pulled to a point. Soften it like the mailman's coat. One loose hair floats above his head (it is in the original): remove it in our copy or leave it, not worth much time.

## Dec 25: santa3 and the waitress
`santa3_rig.glb` (1.75 m, 5,699 triangles) = Colin's third Santa: big, round, crossed straps, cigar, two milk bottles on the belt. Same bones as santa2 plus the hat chain (hat_01, hat_02, hat_03, hat_tip). Bottles are fixed to the hips, cigar to the head. The inner thighs carry a pale patch in the original paint: repaint it red in OUR copy.
`waitress_rig.glb` (1.80 m with hair, about 5,200 triangles). The skirt is weighted smoothly over both legs, folds over the knees when she sits, and has a dark lining. Hair, glasses, pencil and earrings are fixed to the head, the bow to the hips.
Both: finger bones close about local -X; `<map>_lit.webp` is made with pieces/corner/santa/lit.py. Pose test: images/feedback/push/characters/santa3_waitress_rig.jpg

## Dec 25: the elf
`elf_rig.glb` (1.15 m with hat). Colin's own front and back drawing; the two side views and the model by Tripo (P2 quads, 3,500 faces, texture brought to 2K), rigged like the others. Views: images/feedback/push/characters/elf_views.jpg, pose test: elf_rig.jpg
- Three fingers and a thumb. The rig has all five Mixamo fingers; Ring and Middle both sit in the middle finger, so curl them together.
- `hat_01, hat_02, hat_03, hat_tip`: the bell hangs wholly on `hat_03`. Ears, pencil and hair are fixed to the head, overalls take nothing from the arms.
- Very short legs in a round pair of overalls, very long arms, a huge head: refit every clip, keep hands off the belly. Fingers close about local -X.
- Two small grey scraps are left in the hair at the back: paint them hair-coloured in the cel version.
- Tools: tools/rig/elf_weights.py (arms are found by distance along the surface from the fingertips). Found on the way: Auto-Rig Pro mirrors about x = 0, and the centring step in the pipeline's orient.py took hanging fingertips for feet; use the lowest 5 percent, not 15.

## Dec 25: santa3's hands repaired
Colin saw that his hands were wrong. The Tripo model itself had two extra fingers on the back of each hand (a thumb and six fingers). `tools/rig/extra_fingers.py` cut them off, closed and smoothed the back of the hand, and gave that area to the Hand bone (`IN=santa3_rig.glb python3 tools/rig/extra_fingers.py .14 1 40 .15 out.glb`, made for this model only). Bones, rest pose, map and everything else are unchanged: 5,699 -> 5,535 triangles. Vertex and face numbers are new, so everything that lists faces by number (assets/houses/hat.json) must be made again. Before and after: images/feedback/push/characters/santa3_hands.jpg
Check every new Tripo model for this: count the fingers from above before rigging.
The old man's ring finger and little finger were tied to the wrong bones, so they stood out of his fist. `python3 tools/rig/finger_weights.py in.glb out.glb` ties each finger to its own three bones (finds the fingertips by distance along the surface). Only weights changed, same vertices, same bones. Waitress, neighbor and elf were looked at: right number of fingers, closing properly.

## Dec 26: Karen
`karen_rig.glb` (1.86 m with curlers, 5,020 triangles + glasses). Colin's own Tripo model (`models/raw/karen.glb`, untouched), rigged with Auto-Rig Pro. Mixamo names, all fingers, T-pose, faces +Z, bone `root`. No clips, no weapon bones. Self-lit.
- Her model had the eyes painted ON the lenses and brown smudges on the face behind them. Old glasses and one loose scrap taken off, real eyes painted on the face (`karen_face_tex.png` = the texture with them).
- New glasses: meshes `glasses` (frames, plain brown) and `lenses` (see-through amber), both hang on the head bone. They can come off.
- The big coat: sleeves no longer drag the body of the coat along, coat and robe share both legs. Curlers and earrings fixed to the head. Tried: arms down, up, pointing, walking, sitting (sitting is only so-so: the coat stands out like a bell).
- To clean in the cel version: a few teal specks on the sleeves at the elbow and on top of the front curler.
- Tools: tools/rig/karen.py (called by finish.py), T-pose by to_tpose.py in blender-addons.

## Dec 26: Pat, Karen's friend
`pat_rig.glb` (1.52 m, 5,339 triangles). Colin's own Tripo model (`models/raw/pat.glb`, untouched), rigged with Auto-Rig Pro. Mixamo names, all fingers, T-pose, faces +Z, bone `root`, self-lit, no clips. Face, hair and earmuffs are fixed to the head, the zip pull to her chest. Tried: arms down and up, walking, pointing, sitting: clean.
- Her mouth is open. The face is a mesh island of its own.
- Mittens on their strings and the cookies are ours, not in the model.
- To clean in the cel version: a few teal specks on her left sleeve and thigh; orange paint of the headband runs onto the strand of hair behind each earmuff.
