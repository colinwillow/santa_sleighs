// WHAT THE SANTA SHOTS SHARE (tools/trailer/shots/santa_*.mjs). In a shot's warm():  Object.assign(F, (await import('/tools/trailer/santa.js')).santa(F))
//   F.track({ f, r, y, lf, lr, ly, fov, lag, roll, move })   a lens that glides along with him and does not turn when he turns: f metres before him, r to his right, y up, all from where he looked when it was made; lf, lr, ly = the spot it looks at; lag = seconds it hangs back; move = t => what changes.  Gives back a cam(t)
//   F.head(up)   the middle of his head now   F.by(f, r, y)   a place seen from him now   F.over(a, b, back, side, up, fov)   past a's head at b's face
//   F.crowd()   which way most of the toy army stands   F.until(f, s)   waits until f is true, the game goes on by one step every fifth of a second (some things only load while it runs)   F.nofan()   the army's flat hit shape is made to be seen from behind him; from the front it is a black hole. The aiming ring goes with it
//   F.karen({ line, lead, does, at, yaw, off })   Karen says one of her lines for the film (images/feedback/push/trailer2/<line>.mp3, mouths: lips_karen.json), lead = the second of the shot where the voice begins; it is laid under it in the cut, she makes no sound here.
//     does: [[second of the line, clip, how far she leans over (0 to 1.2), what the mug points at]]   at: where she stands   Gives back say(t), called in each()   him: false = he is not in the picture, the lens stands where his eyes are
//   F.eyes({ back, up, side, look, fov, by })   the lens as his eyes on her: back = metres in front of his head (+ nearer to her), look = [side, up] from her head
//   F.soot()   Karen after the bang: soot all over her, two circles wiped clean on her glasses, her curlers smoke, the dog too. Gives back step(), called in each()
//   F.gold(at, r, k)   a warm light at this place, r metres wide, k = how strong, in each()
export function santa(F) {
  const { P, H, S, V } = F, B = H.B, Y = (x, z) => S.ground(x, z);
  const boneAt = (b, up = 0) => { const v = V(), k = b.bones.mixamorig_Head; k.updateWorldMatrix(true, false); k.getWorldPosition(v); v.y += up; return v; };
  return {
    head: (up = 0) => boneAt(B, up), boneAt,
    by(f, r, y) { const a = P.yaw, s = Math.sin(a), c = Math.cos(a); return V(P.pos.x + s * f - c * r, P.pos.y + y, P.pos.z + c * f + s * r); },
    over(a, b, back, side, up, fov) { const e = b.clone().sub(a).setY(0).normalize(), at = b.clone().addScaledVector(e, -back); at.x -= e.z * side; at.z += e.x * side; at.y += up; return { at: at.toArray(), look: b.toArray(), fov, near: .04 }; },
    track({ f, r = 0, y = 1, lf = 0, lr = 0, ly = 1.1, fov = 50, lag = .12, roll = 0, move = null }) {
      const a = P.yaw, s = Math.sin(a), c = Math.cos(a), p = P.pos.clone(); let last = null;
      return t => { if (last !== t) { last = t; p.lerp(P.pos, 1 - Math.exp(-(1 / 30) / lag)); } const m = { f, r, y, lf, lr, ly, fov, roll, ...(move ? move(t) : {}) }, w = (F1, R1, Y1) => { const x = p.x + s * F1 - c * R1, z = p.z + c * F1 + s * R1; return [x, Math.max(p.y + Y1, Y(x, z) + .12), z]; }; return { at: w(m.f, m.r, m.y), look: w(m.lf, m.lr, m.ly), fov: m.fov, roll: m.roll }; };
    },
    crowd(most = 9) { let x = 0, z = 0, n = 0; for (const m of window.ARMY.men) if (m.on) { const dx = m.x - P.pos.x, dz = m.z - P.pos.z, d = Math.hypot(dx, dz); if (d < most && d > .5) { x += dx / d; z += dz / d; n++; } } return n ? Math.atan2(x, z) : P.yaw; },
    async until(f, s = 40) { for (let i = 0; i < s * 5 && !f(); i++) { F.one(1 / 60, true); await F.rest(200); } return !!f(); },
    async karen({ line, lead = .5, does, at = null, yaw = 0, him = false, far = 1.75 }) {
      await F.rest(6000); await F.until(() => window.TOWN2?.KA); const K = F.K = window.TOWN2.KA, L = (await (await fetch('/tools/trailer/lips_karen.json')).json())[line]; K.skip(); F.run(.5); K.home = true;
      const w = [P.pos.x, P.pos.z]; const h = at || [w[0], w[1] - far]; K.p.pos.set(h[0], Y(...h), h[1]); K.p.yaw = yaw; F.put(h[0] + Math.sin(yaw) * far, h[1] + Math.cos(yaw) * far, yaw + Math.PI); if (!him) Object.defineProperty(B.root, 'visible', { get: () => false, set() { } });
      K.bob = 1.5; let i = -1, e = 0; const zero = K.t = 100; K.job = [zero, does[0][1], does[0][2], does[0][3], 0]; K.p.go(does[0][1]);
      F.run(1.2, () => { K.t = zero; });
      return t => { const x = t - lead; K.t = zero + t; const m = x < 0 ? 0 : +(L[Math.floor(x * 24)] || 0), want = [0, .35, 1, .8, .6, .9, .7, .5, .6][m]; e += (want - e) * .45; K.mouth = m; while (i + 1 < does.length && x >= does[i + 1][0]) { i++; const c = does[i][1]; if (K.p.now === c) K.p.A[c].time = 0; K.p.go(c); K.job = [K.t, c, does[i][2], does[i][3], 0]; } K.job[4] = e; };
    },
    eyes({ back = .35, up = 0, side = 0, look = [0, -.22], fov = 42, by = 0 } = {}) { const K = F.K, a = boneAt(B, .06), b = V(); const h = K.p.pos, y = K.p.yaw; F.kh ??= boneAt(K.p.B, .05); F.kh.lerp(boneAt(K.p.B, .05), .06); b.copy(F.kh); const s = Math.sin(y), c = Math.cos(y); const at = [P.pos.x - s * back + c * side, h.y + 1.56 + up, P.pos.z - c * back - s * side], j = F.hand(F.t, .35); return { at: at.map((v, i) => v + j[i]), look: [b.x + c * look[0], b.y + look[1], b.z - s * look[0]], fov, near: .04, roll: .012 * Math.sin(F.t * .9) + by }; },
    async soot() {
      const K = F.K, B2 = K.p.B, G = B2.kit.glass, /* seen from her head as it was modelled: the only place both the glasses and she are told in */ hb = m => m.skeleton.boneInverses[m.skeleton.bones.findIndex(b => b.name === 'mixamorig_Head')].clone().multiply(m.bindMatrix), HG = hb(G), HS = hb(B2.kit.skin), a = G.geometry.attributes.position, c = [V(), V()], n = [0, 0], v = V(); let mid = 0; for (let i = 0; i < a.count; i++) mid += v.fromBufferAttribute(a, i).applyMatrix4(HG).x / a.count;
      for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(HG); const j = v.x < mid ? 0 : 1; c[j].add(v); n[j]++; } c.forEach((x, i) => x.divideScalar(n[i])); let r = 0; for (let i = 0; i < a.count; i++) { v.fromBufferAttribute(a, i).applyMatrix4(HG); r = Math.max(r, Math.hypot(v.x - c[v.x < mid ? 0 : 1].x, v.y - c[v.x < mid ? 0 : 1].y)); }
      F.note = [c.map(x => x.toArray().map(y => +y.toFixed(3))), r, n]; const f3 = q => `vec3(${q.x.toFixed(4)},${q.y.toFixed(4)},${q.z.toFixed(4)})`, HEAD = `in vec3 vB; float h3(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); } float nz(vec3 x){ vec3 i=floor(x),f=fract(x); f=f*f*(3.-2.*f); return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float wiped(vec3 p,float k){ float d=min(length((p-${f3(c[0])}).xy),length((p-${f3(c[1])}).xy))/${r.toFixed(4)}; return d+.10*nz(p*90.)<k?1.:0.; }
vec3 sooty(vec3 c,vec3 p,float skin){ float m=nz(p*7.)*.6+nz(p*19.)*.4, up=smoothstep(-.7,-.1,p.y); float k=smoothstep(.30-.16*up,.33-.16*up,m)*.55+smoothstep(.50-.10*up,.53-.10*up,m)*.36; if(skin>.5&&p.z>${(Math.min(c[0].z, c[1].z) - .12).toFixed(3)}) k*=1.-wiped(p,.95); return mix(c,vec3(.075,.068,.060)+c*.10,k); }
`;
      const vs = (m, M) => { m.vertexShader = m.vertexShader.replace('void main(){', 'out vec3 vB; void main(){ vB=(mat4(' + M.elements.map(x => x.toFixed(6)).join() + ')*vec4(position,1.)).xyz;'); m.needsUpdate = true; }, S0 = B2.kit.skin.material, g0 = G.material; vs(S0, HS); vs(g0, HG);
      S0.fragmentShader = S0.fragmentShader.replace('void main(){', HEAD + 'void main(){').replace(', N=normalize(vN)', '; a=sooty(a,vB,1.); vec3 N=normalize(vN)').replace('if(uDay>0.) dk', '{ float ey=vB.z>' + (Math.min(c[0].z, c[1].z) - .12).toFixed(3) + '?wiped(vB,.95):0.; dk=mix(sooty(dk,vB,0.),max(dk,a*1.05),ey); a=mix(a,min(a*1.12,1.),ey); } if(uDay>0.) dk');
      g0.fragmentShader = g0.fragmentShader.replace('void main(){', HEAD + 'void main(){').replace(/\}\s*$/, ' o.rgb=mix(vec3(.13,.115,.10),vec3(1.),wiped(vB,.80)); }');
      for (const g of K.things.children) g.traverse(o => { const q = o.geometry?.attributes?.col || o.geometry?.attributes?.color; if (!q || o.userData.soot) return; o.userData.soot = 1; for (let i = 0; i < q.count; i++) { const l = Math.max(q.getX(i), q.getY(i), q.getZ(i)); if (l < .8) q.setXYZ(i, q.getX(i) * .42, q.getY(i) * .40, q.getZ(i) * .38); } q.needsUpdate = true; });
      const { smoke } = await import('/pieces/corner/santa/smoke.js'), W = [[-.09, .20, 0], [.07, .24, .02], [.13, .15, -.02]].map(o => ({ o, s: smoke(S.scene, .75) })), h = V();
      return dt => { boneAt(B2, 0); for (const w of W) { h.set(...w.o).applyAxisAngle(V(0, 1, 0), K.p.yaw).add(boneAt(B2, .06)); w.s.step(dt, h, true, .8); w.s.line.visible = true; } };
    },
    gold(at, r, k) { const U = B.kit.skin.material.uniforms; U.uP.value[5].set(...at, r); U.uC.value[5].set?.(...[1.5, 1.12, .62].map(x => x * k)); },
    nofan() { S.scene.traverse(o => { if (o.isMesh && o.material?.uniforms?.uTo && o.material.uniforms.uAt) Object.defineProperty(o, 'visible', { get: () => false, set() { } }); /* the ring that shows where he aims */ if (o.isMesh && o.material?.isMeshBasicMaterial && o.material.vertexColors && !o.material.depthTest && o.material.transparent) o.material.colorWrite = false; }); },
  };
}
