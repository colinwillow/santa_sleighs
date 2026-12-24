"""Painted plates for the corner (flat front views, no light baked in).  python3 pieces/corner/plates.py OUTDIR [name ...]"""
import os,sys,json,subprocess,base64,time,concurrent.futures as cf
OUT=sys.argv[1];os.makedirs(OUT,exist_ok=True)
S=" STYLE: modern hand-drawn adult anime film background art, flat cel colours with only two or three tones, thin confident black ink lines, slight paper grain, muted worn 1970s look, chipped paint, small rust stains and scratches drawn in ink. No readable text, no logos, no people."
F=" Perfectly flat straight-on orthographic front view like an elevation drawing, no perspective, evenly lit, no cast shadows, the object fills the whole picture right to all four edges, nothing else around it."
W=" Isolated on a plain pure white background, evenly lit, no cast shadow."
G={
'room':("1024x1024","A warm amber yellow living room back wall, almost empty and flat mustard-orange, with long thin curtains hanging at the far left and the far right edge in slightly darker amber folds, a darker brown wooden sill along the very bottom. Few details, big flat glowing areas."+F),
'tv':("1024x1024","The front of an old 1970s tube television: olive brown cabinet, one big grey-green rounded screen on the left three quarters with a small pale reflection, a column of round knobs and small buttons on the right."+F),
'plant':("1024x1024","A small leafy green house plant in a plain terracotta pot."+W),
'door':("1024x1536","A worn brick-red wooden front door with two small panes at the top, two tall and two lower recessed panels, thin dark frame lines, a small old metal lock on the right side."+F),
'wreath':("1024x1024","A round dark green fir Christmas wreath with small yellow lights and a big worn red ribbon bow at the bottom, seen straight from the front. The hole in the middle is empty and white."+W),
'garage':("1536x1024","A closed worn off-white sectional garage door with four rows of five rectangular recessed panels, warm grey-beige paint."+F),
'vending':("1024x1536","The front of an old worn red vending machine: a big lit glass window with three white shelves full of amber and grey milk bottles, a narrow column of buttons and a coin slot on the right side, plain chipped red metal in the lower third with a faded sticker."+F),
'fan':("1024x1024","The front of an old off-white outdoor air conditioning unit: one large round dark fan grille with thin radial wires filling the left two thirds, a small panel with a switch at the right, rust stains."+F),
'win':("1024x1024","A small house window with a worn off-white wooden frame and dark thin glazing bars in three columns and two rows, lit from inside in glowing amber yellow, hints of curtains."+F),
'grille':("1536x1024","Only the nose of a boxy 1970s American sedan in mustard yellow, cropped tight: a wide black horizontal-bar grille in the middle, two square chrome-framed headlight pairs left and right, small orange indicators at the outer edges. Symmetrical. The strip is much wider than high: grille and lights span the full height of the picture."+F),
'tail':("1536x1024","Only the tail panel of a boxy 1980s sedan in worn red, cropped tight: two large rectangular segmented red tail lamps with chrome frames at the far left and far right, plain worn red panel with a blank pale licence plate in the middle. Symmetrical. The lamps span the full height of the picture."+F),
'meter':("1024x1536","The front of an old grey-beige electrical cabinet: a glowing amber louvred window with horizontal slats in the upper left, small black sockets and switches at the right, screws in the corners, rust stains."+F),
'wheel':("1024x1024","A 1970s sedan car wheel seen exactly from the side: thick black tyre, a worn chrome trim ring, and a plain dished steel wheel with a large smooth round chrome hubcap. No bolts. The tyre touches all four edges."+W),
'factory':("1536x1024","A distant dark old factory on the horizon at night: one big round tank building with a flat domed top and a row of large glowing amber windows, next to it a tall stepped tower block with many amber windows, stacked lower halls, pipes and cylinders in front of them with many scattered small glowing amber windows, four brick chimneys of different heights, the walls in dark dirty teal-green with thin dark lines. Dense and layered, the buildings fill the whole width and the lower two thirds. The factory stands on the bottom edge."+W),
'sky':("1536x1024","Only a night sky in dirty teal-green, no horizon, no ground, no moon, no stars: flat dark teal with about nine separate billowing cumulus clouds of different sizes, scattered over the whole picture with dark sky between them, drifting diagonally, each a flat shape in one slightly lighter teal with hard scalloped hand-cut edges, small torn wisps next to them, visible paper grain, low contrast. No outlines around the clouds."),
}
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
    for r in x.map(go,sys.argv[2:] or G): print(r,flush=True)
