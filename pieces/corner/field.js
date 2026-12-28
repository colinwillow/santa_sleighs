// WHAT LIES IN THE SNOW, and where two roads meet. Only paint: no triangle, no draw, no picture of its own on the graphics chip.
//   art/marks.webp (marks.py): boot prints, runners, tyres, twigs ... in strips; look.js puts it into the free fourth channel of the noise
//   chart(): a small map of the ground, one point a metre: how far to the nearest road, which way that runs, where roads meet, where one stops. Made in place/empty.js when the ground is laid
// Ground that carries all this has the paint key 61 (build.js: snow: 2), every other snow stays 60: roofs, caps, lumps
import * as T from 'three';
const one = new T.DataTexture(new Uint8Array([255, 128, 0, 128]), 1, 1); one.needsUpdate = true;
export const FU = { uGr: { value: one }, uGb: { value: new T.Vector4(0, 0, 0, 0) }, uRich: { value: 1 } };
// the switch 'Snow detail' on the performance page (assets/debug/perf.js) holds over a reload and on the slope as well
try { if ((JSON.parse(localStorage.getItem('santa.dev.perf') || '{}').off || []).includes('fine')) FU.uRich.value = 0; } catch (e) {}
// metres: ridge = where the plough leaves its ridge, beside = the boots along the road, sled = the runners beyond; near, far: between these the marks fade out; free: from here on trails run where they like
export const TAB = { ridge: 3.42, beside: 4.75, sled: 6.35, near: 17, far: 29, free: 5.6, rise: 1.15, deep: 2.1 };
const f = v => v.toFixed(3);
export const FIELD = `uniform sampler2D uGr; uniform vec4 uGb; uniform float uRich;
vec4 chart(vec2 p){ return texture(uGr,(p-uGb.xy)*uGb.zw); }
// one strip: x metres beside its middle, y metres along it
float strip(float k,float x,float y,vec2 gx,vec2 gy){ return abs(x)>.39?.5:textureGrad(uNo,vec2((k+.5)/8.+x/6.4,y/6.4),gx/6.4,gy/6.4).a; }
float more(float a,float b){ return abs(a-.5)>abs(b-.5)?a:b; }
// trails that run where they like: side by side lanes, each with its own walker, or with none; they come and go
float trail(vec2 p,vec2 gx,vec2 gy,vec2 d,float wide,float s){ vec2 q=vec2(d.y*p.x-d.x*p.y,dot(d,p)); gx=vec2(d.y*gx.x-d.x*gx.y,dot(d,gx)); gy=vec2(d.y*gy.x-d.x*gy.y,dot(d,gy));
  q.x+=sin(q.y*.19+s)*.75+sin(q.y*.057+s*2.)*1.9; float i=floor(q.x/wide), h=fract(sin(i*91.7+s*7.3)*4375.85), g=fract(h*57.31); float x=q.x-(i+.5)*wide-(h-.5)*(wide-2.6), on=smoothstep(-.75,-.45,sin(q.y*.13+h*41.)+sin(q.y*.31+g*17.)*.4); if(on<=0.||g>.86) return .5;
  float k=g<.40?0.:g<.58?1.:g<.74?5.:2.; if(k==2.) x=abs(x)-.72; return .5+(strip(k,x,h>.5?q.y:-q.y,gx,gy)-.5)*on; }
`;
// in the main of the paint, for key 61: n = the coarse noise already read, own = 1 on the land itself, 0 on the furrow of his sack. Gives fT (more or less light), fH (hollow), fD pressed in, fU thrown up, fI ink, fE earth
export const FIELD_MAIN = `
  float fT=0.,fH=0.,fC=0.,fD=0.,fU=0.,fI=0.,fE=0.,fS=0.; bool field=k>60.5&&k<61.5&&uGb.z>0.&&uRich>.5;
  if(field){ vec2 p=vP.xz, gx=dFdx(p), gy=dFdy(p); vec4 g=chart(p); float d=g.r*12.75, own=step(vCol.r,.82);
    // large: drifts, each with a light and a shaded side, and long calm hollows between them
    vec2 w=p*mat2(.88,.47,-.47,.88)*vec2(.043,.019), l=(uDay>.5?normalize(uSun.xz+1e-4):vec2(.55,-.83))*mat2(.88,.47,-.47,.88)*vec2(.043,.019)*1.25; float h0=texture(uNo,w).r, h1=texture(uNo,w+l).r, s=(h0-h1)*${f(TAB.rise)}*3.2+(j-.5)*.075*clamp(12./vD,.35,1.);
    /* calm where a road runs out under the snow, so that both sides of that edge are alike */ float quiet=1.-max(1.-g.a*2.,0.), flat1=smoothstep(2.6,4.4,d)*quiet; fT=clamp(s,-.34,.22)*flat1; fH=st(.085,-s)*flat1*(1.-smoothstep(45.,70.,vD)); fC=st(.10,s)*flat1*(1.-smoothstep(45.,70.,vD));
    float see=smoothstep(${f(TAB.far)},${f(TAB.near)},vD)*step(.5,N.y); if(see>0.){ float m=.5, way=g.g>.5?1.:0., sure=smoothstep(.72,.96,abs(g.g-.5)*2.); vec2 q=way>.5?p:p.yx; vec2 ax=way>.5?gx:gx.yx, ay=way>.5?gy:gy.yx; float v=q.y, u=d+sin(v*.21)*.16+sin(v*.67+1.)*.06;
      // medium: along the road the plough's ridge, boots, runners; further out trails that cross each other
      if(sure>0.&&d<8.2){ float x=u-${f(TAB.ridge)}, on=smoothstep(.30,.42,h0+.22*sin(v*.23)); if(abs(x)<.4) m=.5+(strip(3.,x,v,ax,ay)-.5)*on; else { float b=u+sin(v*.11+2.)*.45-${f(TAB.beside)}, c=u+sin(v*.083)*.5-${f(TAB.sled)}; if(abs(b)<.4) m=.5+(strip(0.,b,v,ax,ay)-.5)*smoothstep(-.3,.0,sin(v*.17)+.2); else if(abs(c)<.4) m=.5+(strip(1.,c,v,ax,ay)-.5)*smoothstep(-.1,.2,sin(v*.09+4.)); } m=.5+(m-.5)*sure; }
      float fr=smoothstep(.93,.985,N.y)*smoothstep(${f(TAB.free)},${f(TAB.free + 1.6)},d+3.*(1.-sure)); if(fr>0.){ /* one mark to a spot: what lies on top is read, the rest is left alone (.5 = nothing there) */ if(m==.5) m=.5+(trail(p,gx,gy,vec2(.44,.898),4.7,1.7)-.5)*fr; if(m==.5) m=.5+(trail(p,gx,gy,vec2(-.86,.51),7.1,5.1)-.5)*fr;
        // wind lines on the light side of a drift
        float wi=smoothstep(-.05,.10,s)*smoothstep(3.5,5.5,d); if(m==.5&&wi>0.){ vec2 e=vec2(.88*p.x-.47*p.y,.47*p.x+.88*p.y); float i=floor(e.x/.8), z=fract(sin(i*37.1)*917.3); if(z>.38) m=.5+(strip(6.,e.x-(i+.5)*.8,e.y+z*6.4,vec2(.88*gx.x-.47*gx.y,.47*gx.x+.88*gx.y),vec2(.88*gy.x-.47*gy.y,.47*gy.x+.88*gy.y))-.5)*wi*.9; } }
      // small, in groups: twigs and grass tips, clods near the road
      float cl=smoothstep(.60,.70,n1.r)*smoothstep(4.,5.2,d), cr=smoothstep(4.8,3.0,d)*smoothstep(.46,.58,n1.r); if(max(cl,cr)>0.){ vec2 c=vec2(p.x,p.y); float i=floor(c.x/.8), z=fract(sin(i*61.7)*733.1); if(z>.35||cr>0.){ float t1=strip(cr>cl?7.:4.,c.x-(i+.5)*.8,c.y+z*6.4,gx,gy); t1=.5+(t1-.5)*max(cl,cr); fI=(1.-st(.27,t1))*see; m=more(m,max(t1,.5)); } }
      m=.5+(m-.5)*see*own*quiet; fI*=own*quiet; fD=1.-st(.42,m); fU=st(.60,m); }
    // slush has eaten into the snow along the road: no edge drawn with a ruler
    if(d<3.1){ float e=texture(uNo,vP.xz*.55).g*.6+texture(uNo,vP.xz*.17).g*.4; fS=own*st(.5,smoothstep(2.95,2.45,d)*.9+(e-.5)*1.1)*step(.02,1.-smoothstep(2.9,3.1,d)); }
    fE=own*quiet*st(.64,j*.40+n2.g*.60+.30*smoothstep(4.4,2.6,d)-.22)*smoothstep(4.6,3.4,d)*(1.-smoothstep(30.,50.,vD)); }`;
