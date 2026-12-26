"""Writes assets/road/line.js, the test stretch of the grid plan (grid.py). Never edit that file by hand: python3 tools/roads/togame.py
Game axes: x = x, z = -y. Per road: P = [x, height, z] every metre or so; w = width; ice; gap = [from, to] metres along without a road; cut = only this part of a longer road"""
import os,json,math
import roads
from grid import PLAN,U
roads.STEP=1.
R={r['n']:(r,L) for p in(PLAN,{'roads':PLAN['extra']}) for r,L,_ in roads.check(p)[0]};R0,bad,_,g=roads.check({'roads':PLAN['roads']+PLAN['extra']})
near=lambda L,x,y,a=0,b=1e9:min((q for q in L if a<=q[3]<=b),key=lambda q:math.hypot(q[0]-x,q[1]-y))[3]
H=R['Holly Road'][1];S=R['Sled run'][1]
# the stretch ends after the corner by the tree lot; of the street above only what the sled run flies over
end=near(H,4*U,3.75*U);over=[near(H,-3*U,.55*U,900),near(H,-1.2*U,0,900)]
out=[]
def put(n,a=0,b=1e9,**o):
    r,L=R[n];out.append({'n':n,'w':r.get('w',7),**({'ice':1} if r.get('ice') else {}),**o,'P':[[round(q[0],2),round(q[2],2),round(-q[1],2)] for q in L if a<=q[3]<=b]})
put('Holly Road',0,end);put('Sled run');put('The creek',0,near(R['The creek'][1],4.9*U,-3.05*U));put('Down to the ice');put('Up from the ice');put('Holly Road',*over);out[-1]['n']='The street above'
# where the sled run crosses that street there is no bridge: one flies
A=out[-1]['P'];L=out[1]['P'];d=[min(math.hypot(p[0]-q[0],p[2]-q[2]) for q in A) for p in L];i=d.index(min(d))
out[1]['gap']=[33,40]
open(os.path.join(os.path.dirname(os.path.abspath(__file__)),'../../assets/road/line.js'),'w').write('// Written by tools/roads/togame.py from the plan in tools/roads/grid.py. Not by hand. P = [x, height, z] every metre\nexport const LINE = '+json.dumps(out,separators=(',',':'))+';\n')
for r in out: print(r['n'],len(r['P']),'m',r['P'][0],r['P'][-1],r.get('gap'),'steepest %d %%'%(100*max(abs(b[1]-a[1])/max(.1,math.hypot(b[0]-a[0],b[2]-a[2])) for a,b in zip(r['P'],r['P'][1:]))))
print('gap over',[round(A[min(range(len(A)),key=lambda k:math.hypot(A[k][0]-L[i][0],A[k][2]-L[i][2]))][1],1),L[i]]);[print('BAD',b) for b in bad]
