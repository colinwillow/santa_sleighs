"""Roger's head again in the reindeer's manner (docs/MODEL_STYLE.md), wider and shorter. python3 docs/vision/gen_rogerhead2.py front | rest"""
import re,sys,concurrent.futures as cf
s=open('docs/vision/gen_rogerhead.py').read()
s=s[:s.index("A=['1_front']")]
s=s.replace("O=P+'rogerhead/'","O=P+'rogerhead/b_'")
exec(s)
D=P+'reindeer_drive/deer_front.png'
ST=" STYLE, very important, exactly like the REINDEER picture (use it ONLY for the drawing manner, draw no reindeer): simple big clean shapes, broad flat areas of one colour, whole sections shaded in ONE darker flat tone with a hard edge, just a few small accents of highlight and dark, a few short tapered ink strokes only at the important folds. NO stippling, NO dots, NO skin pores, NO stubble dots, NO fine wrinkle lines, NO single loose hairs: hair is two or three chunky solid tufts on each side. One single head, large in the frame, flat even light, plain flat light grey background, no perspective, no glow. No text."
SH="PROPORTIONS: the head is clearly WIDER than tall, squat and pressed together like a potato lying on its side, very low forehead, broad heavy jaw and cheeks, short thick neck. "
f0='1_front'
G={f0:([R,D],H+SH+F+ST+" Seen exactly from the front, symmetrical pose."),
'2_side':([O+'1_front.jpg',D],H+"The first picture shows this very head from the front: keep every shape, size, height and colour exactly. "+F+ST+" Now seen exactly from the side in strict profile, his LEFT side, facing the LEFT edge of the picture. Nose, eyelid, open mouth, lower lip and chin show clearly in the outline, the ear points back."),
'3_back':([O+'1_front.jpg',D],H+"The first picture shows this very head from the front: keep width, ears and hair tufts exactly. "+ST+" Now seen exactly from BEHIND: only the back of the head, chunky hair tufts, neck, the backs of the two ears. No face visible.")}
A=[f0] if sys.argv[1]=='front' else ['2_side','3_back']
with cf.ThreadPoolExecutor(3) as e:
    for r in e.map(go,A): print(*r,flush=True)
