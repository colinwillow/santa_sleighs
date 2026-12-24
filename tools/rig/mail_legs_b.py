import json,numpy as np
from PIL import Image,ImageDraw
im=Image.open('mail_tex.png').convert('RGB');W,Hh=im.size;mask=Image.new('L',im.size,0);d=ImageDraw.Draw(mask);U=json.load(open('leguv.json'))
other=Image.new('L',im.size,0);d2=ImageDraw.Draw(other)
for f,u in U:
    t=[(x*W,(1-y)*Hh) for x,y in u];(d if f else d2).polygon(t,fill=255,outline=255)
A=np.array(im).astype(float);m=(np.array(mask)>0)&(np.array(other)==0);r,g,b=A[...,0],A[...,1],A[...,2];lum=A.mean(-1)
bad=m&(r>b*1.12);good=m&(b>r*1.1);col=np.median(A[good],0);print('leg px',m.sum(),'orange',bad.sum(),'cloth',col)
from PIL import ImageFilter
bad=(np.array(Image.fromarray((bad*255).astype('uint8')).filter(ImageFilter.MaxFilter(5)))>0)&m
k=np.clip(lum[bad]/max(1,np.median(lum[bad])),.75,1.2)[:,None];A[bad]=col*k
Image.fromarray(A.clip(0,255).astype('uint8')).save('mail_tex2.png')
