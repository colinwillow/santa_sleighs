// Where somebody small stands: on the snow, not in it. Places with low snow that Santa wades through say how high it lies (S.stand, place/lot.js), everywhere else it is the ground.
export const floor = (S, x, z) => S.stand ? S.stand(x, z) : S.ground(x, z);
