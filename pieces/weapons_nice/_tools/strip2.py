from PIL import Image,ImageDraw
import sys
out=sys.argv[1]; dirs=sys.argv[2].split(','); key=sys.argv[3]; n=[int(x) for x in sys.argv[4].split(',')]
W=Image.new('RGB',(6*330,len(dirs)*((len(n)+5)//6)*300)); d=ImageDraw.Draw(W); R=(len(n)+5)//6
for q,D in enumerate(dirs):
    for k,i in enumerate(n):
        a=Image.open(f'{D}/{key}_{i:02d}.png').convert('RGB'); w,h=a.size; a=a.crop((int(w*.3),int(h*.1),int(w*.75),h)).resize((330,300)); x,y=(k%6)*330,(q*R+k//6)*300; W.paste(a,(x,y)); d.text((x+4,y+4),f'{D.split("/")[-1]} {key} {i}',fill=(255,255,0))
W.save(out,quality=88)
