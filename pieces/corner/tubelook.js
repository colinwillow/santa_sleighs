// TRIAL, only with ?town=3&look=tube in the address (docs/STYLE_TEST.md): Walter's porch and yard lit by ONE lamp, the bare tube over his door (assets/yard/tube.js). Without it the shaders are the same text as ever and nothing here is loaded.
//   tubed(fragment, kind)   look.js and santa/body.js hand their shaders through here: 'solid' (houses, things, snow), 'road', 'body'; assets/cars/drive/snow.js its snow for the plough, 'snow'
//   hang(O), inside(yes)    assets/houses/walter/index.js: hangs the tube, gives back step(dt); inside the rooms nothing of this shows
// No lamp in real time: every pixel near the house measures how far it is from the tube, and whether a post or the rail stands between; one distance and at most two lookups in the noise
import { SUN } from './day.js';
export const ON = typeof location !== 'undefined' && new URLSearchParams(location.search).get('look') === 'tube';
export const LOOKS = {
  // the house: threshold of the front door in the world, how high its porch lies
  at: [12.1, 2.6], floor: .43, tube: [0, 2.60, 1.10],
  // how far the bright patch reaches and the weak one, both with an edge; how strong; how dark it is outside, for things and for people (he must be found at once); how far round the house it goes, and where it is over
  core: 2.45, near: 4.5, k: [.46, .54], dark: [.33, .45, .49], people: .62, reach: [6.5, 12],
  cold: [1.52, 1.64, 1.50], skin: [.94, 1.06, 1.02], bulbs: .62, wall: .88, snow: 1.0 };
