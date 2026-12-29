// The look: flat cel tones with hard torn edges, teal shadow, thin ink, teal rim light, paper grain. No post effects: everything happens where the surface is drawn.
import * as T from 'three';
import { LOOK, sheet as painted } from './strips.js';
import { DAY, SUN, GLSL, v3 } from './day.js';
import { ON as TUBE, TB, tubed } from './tubelook.js';
import { FU, FIELD, FIELD_MAIN, FIELD_MIX } from './field.js';
const S = (c) => '#version 300 es\n' + c;
export const LAMP = new T.Vector3(.8, 10.5, -9);
// Several places side by side (place/town.js): a grid of squares, TILE metres each, every one lit by its own lamp like the first. at = the square Santa is in, cells = the squares that get shadows, all = first and last square. LAMP is always the lamp of the square he is in. The street is one square and never notices.
export const TILE = 26, MID = [-.5, -9], TOWN = { at: [0, 0], cells: [[0, 0]], quick: false, rt: null }, L0 = LAMP.clone();
export function townAt(x, z) { TOWN.at = [x, z]; LAMP.set(L0.x + x * TILE, L0.y, L0.z + z * TILE); }
export const U = {
  uTiles: { value: null }, uPl: { value: null }, uNo: { value: null }, uSh: { value: null }, uShM: { value: new T.Matrix4() }, uSs: { value: null }, uSsM: { value: new T.Matrix4().multiplyScalar(0) }, uT: { value: 0 }, uPx: { value: new T.Vector3(1536, 1024, 1) }, uFog: { value: new T.Color(0, 0, 0) },
  // how much of its own paint everything shows without any light (Colin's rule), the street and all assets. 0 = none
  uSelf: { value: 1 },
  // metres of clear air before the fog begins, for looking at a town from high above
  uAir: { value: 0 },
  // how bright the sky is: back to 1 every frame (street.js); what wants it darker while he stands before it turns it down in its own step (assets/club/front.js)
  uSky: { value: 1 },
  // how thick the outlines round figures are and how much of their turquoise edge: 1 in the game, thinner in the first shots (title/first.js)
  uLine: { value: 1 },
  // 1 = a town while he walks: what is far off lies darker, so that one sign can call
  uDusk: { value: 0 },
  // DARKER, for the shots of the start and of the loading pictures (Colin's drawings): 1 = street, sky and snow a good step darker; lamps, windows and neon stay as they are, so they glow. 0 in the game
  uNight: { value: 0 },
  // 0 = night, 1 = morning (day.js); where the sun stands
  // the room he is in, if it has lamps of its own (assets/roomlook.js): its floor plan, and how much darker everybody in it stands outside the lamps' pools
  uRm: { value: new T.Vector4(0, 0, 0, 0) }, uRk: { value: 0 }, /* its lamps: inside they stand in the place of the street's six */ uLP: { value: Array.from({ length: 6 }, () => new T.Vector4(0, -99, 0, .001)) }, uLC: { value: Array.from({ length: 6 }, () => new T.Vector3()) },
  /* a land without street lamps (pieces/town/outside.js): xyz = where the moon stands, w = 1: it lights everything instead of the lamp */ uMoon: { value: new T.Vector4(0, 1, 0, 0) }, uDay: { get value() { return SUN.now; } }, uSun: { value: SUN.dir },
  // where wires are left out: a slanted box in the picture (middle, then what turns pixels into -1..1), see clearWires in title/sign.js
  uWn: { value: 0 }, uWm: { value: new T.Vector2() }, uWb: { value: new T.Vector4(1e6, 1e6, 1e6, 1e6) },
  // squares: first and last one; which square has which part of the shadow sheet; how much of the sheet the near one leaves free
  uTw: { value: new T.Vector4(0, 0, 0, 0) }, uTs: { value: [0, 99, 99, 99, 99].map(i => new T.Vector4(i, i, 0, 0)) }, uTn: { value: new T.Vector2() },
  // the small map of the ground (field.js)
  ...FU, ...(TUBE ? TB : {}),
  uP: { value: [] }, uC: { value: [] }, uR: { value: [] }, uRC: { value: [] },
};
export const COMMON = `precision highp float; precision highp sampler2DArray; uniform float uLine;
uniform sampler2DArray uTiles; uniform sampler2D uPl,uNo; uniform highp sampler2DShadow uSh,uSs; uniform mat4 uShM,uSsM; uniform float uT; uniform float uSelf; uniform float uAir; uniform float uDusk; uniform float uNight; uniform float uDay; uniform vec3 uSun; uniform vec4 uMoon; uniform vec3 uPx; uniform vec4 uP[6]; uniform vec3 uC[6]; uniform vec4 uTw,uTs[5]; uniform vec2 uTn; uniform vec4 uRm; uniform float uRk; uniform vec4 uLP[6]; uniform vec3 uLC[6];
bool roomed(vec3 p){ return uRk>0.&&p.x>uRm.x&&p.x<uRm.y&&p.z>uRm.z&&p.z<uRm.w&&p.y<5.&&p.y>-1.; }
vec3 inroom(vec3 p){ return roomed(p)?mix(vec3(1.),vec3(.20,.29,.30),uRk):vec3(1.); }
vec2 tile(vec3 p){ return clamp(floor((p.xz-vec2(-.5,-9.))/26.+.5),uTw.xy,uTw.zw); }
${GLSL}
// the snow's light and shadow, and grey smoke, by day (for shaders of their own)
vec3 dayLit(vec3 a){ return a*mix(vec3(1.),${v3('snow')},uDay); }
vec3 daySh(vec3 a,vec3 n){ return a*mix(n,${v3('snowS')},uDay); }
vec3 daySmoke(vec3 c){ float l=dot(c,vec3(.3,.6,.1)); return mix(c,mix(vec3(.50,.525,.55),vec3(.905,.885,.845),smoothstep(.30,.86,l)),uDay); }
const vec3 FOG=vec3(.176,.306,.267), LAMP=vec3(${LAMP.x.toFixed(2)},${LAMP.y.toFixed(2)},${LAMP.z.toFixed(2)});
// dark paint gets more of its own colour back than light paint, what is lit already gets little; a = the paint, c = as it is lit
// warm light on teal paint turns olive and ochre, never lime green: the colder the paint, the more only its brightness counts
vec3 warm(vec3 a, vec3 C){ return mix(a*C, dot(a,vec3(.3,.6,.1))*C*vec3(.88,.92,.95), smoothstep(-.02,.10,min(a.g,a.b)-a.r)*smoothstep(.15,.6,C.r-C.b)); }
vec3 ownPaint(vec3 c,vec3 a,float k){ const vec3 G=vec3(.3,.6,.1); float w=max(dot(a,G),.004); return c+(a*.80+vec3(.022,.029,.026))*(1.-smoothstep(.10,.80,w))*k*uSelf*(1.-.45*uNight)*(1.-.6*uDay)*(1.-.8*min(dot(c,G)/w,1.)); }
vec3 night(){ return mix(vec3(1.),vec3(.52,.58,.64),uNight); }
float st(float a,float x){ return clamp((x-a)/max(fwidth(x-a),1e-5)+.5,0.,1.); }
// aK.x 120 = a dark room behind real glass (assets/houses/given.js): the snow of the street lies in the pane, slanting
// ground of a yard (assets/diner/yard.js): m = how wet, how full of slush, how oily; p = metres across and along; ln = a painted line. The road's torn strokes
vec3 yard(vec3 m,vec2 p,bool ln){ float a=texture(uNo,p*vec2(.62,.15)+.2).g, b=texture(uNo,p*vec2(1.7,.5)+.6).g, w=texture(uNo,p*vec2(.16,.07)).r, d=texture(uNo,p*1.3+.4).g, n=a*.6+b*.4;
  vec3 c=mix(vec3(.245,.31,.28),vec3(.315,.375,.335),st(.52,n*.6+w*.4)); if(ln) c=mix(c,vec3(.77,.73,.58),st(.36,n));
  float wt=st(mix(.86,.22,m.r),n); c=mix(c,vec3(.15,.215,.20),wt); c=mix(c,vec3(.31,.49,.46),wt*st(.60,a*.55+w*.45)); 
  float tr=m.r*m.g>.12?step(-.15,sin((p.y-abs(fract(p.x*3.1)-.5)*.35)*34.)):1., s=a*.72+b*.28; c=mix(c,vec3(.47,.61,.57),st(mix(.88,.30,m.g),s)*tr); c=mix(c,vec3(.88,.86,.76),st(mix(1.02,.44,m.g),s)*tr);
  float o=m.b-(d-.5)*.9; c=mix(c,vec3(.115,.13,.12),st(.42,o)); c=mix(c,vec3(.27,.31,.40),st(.62,o)*st(-.70,-o)); c=mix(c,vec3(.36,.27,.36),st(.72,o)*st(-.77,-o)); return c; }
vec3 glint(vec3 a,vec3 p){ float s=fract((p.x+p.z)*.36+p.y*.52+(texture(uNo,(p.xy+p.z)*.5).g-.5)*.07); return mix(a*1.15,vec3(.20,.33,.31),max(st(.70,s)*.62,st(.0,.045-abs(s-.50))*.55)); }
// aK.x 110 = the painted window with nobody home: frame, cross and folds as painted, the glass dark; low in it lies the snow of the street, above it a strip of sky, frost in the corners
vec3 asleep(vec3 a,vec2 u){ vec2 q=(u*2048.-vec2(1704.,256.))/256.; float l=dot(a,vec3(.3,.6,.1)), n=texture(uNo,u*9.).g-.5, g=smoothstep(.16,.34,a.r-a.b), s=q.x*.62+q.y; vec3 c=mix(vec3(.055,.095,.088),vec3(.135,.205,.185),smoothstep(.40,.72,l)); c=mix(c,vec3(.20,.33,.31),st(.92,s+n*.16)*.8); c=mix(c,vec3(.24,.38,.355),st(.0,.05-abs(s-.56+n*.03))*.7); c=mix(c,vec3(.52,.62,.56),st(.86,length((q-.5)*vec2(1.42,1.42))+n*.22)*.75); vec2 b=min(q,1.-q); float f=1.-st(.062,min(b.x,b.y)); return mix(mix(a*vec3(.62,.70,.68),c*min(1.,l*3.+.35),g),vec3(.60,.62,.54)*min(1.,l*1.05+.06),f); }
vec3 paper(vec3 c){ vec2 q=gl_FragCoord.xy/uPx.z; float g=texture(uNo,q/380.).b-.5, m=texture(uNo,q/900.).r-.5; return c*(1.+g*.2+m*.09)+g*.018; }
vec3 fog(vec3 c,float d,float e){ vec3 fg=mix(FOG*night(),${v3('air')},uDay); c*=1.-uDusk*(1.-uDay)*smoothstep(15.,55.,d)*(.26+.22*min(e,1.)); return mix(c,fg,(1.-exp(-max(d-13.-uAir,0.)/mix(62.,85.,uDay)))*(1.-.8*min(e,1.)*(1.-uDay))); }
// his own moving shadow (santa/body.js); a matrix of zeros = nobody there
float him(vec3 p){ vec4 q=uSsM*vec4(p,1.); vec3 s=q.xyz*.5+.5; if(q.w<.5||s.x<0.||s.y<0.||s.x>1.||s.y>1.||s.z>1.) return 1.; return st(.5,texture(uSs,vec3(s.xy,s.z-.0022))); }
float shade(vec3 p,vec3 N,float j){ vec3 w=(j-.5)*vec3(.2,.14,.2); w-=N*dot(N,w); vec2 t=tile(p),k=1.-uTn; vec4 b=uTs[0]; if(t!=b.xy){ k=vec2(.25,.5); for(int i=1;i<5;i++) if(t==uTs[i].xy) b=uTs[i]; } p-=vec3(t.x,0.,t.y)*26.; if(uTn.x>0.&&uDay<.5&&13.-max(abs(p.x+.5),abs(p.z+9.))<j*3.4-.6) return 1.; vec4 q=uShM*vec4(p+N*(.06+.06*uDay)+w,1.); vec3 s=q.xyz/q.w*.5+.5; if(t!=b.xy||s.x<0.||s.y<0.||s.x>1.||s.y>1.) return 1.; return st(.5,texture(uSh,vec3(b.zw+s.xy*k,s.z-.0006))); }
`;
const VS = `precision highp float; in vec4 color; in vec4 aK; out vec3 vP,vN,vCol; out vec2 vU; flat out vec4 vK; out float vD; uniform float uT; uniform float uDay;
void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; vCol=color.rgb; vU=uv; vK=aK; vec4 q=viewMatrix*w; vD=-q.z; gl_Position=projectionMatrix*q; /* gloss 2 and light of its own: only there by day (smoke over the far roofs, place/horizon.js) */ if(aK.w>190.&&aK.y>90.&&uDay<.35) gl_Position=vec4(2.,2.,2.,1.); }`;
const FS = cut => COMMON + FIELD + `in vec3 vP,vN,vCol; in vec2 vU; flat in vec4 vK; in float vD; out vec4 o;
void main(){
  float k=vK.x, e=vK.y*.01; vec3 a=vCol; bool snow=k>55.&&k<65.;
  if(k<20.) a*=texture(uTiles,vec3(vU,k)).rgb; else if(k>125.) a=yard(vCol,vU,vK.z>3.); else if(k>90.){ vec4 t=texture(uPl,vU); ${cut ? 'if(t.a<.5) discard;' : ''} a=t.rgb; a.g+=.09*a.r*st(.25,a.r-a.g); if(k>115.) a=glint(a*vCol,vP); else if(k>105.) a=asleep(t.rgb,vU); else a*=mix(vCol,vec3(1.),st(.38,t.r-t.b)*st(.3,t.g)); }
  vec3 N=normalize(vN), V=normalize(cameraPosition-vP);
  vec2 q=vec2(vP.x+vP.z*.83+vP.y*.21, vP.y*1.15-vP.x*.31+vP.z*.27);
  if(snow) q=vU;
  vec4 n1=texture(uNo,q*(snow?.33:.19)), n2=texture(uNo,q*1.9+.3); float j=n1.g*.75+n2.g*.25;
  vec2 ti=tile(vP); vec3 tp=vP-vec3(ti.x,0.,ti.y)*26.; float rt=smoothstep(.3,2.4,tp.x); vec3 L=vec3(LAMP.x-tp.x-(snow?0.:3.6*rt), LAMP.y-vP.y, snow?-3.2:mix(clamp(LAMP.z-tp.z,-6.,2.6),1.8,rt)); if(k==7.) L=vec3(5.2,3.6,4.4); L=normalize(L); if(uMoon.w>.5) L=uMoon.xyz;
  float nl=dot(N,L), sun=dot(N,uSun), tru=dot(N,uDay>.5?uSun:normalize(LAMP-vP+vec3(ti.x,0.,ti.y)*26.)), sh=tru>.02&&uMoon.w<.5&&(vP.z-ti.y*26.>-14.45||uTw!=vec4(0.))?shade(vP,N,j):1., hm=him(vP+N*.03), deep=(1.-hm)*(1.-sh)*step(.6,N.y);
  // by day the sun is the lamp: level ground is just lit, what leans away from it is not
  if(uDay>0.){ nl=mix(nl,snow?.80+(sun-uSun.y)*1.1:.26+sun,uDay); L=normalize(mix(L,uSun,uDay)); }
  vec3 c;${FIELD_MAIN}
  if(snow){
    float am=clamp(9./vD,.4,1.), wx=vU.x*1.25+(n1.r-.5)*1.6, sc=max(abs(sin(wx*3.14)),.8*abs(sin(wx*5.3+1.))); float t=nl+(j-.5)*.13*am+(n1.r-.5)*(field?.08:.20)+(sc-.72)*(field?.10:.30)*am+vK.w*.0042+fT; float lit=st(.68,t)*max(sh,vK.w*.01)*hm; vec3 sd=a*mix(vec3(.43,.665,.70),${v3('snowS')},uDay); a*=mix(vec3(1.),${v3('snow')},uDay); sd=mix(sd,sd*vec3(.84,.9,.9),st(t,.16));
    c=mix(sd,a,lit); ${FIELD_MIX} c=mix(c,mix(vec3(.89,.88,.72),vec3(.985,.945,.845),uDay),lit*st(.95,1.-max(dot(N,V),0.)+(j-.5)*.12)*st(-5.,-vD));
  } else {
    float t=nl+(j-.5)*.13; float lit=st(.30,t)*sh*hm; if(uDay>0.) a=mix(a,calm(a),uDay); vec3 sd=a*mix(vec3(.44,.545,.54),${v3('shade')},uDay); if(N.y<-.5) sd*=vec3(.74,.70,.66);
    a*=mix(vec3(1.),${v3('lit')},uDay); c=mix(sd,a,lit); vec3 H=normalize(L+V); float g=vK.w*.01; c=mix(c,min(a*1.35+vec3(.16,.15,.1),1.),lit*st(1.-.055*g,dot(N,H)+(j-.5)*.012)*st(.01,g));
  }
  // on ground that lies in the street's shadow already his own still shows, a step darker, so his feet always stand on something
  c*=mix(vec3(1.),vec3(.64,.74,.78),deep);
  c*=night()*inroom(vP);
  bool R=roomed(vP);
  for(int i=0;i<6;i++){ vec4 lp=R?uLP[i]:uP[i]; vec3 r=lp.xyz-vP; float d=length(r)+(j-.5)*.3; float f=st(.05,dot(N,r/d))*(st(d,lp.w)*.5+st(d,lp.w*.8)*.5); c=max(c,mix(c,warm(a,R?uLC[i]:uC[i])*mix(1.,${DAY.lamp.toFixed(2)},uDay),f)); }
  float fr=1.-max(dot(N,V),0.); c=mix(c,mix(vec3(.29,.80,.73)*night(),c*1.12+.03,uDay),st((snow?.87:.80)-.10*(j-.5),fr)*st(.02,N.y+.35*N.x*sign(vP.x-ti.x*26.))*vK.z*.01);
  float fl=e>1.5?st(.12,fract(sin(floor(uT*9.+vCol.r*40.+floor(vP.z*2.2)*3.7)*12.9)*43758.5)):1.;
  // by day most windows are grey glass, bulbs and signs are only their own paint
  if(uDay>0.&&e>.05){ float w=textureLod(uNo,floor(vP.xz/7.+N.xz*.4)*.137+.02,0.).r; bool warmed=a.r>.42&&a.r-a.b>.12&&a.r>=a.g; float on=k>90.||e<1.5&&warmed&&k<1.?step(1.-${DAY.lit3.toFixed(2)},fract(w*7.)):0.; if(vD>100.) on=1.; if(on<.5){ vec3 g=k>90.||warmed&&abs(N.y)<.2&&e<1.2?pane(a):a*.92; g*=mix(.80,1.04,step(.0,sun)); c=mix(c,g,uDay*min(e,1.)); e*=1.-uDay; } }
  if(e>2.2) fl=st(.45,texture(uNo,vec2(uT*.37,uT*.11)).g); c=mix(c,a*(e>1.5?mix(e>2.2?.74:.55,1.,fl):1.),min(e,1.)); c=ownPaint(c,a,(snow?.15:1.)*(1.-min(e,1.))); c=fog(c,vD,min(e,1.)); o=vec4(paper(c),1.);
}`;
const HV = `precision highp float; uniform vec3 uPx; out float vD; void main(){ vec4 q=viewMatrix*modelMatrix*vec4(position,1.); vec3 n=mat3(viewMatrix)*mat3(modelMatrix)*normal; vD=-q.z; float w=clamp(.011*projectionMatrix[1][1]*uPx.y*.5/max(vD,.1),.55*uPx.z,2.6*uPx.z); vec4 p=projectionMatrix*q; vec2 m=normalize(n.xy+1e-5); p.xy+=m*w/uPx.xy*2.*p.w; p.z+=.0004*p.w*max(1.,projectionMatrix[3][2]*projectionMatrix[2][3]*6.25); p.z+=(p.x-projectionMatrix[0][0]*q.x-projectionMatrix[2][0]*q.z)/projectionMatrix[0][0]*projectionMatrix[0][2]+(p.y-projectionMatrix[1][1]*q.y-projectionMatrix[2][1]*q.z)/projectionMatrix[1][1]*projectionMatrix[1][2]; gl_Position=p; }`;
const HF = COMMON + `in float vD; out vec4 o; void main(){ o=vec4(fog(vec3(.082,.094,.06),vD*1.3,0.),1.); }`;
const LV = `precision highp float; in vec4 aA,aB,aC; in vec2 aS; uniform vec3 uPx; uniform float uT; out float vD; out vec3 vC; flat out float vW;
void main(){ vec3 pa=aA.xyz,pb=aB.xyz; vW=aS.x+aS.y; vec3 w=vec3(sin(uT*1.1+pa.z*.13),.25*sin(uT*2.3+pa.x),0.); vec3 w2=vec3(sin(uT*1.1+pb.z*.13),.25*sin(uT*2.3+pb.x),0.); pa+=w*aS.x; pb+=w2*aS.y;
 vec4 a=modelViewMatrix*vec4(pa,1.),b=modelViewMatrix*vec4(pb,1.); if(a.z>-.06&&b.z>-.06){ gl_Position=vec4(2.,2.,2.,1.); return; } if(a.z>-.06) a.xyz=mix(a.xyz,b.xyz,(-.06-a.z)/(b.z-a.z)); if(b.z>-.06) b.xyz=mix(b.xyz,a.xyz,(-.06-b.z)/(a.z-b.z));
 vec4 p=projectionMatrix*vec4(a.xyz*.9975,1.),q=projectionMatrix*vec4(b.xyz*.9975,1.); vec2 s=(q.xy/q.w-p.xy/p.w)*uPx.xy; vec2 t=normalize(s+1e-5),r=vec2(-t.y,t.x); vec4 g=position.x<.5?p:q; float ww=position.x<.5?aA.w:aB.w; vD=g.w;
 float px=clamp(ww*projectionMatrix[1][1]*uPx.y*.5/g.w,.62*uPx.z,5.*uPx.z)*.5; vec2 g0=g.xy; g.xy+=(r*position.y+t*(position.x*2.-1.)*.4)*px/uPx.xy*2.*g.w; g.z+=dot((g.xy-g0)/vec2(projectionMatrix[0][0],projectionMatrix[1][1]),vec2(projectionMatrix[0][2],projectionMatrix[1][2])); vC=aC.rgb; gl_Position=g; }`;
