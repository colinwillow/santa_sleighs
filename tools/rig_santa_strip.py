# Joins tools/rig_santa_check.py's renders into the pose-check strips Colin sees:   python3 rig_santa_strip.py pcdir outdir [prefix=santa]
#   outdir/<prefix>_posecheck.jpg  calm / run / rifle aim / melee chop / melee sweep, front (top row) + side (bottom row), Gatling on his hand
#   outdir/<prefix>_skeleton.jpg   the same with the skeleton drawn over it: LEFT limbs blue, RIGHT red, spine white (v1 tools/pose colours)
import sys, os
from PIL import Image, ImageDraw
src, out = sys.argv[1], sys.argv[2]; pre = sys.argv[3] if len(sys.argv) > 3 else 'santa'
os.makedirs(out, exist_ok=True)
POSES = [('calm', 'CALM (idle)'), ('run_f', 'RUN'), ('idle', 'RIFLE AIM'), ('chop', 'MELEE CHOP'), ('sweep', 'MELEE SWEEP')]
COL = {'b': (40, 110, 255), 'r': (235, 40, 40), 'w': (255, 255, 255)}
def strip(skel):
    tiles = []
    for name, label in POSES:
        col = []
        for side in ('front', 'side'):
            im = Image.open(os.path.join(src, '%s_%s.png' % (name, side))).convert('RGB'); W, H = im.size
            d = ImageDraw.Draw(im)
            if skel:
                for line in open(os.path.join(src, '%s_%s.skel' % (name, side))):
                    c, *pts = line.split(); P = [(float(x) * W, float(y) * H) for x, y in (p.split(',') for p in pts)]
                    d.line(P, fill=COL[c], width=4)
                    for x, y in P: d.ellipse((x - 4, y - 4, x + 4, y + 4), fill=COL[c])
            d.rectangle((0, 0, W, 26), fill=(30, 30, 40)); d.text((8, 7), '%s  %s' % (label, side.upper()), fill=(255, 255, 255))
            col.append(im)
        tiles.append(col)
    W, H = tiles[0][0].size
    img = Image.new('RGB', (W * len(tiles), H * 2), (0, 0, 0))
    for i, col in enumerate(tiles):
        for j, im in enumerate(col): img.paste(im, (W * i, H * j))
    return img
strip(False).save(os.path.join(out, pre + '_posecheck.jpg'), quality=86)
strip(True).save(os.path.join(out, pre + '_skeleton.jpg'), quality=86)
print('strips ->', out)
