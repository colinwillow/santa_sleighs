"""Cooler skin and hair for the gun shop lady, after gunlady.py and lit.py (Colin, Dec 26: too orange beside Santa).  python3 gunlady_tone.py paint.png lit.png   (as they come out of those two); writes gunlady.webp and gunlady_lit.webp here"""
import sys,os
from PIL import Image,ImageFilter
import numpy as np
D=os.path.dirname(os.path.abspath(__file__))+'/'
m=Image.open(sys.argv[1]).convert('RGB');l=Image.open(sys.argv[2]).convert('RGB')
st=lambda x,p,q:np.clip((x-p)/(q-p),0,1)
def masks(im):
    a=np.asarray(im).astype(float)/255;mx=a.max(2);mn=a.min(2);s=(mx-mn)/np.maximum(mx,.01);r=(a[...,0]-a[...,1])/np.maximum(mx,.01)
    # hair is grey-green (red hardly over green), skin is clearly redder
    hair=(1-st(r,.05,.09))*(1-st(s,.30,.40))*st(mx,.34,.48);skin=st(r,.05,.09)*(1-st(s,.56,.68))*st(mx,.62,.74)
    f=lambda k:np.asarray(Image.fromarray((k*255).astype('uint8')).filter(ImageFilter.GaussianBlur(1.2))).astype(float)[...,None]/255
    return a,f(hair),f(skin)
def mix(a,h,s,hr,sk): k=np.clip(s,0,1-h);return Image.fromarray(np.clip((a*(1-h-k)+hr*h+sk*k)*255,0,255).astype('uint8'))
a,h,s=masks(m);g=a.mean(2,keepdims=True)
A=mix(a,h,s,(g+(a-g)*.8)*np.array([1.0,1.0,1.03]),(g+(a-g)*.86)*np.array([.97,1.0,1.04]));A.save(D+'gunlady.webp',quality=88,method=6)
b=np.asarray(l).astype(float)/255;_,h,s=masks(m.resize(l.size,Image.LANCZOS));g=b.mean(2,keepdims=True)
O=mix(b,h,s,g*np.array([1.03,1.0,.90]),g*np.array([1.21,.98,.81]));O.save(D+'gunlady_lit.webp',quality=88,method=6)
