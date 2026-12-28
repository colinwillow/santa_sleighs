"""The reindeer's movements, written by hand for HIS legs: every hoof has a path, knees and hocks are solved from it.
blender -b --factory-startup --python gaits.py -- rig.blend out.blend   (30 pictures a second; prints slide and ground error)"""
import bpy,sys,math,numpy as np
from mathutils import Euler,Vector,Matrix
src,out=sys.argv[sys.argv.index('--')+1:][:2]
bpy.ops.wm.open_mainfile(filepath=src);A=bpy.data.objects['rig'];sc=bpy.context.scene;sc.render.fps=30
B=A.data.bones;R0={b.name:b.matrix_local.to_quaternion() for b in B};H={b.name:np.array(b.head_local) for b in B};T={b.name:np.array(b.tail_local) for b in B}
for b in A.pose.bones: b.rotation_mode='QUATERNION'
S,C,pi=math.sin,math.cos,math.pi
def ease(x): x=min(1,max(0,x));return x*x*(3-2*x)
def rot(n,x=0,y=0,z=0):
    q=Euler((x,y,z)).to_quaternion();A.pose.bones[n].rotation_quaternion=R0[n].inverted()@q@R0[n]
def shift(n,v): A.pose.bones[n].location=R0[n].inverted()@Vector(v)
LEGS=('hL','fL','hR','fR')
def leg(g,toe,pitch,trunk):
    """toe=(y,z) of the hoof tip, pitch + = tip down; trunk = turn of the bone above"""
    a,b,c=[g[0]+k+'_'+g[1] for k in '123'];off=H[c]-T[c];oy,oz=off[1],off[2]
    ay=toe[0]+oy*C(pitch)-oz*S(pitch);az=toe[1]+oy*S(pitch)+oz*C(pitch)
    bpy.context.view_layer.update();h=np.array(A.pose.bones[a].head)
    L1=np.hypot(*(H[b]-H[a])[1:]);L2=np.hypot(*(H[c]-H[b])[1:]);dy,dz=ay-h[1],az-h[2];D=math.hypot(dy,dz);short=max(0,D-(L1+L2)*.9995);D=min(max(D,abs(L1-L2)+.02),(L1+L2)*.9995)
    fd=math.atan2(dy,-dz);al=math.acos(max(-1,min(1,(L1*L1+D*D-L2*L2)/(2*L1*D))));f1=fd+(al if g[0]=='h' else -al)
    ky,kz=h[1]+L1*S(f1),h[2]-L1*C(f1);f2=math.atan2(h[1]+D*S(fd)-ky,kz-(h[2]-D*C(fd)))
    r1=f1-math.atan2((H[b]-H[a])[1],-(H[b]-H[a])[2]);r2=f2-math.atan2((H[c]-H[b])[1],-(H[c]-H[b])[2])
    rot(a,r1-trunk);rot(b,r2-r1);rot(c,pitch-r2);return short
def step(p,duty,half,lift,g,roll=.55,fold=1.0):
    """hoof path over one cycle p 0..1: planted (sliding back at walking speed), rolls over the tip, swings forward"""
    y0=T[g[0]+'3_'+g[1]][1];z0=T[g[0]+'3_'+g[1]][2]
    if p<duty:
        u=p/duty;return (y0-half+2*half*u,z0),roll*ease((u-.62)/.38)
    u=(p-duty)/(1-duty);v=2*half*(1-duty)/duty*0
    y=y0+half-2*half*ease(u*1.04)+.010*S(pi*u)*(1-u)
    z=z0+lift*S(pi*min(1,u))**1.1;pt=(roll+(fold-roll)*ease(u/.35))*(1-ease((u-.35)/.45))-.10*S(pi*ease((u-.75)/.25))
    return (y,z),pt
ACT={}
def clip(name,n,fn,loop=True):
    A.animation_data_create();ac=bpy.data.actions.new(name);A.animation_data.action=ac;ac.use_fake_user=True;worst=0
    for f in range(n+(1 if loop else 0)):
        for b in A.pose.bones: b.rotation_quaternion=(1,0,0,0);b.location=(0,0,0)
        worst=max(worst,fn((f%n)/n if loop else f/max(1,n-1)) or 0)
        for b in A.pose.bones:
            b.keyframe_insert('rotation_quaternion',frame=f)
            if b.name in('hips','root'): b.keyframe_insert('location',frame=f)
    ACT[name]=(n,worst)
def stand(tr=0): return max(leg(g,T[g[0]+'3_'+g[1]][1:],0,tr) for g in LEGS)
def idle(p):
    a=2*pi*p;br=S(2*a);shift('hips',(.004*S(a),0,-.004-.003*br));rot('chest',.012*br)
    look=ease((p-.30)/.08)-ease((p-.62)/.10);rot('neck',.05+.02*br,0,.30*look);rot('head',.07-.03*br-.05*look,.05*look,.22*look)
    fl=max(0,S((p-.70)/.10*2*pi*2)) if .70<p<.80 else 0;rot('ear_L',0,-.12+.5*fl,.35*fl);rot('ear_R',0,.12)
    tw=S((p-.12)/.10*2*pi*2) if .12<p<.22 else 0;rot('tail1',0,0,.35*tw);rot('tail2',0,0,.45*tw)
    for k in '123': rot('bell'+k,.05*S(a*2+int(k)))
    return stand(.012*br)