const LF = COMMON + `uniform float uWn; uniform vec2 uWm; uniform vec4 uWb; in float vD; in vec3 vC; flat in float vW; out vec4 o; void main(){ if(vW>0.){ if(vD<uWn) discard; vec2 q=gl_FragCoord.xy-uWm; if(abs(dot(q,uWb.xy))<1.&&abs(dot(q,uWb.zw))<1.) discard; } /* the moon's turquoise edge is pale sun by day */ vec3 c=vC; if(uDay>0.&&c.g-c.r>.3&&c.b-c.r>.25) c=mix(c,vec3(.93,.90,.82),uDay); o=vec4(fog(c,vD*1.25,0.),1.); }`;
// the pushed-out ink takes its depth along (projectionMatrix[0][2], [1][2]): nothing as a rule, but where the camera cuts a car away (santa/camera.js, cut) the picture begins at a slant and ink would stand before the paint
// road: asphalt, slush, torn reflections of the lit windows
// TOWN: the road of a square knows where it runs (uv = across from the lamp's street, along)
const RV = `precision highp float; out vec3 vP; out float vD;
#ifdef TOWN
out vec2 vQ; in vec3 aR; out vec3 vR;
#endif
void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz;
#ifdef TOWN
vQ=uv; vR=aR;
#endif
 vec4 q=viewMatrix*w; vD=-q.z; gl_Position=projectionMatrix*q; }`;
