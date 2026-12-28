import struct,subprocess,json,numpy as np
A='/home/user/santa_sleighs/audio/';SR=44100
IX=[-1,-1,-1,-1,2,4,6,8]*2
ST=[7,8,9,10,11,12,13,14,16,17,19,21,23,25,28,31,34,37,41,45,50,55,60,66,73,80,88,97,107,118,130,143,157,173,190,209,230,253,279,307,337,371,408,449,494,544,598,658,724,796,876,963,1060,1166,1282,1411,1552,1707,1878,2066,2272,2499,2749,3024,3327,3660,4026,4428,4871,5358,5894,6484,7132,7845,8630,9493,10442,11487,12635,13899,15289,16818,18500,20350,22385,24623,27086,29794,32767]
def jxa(n):
    b=open(A+n,'rb').read();assert b[:4]==b'JXA1';r,c=struct.unpack('<II',b[4:12]);p,i=struct.unpack('<hB',b[12:15]);o=np.zeros(c)
    for k in range(c):
        q=b[16+k//2];q=q>>4 if k&1 else q&15;s=ST[i];d=s>>3
        if q&1:d+=s>>2
        if q&2:d+=s>>1
        if q&4:d+=s
        p=max(-32768,min(32767,p-d if q&8 else p+d));i=max(0,min(88,i+IX[q]));o[k]=p
    x=np.arange(0,c,r/SR);return np.interp(x,np.arange(c),o)/32768
def mp3(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,'<f4').astype(float)

import os,random
H=json.load(open('h.json'));random.seed(3)
def norm(x,db):
    r=np.sqrt(np.mean(x[np.abs(x)>.02*np.abs(x).max()]**2));return x*(10**(db/20)/r)
v=lambda k:norm(mp3(k+'.mp3')[max(0,int((H[k][0]-.06)*SR)):int((H[k][1]+.3)*SR)],-19)
out=np.zeros(SR*50);log=[]
def put(x,at,n=''):
    i=int(at*SR);out[i:i+len(x)]+=x;log.append((round(at,2),n));return at+len(x)/SR
rat=norm(mp3(A+'st_ratchet.mp3'),-31);cl=[norm(mp3(A+'ms_clink_%d.mp3'%i),-26) for i in (1,2,3)];co=[norm(mp3(A+'fi_cloth_%d.mp3'%i),-25) for i in (1,2)]
dr=norm(mp3(A+'di_slide.mp3'),-22);be=norm(jxa('jingle_1.jxa'),-34)
for i,q in enumerate((.3,.8,1.2,1.9,2.5,2.9)): put(cl[i%3],q,'rummage')
e=put(v('h1_1'),.5,'search');e=put(dr,e+.2,'next drawer');e=put(v('h2_1'),max(e,5.0)+.5,'hm');put(co[0],e+.1,'takes a hat')
e=put(v('h3_2'),e+.7,'44 45 46');put(co[1],e+.8,'own hat');put(be,e+.85,'own bell');e=put(v('h4_1'),e+2.2,'47');e=put(v('h5_1'),e+1.3,'Nick')
ask=e;lau=norm(mp3(A+'sv2_hats_1.mp3'),-18);e=put(lau,ask+1.5,'Laundry')
q=.6
while q<ask+.3: put(rat,q);q+=len(rat)/SR+random.uniform(.5,1.1)
e2=put(rat,e+.5);e2=put(rat,e2+.5)
out=out[:int((e2+.4)*SR)];out*=.9/np.abs(out).max();print(round(len(out)/SR,1),[l for l in log if l[1]])
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','160k','hats_ear.mp3'],input=out.astype('<f4').tobytes())
