"""Hand-drawn mouths for Roger (Colin, Dec 28: the drawn mouths read, the modelled one does not). Edits of front pictures of his real head with bare skin, jaw already dropped as far as it goes for that sound (tools/rig/roger_head/mouths.py plain). 0_rest is made first, the others see it too, so his lips and his one tooth stay the same. Draws only what is missing. python3 docs/vision/gen_rogermouths.py [names]"""
import os,json,subprocess,base64,sys,time,concurrent.futures as cf
R=os.path.join(os.path.dirname(os.path.abspath(__file__)),"../../");OUT=R+"images/feedback/push/rogermouth/draw/"
A="Edit the first picture: the front view of a grumpy old cartoon garage elf. His mouth is missing, there is only bare skin between his big red nose and his chin. DRAW HIS MOUTH there. Keep EVERYTHING else exactly as it is, same framing, same size, same place of every line: nose, eyes, brows, wrinkles, the outline of cheeks and chin, clothes, colours. Hand-painted cartoon style with bold dark brown outlines, flat clean colours, one hard-edged shadow, big simple shapes that read on a small phone screen. The mouth begins right under the nose (the nose hangs in front of it, never draw over the nose) and stays well inside the chin, clear of its outline. No beard, no text. His lips are only a little darker and browner than his skin, the lower lip thick. He has exactly ONE tooth: a big, crooked, square, yellow upper tooth on the right side of the picture, everything else is gums. Inside: very dark brown-red, tongue dull pink. "
B="The second picture shows the same man with his mouth closed: same lips, same yellow tooth in the same place, same style. "
G={'0_rest':"Mouth: SHUT TIGHT. Upper and lower lip touch along their whole length: just ONE thick dark brown line, wide, an upside-down smile whose corners hang far down. No opening, no gap, no tongue, no inside of the mouth to be seen at all. Below the line a thick sulky lower lip. The yellow tooth pokes out from under the line and hangs over the lower lip.",
'1_mbp':"New mouth, saying P: both lips rolled in and pressed together HARD into one short, tight, thick dark line, small puffed bulges and two little pressure wrinkles at each end. Clearly squeezed. No tooth to be seen.",
'2_ah':"New mouth, shouting AH: wide open, tall and wide, dark inside, tongue low, the yellow tooth hanging from the upper gum. Fills most of the space between nose and chin.",
'3_eh':"New mouth, saying EH or UH: half open, medium wide, relaxed, dark inside, top of the tongue visible, yellow tooth from above.",
'4_ee':"New mouth, saying EE: pulled very wide to both sides, low narrow opening, tense lips, pink gums along the top with the yellow tooth, narrow dark gap.",
'5_oh':"New mouth, saying OH: a big tall upright oval, rounded lips like a ring, dark inside, the end of the yellow tooth just visible at the top.",
'6_oo':"New mouth, saying OO as in PULL, like whistling: the lips pushed forward into a small smooth round ring, like a thick rubber ring or a doughnut, with a clear round dark hole in the middle that is about half as wide as the whole ring. The ring is smooth, no folds in it; only two short wrinkles left and right beside it. As wide as a third of the nose to half of the nose. No tooth.",
'7_fv':"New mouth, saying F: the lower lip is pulled in and the big yellow tooth clearly BITES down on it, the whole tooth visible with its end pressed into the lip; the upper lip is lifted so a strip of pink gum shows above, thin dark gap to both sides, no tongue. Medium wide, corners pulled straight back, not hanging.",
'8_l':"New mouth, saying L: open, and the broad pink tongue is lifted, its tip pressed up against the upper gum behind the yellow tooth, the underside of the tongue clearly visible, dark on both sides of it.",
'9_scream':"New mouth, SCREAMING in panic at the top of his voice: gigantic open mouth, as big as there is room, from right under the nose almost down to the chin and nearly from cheek to cheek, a bit wider at the bottom, wobbling pink tongue, very dark throat with the uvula, the yellow tooth hanging from the upper gum."}
def go(k):
    p=OUT+k+'.png';e=''
    if os.path.exists(p): return k,'there'
    im=['-F','image[]=@'+OUT+'plain_'+k[0]+'.png;type=image/png']+([] if k[0]=='0' else ['-F','image[]=@'+OUT+'0_rest.png;type=image/png'])
    for _ in range(2):
        r=subprocess.run(['curl','-sS','--max-time','240','-H','Authorization: Bearer x','https://api.openai.com/v1/images/edits','--form-string','model=gpt-image-2.6-sunburst','--form-string','prompt='+A+('' if k[0]=='0' else B)+G[k],'--form-string','size=1024x1024','--form-string','quality=medium',*im],capture_output=True,text=True)
        try: d=base64.b64decode(json.loads(r.stdout)['data'][0]['b64_json'])
        except Exception:
            e=(r.stdout+r.stderr)[:300]
            if 'safety' in e: return k,'REJECTED by the safety filter, left out'
            time.sleep(6);continue
        open(p,'wb').write(d);return k,'drawn'
    return k,'FAIL',e
if __name__=='__main__':
    L=sys.argv[1:] or list(G)
    if '0_rest' in L: print(go('0_rest'),flush=True)
    with cf.ThreadPoolExecutor(4) as x:
        for r in x.map(go,[k for k in L if k!='0_rest']): print(r,flush=True)
