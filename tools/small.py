# The light copies a start needs: plates.webp -> plates_s.webp (the painted sheet in small, shown until the sharp one is there: sheet() in pieces/corner/strips.js) and x.glb -> x.glz (the same file packed: glb() there).
# python3 tools/small.py [files]; without files: all of them. tools/ship.sh does it for every sheet and every person that a push changes.
import sys, os, glob, gzip, io
from PIL import Image
ALL = glob.glob('assets/*/plates.webp') + ['pieces/corner/art/plates.webp'] + glob.glob('pieces/corner/santa/santa*.glb') + glob.glob('pieces/corner/people/*.glb') + ['pieces/corner/mailman/mailman.glb']
for f in sys.argv[1:] or ALL:
    if f.endswith('.webp'):
        o = f[:-5] + '_s.webp'; i = Image.open(f); i = i.resize((i.width * 3 // 8, i.height * 3 // 8), Image.LANCZOS); i.save(o, 'WEBP', quality=60, method=6, alpha_quality=70, exact=True)
    else: o = f[:-4] + '.glz'; open(o, 'wb').write(gzip.compress(open(f, 'rb').read(), 9, mtime=0))
    print(o, os.path.getsize(f) // 1024, '->', os.path.getsize(o) // 1024, 'KB')
