"""Three-beat gags as films of the drawings (docs/BEATS.md, docs/GAGS.md).  python3 tools/trailer/cuts/gags.py out.mp4 rocket car once 1951"""
import subprocess,sys,os
from PIL import Image
D='images/feedback/push/gags/';A='audio/';F=24;W,H=1280,720
# gag: pictures [name, seconds, zoom from, to], voices [file, at, from, to in the file], sounds [file, at, loudness, longest]
G={
'rocket':([('r1',1.95,1,.96),('r2',1.55,.80,.78),('r3',1.5,1,.99)],[('r_ask',.15,.40,1.7),('r_no',2.65,.20,.95)],[('LAUNCH',3.45,.9,1.5)]),
'car':([('k1',2.5,.96,.93),('k2',1.3,1,.98),('k3',1.7,.96,.94)],[('k_ask',.1,.20,2.45),('k_was',4.45,.30,1.4)],[('METAL',2.75,.5,1)]),
'once':([('p1',2.9,.98,.93),('p2',2.05,.98,.95)],[('p_one',.1,.24,2.95),('p_two',3.85,.10,.9)],[('BURN',0,.35,4.9),('ms_rustle_1',3.1,.6,1)]),
'1951':([('w1',4.05,.98,.92),('w2',2.75,1,.95)],[('w_1951',.05,.26,4.2),('w_yep',5.75,.74,1.75)],[('ms_rustle_2',4.2,.8,1),('ms_rustle_3',4.8,.7,1)])}
S={'LAUNCH':os.environ.get('LAUNCH',''),'METAL':os.environ.get('METAL',''),'BURN':os.environ.get('BURN','')};GAP=.3
out,names=sys.argv[1],sys.argv[2:];pics=[];snd=[];t=0
for n in names:
    P,V,X=G[n]
    for f,at,a,b in V: snd.append((D+f+'.mp3',t+at,1.2,a,b))
    for f,at,g,m in X:
        f=S.get(f,f)
        if f: snd.append((A+f+'.mp3',t+at,g,0,m))
    for p in P: pics.append(p);t+=p[1]
    pics.append((None,GAP,1,1));t+=GAP
snd.append((A+'bd_hum_loop.mp3',0,.10,0,t))
cmd=['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s',f'{W}x{H}','-r',str(F),'-i','-']
for s in snd: cmd+=(['-stream_loop','-1'] if 'hum' in s[0] else [])+['-i',s[0]]
fl=[f'[{i}:a]aresample=44100,aformat=channel_layouts=stereo,atrim={a:.2f}:{b:.2f},asetpts=PTS-STARTPTS,volume={g:.2f},adelay={int(at*1000)}:all=1[a{i}]' for i,(f,at,g,a,b) in enumerate(snd,1)]
fl.append(''.join(f'[a{i}]' for i in range(1,len(snd)+1))+f'amix=inputs={len(snd)}:normalize=0:duration=longest,alimiter=limit=0.9,apad,atrim=0:{t:.2f}[m]')
cmd+=['-filter_complex',';'.join(fl),'-map','0:v','-map','[m]','-c:v','libx264','-crf','20','-pix_fmt','yuv420p','-c:a','aac','-shortest','-movflags','+faststart',out]
p=subprocess.Popen(cmd,stdin=subprocess.PIPE);due=0;done=0
for n,d,a,b in pics:
    due+=d;N=round(due*F)-done;done+=N
    if n is None: p.stdin.write(bytes(W*H*3)*N);continue
    I=Image.open(D+n+'.jpg').convert('RGB');w,h=I.size
    for j in range(N):
        z=a+(b-a)*j/max(1,N-1);cw=w*z;ch=cw*9/16;x0=(w-cw)/2;y0=(h-ch)*.45
        p.stdin.write(I.resize((W,H),Image.BICUBIC,box=(x0,y0,x0+cw,y0+ch)).tobytes())
p.stdin.close();p.wait();print('%.2f s'%t)
