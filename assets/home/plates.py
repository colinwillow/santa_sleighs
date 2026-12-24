"""Painted plates for the home set. python3 assets/home/plates.py OUTDIR [name ...] paints the named ones with the picture tool into OUTDIR, then packs plates.webp (2048 x 2048). A named one that is only in drawn.py is drawn from there; everything not named stays as it is."""
import os,sys,json,subprocess,base64,time,concurrent.futures as cf
import numpy as np
import drawn
from PIL import Image,ImageFilter
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True);HERE=os.path.dirname(os.path.abspath(__file__))
S=" STYLE: modern hand-drawn adult anime film background art, flat cel colours with only two or three tones, thin confident black ink lines, slight paper grain, muted worn 1970s look. No readable text, no logos, no people."
F=" Perfectly flat straight-on orthographic view, no perspective, evenly lit, no cast shadows, it fills the whole picture right to all four edges, nothing else around it."
W=" Isolated on a plain pure white background, evenly lit, no cast shadow."
SQ,TA,WI="1024x1024","1024x1536","1536x1024"
G={
'wall':(SQ,"Old worn wallpaper: an allover repeating pattern of medium sized stylised ochre and olive leaves and blossoms on a dull grey-green ground, about six motifs across, with a few small brown damp stains, two short peeled scratches."+F),
'wall2':(SQ,"Old kitchen wallpaper: small faded orange and mustard flowers in a loose regular pattern on a pale dirty teal ground, about nine flowers across, a few grease spots."+F),
'rug':(WI,"A worn rectangular oriental living room rug seen exactly from above: brick red field with big cream and mustard star flowers, dark red and mustard ornamental border bands, frayed spots, a milk stain."+F),
'win':(SQ,"Only the view of a snowy poor neighbourhood at night, no window frame: dark dirty teal sky with one lighter cloud, small snowed-in wooden houses with a few amber lit windows, crooked power poles with cables, a far factory chimney, snow in the foreground."+F),
'crochet':(SQ,"A crocheted granny square blanket: three by three squares, each with cream and mustard yellow rings on dark red, thick visible yarn stitches."+F),
'tartan':(SQ,"Woven wool blanket fabric with a red, dark red and cream tartan check, about four checks across."+F),
'plaid':(SQ,"Old sofa upholstery fabric with a plaid check of olive green, mustard and dull brown thin and wide stripes, about four checks across, a few tiny loose threads."+F),
'curtain':(SQ,"Curtain fabric, flat: big 1970s mustard yellow and golden flowers on a dark brown-olive ground, about five flowers across."+F),
'gingham':(SQ,"Tablecloth fabric with a regular red and cream gingham check, eight checks across."+F),
'shade':(SQ,"Lampshade fabric, flat: three large orange-red 1970s daisies with cream centres and small leaves in a row on a warm cream-yellow ground, repeating pattern."+F),
'tiles':(SQ,"Old kitchen wall tiles: six by six square cream-yellow glazed tiles with dark dirty joints, one cracked, two with a small orange flower."+F),
'lino':(SQ,"Old linoleum floor: a checkerboard of four by four squares in dirty cream and dark teal-grey, scuffed, one corner chipped."+F),
'fir':(WI,"One single flat fir branch lying horizontally, dense dark green needles with lighter teal-green tips, pointing to the right, broad and bushy, the stem starts at the left edge."+W),
'ivy':(SQ,"A bushy hanging clump of ivy leaves, dark and mid green, with a few tiny red berries, tendrils hanging down."+W),
'lace':(SQ,"A round cream crocheted lace doily with a scalloped edge and open holes, seen exactly from above."+W.replace('white','black')),
'town':(WI,"A small old landscape painting in grey-brown and cream: a snowy village with a church steeple on a hill."+F),
'ship':(SQ,"A small old painting in dull grey-teal and cream: a fat airship floating over frozen waves."+F),
'deer':(WI,"An unintentionally funny amateur oil painting: a cross-eyed stag standing in a mustard yellow autumn meadow in front of dark teal hills."+F),
'test':(SQ,"An abstract old television test picture: one big circle with grey steps, a cross grid and vertical bars in muted mustard, teal, red, cream and dark grey."+F),
'st1':(TA,"A flat red knitted fabric with one large cream snowflake in the middle, coarse visible stitches."+F),
'st2':(TA,"A flat dark orange-red knitted fabric with one cream leaping reindeer in the middle, coarse visible stitches."+F),
'st3':(TA,"A flat red knitted fabric with cream and mustard zigzag bands, coarse visible stitches."+F),
'wr1':(SQ,"Christmas wrapping paper: mustard yellow with small dark red stars, slightly creased."+F),
'wr2':(SQ,"Christmas wrapping paper: brick red with thin cream diagonal stripes, slightly creased."+F),
'wr3':(SQ,"Christmas wrapping paper: dull teal-green with small cream fir trees, slightly creased."+F),
'wr4':(SQ,"Plain brown packing paper, creased and patched with two strips of yellowed sticky tape."+F),
'radio':(WI,"The front of an old wooden tube radio: brown wood, a cream dial window with fine scale lines and a red needle, cloth grille with horizontal bars, two big round knobs."+F),
'recf':(WI,"The front panel of a 1960s portable record player: cream-grey metal panel, woven speaker grille on the left two thirds, four round knobs on the right third, small rust stains."+F),
'books':(WI,"A tightly packed row of about twenty old book spines standing upright, of different thickness, dark red, mustard, teal, brown and cream, with blank ornaments and bands only."+F),
'recs':(WI,"A tightly packed row of about forty old vinyl record sleeves standing upright seen from their thin spines, cream, grey, dull red, mustard and teal, worn edges, a few leaning."+F),
'clock':(SQ,"A round antique clock face without any hands: cream disc with simple black roman hour strokes, a brass ring around it, fine ornaments, slightly yellowed. The brass ring touches all four edges of the picture."+W),
'mag1':(TA,"The cover of an old hobby magazine without any text: a bold orange and teal drawing of a steaming teapot and a big mustard sun, creased corner."+F),
'mag2':(TA,"The cover of an old music magazine without any text: a bold drawing of a red guitar on mustard and cream stripes, coffee ring stain."+F),
'ph1':(SQ,"A small old black and white photo with a cream border: a dog wearing a paper party hat."+F),
'ph2':(SQ,"A small old black and white photo with a cream border: a very crooked snowman in a front yard."+F),
'ph3':(SQ,"A small old sepia photo with a cream border: a small house with a long car in front."+F),
'dial':(SQ,"The round dial of an old rotary telephone seen exactly from the front: cream plate, clear ring with ten round finger holes, small metal finger stop, blank centre. The dial touches all four edges."+W),
'label':(SQ,"The round paper label of a vinyl record: dull orange and cream with a small star, a tiny hole in the middle, blank. The label touches all four edges."+W),
'cookie':(SQ,"A round chocolate chip cookie seen exactly from above, golden brown with dark chips and cracks. The cookie touches all four edges."+W),
'must':(SQ,"Old mustard yellow velvet upholstery fabric, worn, with small bare spots, tiny stains, a few loose threads, no buttons."+F),
'red':(SQ,"Old brick red leatherette upholstery, worn, with fine cracks and a few lighter rubbed spots."+F),
'games':(WI,"The narrow front sides of four old board game boxes lying stacked on top of each other, dull red, mustard, teal and cream, with small abstract ornaments, worn corners. Horizontal layers fill the whole picture."+F),
'draw':(TA,"A child's wax crayon drawing on yellowed paper: a fat angry Santa with a bottle of milk beside a crooked fir tree, held by a strip of tape."+F),
'cal':(TA,"An old wall calendar page: a painted picture of a snowy forest in the upper half, below it a grid of empty little boxes, some crossed out with red pencil, curled corner."+F),
'crack':(SQ,"A jagged patch where wallpaper has peeled off, showing grey-beige cracked plaster with a little bare lath, torn curling paper edges in dull olive."+W),
'round':(SQ,"A round braided rag rug seen exactly from above, concentric rings in dull red, mustard, teal and cream, worn. The rug touches all four edges."+W),
'cow':(SQ,"A round cream milk bottle label with a simple grumpy cow head drawn in black ink. The label touches all four edges."+W),
}
CUT={'fir','ivy','lace','clock','dial','label','cookie','crack','round','cow'}
A=dict(wall=(0,0,512,512),rug=(512,0,768,512),win=(1280,0,512,512),crochet=(1792,0,256,256),tartan=(1792,256,256,256),plaid=(0,512,512,512),curtain=(512,512,512,512),gingham=(1024,512,256,256),shade=(1024,768,256,256),tiles=(1280,512,256,256),lino=(1280,768,256,256),fir=(1536,512,512,256),ivy=(1536,768,256,256),lace=(1792,768,256,256),
 town=(0,1024,384,256),ship=(384,1024,256,256),deer=(640,1024,384,256),test=(1024,1024,256,256),sn1=(1280,1024,256,256),sn2=(1536,1024,256,256),sn3=(1792,1024,256,256),
 st1=(0,1280,128,256),st2=(128,1280,128,256),st3=(256,1280,128,256),wr1=(384,1280,256,256),wr2=(640,1280,256,256),wr3=(896,1280,256,256),wr4=(1152,1280,256,256),radio=(1408,1280,320,256),recf=(1728,1280,320,256),
 books=(0,1536,512,128),recs=(0,1664,512,128),clock=(512,1536,256,256),wall2=(768,1536,256,256),mag1=(1024,1536,192,256),mag2=(1216,1536,192,256),ph1=(1408,1536,128,128),ph2=(1408,1664,128,128),ph3=(1536,1536,128,128),dial=(1536,1664,128,128),label=(1664,1536,128,128),cookie=(1664,1664,128,128),must=(1792,1536,256,256),
 cal=(0,1792,192,256),games=(192,1792,320,256),red=(512,1792,256,256),draw=(768,1792,192,256),crack=(960,1792,256,256),round=(1216,1792,256,256),cow=(1472,1792,128,128),olive=(1600,1792,256,256),stars=(1856,1792,192,128),quilt=(1856,1920,192,128),dear=(1472,1920,128,128))
