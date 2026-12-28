import struct,numpy as np,subprocess
SR=44100;J='/home/user/colinwillow/jax/audio/';A='/home/user/santa_sleighs/audio/'
def L(f,db=None,rate=1):
    x=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,'<f4').astype(float)
    if rate!=1: x=np.interp(np.arange(0,len(x)-1,rate),np.arange(len(x)),x)
    if db is not None: x=x*10**(db/20)/np.sqrt((x**2).mean())
    return x
out=np.zeros(SR*16)
def put(x,at,g=1): i=int(at*SR);out[i:i+len(x)]+=x*g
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
def lp(x,fc):
    X=np.fft.rfft(x);f=np.fft.rfftfreq(len(x),1/SR);return np.fft.irfft(X/(1+(f/fc)**4),len(x))
rng=np.random.default_rng(4)
def loop(x,n):
    r=[];
    while sum(map(len,r))<n: r.append(x)
    return np.concatenate(r)[:n]
up=L(A+'gat_spinup.mp3',-27);st=L(J+'mg_a_start.mp3',-16);lo=L(J+'mg_a_loop.mp3',-13.5);ta=L(J+'mg_a_tail.mp3',-15);dn=L(A+'gat_spindown.mp3',-29)
sub=[lp(L(A+'sg_low_1.mp3'),160)];cas=[L(A+'gat_casing_%d.mp3'%i,-34) for i in (1,2,3)];hiss=L(A+'ca_hiss.mp3',-29)
wood=[L(J+'xboom_%d.mp3'%i) for i in (1,2,3,4)]
def burst(t0,dur):
    put(up,t0);t=t0+.55;put(st,t);t+=len(st)/SR-.02;put(loop(lo,int(dur*SR)),t)
    q=t-.6
    while q<t+dur:                       # a heavy thump under every few rounds
        put(sub[0]*10**(-17/20)/np.sqrt((sub[0]**2).mean()),q,.55+.2*rng.random());q+=.105+.01*rng.random()
    q=t-.5
    while q<t+dur+.7: put(cas[rng.integers(3)],q,.5+.5*rng.random());q+=.07+.09*rng.random()
    e=t+dur-.02;put(ta,e);put(dn,e+.15);put(hiss,e+.6);return e
e=burst(.3,2.6)
b=burst(e+1.9,2.2)
k=b-.1
def P(f,at,db): x=jxa(f);put(x*10**(db/20)/np.sqrt((x**2).mean()),k+at)
P('ob_bang_1.jxa',0,-9);P('ob_bang_2.jxa',.12,-11);put(lp(L(A+'sg_low_1.mp3',-10,.55),140),k)
for i,(d,g) in enumerate(((.55,-15),(.85,-17),(1.05,-15),(1.5,-16),(1.75,-18),(2.2,-17),(2.9,-19))): P('ob_sky_%d.jxa'%(i%3+1),d,g)
P('ob_crackle_1.jxa',.9,-20);P('ob_crackle_1.jxa',2.0,-22)
out=out[:int((k+5.2)*SR)];out=np.tanh(out*1.5)/1.5;out*=.93/np.abs(out).max()
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','192k','minigun_new.mp3'],input=out.astype('<f4').tobytes());print('%.1f s, bursts end %.1f %.1f'%(len(out)/SR,e,b))
