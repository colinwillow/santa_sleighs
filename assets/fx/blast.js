// THE BURST WHEN SOMEBODY DIES (Colin, Dec 27: "very, very blaster, dramatic"): one drawn star as large as the enemy, on it a smaller one in the colour of what it is made of, white in the middle. It stands for a moment, then tears open from the middle and is gone. Small ones of the same kind = baubles that pop.
//   const B = blast(S);  B.add(point, metres across, colour, { wait, life })   B.step(real)   all of them are one draw, none while nothing bursts
import * as T from 'three';
// most: at once; life: seconds, large; grow: share of its life until it is full; open: from which share on it tears open; front: so much nearer to the camera it is drawn (of its size, 2.4 m at most), or it would stick in his body
export const BLAST = { most: 14, life: .3, grow: .16, open: .5, front: .45 };
export function blast(S) {
  const n = 13, pos = [], lay = [], spikes = [[1, .60], [.94, .53], [.70, .40], [.46, .27]], uneven = [1, .74, .9, .68, 1.04, .8, .72, .97, .7, .92, .78, 1, .66];
  spikes.forEach(([a, b], l) => { const at = i => { const j = i % (n * 2), u = j / (n * 2) * 6.2832 + (j % 2 ? .05 : 0), r = j % 2 ? b * (.9 + .1 * uneven[(j * 5 >> 1) % n]) : a * uneven[j / 2]; return [Math.sin(u) * r, Math.cos(u) * r, 0]; }; for (let i = 0; i < n * 2; i++) { pos.push(0, 0, 0, ...at(i + 1), ...at(i)); lay.push(l, l, l); } });
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('lay', new T.Float32BufferAttribute(lay, 1)); const A = new T.InstancedBufferAttribute(new Float32Array(BLAST.most * 4), 4), C = new T.InstancedBufferAttribute(new Float32Array(BLAST.most * 4), 4); A.setUsage(T.DynamicDrawUsage); C.setUsage(T.DynamicDrawUsage); g.setAttribute('iA', A); g.setAttribute('iC', C); g.instanceCount = 0;
  // iA: place, metres. iC: colour, share of its life
  const m = new T.Mesh(g, new T.ShaderMaterial({ side: T.DoubleSide, transparent: true, depthWrite: false, vertexShader: `attribute float lay; attribute vec4 iA, iC; varying vec3 vC; varying vec2 vP; varying float vU, vL;
void main(){ float u=iC.w, k=u<${BLAST.grow}?mix(.45,1.08,u/${BLAST.grow}):mix(1.08,1.,min(1.,(u-${BLAST.grow})*5.)); vP=position.xy; vU=u; vL=lay; vC=iC.rgb; float a=iA.x*3.+iA.z*5.; vec2 p=mat2(cos(a),sin(a),-sin(a),cos(a))*position.xy; vec4 v=viewMatrix*vec4(iA.xyz,1.); v.xy+=p*iA.w*.5*k; v.xyz-=normalize(v.xyz)*min(${BLAST.front.toFixed(2)}*iA.w,2.4); gl_Position=projectionMatrix*v; }`,
    fragmentShader: `varying vec3 vC; varying vec2 vP; varying float vU, vL; void main(){ float d=length(vP), a=atan(vP.y,vP.x), o=clamp((vU-${BLAST.open})/(1.-${BLAST.open}),0.,1.); if(o>0.&&d<o*(1.02+.10*sin(a*9.)+.07*sin(a*17.+2.))) discard; vec3 c=vL<.5?vec3(.055,.075,.07):vL<1.5?vC:vL<2.5?vec3(1.,.80,.36):vec3(1.,.97,.86); gl_FragColor=vec4(c,1.); }` }));
  m.frustumCulled = false; m.visible = false; m.renderOrder = 58; m.userData.noShadow = true; S.scene.add(m); const on = [];
  return {
    get on() { return on.length; },
    add(at, metres, colour, { wait = 0, life = BLAST.life } = {}) { if (on.length >= BLAST.most) on.shift(); on.push({ x: at.x, y: at.y, z: at.z, m: metres, c: [(colour >> 16) / 255, (colour >> 8 & 255) / 255, (colour & 255) / 255], t: -wait, T: life }); },
    step(real) { if (!on.length) { if (m.visible) m.visible = false; return; } let n = 0; for (let i = 0; i < on.length;) { const e = on[i]; e.t += real; if (e.t >= e.T) { on.splice(i, 1); continue; } i++; if (e.t < 0) continue; A.setXYZW(n, e.x, e.y, e.z, e.m); C.setXYZW(n++, ...e.c, e.t / e.T); } g.instanceCount = n; m.visible = n > 0; if (n) A.needsUpdate = C.needsUpdate = true; },
  };
}