def go(k):
    p=f'{OUT}/{k}.png';size,t=G[k];e=''
    if os.path.exists(p): return k,'there'
    for m in ('gpt-image-2.6-sunburst','gpt-image-2.6-sunburst','gpt-image-2'):
        r=subprocess.run(['curl','-sS','--max-time','300','-H','Authorization: Bearer x','https://api.openai.com/v1/images/generations','-H','Content-Type: application/json','-d',json.dumps(dict(model=m,prompt=t+S,size=size,quality='medium',n=1))],capture_output=True,text=True)
        try: d=base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json'])
        except Exception:
            e=(r.stdout+r.stderr)[:300]
            if 'safety' in e: return k,'REJECTED by the safety filter, left out'
            time.sleep(8);continue
        open(p,'wb').write(d);return k,m
    return k,'FAIL',e
with cf.ThreadPoolExecutor(8) as x:
    for r in x.map(go,[k for k in sys.argv[2:] if k in G]):
        if r[1]!='there': print(r,flush=True)
OLD=HERE+'/plates.webp';O=Image.open(OLD).convert('RGBA') if os.path.exists(OLD) else Image.new('RGBA',(2048,2048),(128,128,128,255));R=np.random.default_rng(4)
for k,(x,y,w,h) in A.items():
    if k[:2]=='sn' and os.path.exists(OLD): continue
    if k[:2]=='sn':  # television snow: torn little dashes, three pictures that take turns
        a=R.random((64,42));a=np.repeat(np.repeat(a,4,0),6,1)[:256,:252];a=np.pad(a,((0,0),(0,4)),'edge');q=np.repeat(np.repeat(R.random((128,128)),2,0),2,1);m=(a*.55+q*.45)
        c=np.where(m[...,None]>.56,(226,236,226),np.where(m[...,None]>.44,(128,150,146),(34,46,46))).astype('uint8');b=int(R.integers(20,200));c[b:b+14]=(c[b:b+14]*.55+90).astype('uint8');O.paste(Image.fromarray(c),(x,y));continue
    f=f'{OUT}/{k}.png'
    if os.path.exists(f): p=Image.open(f).convert('RGB')
    elif hasattr(drawn,k) and (k in sys.argv[2:] or not os.path.exists(OLD)): p=getattr(drawn,k)()
    else: continue
    if k in CUT:
        a=np.array(p).astype(float);m=np.clip((a.max(-1)-60)/60,0,1) if k=='lace' else np.clip((244-a.min(-1))/40,0,1)
        ys,xs=np.where(m>.6);bx=(np.percentile(xs,.02),np.percentile(ys,.02),np.percentile(xs,99.98)+1,np.percentile(ys,99.98)+1);p=p.crop(bx);M=Image.fromarray((m*255).astype('uint8')).crop(bx)
        if k in('clock','dial','label','cookie','round','cow'):
            n=M.size;yy,xx=np.mgrid[0:n[1],0:n[0]];M=Image.fromarray(((((xx/n[0]-.5)**2+(yy/n[1]-.5)**2)<.247)*255).astype('uint8'))
        p=p.resize((w,h),Image.LANCZOS);m=np.array(M.resize((w,h),Image.LANCZOS))/255.;a=np.array(p).astype(float)
        s=Image.fromarray(np.where(m[...,None]>.97,a,0).astype('uint8')).filter(ImageFilter.GaussianBlur(4));c=Image.fromarray(((m>.97)*255).astype('uint8')).filter(ImageFilter.GaussianBlur(4))
        b=np.where(m[...,None]>.97,a,np.clip(np.array(s).astype(float)/np.maximum(np.array(c)[...,None]/255.,.02),0,255));O.paste(Image.fromarray(np.dstack([b,m*255]).astype('uint8'),'RGBA'),(x,y))
    else: O.paste(p.resize((w,h),Image.LANCZOS),(x,y))
O.save(HERE+'/plates.webp',quality=84,method=6,exact=True)
open(HERE+'/atlas.js','w').write('// where each painted surface sits in plates.webp (written by plates.py)\nexport const A = '+json.dumps(A).replace('"',"'")+';\n')
print(os.path.getsize(HERE+'/plates.webp'))
