"""Which drawn mouth when, for a voice line: python3 tools/talk/lips.py kn2_1 kn2_2 ...   reads audio/<name>.mp3, writes one digit per picture (24 a second) into pieces/corner/people/lips.json.
0 at rest, 1 m b p, 2 ah, 3 eh, 4 ee, 5 oh, 6 oo, 7 f v, 8 l; Roger also 9, the scream. From the time of every letter (speech to text) and how loud it is; anybody's voice, any words."""
import sys,json,subprocess,re,concurrent.futures as cf,numpy as np
OUT='pieces/corner/people/lips.json';FPS=24
# spelling to mouth, longest first
R=[('ough','55'),('igh','24'),('tion','436'),('ph','7'),('th','8'),('sh','6'),('ch','6'),('wh','6'),('qu','6'),('oo','6'),('ou','26'),('ow','56'),('oa','5'),('oi','54'),('oy','54'),('ee','4'),('ea','4'),('ai','34'),('ay','34'),('ey','4'),('ie','4'),('ei','34'),('au','5'),('aw','5'),('ew','6'),('ue','6'),('ck','3'),('ll','8'),('mm','1'),('bb','1'),('pp','1'),('ff','7')]
ONE=dict(a='2',e='3',i='4',o='5',u='3',y='4',m='1',b='1',p='1',f='7',v='7',l='8',w='6',r='6',c='4',d='4',g='3',h='3',j='6',k='3',n='4',q='6',s='4',t='4',x='4',z='4')
WORD={'pull':'1688','up':'221','pulling':'16843','you':'46','your':'65','the':'83','to':'46','do':'46','i':'24',"i'm":'241','my':'124','one':'624','was':'625','what':'625','of':'37','so':'56','no':'856','oh':'56','nick':'4433','there':'833','are':'26','said':'433','some':'431','come':'431'}
# set by hand, picture by picture, from the sound itself (how loud, which tones): long shouted vowels are nothing a letter clock knows
HAND={'ro_scream_4':'1'+'666'+'88'+'22222'+'1111'+'333'+'111'+'666'+'888'+'222222'+'1111'+'33'+'9'*33,      # PULL UP! PULL UP! a gulp of air, AAAH
'ro_nick_1':'000'+'8'*6+'4'*30+'3'*10}      # Niiiiiick
def go(n):
    f='audio/%s.mp3'%n;c=['curl','-s','-m','50','-X','POST','https://api.elevenlabs.io/v1/speech-to-text','-H','xi-api-key: dummy','-F','model_id=scribe_v1','-F','timestamps_granularity=word','-F','tag_audio_events=false','-F','file=@'+f]
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}');W=[w for w in d.get('words',[]) if w['type']=='word']
    if not W: return n,None,str(d)[:200]
    r=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',f,'-ac','1','-ar','12000','-f','f32le','-'],capture_output=True).stdout,np.float32);h=12000//FPS;L=len(r)//h+1;e=np.array([np.sqrt((r[i*h:i*h+h]**2).mean()) if i*h<len(r) else 0 for i in range(L)]);loud=e>e.max()*.05;s=['0']*L
    for i,w in enumerate(W):
        a=int(w['start']*FPS);nxt=int(W[i+1]['start']*FPS) if i+1<len(W) else L;b=max(int(np.ceil(w['end']*FPS)),a+2)
        while b<nxt and b<L and loud[b]: b+=1
        b=min(b,max(nxt,a+1),L);t=re.sub("[^a-z']",'',w['text'].lower());p=WORD.get(t);k=0
        if p is None:
            p='';t=t.replace("'",'');t=t[:-1] if len(t)>3 and t.endswith('e') and t[-2] not in 'aeiou' else t
            while k<len(t):
                x=next((x for x in R if t.startswith(x[0],k)),None)
                if x: p+=x[1];k+=len(x[0])
                else: p+=ONE.get(t[k],'');k+=1
        p=re.sub(r'(.)\1+',r'\1',p) or '3';n2=max(1,b-a);most=max(1,round(n2/2.4))       # a mouth stays two pictures at least; what goes first are the weak ones, never lips pressed together or a big vowel
        while len(p)>most:
            q=min(range(len(p)),key=lambda j:{'4':0,'3':1,'8':2,'6':3,'7':4,'5':5,'2':6,'1':7}[p[j]]);p=p[:q]+p[q+1:]
        for j in range(n2): s[a+j]=p[min(len(p)-1,j*len(p)//n2)]
        gap=nxt-b
        if gap<=5:
            for j in range(b,min(nxt,L)): s[j]='1' if gap>2 else p[-1]
    return n,''.join(s),d.get('text')
if __name__=='__main__':
    try: J=json.load(open(OUT))
    except Exception: J={}
    with cf.ThreadPoolExecutor(3) as x:
        for n in [n for n in sys.argv[1:] if n in HAND]: J[n]=HAND[n]; print(n,'by hand')
        for n,s,t in x.map(go,[n for n in sys.argv[1:] if n not in HAND]):
            print(n,s and len(s)/FPS,t);
            if s: J[n]=s
    json.dump(J,open(OUT,'w'),indent=0,sort_keys=True)
