"""The same street by day and on the night shift. python3 docs/vision/gen_shift.py <game frame.png>"""
import base64,json,subprocess,io,sys,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/shift/';R='images/feedback/push/santa_ref/three_quarter.png';B=sys.argv[1]
C=" Exactly the street of the first reference: same houses, snowman, parked cars, leaning power poles, factory at the end, same camera behind Santa. Exactly the Santa of the second reference: heavy box-shaped body, small head, red hat, goggles, white shirt, suspenders, short thick legs. Hand-inked adult cartoon, dark outlines, flat cel shading, few muted colors. No writing, no letters, no numbers, no logos."
G={
'1_day':"A pale cold winter morning after a wild night: low weak sun, long blue shadows, off-white sky, calm and cozy. Broken toy parts, dents in a car, a crooked lamp post and a snowman without a head lie about. Santa, tired, shuffles down the street with a snow shovel over his shoulder and a bottle of milk in his hand; a neighbor in a bathrobe stands on the porch with crossed arms, smoke from chimneys.",
'2_night':"Deep night, the night shift: a gigantic wind-up toy monster as tall as the factory chimneys, a clockwork bear made of patched tin and wood with glowing yellow eyes and a huge key in its back, steps over the houses at the end of the street, snow bursting under its foot, power lines tearing with sparks, searchlights, small toy soldiers marching between its feet. Santa stands small in front of it with a huge homemade brass cannon in his hands, unimpressed."}
def go(k):
    c=['curl','-s','-m','95','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x','--form-string','model=gpt-image-2.6-sunburst','--form-string','size=1024x1536','--form-string','quality=medium','-F','image[]=@'+B,'-F','image[]=@'+R,'--form-string','prompt='+G[k]+C]
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92);return k,'ok'
with cf.ThreadPoolExecutor(2) as e:
    for r in e.map(go,G): print(*r,flush=True)
