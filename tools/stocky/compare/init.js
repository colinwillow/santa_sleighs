(async()=>{ const J=JAX,P=J.player; const A=window.A={force:null}; A.at=P.pos.clone(); A.yaw0=P.yaw;
const quiet=()=>{ for(const k of ['golems','robots','wasps','flyers','kasas','bots']) if(Array.isArray(J[k])) for(const G of J[k].slice()) { G.hp=0; } requestAnimationFrame(quiet)}; quiet();
if(J.LOOT){J.LOOT.magnet=-1;J.LOOT.take=-1} if(J.LOAD){J.LOAD.mode='all';J.LOAD.runOn=false}
A.pads=(lx,ly,rx,ry)=>{const p=J.pads;p.L.x=lx;p.L.y=ly;p.R.x=rx;p.R.y=ry};
A.wpn=async(n,k=100)=>{A.pads(0,0,0,0);J.swapTo(J.WEAPONS.indexOf(n));await __T.step(k)};
A.bone=n=>{let b=null;J.model.traverse(o=>{if(!b&&o.isBone&&o.name.endsWith(n))b=o});return b};
const V=P.pos.constructor,v=new V(); A.names=['Hips','Spine2','Head','LeftFoot','RightFoot','LeftToeBase','RightToeBase','LeftHand','RightHand','LeftArm','RightArm','hat_tip'];
A.rec=async(n,dt)=>{const B=A.names.map(A.bone),out=[];for(let i=0;i<n;i++){await __T.step(1,dt);J.model.updateMatrixWorld(true);out.push([P.pos.x,P.pos.y,P.pos.z,P.yaw,...B.flatMap(b=>{b.getWorldPosition(v);return [v.x,v.y,v.z]})].map(x=>+x.toFixed(4)))}return out};
A.home=()=>{P.pos.copy(A.at);P.vel.set(0,0,0);P.yaw=A.yaw0};
return [Object.keys(J.RECS),J.WEAPONS,A.at,J.BUILD,A.names.filter(n=>!A.bone(n)), 'spine2']})()
