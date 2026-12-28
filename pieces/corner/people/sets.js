// THE ELVES ARE MANY, THE BODY IS ONE: whoever is not MURRAY gets a set of his own clothes, hair and build from this table. A new elf = a new line.
//   person(S, 'elf', { as: 'bernie', ... })   somebody who moves (person.js)
//   dye([names]) -> { FS, VS, uni, mark }     several of them in one net (assets/club/elves.js)
// hat, cloth (his overalls), shirt (his jersey and the rings on his socks), hair (and brows), skin: 0xrrggbb as it looks in full light. wide, tall: against Murray's build
// Colours: images/feedback/push/elves/1_trio.jpg, docs/ELF.md. The dark paint (elf_lit) is dyed the same way, so nobody goes black in the shade.
import * as T from 'three';
import { LOOK } from '../strips.js';
export const SETS = {
  // the oldest, heavy, bad back: mustard hat, leather brown, cream shirt, white hair
  bernie: { hat: 0xd9962a, cloth: 0x7a4a28, shirt: 0xd8c7a0, hair: 0xf2ece0, skin: 0xffffff, wide: 1.20, tall: .95 },
  // tall, thin, shifty: teal hat, a brown coat over ink blue trousers, dark hair, pale
  lenny: { hat: 0x2f7f86, cloth: 0x3c4a60, shirt: 0x7d5a3a, hair: 0x54483e, skin: 0xf2f0e2, wide: .88, tall: 1.16 },
  // two more who were laid off, worn out
  plum: { hat: 0x7a3f5c, cloth: 0x6b6458, shirt: 0x8d8a6a, hair: 0xb8b0a4, skin: 0xfff4ee, wide: 1.06, tall: .97 },
  rust: { hat: 0xa5502a, cloth: 0x4f6a5c, shirt: 0xb59a5e, hair: 0xb0663a, skin: 0xfff6e8, wide: .97, tall: 1.03 } };
const KEYS = ['hat', 'cloth', 'shirt', 'hair', 'skin'], SAME = [.5, .5, .62, .75, 1];
const rgb = (h, k) => new T.Vector3((h >> 16 & 255) / 255 / k, (h >> 8 & 255) / 255 / k, (h & 255) / 255 / k);
// what a point of the paint is, is read off its colour; what is hat and what is head, off the bones
const CODE = n => `in vec2 vDye; uniform vec3 uDye[${n * 5}];
vec3 dyed(vec3 a, vec3 t){ int s=int(vDye.y+.5)*5; float hat=step(.5,vDye.x)*step(vDye.x,1.5), hd=step(1.5,vDye.x)*step(vDye.x,2.5), foot=step(2.5,vDye.x), gr=a.g/max(a.r,.004), bg=a.b/max(a.g,.004), m=max(t.r,max(t.g,t.b)), top=max(a.r,a.g);
  float red=(1.-foot)*smoothstep(.50,.44,gr)*smoothstep(.10,.2,a.r)*smoothstep(.72,.66,bg)*(1.-hd), olive=(1.-foot)*max(max(smoothstep(.69,.76,gr),(1.-hd)*smoothstep(.56,.64,gr))*smoothstep(.56,.48,bg),smoothstep(.92,.99,gr)*smoothstep(.84,.74,bg))*(1.-smoothstep(.66,.74,top)*smoothstep(.42,.36,bg)), hair=hd*(1.-olive)*smoothstep(.69,.74,gr)*smoothstep(.46,.52,bg)*smoothstep(.80,.72,bg)*smoothstep(.12,.2,top);
  vec3 c=t*mix(uDye[s+4],vec3(1.),max(max(red,olive),hair)); c=mix(c,m*uDye[s+2],red); c=mix(c,m*mix(uDye[s+1],uDye[s],max(hat,hd)),olive); return min(mix(c,m*uDye[s+3],hair),1.); }
void main(){`;
export function dye(names) {
  const list = names.map(n => SETS[n]), uni = { uDye: { value: list.flatMap(s => KEYS.map((k, i) => rgb(s[k], SAME[i]))) } };
  return { uni, FS: f => f.replace('void main(){', CODE(list.length)).replace('vec3 dk=texture(uLit,vU).rgb;', 'vec3 dk=dyed(a,texture(uLit,vU).rgb); a=dyed(a,a);'), VS: v => v.replace('void main(){', 'in vec2 aDye; out vec2 vDye; void main(){ vDye=aDye;') };
}
// 0 = his body, 1 = his hat, 2 = his head, 3 = his boots (they stay as they are), for every corner of a net on bones
export function parts(mesh) {
  const G = mesh.geometry, I = G.attributes.skinIndex, W = G.attributes.skinWeight, B = mesh.skeleton.bones.map(b => /hat_/i.test(b.name) ? 1 : /Head|jaw|eye/i.test(b.name) ? 2 : /Foot|Toe/i.test(b.name) ? 3 : 0), n = I.count, o = new Uint8Array(n);
  for (let i = 0; i < n; i++) { let best = 0; for (let j = 1; j < 4; j++) if (W.getComponent(i, j) > W.getComponent(i, best)) best = j; o[i] = B[I.getComponent(i, best)]; } return o;
}
export async function dress(scene, B, name) {
  const s = SETS[name]; if (!s) return; const k = B.kit, d = dye([name]), q = parts(k.skin), a = new Float32Array(q.length * 2), m = k.skin.material; for (let i = 0; i < q.length; i++) a[i * 2] = q[i]; k.skin.geometry = k.skin.geometry.clone(); k.skin.geometry.setAttribute('aDye', new T.BufferAttribute(a, 2));
  k.skin.material = new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: m.uniforms, vertexShader: d.VS(m.vertexShader), fragmentShader: d.FS(m.fragmentShader) }); Object.assign(m.uniforms, d.uni); k.skin.material.uniforms = m.uniforms; B.model.scale.multiply(new T.Vector3(s.wide, s.tall, s.wide)); B.root.updateMatrixWorld(true);
  if (LOOK.play && LOOK.r) { scene.remove(B.root); await Promise.race([LOOK.r.compileAsync(B.root, new T.PerspectiveCamera(), scene).catch(() => {}), new Promise(f => setTimeout(f, 3000))]); scene.add(B.root); }
}
