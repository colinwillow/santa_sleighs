import json,struct,io,numpy as np
from PIL import Image
CT={5121:np.uint8,5123:np.uint16,5125:np.uint32,5126:np.float32,5120:np.int8,5122:np.int16}
def glb(f):
    b=open(f,'rb').read();n=struct.unpack('<I',b[12:16])[0];return json.loads(b[20:20+n]),b,28+n
def acc(j,b,off,i):
    a=j['accessors'][i];v=j['bufferViews'][a['bufferView']];c={'SCALAR':1,'VEC2':2,'VEC3':3,'VEC4':4,'MAT4':16}[a['type']];t=np.dtype(CT[a['componentType']]);o=off+v.get('byteOffset',0)+a.get('byteOffset',0);st=v.get('byteStride') or c*t.itemsize
    raw=np.frombuffer(b,np.uint8,(a['count']-1)*st+c*t.itemsize,o);r=np.lib.stride_tricks.as_strided(raw,(a['count'],c*t.itemsize),(st,1)).copy().view(t).reshape(a['count'],c).astype(float)
    return r/np.iinfo(t).max if a.get('normalized') else r
def render(P,I,U,tex,yaw=0,pitch=0,c=(0,0,0),h=1.,W=600,H=600,cull=False,col=None,shade=.0,bg=(40,60,60)):
    """orthographic, three axes (y up, z towards the viewer at yaw 0)"""
    a,e=np.radians(yaw),np.radians(pitch);R=np.array([[np.cos(a),0,-np.sin(a)],[0,1,0],[np.sin(a),0,np.cos(a)]]);X=np.array([[1,0,0],[0,np.cos(e),-np.sin(e)],[0,np.sin(e),np.cos(e)]]);Q=(P-np.array(c))@(X@R).T
    s=H/h;x=Q[:,0]*s+W/2;y=H/2-Q[:,1]*s;z=Q[:,2];im=np.zeros((H,W,3))+bg;zb=np.full((H,W),-1e9);back=np.zeros((H,W),bool);tid=np.full((H,W),-1)
    for k,(p,q,r) in enumerate(I):
        xs,ys=x[[p,q,r]],y[[p,q,r]];x0,x1=int(max(0,xs.min())),int(min(W-1,xs.max()+1));y0,y1=int(max(0,ys.min())),int(min(H-1,ys.max()+1))
        if x0>x1 or y0>y1: continue
        d=(xs[1]-xs[0])*(ys[2]-ys[0])-(xs[2]-xs[0])*(ys[1]-ys[0])
        if abs(d)<1e-9 or (cull and d>0): continue
        gx,gy=np.meshgrid(np.arange(x0,x1+1)+.5,np.arange(y0,y1+1)+.5);w1=((gx-xs[0])*(ys[2]-ys[0])-(xs[2]-xs[0])*(gy-ys[0]))/d;w2=((xs[1]-xs[0])*(gy-ys[0])-(gx-xs[0])*(ys[1]-ys[0]))/d;w0=1-w1-w2;m=(w0>=-1e-6)&(w1>=-1e-6)&(w2>=-1e-6)
        if not m.any(): continue
        zz=w0*z[p]+w1*z[q]+w2*z[r];sub=zb[y0:y1+1,x0:x1+1];m&=zz>sub
        if not m.any(): continue
        sub[m]=zz[m]
        if col is not None: cc=np.broadcast_to(col[k],(m.sum(),3))
        else:
            u=w0[m,None]*U[p]+w1[m,None]*U[q]+w2[m,None]*U[r];th,tw=tex.shape[:2];cc=tex[np.clip((u[:,1]*th).astype(int),0,th-1),np.clip((u[:,0]*tw).astype(int),0,tw-1)]
        if shade: n=np.cross(Q[q]-Q[p],Q[r]-Q[p]);n/=np.linalg.norm(n)+1e-12;cc=cc*(1-shade+shade*abs(n[2]))
        if d>0: cc=cc*[1,.3,1]*.6+[60,0,60]
        im[y0:y1+1,x0:x1+1][m]=cc;tid[y0:y1+1,x0:x1+1][m]=k
    return im.clip(0,255).astype('u1'),tid
def row(L): 
    h=max(x.shape[0] for x in L);return Image.fromarray(np.concatenate([np.pad(x,((0,h-x.shape[0]),(0,4),(0,0))) for x in L],1))
