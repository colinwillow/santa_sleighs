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
