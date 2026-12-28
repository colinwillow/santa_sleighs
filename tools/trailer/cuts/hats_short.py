"""THE HATS as a film of the drawings, VERSION 3, three beats (docs/BEATS.md).  python3 tools/trailer/cuts/hats_short.py out.mp4"""
import subprocess,sys
from PIL import Image
D='images/feedback/push/hats/';A='audio/';V='images/feedback/push/dark/1_hats.mp3';F=24;W,H=1280,720
# picture, seconds, from (centre x, centre y, width of the crop 0..1), to
S=[('3',1.25,(.5,.5,.98),(.48,.51,.94)),            # we come in late: the drawer is already open
('3b_empty_place',2.0,(.52,.54,.96),(.66,.63,.70)),  # 1: burnt, bitten, stepped on, and an empty place called 47
('4',1.45,(.45,.62,.80),(.43,.68,.62)),              # 2: his own hat says 47
('4b_look',.95,(.5,.5,.98),(.5,.49,.96)),            # his face
('5',2.05,(.5,.5,1),(.52,.49,.97)),                  # "Nick... what's this?"
('5',2.15,(.25,.74,.52),(.25,.74,.51))]              # 3: he doesn't even look. "Laundry." Goes on working. Out
at=[];t=0
for s in S: at.append(t);t+=s[1]
T=t;out=sys.argv[1]
snd=[(A+'di_slide.mp3',0,.7),(A+'fi_cloth_1.mp3',at[0]+.55,.6),(A+'fi_cloth_2.mp3',at[2],.8),(A+'bd_hum_loop.mp3',0,.28),(V,0,1.25),(A+'ms_clink_1.mp3',at[5]+1.55,.45)]
N0=at[4]+.12;W0=N0+1.12;L0=at[5]+.72   # Nick... | what's this? | Laundry.
cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(F),'-i','-']
for f,_,_ in snd: cmd+=['-i',f]
fl=[];n=0
for i,(f,s,g) in enumerate(snd,1):
    if f==V: # question, then the answer later: the hold between them is longer than in the recording
        fl.append(f'[{i}:a]aresample=44100,asplit=3[q][r][w];[q]atrim=0.42:1.40,asetpts=PTS-STARTPTS,adelay={int(N0*1000)}:all=1,volume={g}[a{i}];[r]atrim=2.40:3.45,asetpts=PTS-STARTPTS,adelay={int(W0*1000)}:all=1,volume={g}[c{i}];[w]atrim=start=4.85,asetpts=PTS-STARTPTS,adelay={int(L0*1000)}:all=1,volume={g}[b{i}]')
    elif 'hum' in f: fl.append(f'[{i}:a]aresample=44100,atrim=0:{T-s-.05:.2f},volume={g},adelay={int(s*1000)}:all=1[a{i}]')
    elif 'scratch' in f: fl.append(f'[{i}:a]aresample=44100,atrim=0:{at[2]:.2f},volume={g}[a{i}]')
    else: fl.append(f'[{i}:a]aresample=44100,volume={g},adelay={int(max(0,s)*1000)}:all=1[a{i}]')
k=[f'[a{i}]' for i in range(1,len(snd)+1)]+[f'[c{i}]' for i,(f,_,_) in enumerate(snd,1) if f==V]+[f'[b{i}]' for i,(f,_,_) in enumerate(snd,1) if f==V]
fl.append(''.join(k)+f'amix=inputs={len(k)}:normalize=0:duration=longest,alimiter=limit=.9,apad,atrim=0:{T:.2f}[m]')
cmd+=['-filter_complex',';'.join(fl),'-map','0:v','-map','[m]','-c:v','libx264','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-shortest','-movflags','+faststart',out]
p=subprocess.Popen(cmd,stdin=subprocess.PIPE)
for n,d,a,b in S:
    I=Image.open(D+n+'.jpg').convert('RGB');w,h=I.size;N=round(d*F)
    for j in range(N):
        u=j/max(1,N-1);u=u*u*(3-2*u) if n in('3b_empty_place','4') else u
        x,y,z=(a[q]+(b[q]-a[q])*u for q in range(3));cw=w*z;ch=cw*9/16
        if ch>h: ch=h;cw=h*16/9
        x0=min(max(x*w-cw/2,0),w-cw);y0=min(max(y*h-ch/2,0),h-ch)
        p.stdin.write(I.resize((W,H),Image.BICUBIC,box=(x0,y0,x0+cw,y0+ch)).tobytes())
p.stdin.close();p.wait();print('%.2f s'%T,' '.join('%s@%.2f'%(s[0],q) for s,q in zip(S,at)))
