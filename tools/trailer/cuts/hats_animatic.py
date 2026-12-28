"""THE HATS as a film of the drawings, for the timing (docs/CUTSCENES.md).  python3 tools/trailer/cuts/hats_animatic.py out.mp4"""
import subprocess,sys
from PIL import Image
D='images/feedback/push/hats/';A='audio/';V='images/feedback/push/dark/1_hats.mp3';F=24;W,H=1280,720
# picture, seconds, from (centre x, centre y, width of the crop 0..1), to
S=[('1',2.2,(.5,.52,1),(.54,.50,.92)),            # he rummages, Nick works
('2',1.4,(.5,.52,.96),(.46,.52,.90)),             # next drawer, stops
('3',1.7,(.5,.5,1),(.46,.52,.88)),                # hats
('3b_empty_place',2.6,(.5,.52,1),(.70,.66,.62)),  # 44, 45, 46 ... and an empty place that is called 47
('4a',.9,(.5,.45,.96),(.5,.44,.94)),              # hat off
('4',1.8,(.5,.52,1),(.42,.70,.56)),               # 47
('4b_look',1.6,(.5,.5,1),(.5,.48,.95)),           # only the eyes. Silence
('5',3.3,(.5,.5,1),(.58,.48,.90)),                # "Nick... what's this?"
('5',1.7,(.25,.74,.52),(.25,.74,.50)),            # Nick. Nothing. The hold is the joke
('5',.95,(.25,.74,.50),(.25,.74,.49)),            # "Laundry."
('6a',.45,(.40,.62,.80),(.36,.66,.74)),           # boot
('6b_plate',2.1,(.5,.5,1),(.5,.40,.84)),          # HELPERS
('6',2.2,(.5,.5,1),(.40,.44,.80))]                # hat over his eyes
at=[];t=0
for s in S: at.append(t);t+=s[1]
T=t;out=sys.argv[1]
snd=[(A+'ms_nuts_1.mp3',.1,.8),(A+'cl_scratch.mp3',.0,.35),(A+'di_slide.mp3',at[1]+.35,1),(A+'fi_cloth_1.mp3',at[2]+.5,.6),(A+'fi_cloth_2.mp3',at[4]+.1,.9),(A+'bd_hum_loop.mp3',at[3],.30),(V,at[7]-.25,1.25),(A+'ms_box_1.mp3',at[11]-.06,1.3),(A+'ms_clink_1.mp3',at[11]+.35,.5),(A+'fi_cloth_1.mp3',at[12]+.35,.9)]
VO=at[7]-.25
cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(F),'-i','-']
for f,_,_ in snd: cmd+=['-i',f]
fl=[];n=0
for i,(f,s,g) in enumerate(snd,1):
    if f==V: # question, then the answer later: the hold between them is longer than in the recording
        fl.append(f'[{i}:a]aresample=44100,asplit[q][w];[q]atrim=0:3.6,adelay={int(s*1000)}:all=1,volume={g}[a{i}];[w]atrim=start=4.8,asetpts=PTS-STARTPTS,adelay={int((at[9]+.0)*1000)}:all=1,volume={g}[b{i}]')
    elif 'hum' in f: fl.append(f'[{i}:a]aresample=44100,atrim=0:{T-s-.05:.2f},volume={g},adelay={int(s*1000)}:all=1[a{i}]')
    elif 'scratch' in f: fl.append(f'[{i}:a]aresample=44100,atrim=0:{at[2]:.2f},volume={g}[a{i}]')
    else: fl.append(f'[{i}:a]aresample=44100,volume={g},adelay={int(max(0,s)*1000)}:all=1[a{i}]')
k=[f'[a{i}]' for i in range(1,len(snd)+1)]+[f'[b{i}]' for i,(f,_,_) in enumerate(snd,1) if f==V]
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
