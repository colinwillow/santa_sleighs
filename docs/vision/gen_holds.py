"""How Nick holds a long gun in one hand (Colin, Dec 28: his reference poses, described in words). python3 docs/vision/gen_holds.py <picture of the gun in the game> [names]"""
import subprocess,json,base64,sys,os,concurrent.futures as cf
O='images/feedback/push/holds/';os.makedirs(O,exist_ok=True)
G=("The same big stout Santa as in the first picture, same body, same clothes, same flat hand-inked cel style, and the same invented long gun as in the second picture (wooden stock, pistol grip, perforated gray barrel, small drum). Full figure on a plain dark green gray ground, seen at three-quarter from the front, no text. "
"The gun is in his RIGHT hand only (on the left side of the picture). The closed red glove is wrapped firmly round the PISTOL GRIP behind the trigger, thumb over it, index finger straight along the trigger guard, clearly visible. The left arm hangs relaxed. Natural elbow, straight wrist, heavy gun. Pose: ")
T={'a_low':"the arm hangs down at his side, only slightly bent, a little away from the body; the barrel points down and forward past his boot, the stock points up and back and lies along the outside of his forearm.",
'b_up':"the elbow is bent and held against his ribs, the fist at chest height; the barrel points straight up and slightly forward beside his head, the stock comes down against his upper arm.",
'c_shoulder':"the gun lies on top of his right shoulder, upside down, the drum pointing up, barrel pointing up and back behind him; elbow bent, the fist in front of the shoulder holding the grip.",
'd_hip':"aiming from the hip with one hand: the elbow is bent and pulled back, the stock is clamped under his arm, the barrel level and pointing forward, index finger on the trigger."}
def go(n):
    r=subprocess.run(['curl','-s','-m','100','https://api.openai.com/v1/images/edits','-H','Authorization: Bearer dummy','--form-string','model=gpt-image-2.6-sunburst','--form-string','quality=medium','--form-string','size=1024x1536','--form-string','prompt='+G+T[n],'-F','image[]=@images/feedback/push/santa_ref/three_quarter.png','-F','image[]=@'+sys.argv[1]],capture_output=True,text=True).stdout
    try: open(O+n+'.png','wb').write(base64.b64decode(json.loads(r)['data'][0]['b64_json']));return n,'ok'
    except Exception: return n,r[:300]
with cf.ThreadPoolExecutor(4) as e:
    for q in e.map(go,sys.argv[2:] or T): print(*q,flush=True)