// only with the title screen's sign (define SIGN): every letter stands on its head in the wet road as a long broken streak, lit by its own number
const SG = `
#ifdef SIGN
  { vec3 n=vec3(sin(uTB.w),0.,cos(uTB.w)), A=vec3(uTB.x,0.,uTB.z); float t=dot(n,A-vP)/dot(n,r); if(t>0.){ vec3 h=vP+r*t-A; float s1=texture(uNo,vec2(p.x*1.15,p.y*.05)+.7).g, s2=texture(uNo,vec2(p.x*.16,p.y*.95)+.2).g, s3=texture(uNo,vec2(p.x*1.7,p.y*.10)).g; float x=h.x*cos(uTB.w)-h.z*sin(uTB.w)+(s2-.5)*.5, y=h.y/.5-uTB.y+(s1-.5)*4.2; int k=y<4.5?0:y<6.1?1:2; vec4 q=texelFetch(uTX,ivec2(clamp(int((x+4.)*16.),0,127),k),0); int i=int(q.r*31.9)-1; if(i>=0&&y>2.6&&y<8.2){ float e=abs(q.g*2.-1.), g=s3*.5+s2*.32+s1*.18; vec3 m=k==1?vec3(.80,.55,.18):vec3(.64,.17,.12); c=mix(c,mix(c,m,.45),st(.41+.10*e,g)*uL[i]); c=mix(c,m,st(.49+.12*e,g)*uL[i]); } } }
#endif
`;
const RF = COMMON + FIELD + `
#ifdef SIGN
uniform sampler2D uTX; uniform vec4 uTB; uniform float uL[32];
#endif
#ifdef TOWN
in vec2 vQ; in vec3 vR;
#define PXZ vQ
#define KB (uGb.z>0.?mix(2.53+vR.x-abs(p.x+.5),2.53-ch.r*12.75,MT):2.53+vR.x-abs(p.x+.5)+MT*6.)
#else
#define KB min(p.x+3.12,1.95-p.x)
#define PXZ vP.xz
#endif
in vec3 vP; in float vD; uniform vec4 uR[12]; uniform vec4 uRC[12]; out vec4 o;
void main(){ vec2 p=PXZ;
#ifdef TOWN
  // read here, not at the corners of the road's big pieces: 1 = two ways meet; ch.a over a half = cars turn, under = the road stops under the snow
  vec4 ch=chart(vP.xz); float MT=max(ch.b,vR.z), turn=max(ch.a*2.-1.,0.), stop=max(1.-ch.a*2.,0.);
#endif
  #ifdef TOWN
  // how much of an old winter road it is; 2 = the street with the sign (pieces/town/signstreet.js), its road as it was built for the opening
  float WY=min(vR.y,1.)*(1.-smoothstep(1.,2.,vR.y)), OW=smoothstep(1.,2.,vR.y);
#endif
  float a=texture(uNo,p*vec2(.21,.052)+.13).g, b=texture(uNo,p*vec2(.62,.17)).g, c3=texture(uNo,p*vec2(1.7,.6)).g, w=texture(uNo,vec2(p.x*.05,p.y*.23)).r, w2=texture(uNo,vec2(p.x*.12,p.y*.42)+.4).r*.8+texture(uNo,vec2(p.x*.3,p.y*.9)).g*.2;
#ifdef TOWN
  // where two roads meet all of them have driven every way
  if(MT>.01){ vec2 m=vP.xz; float a2=texture(uNo,m*.10+.13).g, b2=texture(uNo,m*.33).g, c2=texture(uNo,m*1.05).g; a=mix(a,a2,MT); b=mix(b,b2,MT); c3=mix(c3,c2,MT); w=mix(w,texture(uNo,m*.09).r,MT); w2=mix(w2,b2*.8+c2*.2,MT); }
#endif
#ifdef TOWN
  // near his feet the small flecks calm down and the ruts stay: whatever lies or walks there has to be seen
  float calm=WY*smoothstep(15.,6.,vD); c3=mix(c3,.5+(c3-.5)*.35,calm); b=mix(b,.5+(b-.5)*.72,calm);
#endif
  vec3 c=mix(vec3(.165,.225,.2),vec3(.2,.268,.24),st(.56,b*.6+a*.4)); float wet=st(a*.5+b*.5,.6);
  vec3 r=reflect(normalize(vP-cameraPosition),vec3(0,1,0)); float hit=0.;
  // sky and houses standing on their heads in the wet road
  float up=r.y/length(r.xz)+(w-.5)*.25; vec3 rf=mix(vec3(.13,.19,.165),vec3(.24,.385,.34),st(.3,up)); if(uDay>0.){ vec3 q=normalize(vec3(r.x,abs(r.y),r.z)); vec3 dy=mix(${v3('tar')},${v3('wet')},st(.56,b*.6+a*.4)); dy=mix(dy,${v3('sheen')},pow(max(dot(normalize(vec3(q.x,q.y*.5,q.z)),uSun),0.),24.)*.75*st(.52,w*.45+w2*.55)); c=mix(c,rf,.5*st(.44,w*.5+b*.5)*(1.-uDay)); c=mix(c,dy,uDay); } else c=mix(c,rf,.5*st(.44,w*.5+b*.5)); c*=night();
  for(int i=0;i<12;i++){ vec4 s=uR[i]; float t=(s.y-vP.z)/r.z; if(t<=0.||t>60.) continue; float j=((w-.5)*.9+(w2-.5)*.7)*min(1.,s.w*3.); float x=vP.x+r.x*t, y=r.y*t; float in1=st(abs(x-s.x+j*s.w*1.1),s.w), v=st(s.z,y+j)*st(y+j,s.z+uRC[i].w); c=mix(c,uRC[i].rgb,in1*v*st(.30,w2)*(1.-uDay)); c=mix(c,mix(c,uRC[i].rgb,.4*(1.-uDay)),(1.-in1)*st(abs(x-s.x-j*s.w),s.w*1.5)*v*st(.5,w2)); }
${SG}  // slush: long torn tongues between the wheel tracks, thicker at the kerbs
  float x0=p.x+(texture(uNo,vec2(.3,p.y*.035)).r-.5)*.5; vec2 T0=vec2((x0+1.08)/.36,(x0-.72)/.40); 
#ifdef TOWN
  // the tracks wander, but meet in the middle where two squares touch (along = 4 there, and every 26 metres)
  float sq=fract((p.y-4.)/26.); x0=mix(p.x,x0,smoothstep(0.,.16,min(sq,1.-sq))); float ax=abs(x0+.5), t3=exp(-pow((ax-.9)/.38,2.)), tr=.77*t3+.42*exp(-pow((x0+.5)/.15,2.))+.40*exp(-pow((ax-1.85)/.24,2.));
#else
  float t3=exp(-T0.y*T0.y), tr=.72*exp(-T0.x*T0.x)+.80*t3+.60*exp(-pow((x0+.32)/.15,2.))*(.4+.6*smoothstep(-9.,-4.,p.y))+.52*exp(-pow((x0+2.35)/.24,2.));
#endif
#ifdef TOWN
  if(OW>.01){ float y0=vP.z-52., x1=p.x+(texture(uNo,vec2(.3,y0*.035)).r-.5)*.5, u0=exp(-pow((x1-.72)/.40,2.)); vec2 U0=vec2((x1+1.08)/.36,0.); t3=mix(t3,u0,OW); tr=mix(tr,.72*exp(-U0.x*U0.x)+.80*u0+.60*exp(-pow((x1+.32)/.15,2.))*(.4+.6*smoothstep(-9.,-4.,y0))+.52*exp(-pow((x1+2.35)/.24,2.)),OW); }
#endif
#ifdef TOWN
  // two lanes where it is wider: every lane gets its own pair of ruts
  if(vR.x>.1){ float al=abs(ax-1.75); t3=exp(-pow((al-.82)/.30,2.)); tr=.74*t3+.46*exp(-pow(ax/.34,2.))+.42*exp(-pow((ax-1.85-vR.x)/.34,2.)); }
#endif
#ifdef TOWN
  tr=mix(tr,.34,MT); t3*=1.-MT;
  // tyres that went round the corner, and the snow they pushed together between them
  if(turn*MT>.01){ vec2 z=abs(vP.xz-vec2(-.5,-9.)-tile(vP)*26.)-(3.05+vR.x); float r=length(z)+(a-.5)*.5, in2=smoothstep(1.2,-.4,max(z.x,z.y)); tr+=turn*MT*in2*(.62*exp(-pow((r-1.15)/.26,2.))+.58*exp(-pow((r-2.75)/.30,2.))-.16); }
#endif
  float sl=tr+(b-.5)*.55+(c3-.5)*.3+(a-.5)*.35; float kb=smoothstep(.3,.0,KB); sl+=kb*.35;
#ifdef BARE
  // under loose snow: where the blade has been it is black, only a trace at the kerb
#ifdef TOWN
  float wn=max(WY,OW);
#else
  float wn=0.;
#endif
  float be=0.; if(wn<.99){ // scraped, not wiped: torn snow left lying along both kerbs with tongues into the lane, thin packed remains in long strokes the way the blade went, worn grey between them
    float q1=KB+(texture(uNo,vec2(p.y*.075,sign(p.x+.5)*.21+.61)).r-.5)*1.3+(b-.5)*.75+(c3-.5)*.30, s1=texture(uNo,vec2(p.x*1.05+.2,p.y*.030)).g, s2=texture(uNo,vec2(p.x*2.9+.5,p.y*.085)).g, s3=texture(uNo,vec2(p.x*.33,p.y*.11)+.8).g;
    be=1.10*smoothstep(1.12,.58,q1); float ice=smoothstep(.555,.60,s1*.62+s3*.38)*smoothstep(.40,.52,s2); be=max(be,.80*ice);
    c*=mix(mix(.70,.95,st(.54,s1*.45+s2*.55)),1.,wn); }
  sl=mix(max(min(sl,.30)*.6,be),sl,wn);
#endif
#ifdef TOWN
  // an old winter road: an edge the plough has bitten into, patches of snow it has missed, tarred cracks, a manhole here and there. It all comes from the noise that is read already
  float wk=0.; if(WY>.01){ float q0=KB+(a-.5)*.9+(b-.5)*.5, pt=a*.62+b*.30+c3*.08; sl=mix(sl,max(sl*.86,max(1.05*smoothstep(.62,.02,q0),smoothstep(.60,.67,pt)*(1.-.75*t3))),WY);
    vec2 g=p*.115; float n1=texture(uNo,g+vec2(b,a)*.03).r, n2=texture(uNo,g*1.9+.37).g; float fw=max(fwidth(n1),1e-4); wk=(1.-smoothstep(0.,1.,abs(n1-.5)/(fw*1.2+.0022)))*step(.47,n2)*WY*smoothstep(30.,16.,vD);
    // manholes: one in every 26 metres, warm underneath, so no snow holds round it
    float mz=fract((p.y-15.)/26.)*26.-13.; vec2 mp=vec2(p.x+.5-(vR.x>.1?-1.75:.1),mz); float md=length(mp)+(c3-.5)*.10+MT*9., mr=length(mp)+MT*9.; sl=mix(sl,min(sl,.12+.5*smoothstep(.75,1.5,md+(b-.5)*.8)*2.),WY*smoothstep(1.7,.9,md)); if(WY>.5&&mr<.48){ float rg=step(.40,mr), cr=step(.5,fract(mp.x*5.5+.25))*step(.30,fract(mp.y*5.5)); c=mix(vec3(.135,.155,.135),vec3(.225,.245,.205),rg>.5?1.:cr*.8); c*=mr>.455||abs(mr-.385)<.018?.35:1.; sl=0.; wk=0.; } }
  wk*=1.-MT;
  c*=1.-.62*wk*(1.-st(.5,sl));
  // lamps and lit windows hang upside down in the wet, torn into long streaks. The near ones, and the lamp of the square
  if(WY>.01){ vec3 V=vP-cameraPosition; vec2 f=normalize(V.xz), sd=vec2(-f.y,f.x); for(int i=0;i<6;i++){ if(uP[i].x<-90.) continue; vec3 L=uP[i].xyz; float h=max(L.y,.6), dc=distance(cameraPosition.xz,L.xz), at=dc*h/(h+cameraPosition.y); vec2 m=vP.xz-L.xz; float al=dot(m,-f), ac=dot(m,sd)+(w2-.5)*.7+(c3-.5)*.25; float len=max(at,1.5), k=smoothstep(0.,.35,al/len+.25)*smoothstep(2.1,.9,al/len)*smoothstep(.95,.15,abs(ac)/(.35+.07*max(al,0.))); /* none from a lamp right beside the lens, and none, not a black one, from a lamp that is only just coming on */ c=mix(c,uC[i]*vec3(.86,.70,.42),(1.-uDay)*.75*WY*smoothstep(6.,11.,dc)*smoothstep(.1,.6,max(uC[i].r,uC[i].g))*st(.47,k*.62+w2*.36)*(1.-st(.46,sl))); } }
#endif
  vec3 sk=night();
#ifdef SIGN
  // the neon lies on the slush too, in torn patches, red and yellow
  { vec2 e=vP.xz-uTB.xz; float g=uNight*st(.50,b*.6+c3*.4+.20-.040*length(e-vec2(-2.4,8.5))), h=uNight*st(.55,b*.3+c3*.7+.20-.040*length(e-vec2(-.9,8.8))); sk=mix(sk,vec3(1.10,.52,.42),g*.7); sk=mix(sk,vec3(1.45,.92,.44),h*.7); }
#endif
  float dk=st(.44,sl+(c3-.5)*.1)*(1.-st(.50,sl));
#ifdef TOWN
  dk*=1.-calm;
#endif
  c=mix(c,mix(vec3(.085,.115,.10),vec3(.185,.225,.255),uDay),dk*st(.5,c3)); c=mix(c,mix(vec3(.40,.515,.465)*sk,${v3('slush')},uDay),st(.50,sl)); c=mix(c,mix(vec3(.50,.60,.53)*sk,${v3('slush2')},uDay),st(.86,sl+(c3-.5)*.2)); c=mix(c,mix(vec3(.80,.77,.65)*sk,${v3('ice')},uDay),st(.95,sl*(.55+.6*t3)+kb*.35+(b-.5)*.3));
#ifdef TOWN
  float under=0.;
  // where a road just stops it runs out under the snow with a torn edge: from there on this is snow, lit like the snow beside it
  if(stop>.01){ vec2 ti=tile(vP); vec3 L=normalize(vec3(LAMP.x-vP.x+ti.x*26.,LAMP.y,-3.2)); vec2 u=vec2(vP.x*.6+vP.z*.22,vP.x*.1); vec4 n1=texture(uNo,u*.33); float j=n1.g*.75+texture(uNo,u*1.9+.3).g*.25, am=clamp(9./vD,.4,1.), wx=u.x*1.25+(n1.r-.5)*1.6, sc=max(abs(sin(wx*3.14)),.8*abs(sin(wx*5.3+1.))), li=st(.68,L.y+(j-.5)*.13*am+(n1.r-.5)*.08+(sc-.72)*.10*am)*shade(vP,vec3(0.,1.,0.),j)*him(vP); vec3 sn=vec3(.804,.765,.651); sn=mix(sn*mix(vec3(.43,.665,.70),${v3('snowS')},uDay),sn*mix(vec3(1.),${v3('snow')},uDay),li)*sk; float e=stop*1.5+(b-.5)*.9+(c3-.5)*.35; c=mix(c,mix(vec3(.40,.515,.465)*sk,${v3('slush')},uDay),st(.62,e)); under=st(.86,e); c=mix(c,sn,under); }
#endif
  float hr=him(vP);
#ifdef TOWN
  hr=mix(hr,1.,under);
#endif
  if(uDay>0.) hr*=mix(1.,shade(vP,vec3(0.,1.,0.),.5+(b-.5)*.5),uDay);
  c*=mix(mix(vec3(.50,.58,.60),vec3(.60,.67,.74),uDay),vec3(1.),hr); o=vec4(paper(fog(c,vD,0.)),1.); }`;
