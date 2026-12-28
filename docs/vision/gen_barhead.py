"""The bartender's head by itself for Colin's model, same way as Walter's. python3 docs/vision/gen_barhead.py 1_front | 2_side 3_back"""
import subprocess,json,base64,sys,concurrent.futures as cf
R='images/feedback/push/';O=R+'bartender/head_'
B=("Only the head and thick neck of the big bald bartender in the first picture, the SAME man, drawn by the same hand in the same style: adult hand-drawn animation film, uneven brush ink lines thick outside and thin inside, muted worn skin tones, hard edged shadow shapes. "
 "Bald, small head on a huge neck, heavy brow, big red nose, five o'clock shadow as ONE flat darker area with a hard edge, cauliflower ears, tired heavy lids. No tiara, no wings, no clothes. Plain gray background, even light, as a sheet for a 3D artist: big simple shapes, only the big wrinkles, no single hairs, no dots, no text. ")
M="Mouth open while talking, dark inside, one front tooth missing, tongue low. "
P={'1_front':B+M+"Seen exactly from the FRONT, head upright and level, symmetrical.",
   '2_side':B+M+"The second picture is the finished front view of this head: same head, same colors, same size. Seen exactly from the SIDE (profile, facing left).",
   '3_back':B+"The second picture is the finished front view of this head: same head, same colors, same size. Seen exactly from BEHIND: bald, folds in the thick neck, both ears."}
def go(n):
    c=['curl','-s','-m','100','-X','POST','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer dummy','--form-string','model=gpt-image-2.6-sunburst','-F','image[]=@'+R+'bartender/bar_plain.jpg']
    if n[0]!='1': c+=['-F','image[]=@'+O+'1_front.png']
    c+=['--form-string','size=1024x1024','--form-string','quality=medium','--form-string','prompt='+P[n]]
    j=json.loads(subprocess.run(c,capture_output=True).stdout or b'{}')
    if not j.get('data'): return n,str(j.get('error') or j)[:200]
    open(O+n+'.png','wb').write(base64.b64decode(j['data'][0]['b64_json']));return n,'ok'
with cf.ThreadPoolExecutor(3) as e: print(*e.map(go,sys.argv[1:]))
