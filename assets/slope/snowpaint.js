// WHAT LIES IN THE SNOW OF THE RUN: long drifts and wind lines down the hill, old ski and sled tracks, twigs and rock tips where the banks begin. Only paint, out of the town's own strips (pieces/corner/field.js, art/marks.webp).
// q = metres on the snow itself: q.x across the run, measured over the banks, q.y along it (land.js puts both into the corners of the net). Nothing is painted from above, so nothing is drawn out on a bank or a ramp.
import { FIELD } from '../../pieces/corner/field.js';
// near, far: metres, between these the fine things fade out; wide: metres from one old track to the next; bank: from here outwards twigs and rocks
export const RUN = { near: 26, far: 52, wide: 5.2, bank: 8.5 };
const f = v => v.toFixed(3);
export const RUN_HEAD = FIELD + `
// an old track: skis or a sled, swinging down the hill in long turns; it comes and goes
float ride(vec2 q,vec2 gx,vec2 gy,float lean,float wide,float s){ float a=q.y*.061+s, b=q.y*.143+s*3.; q.x+=q.y*lean+sin(a)*3.1+sin(b)*.7; float dx=lean+cos(a)*.189+cos(b)*.100; gx.x+=gx.y*dx; gy.x+=gy.y*dx;
  float i=floor(q.x/wide), h=fract(sin(i*91.7+s*7.3)*4375.85), g=fract(h*57.31), x=q.x-(i+.5)*wide-(h-.5)*(wide-1.4), on=smoothstep(-.55,-.2,sin(q.y*.047+h*41.)+sin(q.y*.113+g*17.)*.4); if(on<=0.||g>.62) return .5; return .5+(strip(1.,x*mix(1.,1.35,step(.35,g)),q.y+h*6.4,gx,gy)-.5)*on; }
`;
// own = 1 on snow that lies, 0 on ice and on the steep front of a jump. Gives rH hollow, rC crest, rD pressed in, rU thrown up, rI ink, rR rock (1 dark side, 2 light side)
export const RUN_MAIN = `
  float rT=0.,rH=0.,rC=0.,rD=0.,rU=0.,rI=0.,rR=0.; if(uRich>.5&&own>.01){ vec2 q=vG.zw, gx=dFdx(q), gy=dFdy(q); float bend=(texture(uNo,q*vec2(.011,.0047)+.3).r-.5)*9.;
    vec2 w=vec2((q.x+bend)*.050,q.y*.0083), w2=vec2((q.x+bend*.6)*.121+.4,q.y*.0171); float h0=texture(uNo,w).r+texture(uNo,w2).r*.45, h1=texture(uNo,w+vec2(.052,-.004)).r+texture(uNo,w2+vec2(.058,-.006)).r*.45, s=(h0-h1)*1.9+(n3.g-.5)*.10*clamp(14./vD,.3,1.); float off1=1.-smoothstep(120.,220.,vD);
    rT=clamp(s,-.30,.20)*.55*own; rH=st(.13,-s)*own*off1; rC=st(.15,s)*own*off1;
    float see=smoothstep(${f(RUN.far)},${f(RUN.near)},vD)*own; if(see>0.){ float m=ride(q,gx,gy,.035,${f(RUN.wide)},1.3); /* one mark to a spot, .5 = nothing there */ if(m==.5) m=ride(q,gx,gy,-.075,${f(RUN.wide * 1.7)},4.1);
      // wind lines, on the back of the drifts
      float wi=smoothstep(-.02,.14,s); if(m==.5&&wi>0.){ float i=floor(q.x/.8), z=fract(sin(i*37.1)*917.3); if(z>.45) m=.5+(strip(6.,q.x-(i+.5)*.8,q.y*.55+z*6.4,gx*vec2(1.,.55),gy*vec2(1.,.55))-.5)*wi*.9; }
      float out1=smoothstep(${f(RUN.bank)},${f(RUN.bank + 5)},abs(q.x)), c0=texture(uNo,q*.037+.6).r, cl=smoothstep(.57,.66,c0)*out1; if(cl>0.){ float i=floor(q.x/.8), z=fract(sin(i*61.7)*733.1); if(z>.45) { float t1=strip(4.,q.x-(i+.5)*.8,-q.y+z*6.4,gx,-gy); rI=(1.-st(.27,.5+(t1-.5)*cl))*see; } }
      m=.5+(m-.5)*see; rD=1.-st(.42,m); rU=st(.60,m); }
    // rock tips look out of the bank, in groups, snow on the side of the wind
    float far1=(1.-smoothstep(50.,85.,vD))*smoothstep(${f(RUN.bank + 1)},${f(RUN.bank + 6)},abs(q.x))*own; if(far1>0.){ float g=smoothstep(.60,.68,texture(uNo,q*.019+.15).r)*far1; if(g>0.){ // each in a square of its own, a lump with corners, its foot in a small hollow
        vec2 e=q/vec2(2.3,2.9); e.x+=fract(sin(floor(e.y)*12.7)*317.3)*7.; vec2 i=floor(e); float h=fract(sin(dot(i,vec2(41.3,17.9)))*4375.85), z=fract(h*91.7); vec2 o=(e-i-.5-(vec2(fract(h*37.9),z)-.5)*vec2(.55,.75))*vec2(2.3,2.9); float an=atan(o.y,o.x), big=(.13+.62*z*z*z)*g, r=length(o*vec2(.85,1.25))*(1.+.16*cos(an*3.+h*6.)+.09*cos(an*5.+z*9.))+(n3.g-.5)*.10;
        if(h>.60){ rR=st(r,big)*(1.+st(o.x*.8-o.y*.5+(n3.g-.5)*.1,-big*.10)*step(-big*.75,o.y)); rH=max(rH,st(length(o-vec2(-.10,.16))+(n3.g-.5)*.12,big*1.5)*step(.05,big)); if(o.y<-big*.42+(n3.r-.5)*.1) rR=0.; } } } }`;
// c = as it is so far, a = snow in the light, sd = in the shade, lit
export const RUN_MIX = `c=mix(c,c*mix(vec3(.79,.87,.885),vec3(.875,.91,.895),lit),rH); c=mix(c,c*vec3(1.17,1.14,1.11),rC*(1.-lit)); c=mix(c,mix(sd*vec3(.70,.76,.78),mix(a,sd,.72),lit),rD); c=mix(c,mix(mix(sd,a,.42),a*1.13,lit),rU); if(rR>0.) c=mix(c,rR>1.5?vec3(.34,.40,.36):vec3(.13,.19,.175),min(rR,1.)); c=mix(c,mix(vec3(.10,.155,.14),vec3(.27,.255,.20),lit),rI*.92);`;
