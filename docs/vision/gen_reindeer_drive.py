"""Cut scene: Santa drives home with a shot reindeer on the truck (Colin, Dec 28). python3 docs/vision/gen_reindeer_drive.py"""
import base64,json,subprocess,io,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/reindeer_drive/';A='images/feedback/push/santa_ref/three_quarter.png';T='images/feedback/push/truck/hunting_sheet.jpg'
C=" Hand-inked adult animated film look, dark outlines, flat cel shading, few muted colors: pine green night, worn red, off-white, dirty teal, one warm light. Late 1970s. Dry deadpan dark humor, cartoon, no blood, no wound."
D=" First reference picture: Santa, heavy, boxy, stubby, goggles on his hat, white shirt with rolled sleeves, brown suspenders, red gloves, cigar. Second reference picture: his truck, keep it exactly: dark green old pickup, big tires, snow on the roof, front rack."
G={
'1_road':("1536x1024",[A,T],"Film still, very wide, from the front and slightly to the side: the green truck drives along a snowy mountain road at dusk, headlights on, snow whirling up. On the cab roof a large cartoon reindeer lies strapped on its back with ropes, stiff, all four legs straight up in the air, tongue hanging out, antlers dangling over the windshield, a leather harness with jingle bells around its neck. Through the windshield Santa at the wheel, one arm out of the window, cigar, totally content. Far behind: snowy mountains and a small town with a dark factory with chimneys and yellow windows. No text."+D+C),
'2_watching':("1536x1024",[A,T],"Film still from behind: the green truck drives away on a snowy forest road at night, red tail lights, yellow license plate with the text HO HO NO and below it a white bumper sticker with the text MY OTHER CAR HAS REINDEER. On the roof the stiff cartoon reindeer strapped on its back, four legs straight up, jingle bell harness. At the edge of the road, in the foreground, seven living reindeer in the same jingle bell harness stand in a row between the firs, completely still, eyes wide, watching the truck go; one slowly takes off its harness."+D+C),
'3_inside':("1536x1024",[A,T],"Film still from inside the cab of the old truck, from the dashboard towards the driver: Santa steers with one finger, cigar, humming, a milk bottle between his legs, a warm radio light. At the top of the windshield two big antlers and the upside-down cartoon head of the strapped reindeer hang into view, tongue out, swinging, looking in with crossed eyes. On the passenger seat a small grumpy old elf with a green pointed hat and a big nose stares stiffly straight ahead, holding a map, deeply uncomfortable. No text."+D+C),
'4_model':("1536x1024",[],"Character sheet for a 3D modeler, plain light gray background, even light: ONE cartoon reindeer in three views next to each other at the same height: front, side, back, standing on four legs, legs slightly apart and clear of each other, big heavy body, thin legs, large antlers, tired heavy-lidded eyes, long face, closed mouth, brown and cream shaggy fur in big simple shapes, worn leather harness with three jingle bells. No text, no ground shadow."+C)}
def go(k):
    z,R,p=G[k];u='edits' if R else 'generations'
    c=['curl','-s','-m','108','https://api.openai.com/v1/images/'+u,'-H','Authorization: Bearer x']
    if R:
        for q,v in (('model','gpt-image-2.6-sunburst'),('size',z),('quality','medium'),('prompt',p)): c+=['--form-string',q+'='+v]
        for r in R: c+=['-F','image[]=@'+r]
    else: c+=['-H','Content-Type: application/json','-d',json.dumps({'model':'gpt-image-2.6-sunburst','size':z,'quality':'medium','prompt':p})]
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92);return k,'ok'
with cf.ThreadPoolExecutor(4) as e:
    for r in e.map(go,G): print(*r,flush=True)
