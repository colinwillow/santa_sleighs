#!/bin/bash
# The snowman monster (enemy, playable later): models/enemies/snowman.glb -- same pipeline as the elves, see tools/rig_elf.sh.
exec bash "$(dirname "$0")/rig_elf.sh" snowman
