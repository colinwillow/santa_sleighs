// THE FIGHT'S OWN PAINT: one sheet for town and giant (paint.webp, made by tools/titan_paint.py): boards, shingles under snow, brick, planks, worn red, worn gold, cream, iron, windows and doors.
// coat(M) teaches a set of materials to use it: in Build { t: 'tboards' } and so on. CRUSH: a house that gives way under a sole, worked out where it is drawn (houses.js, land.js)
import * as T from 'three';
import { TX } from '../../pieces/corner/build.js';
import { U } from '../../pieces/corner/look.js';
import { LOOK } from '../../pieces/corner/strips.js';
// name -> layer, metres per repeat (tred, tgold, tcream, tiron: in the giant's units of ten metres, see model.js)
export const PAINT = { tboards: [20, 3.7], troof: [21, 5.6], tbrick: [22, 3.4], twood: [23, 2.4], tlocks: [29, .62], tred: [24, .58], tgold: [25, .56], tcream: [26, .55], tiron: [27, .60], tplate: [28, 1], tsole: [23, .5], ttrim: [26, 3], tsteel: [27, 3], tfir: [26, .42] };
Object.assign(TX, PAINT); U.uPaint = { value: null };
export async function paint() {
  if (U.uPaint.value) return; const im = new Image(); im.src = new URL('./paint.webp', import.meta.url).href; await im.decode(); const N = im.width, L = im.height / N, cv = document.createElement('canvas'); cv.width = N; cv.height = N; const cx = cv.getContext('2d', { willReadFrequently: true }), slim = LOOK.lean, px = slim ? new Uint16Array(N * N * L) : new Uint8Array(N * N * L * 4), B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  // square by square: one tall canvas would be more than some phones allow. 16 bits a point there, as the street's tiles
  for (let l = 0; l < L; l++) { cx.drawImage(im, 0, -l * N); const d = cx.getImageData(0, 0, N, N).data; if (!slim) { px.set(d, l * N * N * 4); continue; } for (let i = 0, o = l * N * N; i < N * N; i++) { const h = (B[((i / N | 0) & 3) * 4 + (i % N & 3)] + .5) / 16, k = i * 4; px[o + i] = Math.min(31, d[k] / 8.2258 + h | 0) << 11 | Math.min(31, d[k + 1] / 8.2258 + h | 0) << 6 | Math.min(31, d[k + 2] / 8.2258 + h | 0) << 1 | 1; } }
  const a = new T.DataArrayTexture(px, N, N, L); if (slim) { a.type = T.UnsignedShort5551Type; a.unpackAlignment = 2; } a.wrapS = a.wrapT = T.RepeatWrapping; a.minFilter = T.LinearMipmapLinearFilter; a.magFilter = T.LinearFilter; a.generateMipmaps = true; a.anisotropy = 4; a.needsUpdate = true; U.uPaint.value = a; cv.width = 1;
}
// large worn patches on top, so that no two walls are alike; in a window only the light shines, not its frame
// the sleigh's plain metal (a shared tile with specks all over) wears the painted iron here
const LOOKUP = `if(k==2.) a*=texture(uPaint,vec3(vU*0.591,7.)).rgb*1.9; else if(k<20.) a*=texture(uTiles,vec3(vU,k)).rgb; else if(k<40.){ vec3 pt=texture(uPaint,vec3(vU,k-20.)).rgb; a=k==21.||k==28.?pt:min(a*pt*2.,vec3(.93,.90,.80)); if(k!=28.) a*=1.+(texture(uNo,vU*.17+.2).g-.5)*.42; else if(e>0.) e*=smoothstep(.16,.42,pt.r-pt.b); /* the giant: what looks down has its shadow painted on, with a torn edge */ if(k>23.&&k!=28.&&k!=26.){ float q=smoothstep(.0,.05,-normalize(vN).y-.12+(texture(uNo,vU*.9+.4).r-.5)*.7); a*=mix(vec3(1.),vec3(.60,.62,.72),q); } }`;
export function coat(M) { for (const n in M) { const m = M[n]; if (!m?.fragmentShader?.includes('if(k<20.) a*=')) continue; m.fragmentShader = m.fragmentShader.replace('if(k<20.) a*=texture(uTiles,vec3(vU,k)).rgb;', LOOKUP).replace('void main(){', 'uniform sampler2DArray uPaint; void main(){'); } return M; }
// ---- A HOUSE UNDER A SOLE. aQ: where the sole is in the house's own metres (x, z), how high it still is, the house's number (99 high = nobody there). aR: which way the sole points (cos, sin), 0, 0. aD: half width, half depth, eaves, ridge
// Every column of the house is pressed down to what is left under the sole; next to it the roof hangs down into the hole. What is pressed away goes outwards: first the walls bulge, then they fold flat onto the snow.
const CR = stack => `in vec4 aQ,aR,aD; out float vCr;
float h1(vec3 p){ return fract(sin(dot(floor(p*37.+.5),vec3(12.9,78.2,37.7)))*43758.5); }
vec3 crush(vec3 p){ if(aQ.z>50.) { vCr=0.; return p; } vec2 r=p.xz-aQ.xy; vec2 f=vec2(aR.x*r.x-aR.y*r.y,aR.y*r.x+aR.x*r.y); vec2 b=vec2(3.9,6.1); f.y-=1.7; float d=length(max(abs(f)-b,0.)), H=max(aQ.z,.42); float all=1.-clamp(H/aD.w,0.,1.);
 float j=h1(p+aQ.w), j2=h1(p.zxy+aQ.w*1.7), j3=h1(p.yzx+aQ.w*.6);
${stack ? ' float over=1.-smoothstep(.0,.6,d); float hh=mix(p.y,min(p.y,H+j*.5),over); vCr=over*step(H,p.y); vec3 o=vec3(p.x,hh,p.z); o.x+=o.y*.10*all*all*sign(p.x); o.z+=o.y*.05*all*sin(aQ.w); return o;' : ` float top=mix(aD.w,aD.z,clamp(abs(p.x)/aD.x,0.,1.)); float L=H+d*mix(1.9,.42,smoothstep(.15,.95,all))+all*all*(.10+1.1*j*smoothstep(0.,2.2,d)+.12*sin(p.x*1.1+aQ.w)+.10*sin(p.z*.9+aQ.w*2.)); float s=min(1.,L/top), k=1.-s, h=clamp(p.y/top,0.,1.1);
 vec2 o=vec2(p.x/aD.x,p.z/aD.y); o=sign(o)*pow(min(abs(o),vec2(1.15)),vec2(2.2)); float g=sin(min(h,1.)*3.1416)*1.5*k*(1.-k*.6)+k*k*k*h*2.6*(.7+.6*j2); vec3 q=p; q.y=p.y*s+k*.10; q.xz+=o*g; q+=(vec3(j,j2,j3)-.5)*vec3(1.1,.35,1.1)*k*min(1.,h*3.); q.y=max(q.y,.04+.1*h); vCr=k; return q;`} }
`;
// makes a drawn-many-times material give way
export function giving(m, stack) { const c = m.clone(); c.uniforms = m.uniforms; c.vertexShader = m.vertexShader.replace('void main(){', CR(stack) + 'void main(){').replace(/vec4\(position,1\.\)/g, 'vec4(crush(position),1.)');
  if (m.fragmentShader.includes('uPaint')) c.fragmentShader = m.fragmentShader.replace('void main(){', 'in float vCr; void main(){').replace('vec3 N=normalize(vN)', 'if(vCr>.22&&k!=60.){ float w=texture(uNo,vU*.45+.13).r, z=(vCr-.22)*.40; if(w<z*.80) discard; if(w<z*.80+.045){ a=vec3(.62,.44,.25); e=0.; } if(vCr>.5) e*=.35; } vec3 N=normalize(vN); if(vCr>.05) { N=normalize(cross(dFdx(vP),dFdy(vP))); if(dot(N,cameraPosition-vP)<0.) N=-N; } vec3 N0=N');
  return c; }