// what comes of it: c = as it is so far, a = snow in the light, sd = in the shade, lit
export const FIELD_MIX = `if(field){ c=mix(c,mix(vec3(.40,.515,.465),vec3(.50,.60,.53),st(.62,n2.g))*mix(vec3(1.),vec3(1.25,1.22,1.32),uDay),fS); c=mix(c,c*mix(vec3(.80,.90,.90),vec3(.865,.925,.915),lit),fH); c=mix(c,c*vec3(1.13,1.10,1.08),fC*(1.-lit)); c=mix(c,mix(sd*vec3(.80,.83,.81),a*vec3(.80,.79,.74),lit),fE*.7); c=mix(c,mix(sd*vec3(.66,.72,.73),mix(a,sd,.80),lit),fD); c=mix(c,mix(mix(sd,a,.45),a*1.09,lit),fU); c=mix(c,mix(vec3(.15,.20,.165),vec3(.33,.30,.225),lit),fI*.9); }`;
// l = the squares (place/empty.js), at = the same as a Map, off = metres to the road, ends = the sides it leaves by, LANE = the two lanes of a lot
const sm = (a, b, x) => { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); };
export function chart(l, at, box, { off, home, ends, TILE, MID, LANE, through = [] }) {
  const PAD = 24, x0 = box.x0 - PAD, z0 = box.z0 - PAD, w = Math.ceil(box.x1 - box.x0) + 2 * PAD, h = Math.ceil(box.z1 - box.z0) + 2 * PAD, o = new Uint8Array(w * h * 4), H = TILE / 2, LOT = r => r === 'lot' || r === 'lotx';
  const doors = (s, dx, dz) => !s ? [] : LOT(s.road) ? dx ? [-LANE, LANE] : s.road === 'lotx' ? [0] : [] : ends(s.road, s.a).some(([a, b]) => Math.round(a) === dx && Math.round(b) === dz) ? [0] : [];
  // where a road stops without another one going on: [x, z of its end, the way out]; where paint of two ways meets: [x, z, inside this all of it, outside of it none]; where cars turn
  const stops = [], meets = [], turns = new Map(); for (const s of l) { const cx = MID[0] + s.x * TILE, cz = MID[1] + s.z * TILE, e = Math.max(...(s.e || [0])); for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const other = at.get((s.x + dx) + ',' + (s.z + dz)), D = doors(other, -dx, -dz); for (const q of doors(s, dx, dz)) { const ex = cx + dx * H + (dx ? 0 : q), ez = cz + dz * H + (dx ? q : 0); if (!D.includes(q)) { if (!through.some(([x, z]) => Math.abs(ex - x) < H && Math.abs(ez - z) < 1)) stops.push([ex, ez, dx, dz]); } else if (s.road === 'bend' || s.road === 'end') meets.push([ex, ez, 1.2, 4.5]); } }
    if (s.road === 'cross' || s.road === 'tee') { meets.push([cx, cz, 3.6 + e, 8.4 + e]); turns.set(s, s.road === 'tee' ? ends('tee', s.a)[0].map(Math.round) : [0, 0]); } if (s.road === 'lotx') for (const q of [-LANE, LANE]) meets.push([cx, cz + q, 3.4, 6.2]); }
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const x = x0 + i + .5, z = z0 + j + .5, k = (j * w + i) * 4, a = Math.floor((x - MID[0] + H) / TILE), b = Math.floor((z - MID[1] + H) / TILE), D = (X, Z) => { const s = at.get(Math.floor((X - MID[0] + H) / TILE) + ',' + Math.floor((Z - MID[1] + H) / TILE)); let m = 12.75; const look = t => { if (t) m = Math.min(m, off(t.road, ...home(t, X, Z), t.e)); }; look(s); return m; };
    const d = D(x, z), gx = Math.abs(D(x + .4, z) - D(x - .4, z)), gz = Math.abs(D(x, z + .4) - D(x, z - .4)), s = at.get(a + ',' + b); o[k] = Math.min(255, d * 20); o[k + 1] = gx + gz < .05 ? 128 : Math.round(255 * gx / (gx + gz)); if (s?.road === 'bend' || d > 12) o[k + 1] = 128;
    let m = 0, st = 0; for (const [p, q, r0, r1] of meets) { const v = Math.max(Math.abs(x - p), Math.abs(z - q)); if (v < r1) m = Math.max(m, 1 - sm(r0, r1, v)); } for (const [p, q, dx, dz] of stops) { const along = dx ? (p - x) * dx : (q - z) * dz, side = dx ? Math.abs(z - q) : Math.abs(x - p); if (side < 5.5 && along > -5 && along < 5) st = Math.max(st, along > 0 ? 1 - sm(.6, 4.6, along) : 1 - sm(.6, 5, -along)); }
    o[k + 2] = Math.round(m * 255); const tr = s && turns.get(s); let v = 0; if (tr) { const X = x - MID[0] - s.x * TILE, Z = z - MID[1] - s.z * TILE; v = tr[0] || tr[1] ? sm(-1, 1, X * tr[0] + Z * tr[1]) : 1; } o[k + 3] = Math.round(128 + 127 * (st > 0 ? -st : v)); }
  const t = new T.DataTexture(o, w, h); t.minFilter = t.magFilter = T.LinearFilter; t.generateMipmaps = false; t.needsUpdate = true; if (FU.uGr.value !== one) FU.uGr.value.dispose(); FU.uGr.value = t; FU.uGb.value.set(x0, z0, 1 / w, 1 / h); return t;
}
