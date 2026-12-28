from base import *
from scipy import ndimage as nd
SIZE=int(os.environ.get('SIZE',1024))
sm=lambda x,a,b:(lambda t:t*t*(3-2*t))(np.clip((x-a)/(b-a),0,1))
T=HT/255;cov=np.zeros((2048,2048),bool)
from PIL import ImageDraw
im=Image.new('L',(2048,2048));D=ImageDraw.Draw(im)
for t in RI: D.polygon([tuple(RU[i]*2048) for i in t],fill=255)
cov=np.asarray(im)>0;iy,ix=nd.distance_transform_edt(~cov,return_distances=False,return_indices=True);T=T[iy,ix]
r,g,b=T[...,0],T[...,1],T[...,2];w=sm(nd.gaussian_filter(b/np.maximum(r,.02),1),.47,.58)[...,None]
out=T*(np.array([.90,.905,.985])*(1-w)+np.array([.885,.99,1.055])*w)
Image.fromarray((out.clip(0,1)*255).round().astype('u1')).save(S+'headT.png');Image.open(S+'headT.png').resize((SIZE,SIZE),Image.LANCZOS).save(S+'head.webp',quality=90,method=6)
os.system('python3 -B pieces/corner/santa/lit.py '+S+'head.webp')
