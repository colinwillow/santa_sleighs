"""The big car in steps (docs/BIGCAR.md). Draws only what is missing. python3 docs/vision/gen_steps.py"""
import os,json,subprocess,base64,time,concurrent.futures as cf
from PIL import Image
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");D=R+"images/feedback/push/big/";T="/tmp/steps_big/";os.makedirs(T,exist_ok=True)
i=Image.open(D+"6_car_unfolds.jpg").convert("RGB");i.save(T+"ref.png")
S=" The reference picture shows our car with everything unfolded: keep its make-believe model exactly (long boxy rusty mustard-yellow 1970s station wagon, four square headlights, chrome grille), our Santa, the snowy small-town street and the drawing style: hand-drawn adult anime film still, black ink lines, flat tones with hard-edged shadows, worn paint. The car is an invention: no real make, no badge, no brand names, no text, no letters."
P={
'9_step0_closed':"The same station wagon completely CLOSED and ordinary: a shabby, rusty, tired family car parked at the kerb in dirty snow at night, seen from the front corner at eye height. Absolutely no machines, no rocket, no horn, no wings, nothing on the roof; only a string of dead Christmas lights along the bumper and an air freshener on the mirror. Santa, milk bottle in hand, is just opening the driver's door.",
'10_step1_open':"The same station wagon seen from the REAR corner at eye height, a second after Santa got in. The car keeps its own shape, roof, doors and windows are still a normal car, but it has opened along its real seams: the rear fenders have turned outwards into two fat round jet engines in the car's own mustard paint, each with a worn pale metal ring and a dark fan inside; the tailgate has split into two upright flaps, and between them slides out a densely packed tidy workshop shelf with wrapped presents, milk bottles, tins, hoses and one tall white flask; pipes and cables run along the body held by clamps; far in front the hood is lifted a hand's width with orange light glowing under it. No giant rocket, no wings, no horn. Santa's elbow out of the window. Warm orange glow on the snow.",
'11_boost':"BOOST: the same station wagon racing from right to left down the snowy street, seen low from the rear corner, front wheels lifting off the ground. Out of its open back and rear fenders a completely absurd bundle of seven boosters of different sizes has folded out on scissor arms, far bigger than the car itself, the car nearly disappears in front of it: red, mustard and chipped teal enamel barrels, brass rings, one of them obviously an old water boiler, one a milk churn, one a chimney pipe, coloured Christmas lights strung between them. Every barrel spits a hard-edged flame, white core, then yellow, pink and turquoise, thick rolling smoke lit from inside, sparks, snow blown off the roofs. Santa's arm sticks out of the window holding his milk perfectly level, not a drop spilled.",
}
def go(k):
    p=D+k+'.jpg';e=''
    if os.path.exists(p): return k,'there'
    for m in ('gpt-image-2.6-sunburst','gpt-image-2.6-sunburst','gpt-image-2'):
        r=subprocess.run(['curl','-sS','--max-time','200','-H','Authorization: Bearer x','https://api.openai.com/v1/images/edits','--form-string','model='+m,'--form-string','prompt='+P[k]+S,'--form-string','size=1536x1024','--form-string','quality=high','-F','image[]=@'+T+'ref.png;type=image/png'],capture_output=True,text=True)
        try:
            open(T+k+'.png','wb').write(base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json']));Image.open(T+k+'.png').convert('RGB').save(p,quality=90);return k,m
        except Exception: e=(r.stdout+r.stderr)[:200];time.sleep(5)
    return k,'FAIL',e
if __name__=='__main__':
    with cf.ThreadPoolExecutor(3) as x:
        for r in x.map(go,P): print(r,flush=True)
