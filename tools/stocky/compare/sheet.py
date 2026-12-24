import sys
from PIL import Image,ImageDraw,ImageFont
out,scs,names=sys.argv[1],sys.argv[2].split(','),sys.argv[3].split(',')
F=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf',15); w,h=190,215; o=Image.new('RGB',(w*10,h*len(scs)*len(names)),(20,20,30)); d=ImageDraw.Draw(o); y=0
box=(265,150,495,410)
for s in scs:
    for n in names:
        for i in range(10):
            try: o.paste(Image.open(f'{n}/{s}_{i}.png').convert('RGB').crop(box).resize((w,h-3)),(i*w,y))
            except FileNotFoundError: pass
        d.text((5,y+3),f'{n}  {s}',fill=(255,240,120),font=F,stroke_width=2,stroke_fill=(0,0,0)); y+=h
o.save(out,quality=85)
