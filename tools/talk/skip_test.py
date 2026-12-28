import json,re,subprocess,sys,numpy as np
from PIL import Image,ImageFilter,ImageDraw
M='/home/user/santa_sleighs/images/feedback/push/skip/mouths/';N={'0':'0_grin','1':'1_mbp','2':'2_ah','3':'3_eh','4':'4_ee','5':'5_oh','6':'6_oo','7':'7_fv','8':'8_l'}
I={k:np.asarray(Image.open(M+n+'.png').convert('RGB')).astype(float) for k,n in N.items()};base=I['1']
m=Image.new('L',(1024,1024),0);d=ImageDraw.Draw(m);d.polygon([(205,455),(395,455),(400,590),(625,590),(630,455),(820,455),(835,700),(800,940),(225,940),(190,700)],fill=255);m=np.asarray(m.filter(ImageFilter.GaussianBlur(9))).astype(float)[...,None]/255
sk=(slice(330,350),slice(500,525))
F={}
for k,a in I.items():
    if k=='0': a=np.clip(a*(base[235:300,470:550].mean((0,1))/a[235:300,470:550].mean((0,1))),0,255)
    F[k]=Image.fromarray((base*(1-m)+a*m).astype('uint8')).crop((60,60,964,964)).resize((720,720),Image.LANCZOS)
P=dict(good='368',morning='1533 43'.replace(' ',''),neighbor='33413',**{'is':'44'},that='833',all='558',your='453',lights='8244',oh='556',no='356',i='24',love='827',it='43',its='44',adorable='235318',really='6484',mine='1243',only='5384',go='356',up='21',to='46',the='83',moon='1663',nick='3433',my='124',favorite='7371354',ill='248',send='4333',you='466',some='4331',of='37',ive='247',got='3224',nine='8243',thousand='824433',laughs='L',ninethousand='8243824433')
FPS=24
for v in sys.argv[1:]:
    w=[x for x in json.load(open('sk_%s.json'%v))['words'] if x['type']!='spacing']
    r=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i','sk_%s.mp3'%v,'-ac','1','-ar','12000','-f','f32le','-'],capture_output=True).stdout,np.float32);h=12000//FPS;e=np.array([np.sqrt((r[i*h:i*h+h]**2).mean()) for i in range(len(r)//h)]);loud=e>e.max()*.045
    s=['4']*(len(loud)+12)
    for i,x in enumerate(w):
        a=int(x['start']*FPS);nxt=int(w[i+1]['start']*FPS) if i+1<len(w) else len(loud);b=int(x['end']*FPS)
        while b<nxt and loud[min(b,len(loud)-1)]: b+=1            # a drawn-out word: as long as it can be heard
        b=min(max(b,a+2),nxt);p=P[re.sub('[^a-z]','',x['text'].lower()) or 'ninethousand'];n=max(1,b-a)
        if p=='L':
            for f in range(a,b): s[f]='2' if e[min(f,len(e)-1)]>e[a:b].mean()*.8 else '4'
            continue
        if len(p)*2>n: p=[p[int(j*len(p)/max(1,n//2))] for j in range(max(1,n//2))]
        for f in range(n): s[a+f]=p[min(len(p)-1,f*len(p)//n)]
        for f in range(b,min(nxt,len(s))): s[f]='4' if (nxt-b)>7 else p[-1]
    for f in range(len(s)-12,len(s)): s[f]='0'
    from PIL import ImageFont
    G={}
    for k,i in F.items():
        i=i.copy();ImageDraw.Draw(i).text((26,8),v,font=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',92),fill='white',stroke_width=6,stroke_fill='black');G[k]=i
    pr=subprocess.Popen(['ffmpeg','-y','-v','error','-f','rawvideo','-pix_fmt','rgb24','-s','720x720','-r',str(FPS),'-i','-','-i','sk_%s.mp3'%v,'-af','loudnorm=I=-18:TP=-2,aresample=44100,apad=pad_dur=0.6','-ac','1','-shortest','-c:v','libx264','-crf','18','-pix_fmt','yuv420p','-c:a','aac','-b:a','160k','skip_talks_%s.mp4'%v],stdin=subprocess.PIPE)
    for k in s: pr.stdin.write(G[k].tobytes())
    pr.stdin.close();pr.wait();print(v,len(s)/FPS,''.join(s))
