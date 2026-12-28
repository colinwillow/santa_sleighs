# faces drawn without the game: python3 -B tools/rig/roger_head/look.py out.png [names]
import sys
from out import *
TW2=np.zeros((1792,2816,3));TW2[:,:1792]=OT;TW2[:1024,1792:]=SHEET
HP=OB['P'].copy();HP[HVB]=hatmove(HP[HVB]);BI=OB['I'][~np.isin(OB['I'],GB).any(1)];HU=OB['U']
def shot(k,yaw=0,pit=0,c=(.012,.13,0),h=.62,n=520,bald=False):
    q=FACES[k];p=face(q['s'],q.get('look',(0,0)));return render(np.r_[HP,p],np.r_[BI,TA+len(OB['P'])],np.r_[OB['U']*[1792/2816,1],UA*[1024/2816,1024/1792]+[1792/2816,0]],TW2,yaw,pit,c,h,n,n)[0]
if __name__=='__main__':
    ns=sys.argv[2:] or list(FACES);a=[shot(k) for k in ns];rows=[row(a[i:i+4]) for i in range(0,len(a),4)];rows.append(row([shot('sour (rest)',y_,p_) for y_,p_ in((40,0),(90,0),(180,10),(-40,-10))]));rows.append(row([shot('sour (rest)',60,0,(.05,.2,.1),.2),shot('asleep',30,0,(.05,.2,.1),.2),shot('sour (rest)',0,70),shot('scream',90,0)]))
    w=max(r.width for r in rows);o=Image.new('RGB',(w,sum(r.height for r in rows)));yy=0
    for r in rows: o.paste(r,(0,yy));yy+=r.height
    o.save(sys.argv[1])
