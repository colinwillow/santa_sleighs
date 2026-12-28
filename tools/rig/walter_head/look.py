# faces drawn without the game: python3 -B tools/rig/walter_head/look.py out.png [names]
from out import *
W1=np.zeros((1792,2816,3));W1[:,:1792]=OT;W1[:1024,1792:]=SHEET;BI=OB['I'][~OUT_B[OB['I']].any(1)]
def shot(k,yaw=0,pit=0,c=(0,.62,.05),h=.86,n=520,T=None):
    q=FACES[k];p=face(q['s'],q.get('look',(0,0)));return render(np.r_[OB['P'],p],np.r_[BI,(TA if T is None else T)+len(OB['P'])],np.r_[OB['U']*[1792/2816,1],UA*[1024/2816,1024/1792]+[1792/2816,0]],W1,yaw,pit,c,h,n,n,True,shade=.30)[0]
if __name__=='__main__':
    print('tris',len(I),'all',len(TA),'ink',inkT.sum(),'pts',n_,{k:len(PC[i]['t']) for i,k in enumerate(q['name'] for q in PC)});ns=sys.argv[2:] or list(FACES)
    import multiprocessing as mp
    L=[(k,) for k in ns]+[('scowl (rest)',y_,p_) for y_,p_ in((40,0),(90,0),(180,0),(140,-25))]+[('as modelled',90),('as modelled',40,-20),('closed',90),('scowl (rest)',30,0,(.08,.76,.2),.30)]
    with mp.get_context('fork').Pool() as po: a=po.starmap(shot,L)
    rows=[row(a[i:i+4]) for i in range(0,len(a),4)];o_=Image.new('RGB',(max(r.width for r in rows),sum(r.height for r in rows)));yy=0
    for r in rows: o_.paste(r,(0,yy));yy+=r.height
    o_.save(sys.argv[1])
