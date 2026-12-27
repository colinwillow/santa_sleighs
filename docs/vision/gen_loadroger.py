"""Roger in the loading film as he is in the game: the same poses as layers/roger and layers/roger_air, the man from roger_ref.jpg. python3 docs/vision/gen_loadroger.py"""
import os,sys,json,subprocess,base64,concurrent.futures as cf
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../images/feedback/push/loading2/");L=D+"layers/"
WHO=" He must be exactly the character of the SECOND picture: a squat, wide old elf with a huge flat head as wide as his body, giant round potato nose, long torn ears sticking out sideways, purple bags under the eyes, stubble, ONE single crooked tooth, wispy white hair, a pencil behind one ear, dirty green knitted cap with a brass bell, rust-red shirt with rolled-up sleeves, olive green dungarees with brass buckles and a sewn-on patch, very thin forearms with much too big knobbly hands, striped socks, heavy worn brown lace-up boots. No jacket, no curly shoes."
P=" Drawing style, line width, paint and warm light from the left as in the FIRST picture. One flat pure green background (#00ff00) without shadow, snow, smoke or gradient. No text."
G={
'roger2':('1024x1536','roger.webp',"Redraw the figure of the first picture as another character: same place in the picture, same width between the two gripping hands, same pose, same view (three-quarter, looking to the right), clinging with both hands to an edge below him that is not drawn, screaming in fear with a wide open mouth."+WHO+P),
'roger_air2':('1536x1024','roger_air.webp',"Redraw the three figures of the first picture as another character, same three poses, same places and sizes: 1. hanging by both hands (the hands grip something that is NOT drawn, no stick), legs flying up; 2. slammed down on his belly, cheeks and eyes shaken; 3. pushing something big away with both hands, disgusted. Nothing cut off, much room between them."+WHO+P),
}
GN=" He must be exactly the garden gnome of the SECOND picture (its black smudges are only dirt of the photo, leave them out): a stocky painted concrete garden figure about three heads high, very tall chunky red pointed hat with a thick rolled brim, chipped paint patches showing grey concrete and a small cap of snow bent over at the tip, tired green eyes under heavy lids and thick white eyebrows, small red nose, wide drooping white moustache with curled ends, long white beard, dull green-grey jacket with wide cuffs, brown belt with a square yellow buckle, dark trousers, short dark boots. Hard, chipped, slightly faceted like cast concrete, not soft like a person."
G['gnome2']=('1024x1536','gnome.webp',"Redraw the figure of the first picture as another character: same place, same size, same flying pose with both hands up and one boot towards us, screaming. Whole figure, nothing cut off."+GN+P)
G['gnome_hood2']=('1536x1024','gnome_hood.webp',"Redraw the three figures of the first picture as another character, same three poses, same places and sizes: 1. landed on his belly, clinging with both hands, looking up in horror; 2. sitting on his bottom, hands raised, embarrassed polite smile; 3. swept sideways, cheek squashed, legs in the air. Nothing cut off, much room between them."+GN+P)
def go(k):
    p=L+k+'.png';size,src,t=G[k]
    if os.path.exists(p) or os.path.exists(p[:-4]+'.webp'): return k,'there'
    r=subprocess.run(['curl','-sS','--max-time','170','-H','Authorization: Bearer x','https://api.openai.com/v1/images/edits','--form-string','model=gpt-image-2.6-sunburst','--form-string','prompt='+t,'--form-string','size='+size,'--form-string','quality=high','-F','image[]=@'+L+src+';type=image/webp','-F','image[]=@'+D+('gnome' if 'gnome' in k else 'roger')+'_ref.jpg'],capture_output=True,text=True)
    try: d=base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json'])
    except Exception: return k,'FAIL',(r.stdout+r.stderr)[:250]
    open(p,'wb').write(d);return k,'ok'
if __name__=='__main__':
    with cf.ThreadPoolExecutor(4) as x:
        for r in x.map(go,sys.argv[1:] or list(G)): print(r,flush=True)
