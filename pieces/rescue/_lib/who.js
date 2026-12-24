// THE BALLOON RESCUE: WHO CAN BE RESCUED. One row per body, everything else follows. The rig needs Mixamo bone names; no clips.
//   COLIN'S CHILDREN: put the glb into models/ and add a row { id: 'kid_1', file: 'models/kids/kid_1.glb', tall: 1.15 }. As soon as there are rows without `hero`, only those are rescued.
//   hero = the body of a playable character (its loaded model is shared). tall = metres. turn = radians, if the model does not look along +z
export const WHO = [
  { id: 'elf_red', name: 'THE RED ELF', hero: 'elf_red', file: 'models/characters/elf_red.glb', tall: 1.55 },
  { id: 'elf_brown', name: 'THE BROWN ELF', hero: 'elf_brown', file: 'models/characters/elf_brown.glb', tall: 1.55 },
];
