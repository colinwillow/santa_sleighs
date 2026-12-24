import json,os,urllib.request
def ev(s):
    r=urllib.request.urlopen(urllib.request.Request('http://localhost:7911/eval',data=s.encode()),timeout=580).read().decode(); assert not r.startswith('ERR'),r[:300]; return json.loads(r)
SC={'mg_stand':('mg','0,0,0,-1',24)}
for k in (0,1):
    n=['koff','kon'][k]; os.makedirs(n,exist_ok=True)
    for s,(w,p,pre) in SC.items():
        ev(f"(async()=>{{JAX.KICK.k={k};A.home();await A.wpn('{w}',60);JAX.ar.AR.st=null;delete JAX.ar.AR.mag.mg;A.home();await __T.step(20);A.pads({p});await __T.step({pre},1000/30)}})()")
        for i in range(10):
            ev("(async()=>{await __T.step(1,1000/30)})()"); urllib.request.urlopen(f'http://localhost:7911/shot?f={os.path.abspath(n)}/{s}_{i}.png',timeout=120).read()
ev("(async()=>{A.pads(0,0,0,0);JAX.KICK.k=1})()")
