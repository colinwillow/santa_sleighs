// WALTER, one clear picture: he shakes his fist from the porch and scolds. The fist jabs on the beat, .5 and .93 of the take. Mouth, teeth and fist are the game's own (pieces/corner/people/walter_mouth.js); here they only keep time
export default { q: 'town=3&at=street&karen=0&bed=1', sec: 1.6, pre: .3,
  async warm(F) { Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F)); await F.close(6, -8, 0); const p = F.p = await F.who('oldman', [-5.0, 1.0, -14.2], .1); p.go('fist'); for (let i = 0; i < 12; i++) p.step(1 / 30);
    const T = F.T, arm = p.B.bones.mixamorig_RightForeArm, q = new T.Quaternion(), w = new T.Quaternion(), X = F.V(1, 0, 0);
    F.act = t => { const jab = t > .45 ? Math.exp(-(((t - .5) % .4286 + .4286) % .4286) * 9) : 0; arm.parent.getWorldQuaternion(w); q.setFromAxisAngle(X, .42 * jab - .10); arm.quaternion.premultiply(w.clone().invert().multiply(q).multiply(w)); p.B.jaw.value = .22 + .70 * Math.abs(Math.sin(t * 11)); p.B.root.updateMatrixWorld(true); }; },
  each(t, F) { F.p.step(1 / 30); F.p.B.root.updateMatrixWorld(true); F.act(t); },
  cam(t, F) { const h = F.p.pos; return { at: [h.x + .35, h.y + 1.05, h.z + 1.55 - t * .10], look: [h.x - .07, h.y + 1.40, h.z], fov: 42 }; } };
