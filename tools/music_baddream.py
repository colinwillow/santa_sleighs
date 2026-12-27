"""Christmas as a bad dream (Colin, Dec 27: "like a broken record, slowed down"). Real recordings only (CC0, audio/CREDITS.txt): the choir cl_carol, the music box hm_music_loop, record noise hm_static_loop.
python3 tools/music_baddream.py  -> images/feedback/push/music/*.mp3"""
import subprocess,numpy as np
SR=44100;OUT='images/feedback/push/music/'
def load(f): return np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','audio/'+f+'.mp3','-ac','1','-ar',str(SR),'-f','f32le','-'],capture_output=True).stdout,np.float32).astype(float)
def skip(x,at):
    # the needle jumps back: the same groove again and again, with the seam of a real skip (5 ms)
    out=[];p=0;f=int(.005*SR)
    for t,l,n in at:
        a,b=int(t*SR),int((t+l)*SR)
        if b>len(x): break
        out.append(x[p:b])
        for _ in range(n): g=x[a:b].copy();g[:f]*=np.linspace(0,1,f);g[-f:]*=np.linspace(1,0,f);out.append(g)
        p=b
    out.append(x[p:]);return np.concatenate(out)
def slow(x,rate,wow,seed,stops=()):
    # a turntable that is too slow, eccentric and tired; stops: (second, length) where it nearly dies and picks up again
    n=int(len(x)/rate*1.25);t=np.arange(n)/SR;g=np.random.default_rng(seed);dr=np.interp(t,np.arange(0,t[-1]+3,1.7),g.normal(0,1,len(np.arange(0,t[-1]+3,1.7))))
    r=rate*(1+wow*np.sin(2*np.pi*.55*t)+wow*.35*np.sin(2*np.pi*3.1*t+1)+wow*.7*dr)
    for s,l in stops: r*=1-.8*np.exp(-((t-s)/(l*.4))**2)
    p=np.cumsum(r);p=p[p<len(x)-1];return np.interp(p,np.arange(len(x)),x)
def save(n,x,flt,noise=.12):
    x=x/np.abs(x).max()*.8;s=load('hm_static_loop');s=np.tile(s,len(x)//len(s)+1)[:len(x)];s=s/np.abs(s).max();y=x+noise*s
    f=int(2*SR);y[:f]*=np.linspace(0,1,f);y[-f:]*=np.linspace(1,0,f)
    r=subprocess.run(['ffmpeg','-v','error','-y','-f','f32le','-ar',str(SR),'-ac','1','-i','-','-af',flt+',loudnorm=I=-19:TP=-2:LRA=11','-ar','44100','-b:a','128k',OUT+n+'.mp3'],input=y.astype(np.float32).tobytes(),capture_output=True);print(n,'%.0f s'%(len(y)/SR),r.stderr.decode()[-200:])
c=load('cl_carol');m=load('hm_music_loop')
HORN='highpass=f=240,lowpass=f=2600,equalizer=f=900:t=q:w=1:g=4'
HALL='aecho=.8:.7:90|170|310|520:.38|.3|.24|.16'
save('1_broken_record',slow(skip(c[:int(46*SR)],[(9.0,1.35,3),(22.4,.9,4),(35.0,1.8,2)]),.66,.012,1,[(30,2.2)]),HORN+',aecho=.8:.5:60|130:.25|.15')
save('2_music_box',slow(np.concatenate([m,m]),.5,.010,2,[(24,2.5),(58,3)]),'highpass=f=150,lowpass=f=4200,'+HALL,.05)
a=slow(c[:int(44*SR)],.5,.014,3,[(40,3)]);b=slow(np.concatenate([m,m,m]),.52,.012,4)[:len(a)];b=np.pad(b,(0,len(a)-len(b)));k=np.interp(np.arange(len(a))/SR,[0,16,30],[0,0,1])
A=np.fft.rfft(a);fr=np.fft.rfftfreq(len(a),1/SR);a=np.fft.irfft(A*(1/(1+(fr/700)**4)),len(a))
save('3_bad_dream',.62*b/np.abs(b).max()+.75*k*a/np.abs(a).max(),'highpass=f=70,lowpass=f=3600,'+HALL,.06)