// below 0 = none of it: no tube hangs in this street, or he is inside
export const TB = { uTb: { value: -1 } };
const f = v => v.toFixed(3), v3 = a => `vec3(${a.map(f).join()})`;
const GL = kind => { const L = LOOKS, [X, Z] = L.at, F = L.floor, T = [X + L.tube[0], F + L.tube[1], Z - L.tube[2]], people = kind === 'body', solid = kind === 'solid' || kind === 'snow'; return `
uniform float uTb;
void tube9(vec2 k0,vec3 n0){ if(uDay>.5||uTb<0.||roomed(vP)) return; vec3 h9=vec3(${f(X)}-vP.x,vP.y-${f(F)},${f(Z)}-vP.z); float far9=smoothstep(${f(L.reach[0])},${f(L.reach[1])},length(h9.xz-vec2(0.,3.))); if(far9>=1.||h9.z<-9.) return;
  vec3 q9=vP-${v3(T)}; float d9=length(q9), n9=d9<4.6?textureLod(uNo,vP.xz*.23+vP.y*.17,0.).g*.5:1.;
  float e9=${solid ? 'k0.y*.01' : '0.'}, un9=1.-st(.17,q9.y);
  float k9=un9*(${f(L.k[0])}*(1.-st(${f(L.near)},d9+n9))+${f(L.k[1])}*(1.-st(${f(L.core)},d9+n9*.8)));
  // what stands at the edge of the porch throws its shadow into the yard: the floor itself, four posts, the rails with their bars
  if(h9.z>2.12&&k9>0.){ float t9=(2.06-${f(L.tube[2])})/(h9.z-${f(L.tube[2])}); vec2 c9=mix(vec2(${f(L.tube[0])},${f(L.tube[1])}),h9.xy,t9); float ax=abs(c9.x), s9=step(c9.y,0.); s9=max(s9,step(abs(ax-1.55),.10)); s9=max(s9,step(1.55,ax)*step(ax,4.4)*step(c9.y,.84)*max(step(.74,c9.y),step(fract(ax*4.6),.36))); s9=max(s9,step(3.2,c9.y)); k9*=1.-.85*s9; }
  k9*=uTb; ${solid ? `
  bool sn9=k0.x>55.&&k0.x<65.;
  // the wall behind him: calm, the flakes nearly gone
  if(e9<.3&&abs(h9.z)<.12&&h9.y>0.&&h9.y<3.4&&abs(h9.x)<4.7&&n0.z<-.5){ float l=dot(o.rgb,vec3(.3,.6,.1)), g=max(max(o.r,o.g),o.b); o.rgb=mix(o.rgb,mix(vec3(.300,.340,.300),vec3(.350,.392,.345),st(.44,l))*(.86+.28*texture(uNo,vP.xy*vec2(.5,2.1)).g),${f(L.wall)}*step(o.r,o.g*1.45)); }
  // snow nearly white, and between it the dark ground: big worn places first, broken edges after
  if(sn9&&n0.y>.35){ float l=dot(o.rgb,vec3(.3,.6,.1)); vec3 wh=mix(vec3(.47,.55,.55),vec3(.90,.925,.865),st(.60,l)); float yard=step(2.9,h9.z)*step(h9.y,-.20)*(1.-smoothstep(5.6,8.2,h9.z)); if(yard>0.){ float a=texture(uNo,vP.xz*.085+.31).g, b=texture(uNo,vP.xz*vec2(.42,.55)).g, c=texture(uNo,vP.xz*1.7).g, m=a*.50+b*.35+c*.15-.10*(1.-smoothstep(.5,2.0,abs(h9.x+.2)))+.20*(1.-yard); float bare=1.-st(.445,m), rim=(1.-st(.470,m))*(1.-bare); vec2 j=vP.xz*vec2(1.25,1.25); j.x+=.5*floor(mod(floor(j.y),2.)); vec2 fr=abs(fract(j)-.5); float jo=step(.475,max(fr.x,fr.y)); vec3 gr=mix(vec3(.165,.20,.18),vec3(.225,.262,.235),st(.5,c*.6+b*.4)); gr*=1.-.45*jo; wh=mix(wh,vec3(.40,.485,.485),rim); wh=mix(wh,gr*(.75+.5*l),bare); } wh*=mix(vec3(1.),vec3(.76,.71,.75),k9); o.rgb=mix(o.rgb,wh,(1.-far9)*${f(L.snow)}); }` : ''}
  float g9=max(max(o.r,o.g),o.b), w9=${solid ? 'st(.30,e9)' : '0.'};
  ${solid ? `if(h9.z>2.&&h9.z<2.3&&h9.y>2.35&&h9.y<2.78&&max(o.r,o.g)>.2){ if(w9<.5) k9*=.12; o.rgb*=mix(1.,w9>.5?${f(L.bulbs)}:.62,1.-far9); }` : ''}
  vec3 dk=mix(${people ? v3([L.people, L.people * 1.08, L.people * 1.06]) : v3(L.dark)},vec3(1.),far9), li=${v3(people ? L.skin : L.cold)};
  ${solid ? 'if(sn9) dk*=mix(1.28,1.,far9);' : ''} vec3 m9=mix(dk,li,k9*(1.-far9)); ${people ? 'o.rgb=mix(o.rgb,vec3(dot(o.rgb,vec3(.3,.6,.1)))*vec3(.88,1.04,.93),.34*k9*(1.-far9));' : 'float gy=.42*(1.-w9)*k9*step(max(o.r,.01),o.g*1.7); o.rgb=mix(o.rgb,vec3(dot(o.rgb,vec3(.3,.6,.1)))*vec3(.90,1.05,.92),gy);'}
  o.rgb*=mix(m9,vec3(1.),w9*.85);
}`; };
// the shader's own words stay whole, because others build on them later (mush.js, soot, wounds): one function before main, called after the colour is set
// people near it take their light from the tube: a hard edge from above instead of the far street lamp
const key = s => { const [X, Z] = LOOKS.at, T = v3([X + LOOKS.tube[0], LOOKS.floor + LOOKS.tube[1], Z - LOOKS.tube[2]]); return s.replace(/L=normalize\((uKey[^;]*?\*\.95)\)/, (m, a) => `L=normalize(mix(${a},normalize(${T}-vP)*1.4+V*.15,uDay>.5||uTb<0.?0.:1.-smoothstep(4.,6.5,length(${T}-vP))))`); };
export const tubed = (s, kind) => { if (!ON || !/\bvP\b/.test(s)) return s; const t = kind === 'body' ? key(s) : s, i = t.lastIndexOf('o=vec4(paper('), j = t.indexOf(';', i) + 1, a = t.indexOf('void main(){'); if (i < 0 || a < 0) throw new Error('tubelook: the shader has changed: ' + kind); return t.slice(0, a) + GL(kind) + t.slice(a, j) + ({ solid: ' tube9(vK.xy,vN);', snow: ' tube9(vec2(61.,0.),vec3(0.,1.,0.));' }[kind] || ' tube9(vec2(0.),vec3(0.));') + t.slice(j); };
// inside his house its own lamps shine
export const inside = on => { if (on) TB.uTb.value = -1; };
export async function hang(O) {
  const { make } = await import('../../assets/kit.js'), A = await make('yard/tube', null, { long: 2.0, seed: 3, drop: .10 }), [tx, ty, tz] = LOOKS.tube; A.root.position.set(tx, .4 + ty + .165, tz); O.root.add(A.root); let t = 0;
  // the lantern beside the door is his switch: when he puts it out (index.js, porch) the tube goes out
  const lamp = O.parts.pl_on; lamp.scale.setScalar(.001); return dt => { t += dt; const on = lamp.visible; if (A.state.out.to === +on) A.act('out', !on); A.step(dt, t); TB.uTb.value = A.lights[0].k; if (O.lights[0]) O.lights[0].k = 0; O.lit?.(); if (O.root.visible && on && SUN.now < .5) A.hum('bd_tube', .22, 1); };
}
