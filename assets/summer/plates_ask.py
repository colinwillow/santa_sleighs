"""The orders for the painted plates of the summer things.  python3 assets/summer/plates_ask.py RAWDIR [name ...] ; then plates.py RAWDIR packs them."""
import os,sys,json,subprocess,base64,time,concurrent.futures as cf
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True)
ST=" STYLE: modern hand-drawn adult anime film background art, flat cel colours with only two or three tones, dry brush edges, thin confident black ink lines, worn and old, scratches and scuffs drawn in ink in a few groups with calm areas between them. Perfectly flat orthographic view of a surface, evenly lit, no cast shadows, no glare, the surface fills the whole picture to all four edges, nothing else. No text, no logos, no people."
L,Q="1536x1024","1024x1024"
G={
'yellow':(Q,"Old worn warm yellow bath toy rubber. Large calm areas of flat egg yellow, a few large soft patches of slightly deeper ochre yellow, some groups of rubbed pale cream scuffs, short ink scratches, a few tiny dirt specks."),
'pink':(Q,"Old sun-bleached pink garden plastic. Large calm areas of flat dusty rose pink, large patches of paler bleached pink and some deeper raspberry pink, groups of short curved ink feather strokes, rubbed cream scuffs."),
'feathers':(L,"The folded wing of a pink plastic garden bird as an all-over pattern: rows of long overlapping feathers pointing to the right, like shingles, short rounded ones on the left and long narrow ones on the right, dusty rose pink with raspberry shadow edges and black ink outlines, bleached cream tips."),
'vinyl':(L,"The crumpled soft wall of an old light blue vinyl kiddie pool: washed-out blue with darker blue long diagonal folds and creases drawn in ink, pale scuffed ridges, dirty ochre stains along the lower edge, faded small yellow stars and simple fish printed on it, half rubbed off."),
'ice':(Q,"Dark old pond ice in winter seen straight from above: deep teal green and grey teal in broad brush strokes, all strokes run in the same direction, long pale curved skate scratches, a net of thin white cracks, a few patches of dry brushed blown snow in warm cream, a few frozen bubbles."),
'web_red':(L,"Closely woven brick red plastic lawn chair webbing, one wide strap running from left to right with fine lengthwise ribs, two thin cream stripes along it, a few broken threads, faded, dirty."),
'web_cream':(L,"Closely woven cream white plastic lawn chair webbing, one wide strap running from left to right with fine lengthwise ribs, a thin brick red stripe near each edge, brown stains, a few broken threads."),
'trunk':(L,"The brown shiny vinyl skin of an inflatable toy palm trunk: warm chestnut brown, four broad horizontal bulging bands one above the other with dark brown ink seams between them, short vertical fibre strokes, orange-brown lighter patches, scuffs."),
'leaf':(L,"The skin of an inflatable toy palm leaf in vinyl: strong green, one dark seam along the middle from left to right, many slanting ink creases and dark green folds running from the seam to both long edges, lighter yellowish green patches, scuffs."),
'ring':(L,"The printed vinyl of an old swimming ring laid out flat: warm yellow with exactly three large pink hibiscus flowers with green leaves in one row from left to right at equal distances, black ink outlines, one ink seam along the bottom edge, small wrinkles, rubbed cream patches."),
'rust':(L,"The brick red enamel of an old kettle barbecue: faded dull red, large flaked patches of brown and orange rust, long thin drips running straight down, black soot smears, a few chips where pale primer shows."),
'alu':(L,"Old dull aluminium tube metal: light warm grey with long lengthwise scratches, a few brown rust spots with short drips, darker grey brushed bands."),
}
def go(k):
    p=f'{OUT}/{k}.png';size,t=G[k];e=''
    if os.path.exists(p): return k,'there'
    for m in ('gpt-image-2.6-sunburst','gpt-image-2.6-sunburst','gpt-image-2'):
        r=subprocess.run(['curl','-sS','--max-time','300','-H','Authorization: Bearer x','https://api.openai.com/v1/images/generations','-H','Content-Type: application/json','-d',json.dumps(dict(model=m,prompt=t+ST,size=size,quality='medium',n=1))],capture_output=True,text=True)
        try: d=base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json'])
        except Exception:
            e=(r.stdout+r.stderr)[:300];time.sleep(8);continue
        open(p,'wb').write(d);return k,'ok'
    return k,'FAIL',e
with cf.ThreadPoolExecutor(6) as x:
    for r in x.map(go,sys.argv[2:] or G): print(r,flush=True)
