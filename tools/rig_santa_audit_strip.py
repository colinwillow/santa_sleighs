# Joins tools/rig_santa_audit.mjs shots into the side-by-side pictures, one per weapon:
#   python3 rig_santa_audit_strip.py <out dir> <name prefix> "LABEL=/dir/tag_hero" ...   -> <out dir>/<prefix>_<weapon>.jpg
# each picture: a column per LABEL (e.g. SANTA BEFORE / SANTA AFTER / CYANIDE), a row per phase (idle / run / fire ...)
import sys, os
from PIL import Image, ImageDraw, ImageFont
out, pre, cols = sys.argv[1], sys.argv[2], [a.split('=', 1) for a in sys.argv[3:]]
W = {'pistol': ['idle', 'run', 'fire'], 'rifle': ['idle', 'idleL', 'run', 'fire', 'fireL'], 'gatling': ['idle', 'run', 'fire'], 'melee': ['swing'], 'jug': ['idle', 'windup', 'throw']}
try: F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf', 18)
except Exception: F = ImageFont.load_default()
os.makedirs(out, exist_ok=True)
if True:
    melee_jug = [('melee', 'swing'), ('jug', 'idle'), ('jug', 'windup'), ('jug', 'throw')]
    groups = {w: [(w, p) for p in ph] for w, ph in W.items() if w not in ('melee', 'jug')}; groups['melee_jug'] = melee_jug
    for g, rows in groups.items():
        cw, ch = 300, 345; img = Image.new('RGB', (cw * len(cols), 26 + ch * len(rows)), (18, 18, 24)); d = ImageDraw.Draw(img)
        for c, (lab, base) in enumerate(cols):
            d.text((c * cw + 8, 4), lab, fill=(255, 230, 120), font=F)
            for r, (w, p) in enumerate(rows):
                f = f'{base}_{w}_{p}.png'
                if os.path.exists(f): img.paste(Image.open(f).convert('RGB').resize((cw, ch)), (c * cw, 26 + r * ch))
                d.text((c * cw + 8, 30 + r * ch), f'{w} {p}', fill=(255, 255, 255), font=F)
        img.save(f'{out}/{pre}_{g}.jpg', quality=82); print('STRIP', f'{out}/{pre}_{g}.jpg')
