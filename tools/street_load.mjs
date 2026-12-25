// node tools/street_load.mjs street.html 'street.html?inside=1' ...   what loads until Santa can move, on a line of 9 Mbit/s with 70 ms (FAST=1: without that). ROOT=folder = another copy of the game. Pictures read by a worker after the start are not counted
import { createRequire } from 'module'; import http from 'http'; import { readFile } from 'fs/promises'; import { join, extname, dirname } from 'path'; import { fileURLToPath } from 'url'; import zlib from 'zlib';
const pw = createRequire(import.meta.url)('playwright'), R=process.env.ROOT||join(dirname(fileURLToPath(import.meta.url)),'..'), Mm={'.html':'text/html','.js':'text/javascript','.mp3':'audio/mpeg','.webp':'image/webp','.json':'application/json','.png':'image/png','.jpg':'image/jpeg','.css':'text/css','.glb':'model/gltf-binary','.wasm':'application/wasm'};
const gz=new Set(['.html','.js','.json','.css','.glb','.svg','.wasm']);
const s=http.createServer(async(q,r)=>{const u=new URL(q.url,'http://x').pathname;try{let b=await readFile(join(R,decodeURIComponent(u)));const h={'content-type':Mm[extname(u)]||'application/octet-stream','cache-control':'max-age=600'};if(gz.has(extname(u))){b=zlib.gzipSync(b,{level:6});h['content-encoding']='gzip'}h['content-length']=b.length;r.writeHead(200,h);r.end(b)}catch{r.writeHead(404);r.end()}});await new Promise(k=>s.listen(0,'127.0.0.1',k));
const at=`http://127.0.0.1:${s.address().port}/`, pages=process.argv.slice(2);
for(const pg of pages){const b=await pw.chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--autoplay-policy=no-user-gesture-required']}),c=await b.newContext({viewport:{width:320,height:180}}),p=await c.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
const cdp=await c.newCDPSession(p);await cdp.send('Network.enable');if(!process.env.FAST)await cdp.send('Network.emulateNetworkConditions',{offline:false,latency:70,downloadThroughput:9e6/8,uploadThroughput:3e6/8});
const U={},L=[];cdp.on('Network.requestWillBeSent',e=>{U[e.requestId]={u:e.request.url.replace(at,''),t:e.timestamp}});cdp.on('Network.loadingFinished',e=>{const x=U[e.requestId];if(x&&e.encodedDataLength>0){x.n=e.encodedDataLength;x.e=e.timestamp;L.push(x)}});
await p.addInitScript(()=>{window.LT=[];new PerformanceObserver(l=>{for(const e of l.getEntries())LT.push([e.startTime|0,e.duration|0])}).observe({type:'longtask',buffered:true})});
const t0=Date.now();await p.goto(at+pg,{waitUntil:'commit'});let rd=0;try{await p.waitForFunction(()=>window.READY,null,{timeout:240000,polling:50});rd=(Date.now()-t0)/1000}catch{}const n=L.length,B=L.reduce((a,x)=>a+x.n,0);
const kinds={};for(const x of L){const k=extname(x.u.split('?')[0]);(kinds[k]||=[0,0])[0]++;kinds[k][1]+=x.n}
console.log('==',pg,'READY',rd.toFixed(1)+'s',n,'files',(B/1e6).toFixed(2),'MB |',Object.entries(kinds).map(([k,v])=>`${k} ${v[0]}/${(v[1]/1e6).toFixed(2)}`).join('  '));
console.log(L.slice().sort((a,b)=>b.n-a.n).slice(0,14).map(x=>`${(x.n/1e3)|0}k ${x.u.slice(0,60)}`).join(' | '));
await p.waitForTimeout(12000);const m=L.length;console.log('later',m-n,'files',((L.reduce((a,x)=>a+x.n,0)-B)/1e6).toFixed(2),'MB:',L.slice(n).sort((a,b)=>b.n-a.n).slice(0,8).map(x=>`${(x.n/1e3)|0}k ${x.u.slice(0,50)}`).join(' | '));
console.log('long tasks',JSON.stringify(await p.evaluate(()=>LT.filter(x=>x[1]>150).slice(0,40))));await b.close()}
s.close();
