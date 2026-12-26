"""The painted surfaces of SILENT NIGHT GUNS & TACKLE.  PICS="model model" python3 assets/guns/plates_ask.py RAWDIR [name ...]   then plates.py RAWDIR puts them into plates.webp"""
import os,sys,json,subprocess,base64,time,concurrent.futures as cf
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True)
ST=" STYLE: modern hand-drawn adult anime film background art, flat cel colours with only two or three tones, thin confident black ink lines, slight paper grain, muted worn 1970s look, chipped paint, small rust stains and scratches drawn in ink. No logos, no brand names, no people."
TOP=" Perfectly flat straight-on orthographic view, evenly lit, no cast shadows, no highlights, no perspective, the surface fills the whole picture right to all four edges, nothing else. No readable text."
F=" Perfectly flat straight-on front view, no perspective, evenly lit, no cast shadows, it fills the whole picture right to all four edges, nothing else around it."
L,P,Q="1536x1024","1024x1536","1024x1024"
G={
'wall':(L,"The wall of an old bait and tackle shop: wide upright wooden boards painted dark bottle green a long time ago, paint worn thin and flaking off in small patches with grey-brown wood underneath, brown water stains running down, nail heads, a few old nail holes. Twelve boards side by side, medium brightness."+TOP),
'floor':(Q,"A worn old shop floor from straight above: dark blue-grey square stone tiles, eight by eight, uneven shades from tile to tile, dark joints, chips at the corners, scuffs, a few small puddles of melted snow drawn as flat lighter shapes. Medium brightness."+TOP),
'ceiling':(Q,"The underside of an old wooden shop ceiling: wide dark brown rough boards all running from left to right, soot, cobwebs in thin lines, water stains with darker rims, nail heads."+TOP),
'siding':(L,"The front of an old wooden shop: narrow upright boards painted light grey a long time ago, weathered, the paint peeling in long strips with silvery grey wood underneath, rust running down from nail heads, knots. Fourteen boards side by side."+TOP),
'sign':(L,"A long weathered hand-painted wooden shop sign made of three horizontal boards, dirty cream paint, chipped, rusty screws in the corners. Exactly two lines of big hand-painted capital lettering filling the sign: first line in worn cranberry red, bigger, exactly SILENT NIGHT ; second line in dark green-black, exactly GUNS & TACKLE . The whole picture is the sign, the lettering centred, evenly spaced, some paint flaked out of the letters."+F),
'front':(L,"The wooden base of an old shop counter: wide upright boards painted cranberry red, very worn and scuffed by boots along the bottom edge, flaked patches showing dark brown wood. Ten boards side by side."+TOP),
'trout':(L,"One big rainbow trout seen exactly from the side, head pointing to the LEFT, straight body, mouth slightly open, a weary, offended look in its round eye, olive green back with black dots, pink-red band along the side, cream belly, fins folded close. The fish fills the whole width of the picture from edge to edge. Background one flat plain olive green, the same colour as its back."+F.replace('it fills the whole picture right to all four edges, nothing else around it','nothing else')),
'gnomes':(L,"Six faces of old weathered painted concrete garden gnomes in a neat grid of three across and two down, all the same size, each seen exactly from the front and filling its own rectangle: only the face from the brow to the beard, no hat. Pinkish chipped paint, big round noses, big cream beards that fill the lower half and the sides of the rectangle, tiny eyes looking straight ahead. Expressions: furious; deeply bored; suspicious with narrowed eyes; shocked with open round mouth; smug; asleep with closed eyes. No gaps between the rectangles."+F.replace('No people','')),
'boxes':(L,"Eight fronts of old metal fishing tackle boxes in a neat grid of four across and two down, all rectangles the same size and touching each other, every front fills its rectangle: worn red, mustard yellow, olive green, dusty teal, cream, rust orange, dark blue-grey, faded pink. Each with a metal latch in the middle, a dark line where the lid closes, dents, chipped paint, rust at the corners; two of them with a small blank paper label."+F),
'jars':(L,"The inside of an old tackle shop shelf seen from straight on: three shelf boards one above the other full of small dusty things side by side: glass jars with hooks and feathers, small cardboard boxes, tins, spools of line, a wooden decoy duck, bundles of feathers, cork floats. Dark brown shadow behind them, warm muted colours, cream, mustard, red, teal."+TOP),
'lures':(L,"Ten fishing lures hanging side by side in a row from a thin wire, each with a small treble hook and a red feather tuft at its lower end: metal spoons and little painted wooden fish, cream, red and white, mustard, teal, silver, one shaped like a tiny Christmas bauble, one like a tiny candy cane. Background one flat plain very dark brown."+F),
'night':(L,"The night view from a shop door of a poor little main street in deep snow: teal-green night sky with flat clouds, telephone poles with many wires, a row of small wooden houses with snow on their roofs and a few warm yellow windows, snow piled up at the bottom. No window frame."+F),
'card':(L,"A piece of torn brown cardboard with a hand-written message in fat black marker capitals, exactly two lines: OUT BACK. / DON'T TOUCH. The second line underlined twice. A coffee ring, a strip of tape at the top."+F),
'rules':(P,"A hand-painted board of shop rules, dirty cream paint on wood, black and red brush capitals, exactly these five lines: NO CREDIT / NO RETURNS / NO REINDEER / NO SINGING / RING ONCE . The line NO REINDEER is crossed out with one tired red stroke. Rusty nails in the corners."+F),
'calendar':(P,"An old wall calendar page on yellowed paper: the upper half a drawing of a serious trout wearing a red wool scarf in front of a frozen lake, under it lettering exactly DECEMBER , under that a grid of small empty squares, every one of them crossed out with a pencil cross except the last one, which has a big red circle drawn round it several times."+F),
'record':(L,"An old framed black and white photograph, scratched and stained: a tiny fish, two centimetres long, lying on a very big measuring board between two big woollen mittens. Under it a strip of brass with engraved lettering exactly 1971. SO CLOSE."+F),
'permit':(L,"A yellowed official looking paper permit with an ornamental border, a wax stamp and typed grey illegible small lines, heading in capital letters exactly LICENCE TO SELL THINGS THAT GO POP . Fold lines, a coffee ring."+F),
'target':(Q,"A round hand-painted shooting target on old boards: rings in cream and cranberry red, chipped, many small round dents and holes, most of them outside the rings. The corners outside the target are plain weathered grey wood."+F),
'slate':(L,"An empty old school blackboard, dark green-black slate, wiped badly, smeared grey chalk clouds, scratches. In the upper left corner small tired chalk capitals exactly GNOMES . The rest of the board is empty."+F),
'fence':(L,"The back of an old yard fence: wide upright weathered grey-brown boards of slightly different lengths, gaps, knot holes, rust under the nails, one board newer and lighter than the rest, moss at the bottom. Twelve boards side by side."+TOP),
}
def go(k):
    size,t=G[k];p=f'{OUT}/{k}.png';e=''
    if os.path.exists(p): return k,'there'
    for m in os.environ['PICS'].split()*2:
        r=subprocess.run(['curl','-sS','--max-time','300','-H','Authorization: Bearer x','https://api.openai.com/v1/images/generations','-H','Content-Type: application/json','-d',json.dumps(dict(model=m,prompt=t+ST,size=size,quality='medium',n=1))],capture_output=True,text=True)
        try: d=base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json'])
        except Exception:
            e=(r.stdout+r.stderr)[:300]
            if 'safety' in e: return k,'refused, left out'
            time.sleep(8);continue
        open(p,'wb').write(d);return k,'ok'
    return k,'FAIL',e
with cf.ThreadPoolExecutor(8) as x:
    for r in x.map(go,sys.argv[2:] or G): print(r,flush=True)
