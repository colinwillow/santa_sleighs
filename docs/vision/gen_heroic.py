"""Heroic moments one PLAYS (Colin, Dec 28). python3 docs/vision/gen_heroic.py"""
import base64,json,subprocess,io,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/heroic/';A='images/feedback/push/santa_ref/three_quarter.png';Y='images/feedback/push/look/yardstick.jpg'
C=" The first reference picture is Santa, keep him exactly: stocky, shirt, suspenders, goggles on the hat, cigar. The second is the look of the game: painterly, ink outlines, flat cel shading, brush strokes in the snow, few muted colors, pine green night, off-white snow, worn red, warm light in few places; take only the style, not its buttons or text panel. Third person video game view, camera low behind him, enormous scale, one clear silhouette, strong leading lines. No text, no user interface, no gore."
G={
'1_avalanche':"Upright picture: Santa seen from behind and slightly from the side races down a steep moonlit mountain on a snowboard made from a car door, looking back over his shoulder, unimpressed, cigar glowing. Behind and above him a gigantic snow monster made of the avalanche itself comes down the whole width of the slope: a roaring face and two huge arms of tumbling snow, whole pine trees, a ski lift with swinging chairs and half a wooden lodge stuck in its body. One arm smashes down beside him. Far below the tiny lights of the town.",
'2_factory':"Upright picture: Santa stands small, seen from behind, on a narrow steel walkway in a toy factory hall as big as a cathedral. The walls on both sides are made of thousands of toys and machine arms in racks, and they are waking up: a wave of light runs along the walls from the back to the front, row by row yellow eyes light up, arms unfold, wind-up keys begin to turn; the front rows are still dark and asleep. At the end of the hall a giant furnace door opens like a mouth. He holds a shotgun low in one hand.",
'3_army':"Upright picture: Santa seen from behind on a snowy main street swings a giant candy cane in the middle of a battle: a hundred small green toy soldiers with wind-up keys fly through the air in a great arc, more pour over roofs and out of windows, toy paratroopers come down under striped parachutes, toy tanks roll over parked cars, and at the end of the street behind the church tower rises the silhouette of an enormous wooden nutcracker with shining eyes. Explosions light the street orange, shell casings, snow."}
def go(k):
    c=['curl','-s','-m','88','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x']
    for q,v in (('model','gpt-image-2.6-sunburst'),('size','1024x1536'),('quality','medium'),('prompt',G[k]+C)): c+=['--form-string',q+'='+v]
    d=json.loads(subprocess.run(c+['-F','image[]=@'+A,'-F','image[]=@'+Y],capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92);return k,'ok'
with cf.ThreadPoolExecutor(3) as e:
    for r in e.map(go,G): print(*r,flush=True)