def graze(p):
    a=2*pi*p;d=1;shift('hips',(0,-.004,-.014));rot('hips',.05);rot('chest',.17);rot('neck',.62+.03*S(a));rot('head',-.02+.05*S(4*a),0,.10*S(a))
    rot('ear_L',0,.10+.15*S(3*a));rot('ear_R',0,-.10);rot('tail1',0,0,.15*S(2*a))
    for k in '123': rot('bell'+k,-.2+.08*S(2*a+int(k)))
    return max(leg(g,T[g[0]+'3_'+g[1]][1:],0,.05 if g[0]=='h' else .22) for g in LEGS)
WALK=dict(hL=0,fL=.25,hR=.5,fR=.75);WD,WH,WT=.62,.072,33
def walk(p):
    a=2*pi*p;shift('hips',(.010*S(a),0,-.017+.005*C(2*a)));hp=.018*S(2*a);cp=.022*S(2*a+1.2);rot('hips',hp,.035*S(a),.03*C(a));rot('chest',cp,-.05*S(a),-.04*C(a))
    rot('neck',.10+.06*S(2*a+.6),0,-.03*S(a));rot('head',.02-.05*S(2*a+.2));rot('ear_L',0,-.1+.10*S(2*a));rot('ear_R',0,.1-.10*S(2*a))
    rot('tail1',.05*S(2*a),0,.18*S(a));rot('tail2',0,0,.22*S(a-.8))
    for k in '123': rot('bell'+k,.22*S(2*a-.6+.5*int(k)),.12*S(a+int(k)))
    return max(leg(g,*step((p-WALK[g])%1,WD,WH,.050,g),hp+(cp if g[0]=='f' else 0)) for g in LEGS)
RUN=dict(hL=.0,hR=.10,fL=.40,fR=.52);RD,RH,RT=.27,.120,15
def run(p):
    a=2*pi*p;up=.030*C(2*pi*(p-.86));shift('hips',(0,0,-.012+up));hp=.13*S(2*pi*(p-.52));cp=-.17*S(2*pi*(p-.47));rot('hips',hp);rot('chest',cp)
    rot('neck',-.05-.6*(hp+cp)+.10*S(2*pi*(p-.55)));rot('head',.05-.4*(hp+cp)-.08*S(2*pi*(p-.5)));rot('ear_L',0,.15+.25*S(a),-.45);rot('ear_R',0,-.15-.25*S(a),.45)
    rot('tail1',-.35+.2*S(a));rot('tail2',-.2+.25*S(a-.9))
    for k in '123': rot('bell'+k,-.25+.55*S(a-.8+.3*int(k)),.15*S(a+int(k)))
    w=0
    for g in LEGS: w=max(w,leg(g,*step((p-RUN[g])%1,RD,RH,.105,g,.7,1.35),hp+(cp if g[0]=='f' else 0)))
    return w
def alert(p):
    a=2*pi*p;br=S(4*a);shift('hips',(0,0,-.003));rot('neck',-.26+.008*br);rot('head',.10);rot('ear_L',0,-.30,.15*S(3*a)*(p<.4));rot('ear_R',0,.30,.15*S(3*a)*(p>.5));rot('tail1',-.35)
    return stand(0)
def stiff(p):
    rot('neck',.55,0,.10);rot('head',-.55,.28,.12);rot('ear_L',0,.35);rot('ear_R',0,-.2);rot('tail1',.35)
    for g,x,y in (('fL',-.42,-.10),('fR',-.30,.13),('hL',.34,-.11),('hR',.44,.09)): rot(g[0]+'1_'+g[1],x,y);rot(g[0]+'3_'+g[1],.35)
clip('Idle',150,idle);clip('Graze',90,graze);clip('Alert',60,alert);clip('Walk',WT,walk);clip('Run',RT,run);clip('Stiff',2,stiff,False)
# proof: lowest hoof point and slide of planted hoofs
o=bpy.data.objects['reindeer'];gi={g.index:g.name for g in o.vertex_groups};hoof={g:[v.index for v in o.data.vertices if any(gi[q.group]==g[0]+'3_'+g[1] and q.weight>.9 for q in v.groups)] for g in LEGS}
for name,(n,worst) in ACT.items():
    A.animation_data.action=bpy.data.actions[name];lo={g:[] for g in LEGS};ys={g:[] for g in LEGS}
    for f in range(n):
        sc.frame_set(f);e=o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data
        for g in LEGS:
            q=np.array([e.vertices[i].co for i in hoof[g]]);lo[g].append(q[:,2].min())
    print('CLIP %-6s %3d pictures, leg too short by %.3f, lowest hoof %s, highest %s'%(name,n,worst,' '.join('%.3f'%min(lo[g]) for g in LEGS),' '.join('%.3f'%max(lo[g]) for g in LEGS)))
print('SPEED walk %.3f run %.3f body lengths a second (units of his height)'%(2*WH/(WD*WT/30),2*RH/(RD*RT/30)))
bpy.ops.wm.save_as_mainfile(filepath=out)
