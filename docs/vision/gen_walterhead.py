"""THE ORIGINAL WALTER, head only, for Colin's model (Dec 28). python3 docs/vision/gen_walterhead.py [name ...]"""
import subprocess,json,base64,sys,time,concurrent.futures as cf
R='images/feedback/push/';O=R+'walterhead/'
B=("The SAME old man as in the pictures, drawn by the same hand in the same style: adult hand-drawn animation film, uneven brush ink lines thick outside and thin inside, muted worn skin tones, sunken cheeks, bags under the eyes, sinewy neck, hard edged shadow shapes. Not a clean vector cartoon, not for children. "
 "Only his head and neck. Keep his proportions: long narrow bony face, long heavy jaw that ends in a FLAT, SQUARE, slightly drooping chin (no cleft, not round, not a balloon), long thin drooping pointed nose, bald on top, wild thin white hair blown back at the sides, big ears, small angry eyes. WITHOUT glasses, heavy half shut lids. "
 "Plain gray background, even light, as a sheet for a 3D artist: hair as a few clear tufts, only the big wrinkles, no stubble, no dots, no text. ")
M="Mouth open in an angry shout, corners pulled down, dark inside, big yellowish crooked teeth above and below, tongue low. "
P={'1_front_b':'','1_front':B+M+"Seen exactly from the FRONT, head upright and level, symmetrical.",
   '2_side':B+M+"The second picture is the finished front view of this head: same head, same colors, same size. Seen exactly from the SIDE (profile, facing left), neck stretched forward.",
   '3_back':B+"The second picture is the finished front view of this head: same head, same colors, same size. Seen exactly from BEHIND, head upright and level: bald crown, wreath of white hair, both ears, the bony back of a thin old neck; the chin is not visible from behind."}
P['1_front_b']=P['1_front']
def go(n,refs=('v1_all.jpg',)):
    c=['curl','-s','-m','100','-X','POST','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer dummy','--form-string','model=gpt-image-2.6-sunburst']
    for r in refs: c+=['-F','image[]=@'+O+r]
    c+=['--form-string','size=1024x1024','--form-string','quality=medium','--form-string','prompt='+P[n]]
    j=json.loads(subprocess.run(c,capture_output=True).stdout or b'{}')
    if not j.get('data'): return n,(j.get('error') or {}).get('code') or str(j)[:200]
    open(O+n+'.png','wb').write(base64.b64decode(j['data'][0]['b64_json']));return n,'ok'
if __name__=='__main__':
    a=sys.argv[1:]
    if a:
        # side and back follow the finished front, so that all three are one head
        with cf.ThreadPoolExecutor(3) as e: print(*e.map(lambda n:go(n,('v1_all.jpg','1_front.png') if n[0]!='1' else ('v1_all.jpg',)),a))
        sys.exit()
    t=time.time();r=go('1_front')
    while r[1]=='credit_balance_exhausted' and time.time()-t<45: time.sleep(8);r=go('1_front')
    print(r)