const SV = `precision highp float; out vec3 vP; void main(){ vP=position; vec4 q=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=vec4(q.xy,q.w*.99999,q.w); }`;
const SF = COMMON + `uniform float uSky; in vec3 vP; out vec4 o; void main(){ vec3 d=normalize(vP); float az=atan(d.x,-d.z), el=asin(clamp(d.y,-1.,1.)); vec2 u=vec2((az+.86)/1.5707963,1.-el/.80); u=1.-abs(fract(u*.5)*2.-1.); u=vec2(.03,.045)+u*vec2(.94,.91); vec2 m=vec2(u.x*1024.,u.y*684.)/2048.;
  vec3 t=textureLod(uPl,m,0.).rgb; float k=smoothstep(.27,.345,t.g+(texture(uNo,vec2(az,el)*.7).g-.5)*.03); vec3 c=mix(vec3(.158,.292,.258),vec3(.24,.40,.345),k*.85); c=mix(c,vec3(.18,.315,.272),smoothstep(.16,.0,el)*.6)*uSky*night();
  if(uDay>0.){ vec3 y=daySky(d); float s=dot(d,uSun); y=mix(y,mix(${v3('cloud')},y,.42*pow(max(s,0.),4.)+.45*pow(max(s,0.),60.)),k*(.50+.35*smoothstep(.04,.30,el))); y=mix(y,${v3('disc')},st(.99958,s)); y=mix(y,${v3('air')},smoothstep(.07,-.02,el)*.55); c=mix(c,y,uDay); }
  o=vec4(paper(c),1.); }`;
