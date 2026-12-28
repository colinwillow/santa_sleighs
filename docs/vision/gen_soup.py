"""The soup kitchen for the laid-off elves (Colin, Dec 28). python3 docs/vision/gen_soup.py"""
import base64,json,subprocess,io,concurrent.futures as cf
from PIL import Image
O='images/feedback/push/lore/';R=['images/feedback/push/lore/3_yule_lads.jpg','images/feedback/push/santa_ref/three_quarter.png','images/feedback/push/loading2/roger_ref.jpg']
C=" First reference picture: take its mood, light, crowd, worn knitted sweaters and crowded kitchen. Second reference: Santa. Third reference: how our elves look: small, waist-high to Santa, old, big noses, pointed ears, wrinkles, pointed felt hats. All elves are adults, all different: fat, skinny, bearded, bald, women and men. Hand-inked adult animated film look, dark outlines, flat cel shading, few muted colors: pine green, worn red, off-white, dirty teal, warm yellow lamp light. Shabby, late 1970s, sad and funny at once. No text."
G={
'5_soup_kitchen':"Film still, wide: a soup kitchen in the basement of a small town church on a snowy night, packed with laid-off Christmas elves in worn-out factory clothes and holey sweaters: they lick spoons, scrape pots, guard their bowls, stuff bread into their hats, one sleeps in a roasting pan, one still absent-mindedly makes the hand movements of assembling a toy without a toy. In the open door stands Santa with his sack, snow blowing in behind him. Everybody has just stopped moving and stares at him. Dead silence.",
'6_line':"Film still, wide: at night in falling snow outside a brick church basement a long line of small laid-off elves with tin bowls, collars turned up, warming their hands over a burning oil drum; behind them on the hill, huge and bright, Santa's automatic toy factory with smoking chimneys running without them. Santa walks past on the other side of the street, collar up, hat pulled down, hoping nobody recognizes him; one elf slowly turns his head."}
def go(k):
    c=['curl','-s','-m','105','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer x']
    for q,v in (('model','gpt-image-2.6-sunburst'),('size','1536x1024'),('quality','medium'),('prompt',G[k]+C)): c+=['--form-string',q+'='+v]
    for r in R: c+=['-F','image[]=@'+r]
    d=json.loads(subprocess.run(c,capture_output=True,text=True).stdout or '{}')
    if 'data' not in d: return k,str(d)[:250]
    Image.open(io.BytesIO(base64.b64decode(d['data'][0]['b64_json']))).convert('RGB').save(O+k+'.jpg',quality=92);return k,'ok'
with cf.ThreadPoolExecutor(2) as e:
    for r in e.map(go,G): print(*r,flush=True)
