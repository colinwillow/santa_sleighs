"""The orders for PAINTED plates, for when the picture service has credit again.  python3 assets/diner/plates_ask.py RAWDIR [name ...] ; then plates.py RAWDIR takes the painted ones instead of the drawn ones."""
import os,sys,json,subprocess,base64,time,concurrent.futures as cf
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True);HERE=os.path.dirname(os.path.abspath(__file__))
ST=" STYLE: modern hand-drawn adult anime film background art, flat cel colours with only two or three tones, thin confident black ink lines, slight paper grain, muted worn 1970s look, chipped paint, small rust stains and scratches drawn in ink. No logos, no people."
NT=" No readable text."
F=" Perfectly flat straight-on orthographic front view like an elevation drawing, no perspective, evenly lit, no cast shadows, the object fills the whole picture right to all four edges, nothing else around it."
TOP=" Perfectly flat orthographic view, evenly lit, no cast shadows, no highlights, the surface fills the whole picture to all four edges, nothing else."
W=" Isolated on a plain pure white background, evenly lit, no cast shadow."
L,P,Q="1536x1024","1024x1536","1024x1024"
G={
'enamel':(L,"A long sheet of old brick-red enamelled metal cladding from the side of a railway carriage. Mostly flat plain worn red. Scattered irregular chips and flaked patches where dull pale grey-beige primer shows, a few long thin drips running straight down from them, tiny rust specks. No seams, no rivets."+TOP+NT),
'inside':(L,"The long back wall inside an old roadside diner seen from the front through the windows at night, everything only in glowing amber and mustard yellow tones with slightly darker amber drawing: flat golden wall with thin vertical board lines, a long shelf with rows of mugs and tins, a pie case, a coffee machine, a serving hatch in the middle, a counter along the bottom. No lamps. Low contrast, flat, few details."+F+NT),
'menu':(L,"An old wall menu board of a run-down roadside diner: worn dark brown-black felt letter board in a dull chrome frame, white press-in capital letters, a few letters slightly crooked, one small painted fir twig in a corner. Two columns. The heading across the top reads exactly \"TODAY, PROBABLY\". Left column, five lines, exactly: \"PANCAKES, FLAT 1.10\", \"SOUP OF YESTERDAY .60\", \"EGGS, NERVOUS .90\", \"MEATLOAF, LOOSE 1.40\", \"GRAVY BY THE CUP .35\". Right column, five lines, exactly: \"TOAST, ONE SIDE .20\", \"CHEESE OF SORTS .80\", \"PIE (ASK THE PIE) .75\", \"COFFEE, TWICE USED .15\", \"MILK: GONE AGAIN\". No other text."+F),
'juke':(P,"Only the inner front panel of an old 1950s jukebox: at the top a dark round-arched window showing a row of upright records and a small chrome pick-up arm, below it two rows of glowing amber title strips with tiny scribbles, a narrow row of square cream buttons with a coin slot, and in the lower half a brass lattice loudspeaker grille in diamonds over dark red cloth. Symmetrical."+F+NT),
'vinyl':(Q,"Old red diner seat vinyl, worn: large plain areas of flat dull red, crossed by a few long branching cracks which open into thin pale beige canvas, two or three torn spots with mustard yellow foam, fine black hairline cracks next to them."+TOP+NT),
'floor':(Q,"An old checkerboard linoleum floor, exactly four by four equal square tiles alternating black-green and dirty cream, seen straight from above, scuffed, small chips at the tile corners, thin cracks, small ink flecks. The tile grid lines up exactly with the picture edges."+TOP+NT),
'coffee':(L,"The front of an old steel diner coffee machine: boxy dull grey steel, a row of red round warning lamps and toggle switches on the upper panel, two brewing heads with black filter handles in the middle, a dark recess behind, a drip tray at the bottom, coffee stains."+F+NT),
'till':(L,"The sloping keyboard of an old mechanical cash register: four rows of round cream and black keys on short stems, one big red bar at the right, dull brass surround with engraved scrolls."+F+NT),
'tv':(L,"The front of an old 1970s brown wooden television set: one big rounded grey-green screen on the left two thirds which shows a snowy white fir tree in falling snow, black and white with thin scan lines, on the right two round knobs and a slotted loudspeaker."+F+NT),
'pie':(Q,"A whole round baked fruit pie seen exactly from above: golden-brown lattice crust, dark cherry filling between the strips, crimped edge. The pie touches all four edges."+W+NT),
'cream':(Q,"A whole round meringue pie seen exactly from above: pale cream swirls with toasted golden tips, crimped golden crust edge. The pie touches all four edges."+W+NT),
'labels':(L,"A flat unrolled strip of four different old tin can paper labels side by side, equal widths, filling the picture: a mustard one with a tomato, a dull red one with a pale oval, a teal-green one with beans, a cream one with a small fish. Worn paper, no text, only scribble lines."+TOP+NT),
'postA':(P,"An old faded diner wall poster, hand-painted advertising style: one large slice of cherry pie on a plate with an unimpressed half-asleep face, mustard background, torn corners, yellowed sticky tape. The text reads exactly \"PIE WANTS YOU\" in chunky hand-painted red letters at the top. No other text."+F),
'postB':(P,"An old faded notice on yellow paper with torn-off paper strips along the bottom edge, pinned up. A simple ink drawing of a tired reindeer from the side in the middle. The text reads exactly \"LOST\" in big black hand-painted letters above it and \"DOES NOT WANT TO BE FOUND\" in smaller letters below it. No other text."+F),
'open':(L,"A small old hanging shop door sign, cream enamel with a worn dull red border. The text reads exactly \"OPEN\" in big worn red letters, and below it smaller in black hand-painted letters \"AGAINST BETTER ADVICE\". No other text."+F),
'wood':(Q,"Old dark brown wall panelling of narrow vertical tongue-and-groove boards, greasy and smoke-stained, eight boards wide, dull dark brown with slightly lighter worn streaks, thin black gaps between the boards, a few nail holes and scratches."+TOP+NT),
'ceil':(Q,"Two by two square old office ceiling tiles in a thin dark metal grid, dirty grey-green, a brown water stain across one tile, one chipped corner, tiny dots, seen flat."+TOP+NT),
'formica':(L,"An old diner table top of pale grey-green speckled formica, seen straight from above, with tiny flecks, two faint brown coffee cup rings, some knife scratches and one cigarette burn. Mostly plain."+TOP+NT),
}
def go(k):
    p=f'{OUT}/{k}.png';size,t=G[k];e=''
    if os.path.exists(p): return k,'there'
    for m in ('gpt-image-2.6-sunburst','gpt-image-2.6-sunburst','gpt-image-2'):
        r=subprocess.run(['curl','-sS','--max-time','300','-H','Authorization: Bearer x','https://api.openai.com/v1/images/generations','-H','Content-Type: application/json','-d',json.dumps(dict(model=m,prompt=t+ST,size=size,quality='medium',n=1))],capture_output=True,text=True)
        try: d=base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json'])
        except Exception:
            e=(r.stdout+r.stderr)[:300]
            if 'safety' in e: return k,'REJECTED by the safety filter, left out'
            time.sleep(8);continue
        open(p,'wb').write(d);return k,m
    return k,'FAIL',e
with cf.ThreadPoolExecutor(8) as x:
    for r in x.map(go,sys.argv[2:] or G): print(r,flush=True)
