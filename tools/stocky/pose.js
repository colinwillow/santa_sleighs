(async()=>{ const J=JAX,P=J.player,V=J.model.position.constructor; const A=window.A={cam:null,force:null};
A.at=P.pos.clone(); A.pin=true; const pin=()=>{ if(A.pin){P.pos.x=A.at.x;P.pos.z=A.at.z;} for(const G of J.golems.slice()) G.hp=0; requestAnimationFrame(pin)}; pin();
if(J.LOOT){J.LOOT.magnet=-1;J.LOOT.take=-1} J.LOAD.mode='all'; J.LOAD.runOn=false; try{localStorage.setItem('santa.x','1')}catch(e){}
const f=new V(); A.gcam=J.camHook; J.camHook=null;
A.hook=(cam,Pl)=>{ const C=A.cam; if(!C) return; const y=P.yaw+C.a, p=Pl.pos; cam.position.set(p.x+Math.sin(y)*C.d,p.y+C.h,p.z+Math.cos(y)*C.d); cam.lookAt(p.x,p.y+C.l,p.z); };
A.view=n=>{ const v={front:[0,1.25,1,2.3],left:[-1.57,1.2,1,2.3],right:[1.57,1.2,1,2.3],back:[3.14,1.25,1,2.3],fr:[.7,1.35,1,2.1],fl:[-.7,1.35,1,2.1],ffull:[0,1.1,.85,2.9],sfull:[1.57,1.1,.85,2.9],lfull:[-1.57,1.1,.85,2.9],bfull:[3.14,1.1,.85,2.9],handR:[.9,1.3,1.05,1.25],handL:[-.8,1.25,1.05,1.25],up:[0,.35,1,2.3]}[n]; if(!v){A.cam=null;J.camHook=null;return} A.cam={a:v[0],h:v[1],l:v[2],d:v[3]}; J.camHook=A.hook; };
A.pads=(lx,ly,rx,ry)=>{const p=J.pads;p.L.x=lx;p.L.y=ly;p.R.x=rx;p.R.y=ry};
A.wpn=async(n,k=100)=>{A.pads(0,0,0,0);J.swapTo(J.WEAPONS.indexOf(n));await __T.step(k)};
const cache=new Map(); A.sample=(name,t)=>{const R=Object.values(J.RECS).find(r=>r.scene===J.model),c=R.act[name].up.getClip(),cl=R.act[name].lo.getClip(); for(const C of [cl,c]) for(const tr of C.tracks){ let I=cache.get(tr); if(!I) cache.set(tr,I=tr.createInterpolant()); const v=I.evaluate(Math.min(t,C.duration)); const i=tr.name.lastIndexOf('.'), b=J.model.getObjectByName(tr.name.slice(0,i).replace(/^\.bones\[|\]$/g,'')), p=tr.name.slice(i+1); if(b&&b[p]&&b[p].fromArray) b[p].fromArray(v);} };
window.__melProbe=(w)=>{ if(w==='mix'&&A.force) A.sample(A.force[0],A.force[1]) };
A.dur=n=>{const R=Object.values(J.RECS).find(r=>r.scene===J.model);return R.act[n].lo.getClip().duration};
return Object.keys(Object.values(J.RECS).find(r=>r.scene===J.model).act).map(n=>[n,+A.dur(n).toFixed(2)]) })()
(async()=>{ const V=JAX.model.position.constructor; const bone=n=>{let b=null;JAX.model.traverse(o=>{if(!b&&o.isBone&&o.name.endsWith(n))b=o});return b}; const old=A.view;
A.view=n=>{ const m=/^b:(\w+):(-?[\d.]+):(-?[\d.]+):([\d.]+)$/.exec(n); if(!m) return old({handL:'handR',handR:'handL'}[n]||n); const b=bone(m[1]),q=new V(); A.cam={}; JAX.camHook=(cam,P)=>{ b.getWorldPosition(q); const y=P.yaw+ +m[2]; cam.position.set(q.x+Math.sin(y)*+m[4],q.y+ +m[3],q.z+Math.cos(y)*+m[4]); cam.lookAt(q); }; };
const oldg=A.view; A.view=n=>{ if(n!=='game') return oldg(n); A.cam={}; JAX.camHook=(cam,P)=>{const s=Math.sin(P.yaw),c=Math.cos(P.yaw); cam.position.set(P.pos.x-s*3.6-c*.5,P.pos.y+2.1,P.pos.z-c*3.6+s*.5); cam.lookAt(P.pos.x+s*2,P.pos.y+1.1,P.pos.z+c*2);} };
A.go=async(lx,ly,rx,ry,k)=>{A.force=null;A.pads(lx,ly,rx,ry);await __T.step(k)}; return 1 })()
