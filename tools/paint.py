# A picture from the image API:  python3 tools/paint.py out.webp "what it shows" [--size 1536x1024] [--ref a.webp ...] [--clear]
# --ref: pictures to match (images/style/*.webp always make sense). --clear: transparent background (decals, icons). No key needed here: the network adds it. Costs money: at most 4 per worker unless your brief says more.
import argparse, base64, io, json, subprocess, sys, tempfile, os
from PIL import Image
a = argparse.ArgumentParser(); a.add_argument('out'); a.add_argument('what'); a.add_argument('--size', default='1536x1024'); a.add_argument('--ref', nargs='*', default=[]); a.add_argument('--clear', action='store_true'); o = a.parse_args()
ST = ("Original art, not based on any existing film, game, book or brand. Style: hand-painted game art, confident dark ink outlines of varying thickness, crisp flat shadow shapes, visible dry-brush strokes, chunky slightly crooked toy-like shapes with bevelled, chipped edges. "
      "A gritty, funny, slightly haunted Christmas: midnight blue and plum shadows, pale blue-lilac snow, warm amber light, cranberry red, pine green, brass, tin, worn wood; toxic mint light only for the naughty side. No neon city, no cyberpunk, no photo realism, no logos. ")
f = ['model=gpt-image-2.6-sunburst', 'size=' + o.size, 'quality=high', 'prompt=' + ST + o.what] + (['background=transparent', 'output_format=png'] if o.clear else [])
with tempfile.TemporaryDirectory() as d:
    c = ['curl', '-sS', '--max-time', '280', '-H', 'Authorization: Bearer sk-dummy']
    if o.ref:
        for i, r in enumerate(o.ref): Image.open(r).convert('RGB').save(f'{d}/{i}.png'); c += ['-F', f'image[]=@{d}/{i}.png;type=image/png']
        for x in f: c += ['--form-string', x]
        c += ['https://api.openai.com/v1/images/edits']
    else: c += ['-H', 'Content-Type: application/json', '-d', json.dumps(dict(x.split('=', 1) for x in f)), 'https://api.openai.com/v1/images/generations']
    r = json.loads(subprocess.run(c, capture_output=True, text=True, check=True).stdout)
if 'data' not in r: sys.exit(json.dumps(r)[:600])
os.makedirs(os.path.dirname(os.path.abspath(o.out)), exist_ok=True); im = Image.open(io.BytesIO(base64.b64decode(r['data'][0]['b64_json']))); im.save(o.out, quality=90); print(o.out, im.size)
