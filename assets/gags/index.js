// THE GAGS (docs/GAGS.md, docs/BEATS.md): each is one entry here and one file of its own. street.html?town=3&gag=hats
//   const g = await play('hats', S, H, cam, { G, ready });   g.step(dt) after H.step
export const GAGS = { hats: { name: 'The hats', where: 'garage', load: () => import('../garage/hats.js') } };
export const play = async (id, ...x) => { const g = GAGS[id]; return g ? (await g.load()).default(...x) : null; };
