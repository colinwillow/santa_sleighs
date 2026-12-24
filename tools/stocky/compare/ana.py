import json,numpy as np,sys
N=['Hips','Spine2','Head','LeftFoot','RightFoot','LeftToeBase','RightToeBase','LeftHand','RightHand','LeftArm','RightArm']
for k in ['run','run_shoot','strafe_shoot','stand_shoot','stand']:
  for f in (60,30,8):
    for n in sys.argv[1:]:
        R=json.load(open(n+'/rec.json')); a=np.array(R[f'{k}@{f}']); p=a[:,:3]; yaw=a[:,3]; B={m:a[:,4+3*i:7+3*i] for i,m in enumerate(N)}
        sp=np.linalg.norm(np.diff(p[:,[0,2]],axis=0),axis=1)*f; loc={}
        c,s=np.cos(yaw),np.sin(yaw)
        for m,q in B.items(): r=q-p; loc[m]=np.stack([r[:,0]*c-r[:,2]*s,r[:,1],r[:,0]*s+r[:,2]*c],1)
        hh=loc['Head'][:,1].mean(); sl=[]
        for S in 'Left','Right':
            t=B[S+'ToeBase']; y=t[:,1]-p[:,1]; v=np.linalg.norm(np.diff(t[:,[0,2]],axis=0),axis=1)*f; m=y[1:]<np.percentile(y,12)+.02; sl.append(v[m].mean())
        j=lambda m:np.sqrt((np.diff(loc[m],axis=0)**2).sum(1)).mean()*f
        ln=np.degrees(np.arctan2(loc['Spine2'][:,2]-loc['Hips'][:,2],loc['Spine2'][:,1]-loc['Hips'][:,1])).mean(); d=np.linalg.norm(loc['LeftHand']-loc['RightHand'],axis=1)
        print(f"{k:13s}{f:3d} {n:5s} speed {sp.mean():5.2f} headY {hh:.2f} bob {np.ptp(loc['Hips'][:,1])*100:4.0f}cm hipsY {loc['Hips'][:,1].mean():.2f} footslide {np.mean(sl):.2f} lean {ln:5.1f} footspread {abs(loc['LeftFoot'][:,0]-loc['RightFoot'][:,0]).mean():.2f} hands {d.mean():.2f}+-{d.std():.3f} gunhand v {j('RightHand'):.2f} chest v {j('Spine2'):.2f} hand {np.round(loc['RightHand'].mean(0),2)}")
