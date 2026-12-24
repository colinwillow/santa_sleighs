# take.py <name>: strips from the real game camera + motion records
import sys,json,os,urllib.request
name=sys.argv[1]; only=sys.argv[2].split(',') if len(sys.argv)>2 else None; os.makedirs(name,exist_ok=True)
def ev(s):
    r=urllib.request.urlopen(urllib.request.Request('http://localhost:7911/eval',data=s.encode()),timeout=580).read().decode()
    if r.startswith('ERR'): sys.exit(s[:80]+r[:300])
    return json.loads(r)
D=os.path.abspath(name)
F=lambda n:f"await __T.step({n})"
G="A.pads(0,-1,0,0);"; GS="A.pads(0,-1,0,-1);"
SC={ # setup, per-shot step, shots, first action
'run':('pistol',G+F(45),"",2),'run_rifle':('rifle_auto',G+F(45),"",2),'run_shoot':('rifle_auto',GS+F(45),"",2),'strafe_shoot':('rifle_auto',"A.pads(-1,0,0,-1);"+F(45),"",2),'back_shoot':('rifle_auto',"A.pads(0,1,0,-1);"+F(45),"",2),
'stand':('rifle_auto',F(30),"",5),'stand_shoot':('rifle_auto',"A.pads(0,0,0,-1);"+F(20),"",2),
'turn':('rifle_auto',G+F(40)+";A.pads(-1,0,0,0)","",2),'stop':('rifle_auto',G+F(40)+";A.pads(0,0,0,0)","",2),'jump':('rifle_auto',G+F(30)+";JAX.input.jump=true;"+F(1),"",3),'jump_stand':('pistol',F(30)+";JAX.input.jump=true;"+F(1),"",3)}
for k,(w,a,b,m) in SC.items():
    if only and k not in only: continue
    ev(f"(async()=>{{A.home();await A.wpn('{w}',50);A.home();await __T.step(20);{a}}})()")
    for i in range(10):
        ev(f"(async()=>{{await __T.step({m})}})()"); urllib.request.urlopen(f'http://localhost:7911/shot?f={D}/{k}_{i}.png',timeout=120).read()
if not only:
  R={}
  for fps in (60,30,8):
    for k,p,w in (('run','0,-1,0,0','pistol'),('run_shoot','0,-1,0,-1','rifle_auto'),('strafe_shoot','-1,0,0,-1','rifle_auto'),('stand_shoot','0,0,0,-1','rifle_auto'),('stand','0,0,0,0','rifle_auto')):
        ev(f"(async()=>{{A.home();await A.wpn('{w}',50);A.home();await __T.step(20);A.pads({p});await __T.step({int(fps*1.2)},1000/{fps})}})()")
        R[f'{k}@{fps}']=ev(f"A.rec({int(fps*1.4)},1000/{fps})")
  json.dump(R,open(f'{name}/rec.json','w'))
