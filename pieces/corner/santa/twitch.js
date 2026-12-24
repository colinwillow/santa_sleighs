// How jerky his arms and legs are: angular acceleration in rad/s2 of upper arm, forearm, thigh, shin, [98 of 100 frames stay under, highest], at 60 and 30 frames a second.
// Q='&fix=1' node shot.mjs <out> 100x100 "_a=CORNER.play()" "_t=$(cat twitch.js)"
(()=>{const H=CORNER.H,P=H.P,B=H.B,T=B.bones,TT=T.mixamorig_Hips.quaternion.constructor;const PT={uarm:['LeftArm','RightArm'],farm:['LeftForeArm','RightForeArm'],thigh:['LeftUpLeg','RightUpLeg'],shin:['LeftLeg','RightLeg']};window.LOCKT=1;Math.random=()=>.4;
const names=Object.values(PT).flat(),par=n=>T['mixamorig_'+n];
// angular velocity vector between two local rotations
const om=(a,b,h)=>{const q=a.clone().invert().premultiply(b);if(q.w<0){q.x*=-1;q.y*=-1;q.z*=-1;q.w*=-1}const s=Math.hypot(q.x,q.y,q.z),k=s<1e-9?2:2*Math.atan2(s,q.w)/s;return[q.x*k/h,q.y*k/h,q.z*k/h]};
const peaks=(rec,h)=>{const o={};for(const p in PT){const v=[];for(const n of PT[p]){const r=rec[n],w=[];for(let i=1;i<r.length;i++)w.push(om(r[i-1],r[i],h));for(let i=1;i<w.length;i++)v.push(Math.hypot(w[i][0]-w[i-1][0],w[i][1]-w[i-1][1],w[i][2]-w[i-1][2])/h)}v.sort((a,b)=>a-b);o[p]=[v[Math.floor(v.length*.98)]|0,v[v.length-1]|0]}return o};
const out={};
for(const hz of [60,30]){const h=1/hz;const go=(x,y)=>{H.I.read=()=>{H.I.x=x;H.I.y=y}};const reset=()=>{P.pos.set(-.6,CORNER.S.ground(-.6,4),4);P.y=P.pos.y;P.vel.set(0,0,0);H.C.face(0);P.yaw=Math.PI;H.C.snap(P)};
const rec=(n,f)=>{const r={};names.forEach(k=>r[k]=[]);for(let i=0;i<n;i++){f&&f(i);if(P.pos.z<-28)P.pos.z+=25;CORNER.step(h,true);names.forEach(k=>r[k].push(par(k).quaternion.clone()))}return peaks(r,h)};const s=t=>Math.round(t*hz);
const Z=(o)=>out[hz]=o,o={};reset();go(0,0);rec(s(1.5));o.idle=rec(s(9));go(0,-.28);rec(s(1.2));o.walk=rec(s(6));go(0,-1);rec(s(1.2));o.run=rec(s(5));go(0,0);rec(s(2));
let acc={};const mx=(a,b)=>{for(const p in b)a[p]=a[p]?[Math.max(a[p][0],b[p][0]),Math.max(a[p][1],b[p][1])]:b[p];return a};
for(let k=0;k<4;k++){go(0,-1);acc=mx(acc,rec(s(.5)));rec(s(.4+k*.13));go(0,0);o.stop=mx(o.stop||{},rec(s(.6)));rec(s(.7))}o.start=acc;go(0,-1);rec(s(1));let j=0;o.turn=rec(s(4),i=>{if(i%s(.5)===0){j++;go([1,0,-1,0][j%4],[0,1,0,-1][j%4])}});Z(o)}
return '\n'+JSON.stringify(out)})()
