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
t=json.load(open('t.json'));t.update(json.load(open('t2.json')))
def norm(x,db): 
    r=np.sqrt(np.mean(x[np.abs(x)>.02*np.abs(x).max()]**2));return x*(10**(db/20)/r)
V={k:norm(mp3(k+'.mp3')[max(0,int((a-.08)*SR)):int((b+.35)*SR)],-19) for k,(a,b) in t.items()}
B=[norm(jxa('xboom_%d.jxa'%i),-15) for i in (1,2,3)];W=norm(mp3(A+'sa_whoosh_2.mp3'),-23);F=[norm(mp3(A+'wv_fist_%d.mp3'%i),-19) for i in (1,2)];C=norm(mp3(A+'st_bell.mp3'),-24)
out=np.zeros(SR*90);T=[0.4];log=[]
def put(x,at,n=''):
    i=int(at*SR);out[i:i+len(x)]+=x;log.append((round(at,2),n));return at+len(x)/SR
def gag(L):
    s=T[0]
    for g,x,n in L: s=put(x,s+g,n)-(1.0 if n in('boom',) else 0)-(.3 if n not in('boom','rocket') else 0) if n!='rocket' else put(x,s+g,n)+.25
    T[0]=s+1.5
gag([(0,W,'rocket'),(0,B[0],'boom'),(0,V['r_she'],'r'),(.7,V['n_raisins'],'n')])
gag([(0,V['r_he2'],'r'),(.6,V['n_leaf'],'n'),(.2,W,'rocket'),(0,B[1],'boom')])
gag([(0,W,'rocket'),(0,B[2],'boom'),(0,V['r_he'],'r'),(1.3,V['n_wrong'],'n'),(.7,V['r_back'],'r'),(.5,V['n_no'],'n')])
gag([(0,V['r_he'],'r'),(.6,V['n_ladder'],'n'),(.1,C,'bell')])
s=put(V['r_cut'][:int(.60*SR)],T[0],'r');T[0]=put(B[0],s-.32,'boom')+.6
gag([(0,V['r_me'],'r'),(1.5,V['n_load'],'n')])
gag([(0,W,'rocket'),(0,B[1],'boom'),(.1,F[0],'walter')])
out=out[:int((T[0]+.2)*SR)];out*=.92/np.abs(out).max();print(round(len(out)/SR,1),log)
subprocess.run(['ffmpeg','-y','-v','error','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-b:a','160k','list_talk.mp3'],input=out.astype('<f4').tobytes())
