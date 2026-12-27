"""The jet car drawing (loading2/2_car.jpg) taken apart for camera mapping. python3 docs/vision/gen_loadlayers.py [names]; key first, the rest is made from it."""
import os,sys,json,subprocess,base64,concurrent.futures as cf
from PIL import Image
D=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../images/feedback/push/loading2/");OUT=D+"layers/"
SAME=" Change nothing else: same framing, same camera, same position and size of everything in the picture to the pixel, same drawing style, line width, colors, light and paper grain. No text, no logo."
FLAT=" Everything that was hidden behind other things is completed cleanly. Exactly the same position, size, angle and drawing style as in the reference picture. The whole rest of the picture is one flat pure green (#00ff00) without shadow, snow, smoke or gradient. No text."
P=' Alone on one flat pure green background (#00ff00) without shadow, snow, smoke or gradient. The same drawing style, line width, paint and warm light as in the reference picture. No text.'
G={
'key':('1024x1536','2_car.jpg',"Edit this drawing: remove the cigar from Santa's mouth and the smoke in front of his face, so that the closed mouth disappears under the white moustache; the cigar in his outstretched hand at the left stays, glowing, with a thin trail of smoke blown back to the left."+SAME),
'car':('1024x1536','key',"Edit this drawing: remove Santa, the elf, the gnome, the broken pot, the fence and all flying bits. Only the empty red car with its brass jets, chrome front, wheels and empty driver's seat, steering wheel visible through the open side window, no fire."+FLAT),
'santa':('1024x1536','key',"Cut out of this drawing only Santa: head with hat, bobble and goggles, beard, whole upper body down to the belt, both arms with gloves, the cigar in his hand. No car, no steering wheel."+FLAT),
'roger':('1024x1536','key',"Cut out of this drawing only the screaming old elf with his green cap and bell: head, shoulders, both arms and hands, upper body complete. No car."+FLAT),
'gnome':('1024x1536','key',"Cut out of this drawing only the flying garden gnome at the lower right, whole figure with both hands, both boots and the whole pointed hat, nothing cut off by the picture edge (move it a little to the left for that)."+FLAT),
'back':('1024x1536','key',"Edit this drawing: remove the car, Santa, the elf, the gnome, the broken pot, the fence, the flying lumps and the fire. What stays is the empty snowy night street with tire tracks, the wooden ramp, the houses with yellow windows, trees, the snowy branch at the top left, clouds and sky, completed cleanly where the car was."+SAME),
'ground':('1024x1536','key','Edit this drawing: remove the car, its wheels and rockets, all fire, Santa, the elf, the gnome, the fence, the pot, the plant, the shards and all snow flying through the air. Keep the dark, wet, racing street exactly as it is at the bottom edge, and continue it under and behind where the car was: dark teal, long painted speed streaks with orange light reflections running from the upper left down to the lower right, warm snow spray and snow banks at the left and right side of the road. The street must look as if we were racing over it, not calm. Sky, branch, houses, trees and ramp stay as they are.'+SAME),
'wide_ground':('1536x1024','wide','Edit this drawing: remove the car, its wheels and rockets, all fire, Santa, the elf, the gnome, the fence, the pot, the plant, the shards and all snow flying through the air. Keep the dark, wet, racing street exactly as it is at the bottom edge, and continue it under and behind where the car was: dark teal, long painted speed streaks with orange light reflections running from the upper left down to the lower right, warm snow spray and snow banks at the left and right side of the road. The street must look as if we were racing over it, not calm. Sky, branch, houses, trees and ramp stay as they are.'+SAME),
'fence':('1024x1536','key',"Cut out of this drawing only the picket fence with its snow heaps at the lower left."+FLAT),
'branch':('1024x1536','key',"Cut out of this drawing only the big snowy branch at the top left."+FLAT),
'jets':('1024x1536','key',"Cut out of this drawing only the two brass rocket engines with their folding arms, no fire."+FLAT),
'flames':('1024x1024','key',"Four different painted rocket flames in the manner of the two flames of this drawing, each long, pointing to the upper left, side by side in a 2 by 2 grid with much room between them."+P),
'gnome_hood':('1536x1024','key',"Three drawings side by side of the garden gnome of this picture: 1. he has landed on his belly on a flat surface, clinging with both hands, looking up in horror; 2. sitting on his bottom, hands raised, embarrassed polite smile; 3. flattened, being swept sideways, cheeks squashed, legs in the air."+P),
'santa_eyes':('1536x1024','key',"Three large drawings side by side of Santa's head from this picture in exactly the same angle, hat with goggles and white beard, no cigar: 1. bored, looking ahead; 2. the same face, only the pupils moved sideways to the lower right; 3. the same face, eyes half closed, cigar between the lips."+P),
'roger_air':('1536x1024','key',"Three drawings side by side of the screaming old elf of this picture, whole body with green cap, brown jacket, trousers and pointed boots: 1. thrown into the air, only his hands still holding on to something, legs flying up; 2. slamming down on his belly, cheeks and eyes shaken; 3. pushing something big away with both hands, disgusted."+P),
'things':('1536x1024','key',"Six separate drawings in a 3 by 2 grid with much room between them: a grey dented American mailbox on a broken wooden post with red flag; the same mailbox from below with letters falling out; a snowman bursting into lumps with stick arms and a red scarf; the snowman's head alone with carrot, coal eyes, stupid grin and an old hat; a tangled string of colored Christmas lights with torn end; a pink plastic flamingo with a santa hat, broken off its stake."+P),
'wide':('1536x1024','key',"Redraw this picture as a wide landscape picture of the same moment: the car with Santa, the screaming elf on the roof, the brass jets and the chrome front in the middle and just as large in height, more of the snowy street with houses and the ramp to the left, more houses and trees to the right, picket fence breaking at the lower left, the flying gnome at the lower right. Same characters, same style, colors, light and tilted camera. Nothing important cut off. No text."),
}
def go(k):
    p=OUT+k+'.png';size,src,t=G[k]
    if os.path.exists(p) or os.path.exists(p[:-4]+'.webp'): return k,'there'
    q=D+src if src.endswith('.jpg') else next(OUT+src+e for e in ('.png','.webp') if os.path.exists(OUT+src+e))
    r=subprocess.run(['curl','-sS','--max-time','170','-H','Authorization: Bearer x','https://api.openai.com/v1/images/edits','--form-string','model=gpt-image-2.6-sunburst','--form-string','prompt='+t,'--form-string','size='+size,'--form-string','quality=high','-F','image[]=@'+q+(';type=image/webp' if q.endswith('.webp') else '')],capture_output=True,text=True)
    try: d=base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json'])
    except Exception: return k,'FAIL',(r.stdout+r.stderr)[:250]
    open(p,'wb').write(d);return k,'ok'
if __name__=='__main__':
    print(go('key'),flush=True)
    with cf.ThreadPoolExecutor(8) as x:
        for r in x.map(go,sys.argv[1:] or [k for k in G if k!='key']): print(r,flush=True)
