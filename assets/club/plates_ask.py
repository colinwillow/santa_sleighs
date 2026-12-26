"""The painted surfaces of the club.  python3 assets/club/plates_ask.py RAWDIR [name ...]   then plates.py RAWDIR puts them into plates.webp"""
import os,sys,json,subprocess,base64,time,concurrent.futures as cf
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True)
ST=" STYLE: modern hand-drawn adult anime film background art, flat cel colours with only two or three tones, thin confident black ink lines, slight paper grain, muted worn 1970s look, chipped paint, small rust stains and scratches drawn in ink. No logos, no brand names, no people."
TOP=" Perfectly flat straight-on orthographic view, evenly lit, no cast shadows, no highlights, no perspective, the surface fills the whole picture right to all four edges, nothing else. No readable text."
F=" Perfectly flat straight-on front view, no perspective, evenly lit, no cast shadows, the paper fills the whole picture right to all four edges, nothing else around it."
L,P,Q="1536x1024","1024x1536","1024x1024"
PAP=" An old hand-printed show poster on yellowed stained paper with torn corners, two or three ink colours (worn red, mustard, dark green), a tear and tape marks."
G={
'wall':(L,"The wall of an old bar room: narrow upright tongue-and-groove boards painted dark teal green a long time ago, paint flaking off in patches with grey-brown wood underneath, water stains running down, nails. Fifteen boards side by side."+TOP),
'front':(L,"The front of an old bar counter: upright wooden boards painted dark cranberry red, very worn and scuffed by boots along the bottom edge, flaked patches showing dark brown wood and an older cream paint. Sixteen boards side by side."+TOP),
'bartop':(Q,"The top of an old bar counter seen from straight above: glossy dark red lacquer worn through to brown wood in many places, pale ring marks from milk glasses, scratches, a few dried milk drops, small burn marks."+TOP),
'ceiling':(Q,"An old suspended office ceiling from below: four by four large square mineral fibre panels in a thin dark metal grid, dirty dark grey-green, brown water stains with darker rims, one panel cracked, one corner missing."+TOP),
'floor':(Q,"A worn bar room floor from straight above: dark brown wide floorboards, trodden grey in the middle, stains, nail heads, small gaps between the boards, a few scuffs. Low contrast."+TOP),
'stage':(Q,"A small old round theatre stage floor from straight above: warm honey-brown narrow boards all running from left to right, worn pale in the middle, scratches, a small cross of white tape in the exact middle, flecks of gold tinsel. "+TOP),
'velvet':(L,"A long old theatre curtain of dark cranberry red velvet hanging in even straight vertical folds, faded, moth holes, one sewn-on patch, a worn golden fringe along the whole bottom edge."+TOP),
'poster_glo':(P,"The poster of a tired one-woman comedy show. Big lettering at the top reads exactly GLORIA EXCELSIS. In the middle a drawing of a huge knitted Christmas sweater with a reindeer, a second sweater showing under its collar and a third under that one. Lettering at the bottom reads exactly STILL GOING."+PAP+F),
'poster_snow':(P,"A poster with a drawing of a bored snowman with a top hat and a cane doing a tired tap dance, one stick arm has fallen off. Lettering at the top reads exactly THE MELTING MEL. Lettering at the bottom reads exactly WHILE HE LASTS."+PAP+F),
'poster_milk':(P,"A poster with a drawing of a serious cow standing upright behind a glass of milk, seen from the front, drawn as a bored saloon portrait. Lettering at the top reads exactly WHOLE MILK. Lettering at the bottom reads exactly KNOW YOUR LIMIT."+PAP+F),
'poster_hat':(P,"A poster with a drawing of a very tall stack of eleven different winter hats balanced on top of each other, leaning. Lettering at the top reads exactly HAROLD AND HIS HATS. Lettering at the bottom reads exactly TUESDAYS."+PAP+F),
'window':(P,"The night view through a window of a poor little town in deep snow: teal-green night sky with flat clouds, telephone poles with many wires, a row of small wooden houses with snow on their roofs and a few warm yellow windows, snow piled up at the very bottom. No window frame."+F),
'tv':(L,"The glass of a switched-off old tube television seen from the front: dark grey-green curved glass filling the picture with rounded corners, dust, one long crack, a pale reflection of a tube lamp, a small taped-on paper note with a hand-drawn sad face."+F),
'slips':(L,"Nine small betting slips of cheap yellowish paper laid out in a neat grid of three by three, each with a small hand-drawn knitted sweater coloured in with crayon: red, green, blue, mustard, purple, orange, white, brown, striped red and white, and tally marks in pencil next to it. Between the slips plain dark brown wood."+F),
'cow':(Q,"A simple dark brown stencil of a bored cow's face seen from the front with drooping ears, painted on chipped cream-white enamel, the cow's head is large in the middle."+F),
'keys':(L,"The front of an old upright pianola seen from straight on: dark walnut wood, in the upper middle an open window with a yellowed music roll full of small punched holes between two wooden spools, brass levers beneath it, carved scrolls left and right, a sticker residue, stains. No keyboard."+F),
'sweaters':(Q,"A dense pile of many different folded and crumpled knitted Christmas sweaters filling the whole picture: cranberry red, pine green, mustard, cream, knitted patterns of reindeer, snowflakes, trees, stripes and zigzags, darned holes and patches."+TOP),
'photos':(L,"Eight old framed-off sepia brown photographs in a neat grid, four across and two down, all the same size, filling the picture edge to edge with thin dark gaps: old variety performers from a tired little club, one in each, all clearly elderly adults, funny faces with tiny features, every one of them wrapped up in a very thick knitted winter sweater with a high collar: a man with an accordion, a woman singing into a microphone, a man balancing hats, a woman with knitting needles, twins with one shared scarf, a man with a saw and a bow, a snowman with a bow tie, a magician whose rabbit is asleep. Sepia, faded, scratched, stained."+F.replace('No people','')),
'pad':(Q,"A door covered in dark cranberry red leather, deeply button-tufted in a regular diamond pattern, five buttons across, worn shiny, small cracks, one button missing with a bit of stuffing coming out."+TOP),
# the dive (Dec 26): signs, all painted by the same tired hand
'night':(L,"A very wide hand-painted plywood sign: two lines of fat cream show lettering with red shadow on dark violet, exactly NORTH POLE on the first line and exactly DANCING NIGHTLY on the second line. The lettering fills the whole width. A border of small painted light bulbs."+F),
'two':(L,"A hand-painted cardboard house rule sign, fat black and red brush lettering on dirty cream, exactly: TWO PERCENT MINIMUM. A tiny drawn milk glass, two strips of silver tape at the corners."+F),
'touch':(L,"A hand-painted cardboard house rule sign, fat red brush lettering on dirty cream, exactly: DO NOT TOUCH THE ORNAMENTS. The word NOT underlined twice, a small drawn red glass bauble with a stop hand in front of it, strips of silver tape."+F),
'list':(P,"A doorman's clipboard sheet, yellowed paper: heading in capital letters exactly THE LIST, below it fifteen rows of short illegible pencil scribbles as names, every single row with TWO red check marks at its right side, a coffee ring, a metal clip at the top."+F),
'clock':(Q,"The round face of a cheap old wall clock filling the square, cream with a red rim and black hour numbers one to twelve, in the middle lettering exactly HAPPY HOUR in a curve. The clock has NO HANDS at all, only the empty little hole in the middle. The corners of the square outside the clock are plain dark brown."+F),
'tap':(L,"A black menu board with chalk lettering, exactly four lines: MILK ON TAP / WHOLE / TWO PERCENT / SKIM (WHY). A small chalk cow with half closed eyes beside it, smudges."+F),
'naughty':(L,"A small enamel restroom door plate, chipped, white fat capitals on red, exactly one word: NAUGHTY. Rust at the four screws."+F),
'nice':(L,"A small enamel restroom door plate, chipped, dark green fat capitals on cream, exactly one word: NICE. Rust at the four screws."+F),
'mittens':(L,"The wide lit header of an old vending machine, warm yellow, fat red lettering on one line, exactly: SINGLE MITTENS. A drawn single red mitten at the left end."+F),
'pinball':(Q,"The lit backglass of an old pinball machine called with big hand-painted letters exactly CHIMNEY: a night roof, a brick chimney with two boots sticking out of it, a moon, stars, four little empty score windows, warm orange and yellow light, a crack in one corner."+F),
}
def go(k):
    size,t=G[k];p=f'{OUT}/{k}.png';e=''
    if os.path.exists(p): return k,'there'
    for m in ('gpt-image-2.6-sunburst','gpt-image-2.6-sunburst','gpt-image-2'):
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