export function materials() {
  const mk = (v, f, x = {}) => new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: U, vertexShader: v.replace('precision highp float;', ''), fragmentShader: f, ...x });
  return { solid: mk(VS, tubed(FS(false), 'solid'), { side: T.DoubleSide }), cut: mk(VS, tubed(FS(true), 'solid'), { side: T.DoubleSide }), hull: mk(HV, HF, { side: T.BackSide }), line: mk(LV, LF, { side: T.DoubleSide }), road: mk(RV, tubed(RF, 'road')), sky: mk(SV, SF, { side: T.BackSide, depthWrite: false }) };
}
const img = u => new Promise((k, x) => { const i = new Image(); i.onload = () => (i.decode ? i.decode().catch(() => {}) : Promise.resolve()).then(() => k(i)); i.onerror = x; i.src = new URL('./art/' + u, import.meta.url).href; });
export async function textures(r) {
  LOOK.r = r; const [t, n, mk] = await Promise.all([...['tiles.webp', 'noise.webp', 'marks.webp'].map(img), painted(new URL('./art/plates.webp', import.meta.url).href, U.uPl)]), N = 512, L = 9, cv = document.createElement('canvas'); cv.width = N; cv.height = N * L; const cx = cv.getContext('2d', { willReadFrequently: true }); cx.drawImage(t, 0, 0);
  let px = new Uint8Array(cx.getImageData(0, 0, N, N * L).data.buffer);
  // on a phone 16 bits a point (6 MB instead of 12), the step between two tones broken up by a fine pattern of 4 x 4 points
  const slim = LOOK.lean; if (slim) { const B = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5], w = new Uint16Array(N * N * L); for (let i = 0; i < w.length; i++) { const d = (B[(i >> 9 & 3) * 4 + (i & 3)] + .5) / 16, k = i * 4; w[i] = Math.min(31, px[k] / 8.2258 + d | 0) << 11 | Math.min(31, px[k + 1] / 8.2258 + d | 0) << 6 | Math.min(31, px[k + 2] / 8.2258 + d | 0) << 1 | 1; } px = w; }
  const a = new T.DataArrayTexture(px, N, N, L); if (slim) { a.type = T.UnsignedShort5551Type; a.unpackAlignment = 2; } a.wrapS = a.wrapT = T.RepeatWrapping; a.minFilter = T.LinearMipmapLinearFilter; a.magFilter = T.LinearFilter; a.generateMipmaps = true; a.anisotropy = 4; a.needsUpdate = true;
  // the noise: its red, green and blue lie one under the other as three grey pictures (no colour in the file: half the size)
  cv.width = N; cv.height = N * 3; cx.drawImage(n, 0, 0); const g = cx.getImageData(0, 0, N, N * 3).data, o = new Uint8Array(N * N * 4), q = N * N * 4; for (let i = 0; i < q; i += 4) { o[i] = g[i]; o[i + 1] = g[i + q]; o[i + 2] = g[i + 2 * q]; } cx.drawImage(mk, 0, 0); const d4 = cx.getImageData(0, 0, N, N).data; /* the fourth: what lies in the snow (field.js) */ for (let i = 0; i < q; i += 4) o[i + 3] = d4[i]; cv.width = 1;
  const no = new T.DataTexture(o, N, N); no.wrapS = no.wrapT = T.RepeatWrapping; no.minFilter = T.LinearMipmapLinearFilter; no.magFilter = T.LinearFilter; no.anisotropy = 4; no.generateMipmaps = true; no.needsUpdate = true;
  U.uTiles.value = a; U.uNo.value = no;
}
// the one shadow: drawn once from the lamp over the street, then only looked up. With several squares: a sheet twice as wide, half of it for the square Santa is in, an eighth for each of four others (TOWN.quick: only his)
const sheet = (w, h) => new T.WebGLRenderTarget(w, h, { format: T.RedFormat, depthTexture: Object.assign(new T.DepthTexture(w, h, window.LEAN ? T.UnsignedShortType : T.UnsignedIntType), { compareFunction: T.LessEqualCompare, minFilter: T.LinearFilter, magFilter: T.LinearFilter }), minFilter: T.NearestFilter, magFilter: T.NearestFilter });
// only its depth is ever looked at. three.js insists on a colour picture beside it (4 MB, in the town 8): taken off and thrown away before the first use
function bare(r, rt) { if (rt.bare) return; rt.bare = 1; rt.addEventListener('dispose', () => { rt.bare = 0; }); const gl = r.getContext(), t = r.properties.get(rt.texture).__webglTexture; if (!t) return; gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, null, 0); if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return; } gl.deleteTexture(t); }
// for a sheet a thing's points are enough. What is not on the graphics chip just now (chip.js) goes up without its colours and its paint
const bared = new WeakMap(), PTS = ['position', 'skinIndex', 'skinWeight', 'instanceMatrix'];
function onlyPoints(g) { let q = bared.get(g); if (!q || q.attributes.position !== g.attributes.position || q.index !== g.index) { q = new T.BufferGeometry(); for (const k of PTS) if (g.attributes[k]) q.setAttribute(k, g.attributes[k]); if (g.index) q.setIndex(g.index); { const gone = () => { g.removeEventListener('dispose', gone); q.dispose(); if (bared.get(g) === q) bared.delete(g); }; g.addEventListener('dispose', gone); } bared.set(g, q); } q.boundingSphere = g.boundingSphere; q.boundingBox = g.boundingBox; q.groups = g.groups; q.setDrawRange(g.drawRange.start, g.drawRange.count); return q; }
export function bakeShadow(r, scene) {
  const many = TOWN.cells.length > 1, near = TOWN.at, sun = many && SUN.on, cam = sun ? new T.OrthographicCamera(-20, 20, 20, -20, 2, 110) : new T.PerspectiveCamera(128, 1, 3, 40), look = ([x, z]) => { if (sun) { const c = [MID[0] + x * TILE, 2, MID[1] + z * TILE]; cam.position.set(...c).addScaledVector(SUN.dir, 60); cam.up.set(0, 1, 0); cam.lookAt(...c); cam.updateMatrixWorld(); return; } cam.position.set(L0.x + x * TILE, L0.y, L0.z + z * TILE); cam.up.set(0, 0, -1); cam.lookAt(cam.position.x, 0, cam.position.z); cam.updateMatrixWorld(); };
  const rt = many ? TOWN.rt ||= sheet(4096, 2048) : U.rt || /* a page of its own bakes an empty scene, only to have something in the slot: 4 points instead of 12 MB */ (scene.children.length ? sheet(2048, 2048) : sheet(4, 4)), off = []; delete U.rt;
  // only one sheet at a time: the one before (12 to 20 MB) would stay in the memory. Whoever brought it (U.rt) may use it again, it is then made anew
  if (TOWN.one && TOWN.one !== rt) TOWN.one.dispose(); TOWN.one = many ? null : rt;
  // what can move is left out, it has its own (flat.js)
  const F = scene.userData.flat; F?.hide(); TOWN.bakes = (TOWN.bakes || 0) + 1;
  const up = scene.userData.up, bare5 = [];
  scene.traverse(o => { if (o.isMesh && (o.userData.noShadow) && o.visible) { o.visible = false; off.push(o); } else if (up && o.isMesh && o.visible && !o.geometry.isInstancedBufferGeometry && !up(o.geometry)) { bare5.push([o, o.geometry]); o.geometry = onlyPoints(o.geometry); } }); scene.overrideMaterial = new T.MeshBasicMaterial({ side: T.DoubleSide, colorWrite: false });
  const l = [near, ...TOWN.cells.filter(c => c[0] !== near[0] || c[1] !== near[1]).sort((a, b) => Math.hypot(a[0] - near[0], a[1] - near[1]) - Math.hypot(b[0] - near[0], b[1] - near[1])).slice(0, 4)];
  // where everything is, once for all the sheets
  const auto = scene.matrixWorldAutoUpdate; if (auto) { scene.updateMatrixWorld(); scene.matrixWorldAutoUpdate = false; }
  for (let i = 0; i < 5; i++) { const c = l[i]; U.uTs.value[i].set(...(c || [99, 99]), i ? .5 + .25 * ((i - 1) % 2) : 0, i > 2 ? .5 : 0); if (!c || (i && TOWN.quick)) continue; look(c); if (many) { const v = i ? [2048 + 1024 * ((i - 1) % 2), i > 2 ? 1024 : 0, 1024, 1024] : [0, 0, 2048, 2048]; rt.viewport.set(...v); rt.scissor.set(...v); rt.scissorTest = true; } r.setRenderTarget(rt); bare(r, rt); r.clear(); r.render(scene, cam); }
  scene.matrixWorldAutoUpdate = auto;
  r.setRenderTarget(null); scene.overrideMaterial = null; off.forEach(o => o.visible = true); for (const [o, g] of bare5) o.geometry = g; F?.show(); U.uTn.value.set(many ? .5 : 0, 0);
  U.uSh.value = rt.depthTexture; look([0, 0]); U.uShM.value.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse);
}
