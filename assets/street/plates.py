"""The street set's own painted surfaces.  python3 assets/street/plates.py RAWDIR [name ...]  paints what is missing in RAWDIR, then packs plates.webp"""
import os, sys
from collections import deque
HERE = os.path.dirname(os.path.abspath(__file__)); RAW = sys.argv[1]; want = sys.argv[2:]
g = {'__name__': 'plates'}; src = open(os.path.join(HERE, '../../pieces/corner/plates.py')).read().split('with cf.ThreadPoolExecutor')[0]
argv = sys.argv; sys.argv = ['x', RAW]; exec(src, g); sys.argv = argv
Q = " STYLE: modern hand-drawn adult anime film background art, flat cel colours with only two or three tones, thin confident black ink lines, slight paper grain, muted worn 1970s look, chipped paint, rust stains and scratches drawn in ink. No real brands."
N = " No readable text, no logos, no people."; g['S'] = ''; F, W = g['F'], g['W']; L, T, B = '1536x1024', '1024x1536', '1024x1024'
# name: (size, words, place in the atlas x y w h, cut out from white?)
A = {
 'yellow': (L, "Only a flat sheet of old painted steel, worn dirty mustard yellow-brown paint, big irregular patches of flaked paint showing brown rust along the bottom and in the corners, some drips of rust, a few scratches, large calm areas of plain yellow in the middle." + F + N, (0, 0, 1024, 512), 0),
 'red': (B, "Only a flat sheet of old painted steel, worn brick-red paint, irregular flaked patches showing grey metal and brown rust near the edges and corners, a few scratches, large calm areas of plain red in the middle." + F + N, (1024, 0, 512, 512), 0),
 'news': (B, "The front page of an old yellowed newspaper filling the whole picture. Masthead in heavy blackletter: \"The Daily Slush\". Huge headline: \"REINDEER STILL AT LARGE\". Below it a grainy grey photo of a dark roof with a broken chimney at night, and columns of tiny illegible scribbled lines." + F, (1536, 0, 512, 512), 0),
 'phone': (T, "An old black 1970s wall payphone: heavy worn black metal housing with chrome edge, round rotary dial in the middle, coin slots on top, small coin return flap at the bottom, an empty hook on the left side, no receiver on it. A small scratched yellow instruction card." + W + N, (0, 512, 384, 512), 1),
 'manhole': (B, "A round cast iron manhole cover seen exactly from above: rusty dark brown-grey iron, concentric rings with raised grid blocks and radial bars, in the middle a simple raised snowflake, two small pick holes." + W + N, (384, 512, 512, 512), 1),
 'drum': (B, "The round flat wooden side of a big old cable drum seen exactly from the front: vertical weathered brown planks cut to a circle, a ring of rusty bolts, a dark iron hub plate with a round hole in the middle, worn stencilled marks." + W + N, (896, 512, 512, 512), 1),
 'poster': (T, "An old sun-bleached 1970s advertising poster with torn corners and small stains: a big glass milk bottle with a frowning cow face on it, on a mustard yellow background. Large hand-painted lettering on top: \"MILK\", at the bottom: \"YOU'VE EARNED IT.\"" + F, (1408, 512, 384, 512), 0),
 'times': (T, "An old enamelled bus timetable board, off-white and rusty at the edges. Title in bold letters on top: \"BUS\". Below it a narrow table with rows of tiny illegible scribbled numbers, most of them struck out in red paint, and one line written by hand in black marker: \"MAYBE\"." + F, (1792, 512, 256, 512), 0),
 'knit': (L, "Only knitted wool fabric: a wide horizontal band pattern of brick-red wool with cream white snowflakes and small zigzag rows, coarse visible knit stitches, repeating sideways." + F + N, (0, 1024, 1024, 256), 0),
 'PHONE': (L, "A long narrow old lit sign panel, warm cream yellow glass with a thin dark frame and dirt in the corners, with the single word \"PHONE\" in big bold black condensed capitals across the whole panel. The panel is four times as wide as high and is stretched to fill the picture." + F, (1024, 1024, 512, 128), 0),
 'NEWSPAPER': (L, "A plain worn mustard yellow painted metal strip with the single word \"NEWSPAPER\" in big bold black condensed capitals across the whole width, slightly scratched." + F, (1024, 1152, 512, 128), 0),
 'mail': (B, "A flat square worn brick-red painted metal door panel with a simple big cream white envelope symbol painted in the middle, scratches and small rust spots." + F + N, (1536, 1024, 256, 256), 0),
 'dial': (B, "The face of an old parking meter behind glass: a half round cream dial with fine tick marks, a red zone at the right, a black needle standing in the red zone, small word \"EXPIRED\" below it, dark grey metal around it." + F, (1792, 1024, 256, 256), 0),
}
NAMES = ['NAUGHTY LN', 'COAL ST', 'LAST CHANCE RD', 'SOBER AVE']
for i, n in enumerate(NAMES): A['s%d' % i] = (L, f"An old American street name sign: a long flat {'dirty dark green' if i % 2 == 0 else 'faded blue-green'} enamel plate with a thin cream border line, big bold cream capitals: \"{n}\". Chipped edges, rust, a small dent. The plate is four times as wide as high and is stretched to fill the picture." + F, (512 * i, 1280, 512, 128), 0)
for i, (n, w) in enumerate({
 'nosleigh': "A round old traffic sign: white enamel with a thick worn red ring and a red diagonal bar over a simple black silhouette of a sleigh. Rust and a few dents.",
 'slow': "A diamond-shaped worn mustard yellow warning road sign with a thin black border and a simple black silhouette of a stout man with a pointed bobble hat and a big sack who is falling over. Rust and dents.",
 'tow': "A square old white enamel parking sign with a red border. Text in bold red capitals on three lines: \"NO PARKING\", \"DEC 24\", \"SERIOUSLY\". Rust at the screws.",
 'bus': "A round-cornered square old bus stop sign, worn mustard yellow with a simple black silhouette of a bus seen from the front and the word \"BUS\" below it. Rust, dents.",
 'can': "The flat unrolled label of an old soup can: red and cream with a simple drawn tomato, one word \"SOUP\" in bold letters, small stains.",
 'cup': "Only a flat repeating pattern for a paper cup: cream white with two bold brick-red horizontal stripes and a small simple dark green fir tree between them.",
 'carton': "The flat side of an old brown cardboard box: a strip of torn tape down the middle, a stencilled fragile glass symbol and the word \"FRAGILE\" with a black boot print over it.",
 'letter': "The front of a child's envelope: cream paper, a crooked red stamp with a tree, wobbly handwriting in red crayon: \"To Santa\", smudges.",
}.items()): A[n] = (B, w + (W if i < 4 else F), (256 * i, 1408, 256, 256), int(i < 4))
A['zinc'] = (L, "Only a flat sheet of old galvanised zinc steel, blue-grey, soft large dents drawn with a few ink lines, dirt streaks running down, small rust spots along the bottom." + F + N, (0, 1664, 768, 384), 0)
A['pile'] = (L, "Only a messy heap of many letters and envelopes, cream and yellowed paper, overlapping in all directions, some with red crayon scribbles and little stamps, seen straight from the front, filling everything." + F + N, (768, 1664, 768, 384), 0)
A['trash'] = (L, "Only a dense heap of rubbish seen from above: crumpled brown paper bags, dark plastic bags, torn cardboard, greasy wrapping paper, a flattened paper cup, muted browns and greys, filling everything." + F + N, (1536, 1664, 512, 384), 0)
g['G'].clear(); g['G'].update({k: (v[0], v[1] + Q) for k, v in A.items()})
if __name__ == '__main__':
    from PIL import Image
    import numpy as np
    with g['cf'].ThreadPoolExecutor(10) as x:
        for r in x.map(g['go'], want or list(A)): print(r, flush=True)
    out = Image.new('RGBA', (2048, 2048), (90, 90, 80, 255))
    for k, (_, _, (x, y, w, h), cut) in A.items():
        p = f'{RAW}/{k}.png'
        if not os.path.exists(p): print('missing', k); continue
        i = Image.open(p).convert('RGB')
        if cut:
            # white that touches the edge goes; then crop to what is left
            s = i.resize((512, round(512 * i.height / i.width))); a = np.asarray(s).astype(int); wh = (a.min(2) > 225); m = np.zeros_like(wh); q = deque([(r, c) for r in range(m.shape[0]) for c in (0, m.shape[1] - 1)] + [(r, c) for c in range(m.shape[1]) for r in (0, m.shape[0] - 1)])
            while q:
                r, c = q.popleft()
                if 0 <= r < m.shape[0] and 0 <= c < m.shape[1] and wh[r, c] and not m[r, c]: m[r, c] = 1; q.extend([(r + 1, c), (r - 1, c), (r, c + 1), (r, c - 1)])
            al = Image.fromarray(((1 - m) * 255).astype('uint8')); bb = al.getbbox(); f = i.width / 512; i = i.crop([round(v * f) for v in bb]).resize((w, h), Image.LANCZOS); al = al.crop(bb).resize((w, h), Image.BILINEAR)
            b = np.asarray(i).copy(); hole = np.asarray(al) < 200; b[hole] = (60, 50, 40); i = Image.fromarray(b).convert('RGBA'); i.putalpha(al)
        else:
            e = 10; i = i.crop((e, e, i.width - e, i.height - e)).resize((w, h), Image.LANCZOS).convert('RGBA')
        out.paste(i, (x, y))
    out.save(os.path.join(HERE, 'plates.webp'), quality=86, method=6); out.convert('RGB').resize((1400, 1400)).save(f'{RAW}/sheet.jpg'); print('packed', os.path.getsize(os.path.join(HERE, 'plates.webp')) // 1024, 'KB')
