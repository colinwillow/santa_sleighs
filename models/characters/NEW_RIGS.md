# New Santa and the mailman (Dec 24)
Colin's own Tripo models, rigged with Auto-Rig Pro. `santa2_rig.glb` (1.75 m with hat) and `mailman_rig.glb` (1.92 m with cap).
- Mixamo names (`mixamorig_*`), all fingers, T-pose rest, faces +Z, feet on 0, bone `root` at the origin over the hips. No clips inside.
- Santa: `hat_01, hat_02, hat_03, hat_tip` for the tail and bobble (the bobble hangs wholly on `hat_03`).
- Mailman: `bag_01, bag_tip` (child of the hips): the bag is stiff and swings on `bag_01`. When he sits, swing it to his side or it goes through his thigh.
- Both hands: `weapon_root_right/left`, `weapon_tip_2 / weapon_tip` (along a handle in the fist), `gun_tip_right/left` (the way the fingers point).
- No milk jugs on Santa's belt: they are to be things of their own; Colin sees him with a bottle in one hand, or nothing.
- `tools/rig/finish.py` did the last step (size, root, hat, bag). The step before (Auto-Rig Pro) lives in Colin's private blender-addons repository.
