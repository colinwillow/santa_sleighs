# FRACTURE SANDBOX houses, pre-fractured OFFLINE (Colin, Dec 17: "houses that look like normal houses and blow apart into huge numbers of varied pieces,
# SANTA SLAYS (lane G): Cyanide's tool (colinwillow/jax, pass 4) cut down to the three 2128 houses, their own slice-1 surfaces, no neon / signs.
# Runs on plain python3 (the mathutils fallback below); Draco via gltf-transform in build.sh.
# still running on a phone"). Run headless under the Blender pipeline's Python (bpy 5.3, blender-addons/pipeline/setup.sh):
#     /home/user/arp/bl/bin/python tools/fracture/houses.py            (writes work/fracture/house_*.glb + models/fracture/house_*.json)
#     bash tools/fracture/build.sh                                     (the above + Draco via gltf-transform -> models/fracture/house_*.glb)
# WHAT IT MAKES, per house:
#   - the house as normal meshes: convex PARTS (wall pieces between the openings, gables, roof slabs, floors, trim, frames, sills, glass, door, shutters,
#     posts, chimney, foundation, steps), each face with its own surface (outside siding / brick, inside paint, the cut core: plaster / brick / wood / glass)
#   - LEVEL 1 (big chunks): every part cut into Voronoi cells (seeds by area; wood stretched along its grain so it splinters)
#   - LEVEL 2 (small chunks): every big chunk cut AGAIN into its own Voronoi cells
#   - the cut faces get the part's CORE surface (broken plaster, broken brick, raw wood, concrete, glass)
#   - a SUPPORT GRAPH over the big chunks: who touches whom (same-part cell faces + part-to-part contact), who stands on the ground, which parts are
#     WEAK (glass, trim, shutters: they are held, they never hold anything up)
# THE CELL CUT is a convex clipper (each part is convex, so each Voronoi cell is the part clipped by the bisector half-spaces of its nearer seeds -- the
# same algorithm as Blender's Cell Fracture add-on, which is not in the bpy module build). mathutils from Blender does the vector maths.
# OUTPUT (one glb, three meshes, ONE primitive each; every face a fan of its own corners, flat normals):
#   intact  -- the unbroken house, house space
#   big     -- the level-1 chunks, each vertex RELATIVE to its chunk's centre; _CHUNK = the chunk id
#   small   -- the level-2 chunks, the same; ordered by parent big chunk (and the big chunks by a Morton code of their centre, so a blast's chunks lie
#              in one short index range: the runtime draws only that range of the small mesh)
#   attributes: POSITION, TEXCOORD_0 (no normals: flat-shaded at runtime) (metres / the surface's tile size), COLOR_0 (tint, baked ground darkening), _TILE (the atlas layer), _CHUNK
#   the json: per big chunk: centre, box, volume, part, neighbours, anchored, its small range; per small: centre, half size, volume; per part: kind,
#   weak, collision boxes for her (stepped for the roofs).
import json, math, os, random, struct, sys
try:
    import bpy  # noqa: F401  (the pipeline's headless Blender: proves we run where the brief says)
    from mathutils import Vector
except Exception:  # plain python fallback (same maths)
    Vector = None
if Vector is None:
    class Vector(tuple):
        def __new__(c, v): return tuple.__new__(c, (float(v[0]), float(v[1]), float(v[2])))
        def __add__(a, b): return Vector((a[0] + b[0], a[1] + b[1], a[2] + b[2]))
        def __sub__(a, b): return Vector((a[0] - b[0], a[1] - b[1], a[2] - b[2]))
        def __mul__(a, s): return Vector((a[0] * s, a[1] * s, a[2] * s))
        __rmul__ = __mul__
        def __truediv__(a, s): return Vector((a[0] / s, a[1] / s, a[2] / s))
        def __neg__(a): return Vector((-a[0], -a[1], -a[2]))
        def dot(a, b): return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
        def cross(a, b): return Vector((a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]))
        @property
        def length(a): return math.sqrt(a.dot(a))
        def normalized(a): l = a.length or 1.0; return a / l
        @property
        def x(a): return a[0]
        @property
        def y(a): return a[1]
        @property
        def z(a): return a[2]
V = lambda x, y, z: Vector((x, y, z))
ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..'))
WORK = os.path.join(ROOT, 'work', 'fracture'); OUT = os.path.join(ROOT, 'models', 'fracture')
EPS = 1e-6

# ---------------------------------------------------------------- surfaces: atlas layer + tile size (m per repeat). The runtime draws the layers (12n).
# (SANTA SLAYS, lane G) the slice-1 (2128) house layers 0-11 + 12 = a warm LIT window (emissive). Cyanide's city set (neon, signs, metal) is not here.
T = dict(SIDING=0, SHINGLE=1, BRICK=2, PAINT=3, PLASTER=4, WOOD=5, TRIM=6, GLASS=7, DOOR=8, CONCRETE=9, BRICKCUT=10, FLOOR=11, GLOWWIN=12, SNOW=13, ICE=14, NEEDLE=15,  # 13-15: (b) winter
         G_COOKIE=16, G_ICED=17, G_FLAKE=18, G_CRUMB=19, G_CHOC=20, G_ICING=21, G_CANDY=22, G_MINT=23, G_GUM=24, G_STONE=25, G_WIN=26)  # 16-26: (c) lane C's gingerbread tiles (textures/gingerbread)
T.update(CLAP=T['SIDING'], SHING=T['SHINGLE'], PDOOR=T['DOOR'], PTRIM=T['TRIM'])  # (Santa) Cyanide pass 4's names for the 2128 house surfaces = the slice-1 layers themselves
TILE_M = {0: 2.0, 1: 2.0, 2: 1.6, 3: 2.0, 4: 1.2, 5: 1.4, 6: 1.0, 7: 1.0, 8: 1.0, 9: 1.8, 10: 1.0, 11: 1.6, 12: 1.0, 13: 1.6, 14: .5, 15: .6, 16: .9, 17: 1.0, 18: 1.0, 19: .6, 20: .6, 21: .35, 22: .5, 23: 1.0, 24: .3, 25: .8, 26: 1.0}  # slice 1 (2128) + the lit window
FIT = {T['GLASS'], T['GLOWWIN'], T['DOOR'], T['G_ICED'], T['G_FLAKE'], T['G_MINT'], T['G_WIN']}
FITV = {T['G_ICING']}  # (c) fit across the face's HEIGHT only, square tiles along it (the icing drape runs along a band)
# (pass 4) the helpers' tiles by style: the CITY set (metal trim, ribbed roofs, roll-shutter slats) or a HOUSE (painted trim, shingles, panelled shutters),
# + for a house a share of its windows LIT (warm) so it reads at night
CITYTT = dict(trim=T['TRIM'], roof=T['SHINGLE'], shut=T['DOOR'], glowp=0.0); HOUSETT = dict(trim=T['PTRIM'], roof=T['SHING'], shut=T['PDOOR'], glowp=.42)
TT = dict(CITYTT); GLOWRNG = random.Random(3)
def style(tt, seed=3):
    TT.clear(); TT.update(tt); GLOWRNG.seed(seed)  # these map 0..1 across the part's own face

def hexc(h): h = h.lstrip('#'); return (int(h[0:2], 16) / 255, int(h[2:4], 16) / 255, int(h[4:6], 16) / 255)

# ---------------------------------------------------------------- convex polytopes: a list of faces [verts (CCW from outside), role]
def poly_centroid(P):
    pts = [v for f in P for v in f[0]]; s = V(0, 0, 0)
    for p in pts: s = s + p
    return s / max(1, len(pts))

def face_normal(vs):
    n = V(0, 0, 0)
    for i in range(len(vs)):  # Newell
        a, b = vs[i], vs[(i + 1) % len(vs)]
        n = n + V((a.y - b.y) * (a.z + b.z), (a.z - b.z) * (a.x + b.x), (a.x - b.x) * (a.y + b.y))
    return n

def orient(P):
    c = poly_centroid(P); out = []
    for vs, role in P:
        n = face_normal(vs); fc = V(0, 0, 0)
        for v in vs: fc = fc + v
        fc = fc / len(vs)
        if n.dot(fc - c) < 0: vs = list(reversed(vs))
        out.append([vs, role])
    return out

def box(x0, y0, z0, x1, y1, z1):
    a = [V(x0, y0, z0), V(x1, y0, z0), V(x1, y1, z0), V(x0, y1, z0), V(x0, y0, z1), V(x1, y0, z1), V(x1, y1, z1), V(x0, y1, z1)]
    F = [([0, 3, 7, 4], '-x'), ([1, 5, 6, 2], '+x'), ([0, 4, 5, 1], '-y'), ([3, 2, 6, 7], '+y'), ([0, 1, 2, 3], '-z'), ([4, 7, 6, 5], '+z')]
    return orient([[[a[i] for i in f], r] for f, r in F])

def prism(base, ext, top_role='b', base_role='a', side_role='s'):
    """base: planar convex polygon (list of Vectors); ext: extrusion vector"""
    top = [p + ext for p in base]; n = len(base)
    F = [[list(base), base_role], [list(top), top_role]]
    for i in range(n): F.append([[base[i], base[(i + 1) % n], top[(i + 1) % n], top[i]], side_role])
    return orient(F)

def volume(P):
    c = poly_centroid(P); vol = 0.0
    for vs, _ in P:
        for i in range(1, len(vs) - 1):
            vol += (vs[0] - c).dot((vs[i] - c).cross(vs[i + 1] - c)) / 6.0
    return abs(vol)

def bounds(P):
    pts = [v for f in P for v in f[0]]
    return V(min(p.x for p in pts), min(p.y for p in pts), min(p.z for p in pts)), V(max(p.x for p in pts), max(p.y for p in pts), max(p.z for p in pts))

def clip(P, n, d, cut_role):
    """keep n.x <= d; returns the clipped polytope (or None) and the new cap face"""
    out, cap = [], []
    for vs, role in P:
        res = []; m = len(vs)
        for i in range(m):
            a, b = vs[i], vs[(i + 1) % m]; da, db = n.dot(a) - d, n.dot(b) - d
            if da <= EPS: res.append(a)
            if (da < -EPS and db > EPS) or (da > EPS and db < -EPS):
                t = da / (da - db); q = a + (b - a) * t; res.append(q); cap.append(q)
            elif abs(da) <= EPS: cap.append(a)
        # drop near-duplicate verts
        r2 = []
        for p in res:
            if not r2 or (p - r2[-1]).length > 1e-5: r2.append(p)
        if len(r2) > 1 and (r2[0] - r2[-1]).length <= 1e-5: r2.pop()
        if len(r2) >= 3 and face_normal(r2).length > 1e-9: out.append([r2, role])
    if not out: return None
    # the cap: the points on the plane, sorted round their centre
    pts = []
    for p in cap:
        if all((p - q).length > 1e-5 for q in pts): pts.append(p)
    if len(pts) >= 3:
        c = V(0, 0, 0)
        for p in pts: c = c + p
        c = c / len(pts); u = (pts[0] - c).normalized(); w = n.cross(u)
        pts.sort(key=lambda p: math.atan2((p - c).dot(w), (p - c).dot(u)))
        if face_normal(pts).dot(n) < 0: pts.reverse()
        if face_normal(pts).length > 1e-9: out.append([pts, cut_role])
    if len(out) < 4: return None
    return out

def cells(P, seeds, metric, cut_role):
    """Voronoi cells of the seeds inside convex P (metric: per-axis stretch; the bisector of an anisotropic metric is still a plane)"""
    M = metric; res = []
    for i, s in enumerate(seeds):
        C = P; order = sorted(range(len(seeds)), key=lambda j: ((seeds[j] - s).x * M[0]) ** 2 + ((seeds[j] - s).y * M[1]) ** 2 + ((seeds[j] - s).z * M[2]) ** 2)
        for j in order:
            if j == i: continue
            t = seeds[j]; dv = t - s
            # plane: |M(x-s)|^2 <= |M(x-t)|^2  ->  2 (M^2 (t-s)) . x <= |Mt|^2 - |Ms|^2
            n = V(dv.x * M[0] ** 2, dv.y * M[1] ** 2, dv.z * M[2] ** 2) * 2.0
            d = (t.x ** 2 - s.x ** 2) * M[0] ** 2 + (t.y ** 2 - s.y ** 2) * M[1] ** 2 + (t.z ** 2 - s.z ** 2) * M[2] ** 2
            ln = n.length
            if ln < 1e-12: continue
            n2, d2 = n / ln, d / ln
            # early out: the plane is past every vertex of the cell
            if all(n2.dot(v) - d2 <= 1e-7 for f in C for v in f[0]):
                # all of this cell lies on the keep side; farther seeds (in metric order) may still cut, but once the half-distance in metric
                # space passes the cell's radius in metric space nothing farther can
                rad = max(math.sqrt(((v - s).x * M[0]) ** 2 + ((v - s).y * M[1]) ** 2 + ((v - s).z * M[2]) ** 2) for f in C for v in f[0])
                if math.sqrt((dv.x * M[0]) ** 2 + (dv.y * M[1]) ** 2 + (dv.z * M[2]) ** 2) / 2 > rad: break
                continue
            C = clip(C, n2, d2, cut_role)
            if C is None: break
        if C is not None and volume(C) > 1e-6: res.append((i, C))
    return res

def seeds_in(P, n, rng, cluster=0.0):
    lo, hi = bounds(P); out = []; tries = 0
    planes = []
    for vs, _ in P:
        nn = face_normal(vs).normalized(); planes.append((nn, nn.dot(vs[0])))
    hubs = [V(rng.uniform(lo.x, hi.x), rng.uniform(lo.y, hi.y), rng.uniform(lo.z, hi.z)) for _ in range(2)]
    while len(out) < n and tries < n * 400:
        tries += 1
        if cluster > 0 and rng.random() < cluster:  # some seeds clustered: varied sizes (a few big slabs + a spray of small)
            h = hubs[rng.randrange(len(hubs))]; sz = hi - lo
            p = h + V(rng.gauss(0, sz.x * .12), rng.gauss(0, sz.y * .12), rng.gauss(0, sz.z * .12))
        else:
            p = V(rng.uniform(lo.x, hi.x), rng.uniform(lo.y, hi.y), rng.uniform(lo.z, hi.z))
        if all(nn.dot(p) - d < -1e-4 for nn, d in planes): out.append(p)
    return out

# ---------------------------------------------------------------- the house builder
class House:
    def __init__(s, name, seed):
        s.name = name; s.parts = []; s.rng = random.Random(seed)
    dens = 1.0   # (mixed styles) a section's chunk-size multiplier: the tower's upper shell breaks into bigger pieces
    anchor = False  # (mixed styles) every part added while set holds the object up (a floating platform's core, a carrier's engines)
    def part(s, P, kind, mats, core, weak=False, grain=None, area_per=0.9, small_v=0.016, col=None, cluster=0.25, nbig=None, anchor=None):
        """mats: role -> (tile, colour); core: (tile, colour) for the cut faces"""
        s.parts.append(dict(P=P, kind=kind, mats=mats, core=core, weak=weak, grain=grain, area_per=area_per * s.dens, small_v=small_v * s.dens, col=col, cluster=cluster, nbig=nbig, anchor=s.anchor if anchor is None else anchor))

def wall_pieces(a0, a1, y0, y1, holes):
    """a 1-D wall from a0..a1 (along its own axis), y0..y1, with rectangular holes [(h0, h1, hy0, hy1)] -> solid rectangles"""
    xs = sorted(set([a0, a1] + [h[0] for h in holes] + [h[1] for h in holes]))
    out = []
    for i in range(len(xs) - 1):
        u0, u1 = xs[i], xs[i + 1]
        if u1 - u0 < 1e-4: continue
        gaps = sorted([(h[2], h[3]) for h in holes if h[0] <= u0 + 1e-6 and h[1] >= u1 - 1e-6])
        y = y0
        for g0, g1 in gaps:
            if g0 > y + 1e-4: out.append((u0, u1, y, g0))
            y = max(y, g1)
        if y1 > y + 1e-4: out.append((u0, u1, y, y1))
    # merge vertical neighbours of the same height band into wide pieces (fewer slivers)
    out.sort(key=lambda r: (r[2], r[3], r[0]))
    merged = []
    for r in out:
        if merged and abs(merged[-1][2] - r[2]) < 1e-6 and abs(merged[-1][3] - r[3]) < 1e-6 and abs(merged[-1][1] - r[0]) < 1e-6:
            m = merged[-1]; merged[-1] = (m[0], r[1], m[2], m[3])
        else: merged.append(r)
    return merged

def add_wall(H, axis, plane, t, outer_sign, a0, a1, y0, y1, holes, ext, inn, core, kind='wall'):
    """axis 'x': the wall runs along x, its outer face at z = plane (+outer_sign); 'z': runs along z, outer face at x = plane"""
    for (u0, u1, v0, v1) in wall_pieces(a0, a1, y0, y1, holes):
        if axis == 'x':
            z0, z1 = (plane - t, plane) if outer_sign > 0 else (plane, plane + t)
            P = box(u0, v0, z0, u1, v1, z1); ro, ri = ('+z', '-z') if outer_sign > 0 else ('-z', '+z')
        else:
            x0, x1 = (plane - t, plane) if outer_sign > 0 else (plane, plane + t)
            P = box(x0, v0, u0, x1, v1, u1); ro, ri = ('+x', '-x') if outer_sign > 0 else ('-x', '+x')
        H.part(P, kind, {ro: ext, ri: inn}, core, area_per=0.85, small_v=0.014,
               col=[(bounds(P)[0][:], bounds(P)[1][:])])

def add_window(H, axis, plane, t, s, u0, u1, v0, v1, C, mull=True, shutters=None, sill=True, lintel=None, glow=None, roll=None, pane=None):
    """frame + glass (+ mullions, sill, shutters, lintel) in the hole u0..u1, v0..v1 of a wall (axis / plane / t / outer sign s as add_wall)"""
    fw, fd = .07, t + .04
    def B(a0, a1, y0, y1, d0, d1):  # d measured outward from the wall's inner face
        if axis == 'x':
            zi = plane - t if s > 0 else plane + t
            za, zb = (zi + d0, zi + d1) if s > 0 else (zi - d1, zi - d0)
            return box(a0, y0, za, a1, y1, zb)
        xi = plane - t if s > 0 else plane + t
        xa, xb = (xi + d0, xi + d1) if s > 0 else (xi - d1, xi - d0)
        return box(xa, y0, a0, xb, y1, a1)
    trim = (TT['trim'], C['trim']); wood = (T['WOOD'], C['wood'])
    if glow is None and TT['glowp'] and GLOWRNG.random() < TT['glowp']: glow = hexc(GLOWRNG.choice(['ffd27a', 'ffc266', 'ffe0a0', 'ffb36b']))   # a lit room
    for P in (B(u0, u1, v0, v0 + fw, -.02, fd - .02), B(u0, u1, v1 - fw, v1, -.02, fd - .02), B(u0, u0 + fw, v0 + fw, v1 - fw, -.02, fd - .02), B(u1 - fw, u1, v0 + fw, v1 - fw, -.02, fd - .02)):
        H.part(P, 'trim', {r: trim for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, wood, weak=True, grain='long', area_per=.25, small_v=.004)
    gd = t * .55
    gl = pane if pane else (T['GLOWWIN'], glow) if glow else (T['GLASS'], C['glass'])   # (c) pane: a tile of its own (the gingerbread's iced window)
    H.part(B(u0 + fw, u1 - fw, v0 + fw, v1 - fw, gd, gd + .025), 'glass', {r: gl for r in ('+x', '-x', '+z', '-z')}, (T['GLASS'], C['glasscut']),
           weak=True, area_per=.22, small_v=.0006, cluster=.5)
    # (b216) the window for lane C's lights (json 'wins': its outer face centre, w, h, the outward normal x / z, the glass part)
    oc = B((u0 + u1) / 2, (u0 + u1) / 2, (v0 + v1) / 2, (v0 + v1) / 2, t + .02, t + .02); lo_, hi_ = bounds(oc)
    H.wins = getattr(H, 'wins', []) + [[round((lo_.x + hi_.x) / 2, 3), round((lo_.y + hi_.y) / 2, 3), round((lo_.z + hi_.z) / 2, 3), round(u1 - u0 + .12, 3), round(v1 - v0 + .12, 3), (s if axis == 'z' else 0), (s if axis == 'x' else 0), len(H.parts) - 1]]
    if mull:
        cu, cv = (u0 + u1) / 2, (v0 + v1) / 2
        H.part(B(cu - .025, cu + .025, v0 + fw, v1 - fw, gd + .025, gd + .06), 'trim', {r: trim for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, wood, weak=True, grain='long', area_per=.3, small_v=.003)
        H.part(B(u0 + fw, cu - .025, cv - .025, cv + .025, gd + .025, gd + .06), 'trim', {r: trim for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, wood, weak=True, grain='long', area_per=.3, small_v=.003)
        H.part(B(cu + .025, u1 - fw, cv - .025, cv + .025, gd + .025, gd + .06), 'trim', {r: trim for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, wood, weak=True, grain='long', area_per=.3, small_v=.003)
    if sill:
        H.part(B(u0 - .08, u1 + .08, v0 - .06, v0, -.02, t + .12), 'trim', {r: trim for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, wood, weak=True, grain='long', area_per=.3, small_v=.004)
        if WINTER: snow_part(H, B(u0 - .06, u1 + .06, v0, v0 + .05, t - .02, t + .1), area_per=.25, small_v=.002)   # (b) snow on the sill
    if lintel:
        H.part(B(u0 - .1, u1 + .1, v1, v1 + .22, t - .02, t + .04), 'trim', {r: lintel for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), weak=True, area_per=.25, small_v=.006)
    if roll:  # a ROLL SHUTTER part-way down over the opening (its box + the housing on top)
        k = roll
        H.part(B(u0 - .02, u1 + .02, v1 - (v1 - v0) * k, v1, t + .01, t + .05), 'shutter', {r: (T['DOOR'], C['shutter']) for r in ('+x', '-x', '+z', '-z')} | {r: (T['TRIM'], C['shutter']) for r in ('+y', '-y')},
               (T['TRIM'], C['metalcut']), weak=True, grain='x', area_per=.4, small_v=.004)
        H.part(B(u0 - .06, u1 + .06, v1, v1 + .2, t, t + .2), 'trim', {r: (T['TRIM'], C['metal']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['TRIM'], C['metalcut']), weak=True, grain='x', area_per=.5, small_v=.004)
    if shutters:
        w = (u1 - u0) * .42
        for a0, a1 in ((u0 - w - .04, u0 - .04), (u1 + .04, u1 + w + .04)):
            H.part(B(a0, a1, v0, v1, t, t + .04), 'shutter', {r: (TT['shut'], shutters) for r in ('+x', '-x', '+z', '-z')} | {r: (T['WOOD'], shutters) for r in ('+y', '-y')},
                   wood, weak=True, grain='y', area_per=.35, small_v=.003)

def add_roof_slab(H, pts, thick, C, oh_dir=None):
    """pts: the roof's TOP polygon (convex, planar); the slab hangs thick below it"""
    n = face_normal(pts).normalized()
    if n.y < 0: n = -n
    P = prism(pts, n * -thick, top_role='b', base_role='a')
    # roles: the original polygon (a) is the top, outward = +n
    mats = {'a': (getattr(H, 'roofT', None) or TT['roof'], C['roof']), 'b': (T['WOOD'], C['soffit']), 's': (TT['trim'], C['fascia'])}
    lo, hi = bounds(P)
    # her collision: a few stacked boxes under the slope (a box per 0.6 m of rise)
    col = []; ys = [p.y for p in pts]; y0, y1 = min(ys), max(ys); steps = max(1, int((y1 - y0) / .6))
    for k in range(steps):
        yk0 = y0 + (y1 - y0) * k / steps; yk1 = y0 + (y1 - y0) * (k + 1) / steps
        # the slab's horizontal extent above yk0: the polygon's points at heights >= yk0, projected
        sub = [p for p in pts if p.y >= yk0 - 1e-6]
        for i in range(len(pts)):
            a, b = pts[i], pts[(i + 1) % len(pts)]
            if (a.y - yk0) * (b.y - yk0) < 0: t = (yk0 - a.y) / (b.y - a.y); sub.append(a + (b - a) * t)
        if len(sub) < 2: continue
        col.append(((min(p.x for p in sub), yk0 - thick, min(p.z for p in sub)), (max(p.x for p in sub), yk1, max(p.z for p in sub))))
    H.part(P, 'roof', mats, (T['WOOD'], C['wood']), grain='slope', area_per=1.1, small_v=.012, col=col); ri = len(H.parts) - 1
    add_snow_poly(H, pts)
    ys = [q.y for q in pts]; m = min(ys); low = [q for q in pts if q.y < m + .02]   # (b) the eave: the slab's lowest edge
    if len(low) == 2: add_icicles(H, low[0], low[1], n, thick, H.rng)
    # (b214 / b217) the EAVE + the RAKES / HIPS for lane C's Christmas lights: each edge of the slab's top that is the low one or slopes, just under its lip and
    # a hair out from the slab's middle (the json's 'eaves': a, b, the roof part); an edge two slabs share (a hip) is lit once
    if not hasattr(H, 'eaves'): H.eaves = []
    if not hasattr(H, 'eavek'): H.eavek = set()
    cc = V(0, 0, 0)
    for q in pts: cc = cc + q
    cc = cc / len(pts)
    for i in range(len(pts)):
        p0, p1 = pts[i], pts[(i + 1) % len(pts)]
        low_e = abs(p0.y - m) < .02 and abs(p1.y - m) < .02; slope = abs(p0.y - p1.y) > .3
        if not (low_e or slope): continue
        mid = (p0 + p1) * .5; key = (round(mid.x, 1), round(mid.y, 1), round(mid.z, 1))
        if key in H.eavek: continue
        H.eavek.add(key); ho = V(mid.x - cc.x, 0, mid.z - cc.z); ho = ho.normalized() * .07 if ho.length > 1e-3 else V(0, 0, 0)
        a, b = p0 - n * (thick * .55) + ho, p1 - n * (thick * .55) + ho
        H.eaves.append([round(a.x, 3), round(a.y, 3), round(a.z, 3), round(b.x, 3), round(b.y, 3), round(b.z, 3), ri])

def add_gable(H, x, t, outer_sign, zl, zr, y0, apex_z, apex_y, C, ext):
    """a triangular gable wall at x (outer face) from z = zl..zr at y0 up to the apex"""
    xi = x - t if outer_sign > 0 else x + t
    base = [V(xi, y0, zl), V(xi, y0, zr), V(xi, apex_y, apex_z)]
    P = prism(base, V(x - xi, 0, 0), top_role='o', base_role='i')
    H.part(P, 'wall', {'o': ext, 'i': (T['PAINT'], C['paint'])}, (T['PLASTER'], C['plaster']), area_per=.85, small_v=.014,
           col=[((min(xi, x), y0, zl), (max(xi, x), y0 + (apex_y - y0) * .5, zr))])

# ---------------------------------------------------------------- (Santa, lane G, push b) WINTER: real snow + ice + a wreath, each its own WEAK part (held by what
# it lies on, never holding): snow layers on every roof slab, sill, chimney top + the flat roof; icicles along the eaves; a wreath on the front door.
# WINTER = False (or --summer) builds the houses bare.
WINTER = '--summer' not in sys.argv
SNOWC, SNOWCUT, ICEC = hexc('f4f8ff'), hexc('d9e3f1'), hexc('cfe8ff')
SNOW_ALL = ('+x', '-x', '+y', '-y', '+z', '-z', 't', 'u', 's')
def snow_part(H, P, area_per=.8, small_v=.004, kind='snow'):
    H.part(P, kind, {r: (T['SNOW'], SNOWC) for r in SNOW_ALL}, (T['SNOW'], SNOWCUT), weak=True, area_per=area_per, small_v=small_v)
def add_snow_poly(H, pts, th=.11, inset=.04):
    """a snow layer lying on a roof's top polygon: inset a little from its edges, th thick along the roof's normal"""
    if not WINTER: return
    n = face_normal(pts).normalized()
    if n.y < 0: n = -n
    c = V(0, 0, 0)
    for q in pts: c = c + q
    c = c / len(pts)
    q = [p + (c - p).normalized() * inset + n * .004 for p in pts]
    snow_part(H, prism(q, n * th, top_role='t', base_role='u'), area_per=1.5, small_v=.012)
def add_snow_top(H, x0, z0, x1, z1, y, th=.07):
    """a snow cap on a flat top (sills, chimney caps, parapets, the flat roof)"""
    if not WINTER or x1 - x0 < .04 or z1 - z0 < .04: return
    snow_part(H, box(x0, y + .002, z0, x1, y + th, z1), area_per=.5 if (x1 - x0) * (z1 - z0) < 1 else 1.2, small_v=.003)
def add_icicles(H, a, b, n, drop, rng, every=.34):
    """icicles hanging under an eave edge a..b (the slab's lower edge), n = the roof's normal, drop = how far below the edge the slab's underside is"""
    if not WINTER: return
    L = (b - a).length; k = int(L / every)
    for i in range(k):
        if rng.random() < .35: continue
        t = (i + .5 + rng.uniform(-.3, .3)) / k; p = a + (b - a) * t - n * (drop * .5)
        w = rng.uniform(.035, .06); h = rng.uniform(.12, .5) * (1.0 if rng.random() < .8 else 1.6) * getattr(H, 'dripk', 1.0)
        base = [V(p.x - w, p.y, p.z - w), V(p.x + w, p.y, p.z - w), V(p.x + w, p.y, p.z + w), V(p.x - w, p.y, p.z + w)]
        tip = V(p.x + rng.uniform(-.01, .01), p.y - h, p.z + rng.uniform(-.01, .01))
        F = [[list(base), 'u']] + [[[base[j], base[(j + 1) % 4], tip], 's'] for j in range(4)]
        dr = getattr(H, 'drip', None) or (T['ICE'], ICEC)   # (c) the gingerbread house drips ICING
        H.part(orient(F), 'ice', {'u': dr, 's': dr}, dr, weak=True, area_per=.05, small_v=.0004, nbig=1)
def add_wreath(H, cx, cy, z, s=1, r=.24):
    """a wreath hung on the door's face at z (s = which way the face looks): 8 boxes of needles round a ring + a red bow"""
    if not WINTER: return
    g, bw, d = hexc('2e6b3a'), .085, .07
    z0, z1 = (z, z + s * d) if s > 0 else (z + s * d, z)
    z0, z1 = min(z0, z1), max(z0, z1)
    for k in range(8):
        a = k * math.pi / 4; x, y = cx + math.cos(a) * r, cy + math.sin(a) * r
        H.part(box(x - bw, y - bw, z0, x + bw, y + bw, z1), 'trim', {q: (T['NEEDLE'], g) for q in SNOW_ALL}, (T['NEEDLE'], hexc('1f4a28')), weak=True, area_per=.05, small_v=.0006, nbig=1)
    H.part(box(cx - .1, cy - r - .07, z0 + (.0 if s > 0 else -.02), cx + .1, cy - r + .05, z1 + (.02 if s > 0 else 0)), 'trim', {q: (T['TRIM'], hexc('c0202a')) for q in SNOW_ALL}, (T['WOOD'], hexc('8a1820')), weak=True, area_per=.05, small_v=.0006, nbig=1)
def winter_caps(H, kinds=('chimney',)):
    """snow on top of each chimney: on the highest thing over its footprint (its cap if it has one)"""
    if not WINTER: return
    for part in list(H.parts):
        if part['kind'] not in kinds: continue
        lo, hi = bounds(part['P']); top = hi.y; x0, z0, x1, z1 = lo.x, lo.z, hi.x, hi.z
        for q in H.parts:
            if q['kind'] in ('snow', 'ice'): continue
            l2, h2 = bounds(q['P'])
            if l2.x <= hi.x and h2.x >= lo.x and l2.z <= hi.z and h2.z >= lo.z and h2.y > top - .01 and l2.y >= top - .3:
                top = h2.y; x0, z0, x1, z1 = min(x0, l2.x), min(z0, l2.z), max(x1, h2.x), max(z1, h2.z)
        add_snow_top(H, x0 + .03, z0 + .03, x1 - .03, z1 - .03, top, .1)

def finish(H):
    return H

# ---------------------------------------------------------------- HOUSE A: the two-storey colonial (clapboard, gable roof, porch, chimney, shutters)
def house_a():
    style(HOUSETT, 49); H = House('house_a', 11)
    C = dict(siding=hexc('a9c4d6'), trim=hexc('f2efe6'), paint=hexc('e8dcc8'), plaster=hexc('c8bca8'), wood=hexc('b48a5e'), roof=hexc('4d4f57'), soffit=hexc('e9e4d8'),
             fascia=hexc('f2efe6'), glass=hexc('2a3a48'), glasscut=hexc('8fb4c4'), door=hexc('8c2a24'), shutter=hexc('2f4a3a'), brick=hexc('9a4a36'), brickcut=hexc('c0644a'),
             conc=hexc('a6a39c'), stonecut=hexc('c9c5bc'), floor=hexc('9c6f45'))
    W, D, t, fb = 8.4, 6.6, .24, .45  # width (x), depth (z), wall, foundation height
    st = 2.8; top = fb + 2 * st; pitch = math.radians(36); oh = .4
    ext = (T['CLAP'], C['siding']); inn = (T['PAINT'], C['paint']); core = (T['PLASTER'], C['plaster'])
    conc = (T['CONCRETE'], C['conc'])
    # foundation (concrete) + ground floor + upper floor
    H.part(box(-W / 2 - .06, 0, -D / 2 - .06, W / 2 + .06, fb, D / 2 + .06), 'found', {r: conc for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), area_per=1.6, small_v=.03,
           col=[((-W / 2 - .06, 0, -D / 2 - .06), (W / 2 + .06, fb, D / 2 + .06))])
    H.part(box(-W / 2 + t, fb + st - .22, -D / 2 + t, W / 2 - t, fb + st, D / 2 - t), 'floor', {'+y': (T['FLOOR'], C['floor']), '-y': (T['PAINT'], C['soffit'])}, (T['WOOD'], C['wood']),
           grain='x', area_per=1.5, small_v=.02, col=[((-W / 2 + t, fb + st - .22, -D / 2 + t), (W / 2 - t, fb + st, D / 2 - t))])
    # front (z+): door centre, a window each side; upper: 3 windows
    wy0, wy1 = fb + .85, fb + 2.25; uy0, uy1 = fb + st + .75, fb + st + 2.15
    fh = [(-.5, .5, fb, fb + 2.15), (-3.0, -1.9, wy0, wy1), (1.9, 3.0, wy0, wy1), (-3.0, -1.9, uy0, uy1), (-.55, .55, uy0, uy1), (1.9, 3.0, uy0, uy1)]
    bh = [(-3.0, -1.9, wy0, wy1), (1.9, 3.0, wy0, wy1), (-.5, .5, wy0 + .3, wy1), (-3.0, -1.9, uy0, uy1), (1.9, 3.0, uy0, uy1)]
    sh = [(-1.6, -.6, wy0, wy1), (.9, 1.9, wy0, wy1), (-.5, .5, uy0, uy1)]
    add_wall(H, 'x', D / 2, t, +1, -W / 2, W / 2, fb, top, fh, ext, inn, core)
    add_wall(H, 'x', -D / 2, t, -1, -W / 2, W / 2, fb, top, bh, ext, inn, core)
    add_wall(H, 'z', W / 2, t, +1, -D / 2 + t, D / 2 - t, fb, top, sh, ext, inn, core)
    add_wall(H, 'z', -W / 2, t, -1, -D / 2 + t, D / 2 - t, fb, top, [h for h in sh if h[0] > 0], ext, inn, core)
    for h in fh[1:]: add_window(H, 'x', D / 2, t, +1, *h, C, shutters=C['shutter'])
    for h in bh: add_window(H, 'x', -D / 2, t, -1, *h, C, mull=h[1] - h[0] > .9)
    for h in sh: add_window(H, 'z', W / 2, t, +1, *h, C)
    for h in [h for h in sh if h[0] > 0]: add_window(H, 'z', -W / 2, t, -1, *h, C)
    # the door: slab + frame + transom trim
    d0, d1, dy0, dy1 = fh[0]
    H.part(box(d0 + .06, dy0, D / 2 - t * .6, d1 - .06, dy1 - .06, D / 2 - t * .6 + .06), 'door', {'+z': (T['PDOOR'], C['door']), '-z': (T['PDOOR'], C['door'])}, (T['WOOD'], C['wood']), weak=True, grain='y', area_per=.5, small_v=.004)
    for P in (box(d0, dy0, D / 2 - t - .02, d0 + .06, dy1, D / 2 + .05), box(d1 - .06, dy0, D / 2 - t - .02, d1, dy1, D / 2 + .05), box(d0 - .08, dy1 - .06, D / 2 - t - .02, d1 + .08, dy1 + .12, D / 2 + .06)):
        H.part(P, 'trim', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), weak=True, grain='long', area_per=.3, small_v=.004)
    # corner boards + the frieze board under the eaves
    for x in (-W / 2, W / 2):
        for z in (-D / 2, D / 2):
            sx, sz = (1 if x > 0 else -1), (1 if z > 0 else -1)
            H.part(box(min(x, x + sx * .05), fb, min(z - sz * .16, z + sz * .05), max(x, x + sx * .05), top, max(z - sz * .16, z + sz * .05)), 'trim', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), weak=True, grain='y', area_per=.6, small_v=.004)
    for z, s in ((D / 2, 1), (-D / 2, -1)):
        H.part(box(-W / 2 - .05, top - .28, min(z, z + s * .04), W / 2 + .05, top, max(z, z + s * .04)), 'trim', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), weak=True, grain='x', area_per=.6, small_v=.004)
    # gables (x ends) + roof (ridge along x)
    rise = (D / 2) * math.tan(pitch); ry = top + rise
    for x, s in ((W / 2, 1), (-W / 2, -1)):
        add_gable(H, x, t, s, -D / 2, D / 2, top, 0, ry, C, ext)
    e = oh; ey = top - e * math.tan(pitch); xo = W / 2 + .35
    for s in (1, -1):
        add_roof_slab(H, [V(-xo, ey, s * (D / 2 + e)), V(xo, ey, s * (D / 2 + e)), V(xo, ry + .1, s * -.0), V(-xo, ry + .1, s * -.0)], .17, C)
    H.part(box(-xo - .02, ry - .02, -.14, xo + .02, ry + .2, .14), 'trim', {r: (T['SHING'], C['roof']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), weak=True, grain='x', area_per=.8, small_v=.006)
    # chimney (brick, outside the -x gable, through the overhang) + cap
    cx0, cx1 = -W / 2 - .62, -W / 2 - .02
    H.part(box(cx0, 0, -.5, cx1, ry + 1.0, .5), 'chimney', {r: (T['BRICK'], C['brick']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['BRICKCUT'], C['brickcut']), area_per=.7, small_v=.012,
           col=[((cx0, 0, -.5), (cx1, ry + 1.0, .5))])
    H.part(box(cx0 - .06, ry + 1.0, -.56, cx1 + .06, ry + 1.14, .56), 'trim', {r: conc for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), weak=True, area_per=.5, small_v=.004)
    # porch: deck, 2 posts, beam, a shed roof
    pz = D / 2 + 1.55
    H.part(box(-1.5, fb - .2, D / 2 + .06, 1.5, fb - .02, pz + .1), 'floor', {'+y': (T['FLOOR'], C['floor'])}, (T['WOOD'], C['wood']), grain='x', area_per=1.0, small_v=.01, col=[((-1.5, 0, D / 2), (1.5, fb - .02, pz + .1))])
    for x in (-1.3, 1.3):
        H.part(box(x - .08, fb - .02, pz - .16, x + .08, fb + 2.55, pz), 'post', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), grain='y', area_per=.35, small_v=.003)
    H.porch = [[-1.3, round(fb + 2.52, 3), round(pz + .07, 3), 1.3, round(fb + 2.52, 3), round(pz + .07, 3), len(H.parts)]]   # (b217) the lights' swag under the porch beam (the beam's part)
    H.part(box(-1.55, fb + 2.55, pz - .2, 1.55, fb + 2.75, pz + .04), 'post', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), grain='x', area_per=.5, small_v=.004)
    add_roof_slab(H, [V(-1.75, fb + 2.75, pz + .3), V(1.75, fb + 2.75, pz + .3), V(1.75, fb + 3.35, D / 2 + .02), V(-1.75, fb + 3.35, D / 2 + .02)], .12, C)
    for k in range(3):  # steps
        H.part(box(-.9, 0, pz + .1 + k * .32, .9, (fb - .02) * (3 - k) / 3, pz + .42 + k * .32), 'found', {r: conc for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), area_per=.6, small_v=.01,
               col=[((-.9, 0, pz + .1 + k * .32), (.9, (fb - .02) * (3 - k) / 3, pz + .42 + k * .32))])
    winter_caps(H); add_wreath(H, (d0 + d1) / 2, dy1 - .62, D / 2 - t * .6 + .06)   # (b) snow on the chimney, a wreath on the red door
    return H

# ---------------------------------------------------------------- HOUSE B: the bungalow (one storey, hip roof, a long porch, picture window)
def house_b():
    style(HOUSETT, 49); H = House('house_b', 23)
    C = dict(siding=hexc('a7b58f'), trim=hexc('efe9dc'), paint=hexc('efe2c9'), plaster=hexc('c9bda9'), wood=hexc('b98d60'), roof=hexc('5b4436'), soffit=hexc('ece6d8'),
             fascia=hexc('efe9dc'), glass=hexc('283846'), glasscut=hexc('94b8c8'), door=hexc('2c4f6e'), shutter=hexc('6a3e2a'), brick=hexc('8e4636'), brickcut=hexc('bf6650'),
             conc=hexc('a3a097'), stonecut=hexc('c8c3b8'), floor=hexc('a07448'))
    W, D, t, fb = 9.6, 7.2, .24, .5
    top = fb + 3.0; ext = (T['CLAP'], C['siding']); inn = (T['PAINT'], C['paint']); core = (T['PLASTER'], C['plaster']); conc = (T['CONCRETE'], C['conc'])
    H.part(box(-W / 2 - .06, 0, -D / 2 - .06, W / 2 + .06, fb, D / 2 + .06), 'found', {r: (T['BRICK'], C['brick']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['BRICKCUT'], C['brickcut']), area_per=1.4, small_v=.03,
           col=[((-W / 2 - .06, 0, -D / 2 - .06), (W / 2 + .06, fb, D / 2 + .06))])
    wy0, wy1 = fb + .8, fb + 2.3
    fh = [(1.2, 2.1, fb, fb + 2.2), (-3.8, -1.0, wy0 - .1, wy1), (2.9, 3.9, wy0, wy1)]
    bh = [(-3.6, -2.6, wy0, wy1), (-.6, .4, wy0 + .4, wy1), (2.2, 3.4, wy0, wy1)]
    sh = [(-2.2, -1.2, wy0, wy1), (1.0, 2.0, wy0, wy1)]
    add_wall(H, 'x', D / 2, t, +1, -W / 2, W / 2, fb, top, fh, ext, inn, core)
    add_wall(H, 'x', -D / 2, t, -1, -W / 2, W / 2, fb, top, bh, ext, inn, core)
    add_wall(H, 'z', W / 2, t, +1, -D / 2 + t, D / 2 - t, fb, top, sh, ext, inn, core)
    add_wall(H, 'z', -W / 2, t, -1, -D / 2 + t, D / 2 - t, fb, top, sh, ext, inn, core)
    add_window(H, 'x', D / 2, t, +1, *fh[1], C, mull=True)  # the picture window
    add_window(H, 'x', D / 2, t, +1, *fh[2], C, shutters=C['shutter'])
    for h in bh: add_window(H, 'x', -D / 2, t, -1, *h, C)
    for h in sh: add_window(H, 'z', W / 2, t, +1, *h, C); add_window(H, 'z', -W / 2, t, -1, *h, C)
    d0, d1, dy0, dy1 = fh[0]
    H.part(box(d0 + .06, dy0, D / 2 - t * .6, d1 - .06, dy1 - .06, D / 2 - t * .6 + .06), 'door', {'+z': (T['PDOOR'], C['door']), '-z': (T['PDOOR'], C['door'])}, (T['WOOD'], C['wood']), weak=True, grain='y', area_per=.5, small_v=.004)
    for P in (box(d0, dy0, D / 2 - t - .02, d0 + .06, dy1, D / 2 + .05), box(d1 - .06, dy0, D / 2 - t - .02, d1, dy1, D / 2 + .05), box(d0 - .08, dy1 - .06, D / 2 - t - .02, d1 + .08, dy1 + .1, D / 2 + .06)):
        H.part(P, 'trim', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), weak=True, grain='long', area_per=.3, small_v=.004)
    for x in (-W / 2, W / 2):
        for z in (-D / 2, D / 2):
            sx, sz = (1 if x > 0 else -1), (1 if z > 0 else -1)
            H.part(box(min(x, x + sx * .05), fb, min(z - sz * .16, z + sz * .05), max(x, x + sx * .05), top, max(z - sz * .16, z + sz * .05)), 'trim', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), weak=True, grain='y', area_per=.6, small_v=.004)
    # a ceiling / attic floor so the hip roof has something under it
    H.part(box(-W / 2 + t, top - .16, -D / 2 + t, W / 2 - t, top, D / 2 - t), 'floor', {'+y': (T['WOOD'], C['wood']), '-y': (T['PAINT'], C['soffit'])}, (T['WOOD'], C['wood']), grain='x', area_per=1.6, small_v=.02,
           col=[((-W / 2 + t, top - .16, -D / 2 + t), (W / 2 - t, top, D / 2 - t))])
    # the hip roof: 4 slabs
    pitch = math.radians(30); oh = .5; ex, ez = W / 2 + oh, D / 2 + oh; ey = top - oh * math.tan(pitch); rise = ez * math.tan(pitch); ry = ey + rise; rx = ex - ez
    add_roof_slab(H, [V(-ex, ey, ez), V(ex, ey, ez), V(rx, ry, 0), V(-rx, ry, 0)], .16, C)
    add_roof_slab(H, [V(ex, ey, -ez), V(-ex, ey, -ez), V(-rx, ry, 0), V(rx, ry, 0)], .16, C)
    add_roof_slab(H, [V(ex, ey, ez), V(ex, ey, -ez), V(rx, ry, 0)], .16, C)
    add_roof_slab(H, [V(-ex, ey, -ez), V(-ex, ey, ez), V(-rx, ry, 0)], .16, C)
    H.part(box(-rx - .05, ry - .04, -.12, rx + .05, ry + .14, .12), 'trim', {r: (T['SHING'], C['roof']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), weak=True, grain='x', area_per=.8, small_v=.006)
    # chimney through the roof (brick) + cap
    H.part(box(-2.3, top - .16, -1.4, -1.6, ry + 1.0, -.7), 'chimney', {r: (T['BRICK'], C['brick']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['BRICKCUT'], C['brickcut']), area_per=.6, small_v=.012,
           col=[((-2.3, top - .16, -1.4), (-1.6, ry + 1.0, -.7))])
    H.part(box(-2.36, ry + 1.0, -1.46, -1.54, ry + 1.12, -.64), 'trim', {r: conc for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), weak=True, area_per=.5, small_v=.004)
    # the long porch: deck, 4 posts, beam, shed roof
    pz = D / 2 + 1.9
    H.part(box(-W / 2 + .3, fb - .2, D / 2 + .06, W / 2 - .3, fb - .02, pz + .12), 'floor', {'+y': (T['FLOOR'], C['floor'])}, (T['WOOD'], C['wood']), grain='x', area_per=1.2, small_v=.012, col=[((-W / 2 + .3, 0, D / 2), (W / 2 - .3, fb - .02, pz + .12))])
    for x in (-W / 2 + .5, -1.4, 1.4, W / 2 - .5):
        H.part(box(x - .1, fb - .02, pz - .2, x + .1, top - .1, pz), 'post', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), grain='y', area_per=.35, small_v=.004)
    H.porch = [[round(-W / 2 + .5, 3), round(top - .13, 3), round(pz + .07, 3), round(W / 2 - .5, 3), round(top - .13, 3), round(pz + .07, 3), len(H.parts)]]   # (b217) the swag under the beam
    H.part(box(-W / 2 + .3, top - .1, pz - .24, W / 2 - .3, top + .1, pz + .04), 'post', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), grain='x', area_per=.6, small_v=.005)
    add_roof_slab(H, [V(-W / 2 + .1, top + .1, pz + .35), V(W / 2 - .1, top + .1, pz + .35), V(W / 2 - .1, ey - .05, D / 2 + .3), V(-W / 2 + .1, ey - .05, D / 2 + .3)], .12, C)
    for k in range(3):
        H.part(box(d0 - .3, 0, pz + .12 + k * .32, d1 + .3, (fb - .02) * (3 - k) / 3, pz + .44 + k * .32), 'found', {r: conc for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), area_per=.6, small_v=.01,
               col=[((d0 - .3, 0, pz + .12 + k * .32), (d1 + .3, (fb - .02) * (3 - k) / 3, pz + .44 + k * .32))])
    winter_caps(H); add_wreath(H, (d0 + d1) / 2, dy1 - .62, D / 2 - t * .6 + .06)
    return H

# ---------------------------------------------------------------- HOUSE C: the brick townhouse (3 storeys, flat roof, parapet + cornice, a stoop)
def house_c():
    style(HOUSETT, 49); H = House('house_c', 37)
    C = dict(siding=hexc('a5503c'), trim=hexc('ece6da'), paint=hexc('e4d6bd'), plaster=hexc('c6baa6'), wood=hexc('ab8058'), roof=hexc('3c3d42'), soffit=hexc('e8e2d6'),
             fascia=hexc('ece6da'), glass=hexc('26343f'), glasscut=hexc('90b0c0'), door=hexc('1f3a2c'), shutter=hexc('1f3a2c'), brick=hexc('a5503c'), brickcut=hexc('c8705a'),
             conc=hexc('b9b4aa'), stonecut=hexc('d3cec4'), floor=hexc('94693f'))
    W, D, t, fb = 6.2, 8.0, .3, .6
    st = 3.0; top = fb + 3 * st; brick = (T['BRICK'], C['brick']); inn = (T['PAINT'], C['paint']); core = (T['BRICKCUT'], C['brickcut']); conc = (T['CONCRETE'], C['conc'])
    H.part(box(-W / 2 - .05, 0, -D / 2 - .05, W / 2 + .05, fb, D / 2 + .05), 'found', {r: conc for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), area_per=1.5, small_v=.03,
           col=[((-W / 2 - .05, 0, -D / 2 - .05), (W / 2 + .05, fb, D / 2 + .05))])
    for k in (1, 2):
        y = fb + k * st
        H.part(box(-W / 2 + t, y - .24, -D / 2 + t, W / 2 - t, y, D / 2 - t), 'floor', {'+y': (T['FLOOR'], C['floor']), '-y': (T['PAINT'], C['soffit'])}, (T['WOOD'], C['wood']), grain='z', area_per=1.5, small_v=.02,
               col=[((-W / 2 + t, y - .24, -D / 2 + t), (W / 2 - t, y, D / 2 - t))])
    holes_f, holes_b, holes_s = [(.9, 1.95, fb, fb + 2.5)], [], []
    for k in range(3):
        y0 = fb + k * st + .9; y1 = y0 + 1.75
        if k == 0: holes_f += [(-2.3, -1.2, y0, y1), (-.6, .5, y0, y1)]
        else: holes_f += [(-2.3, -1.2, y0, y1), (-.55, .55, y0, y1), (1.2, 2.3, y0, y1)]
        holes_b += [(-2.0, -.9, y0, y1), (.9, 2.0, y0, y1)]
        holes_s += [(-1.0, .2, y0, y1)] if k else []
    add_wall(H, 'x', D / 2, t, +1, -W / 2, W / 2, fb, top + .9, holes_f, brick, inn, core)
    add_wall(H, 'x', -D / 2, t, -1, -W / 2, W / 2, fb, top + .9, holes_b, brick, inn, core)
    add_wall(H, 'z', W / 2, t, +1, -D / 2 + t, D / 2 - t, fb, top + .9, holes_s, brick, inn, core)
    add_wall(H, 'z', -W / 2, t, -1, -D / 2 + t, D / 2 - t, fb, top + .9, [], brick, inn, core)
    lint = (T['CONCRETE'], C['conc'])
    for h in holes_f[1:]: add_window(H, 'x', D / 2, t, +1, *h, C, mull=True, lintel=lint)
    for h in holes_b: add_window(H, 'x', -D / 2, t, -1, *h, C, lintel=lint)
    for h in holes_s: add_window(H, 'z', W / 2, t, +1, *h, C, lintel=lint)
    d0, d1, dy0, dy1 = holes_f[0]
    H.part(box(d0 + .07, dy0, D / 2 - t * .6, d1 - .07, dy1 - .5, D / 2 - t * .6 + .06), 'door', {'+z': (T['PDOOR'], C['door']), '-z': (T['PDOOR'], C['door'])}, (T['WOOD'], C['wood']), weak=True, grain='y', area_per=.5, small_v=.004)
    H.part(box(d0 + .07, dy1 - .44, D / 2 - t * .55, d1 - .07, dy1 - .07, D / 2 - t * .55 + .025), 'glass', {r: (T['GLASS'], C['glass']) for r in ('+z', '-z')}, (T['GLASS'], C['glasscut']), weak=True, area_per=.2, small_v=.0006)
    for P in (box(d0, dy0, D / 2 - t - .02, d0 + .07, dy1, D / 2 + .05), box(d1 - .07, dy0, D / 2 - t - .02, d1, dy1, D / 2 + .05), box(d0 + .07, dy1 - .5, D / 2 - t - .02, d1 - .07, dy1 - .44, D / 2 + .02), box(d0 - .14, dy1, D / 2 - .02, d1 + .14, dy1 + .26, D / 2 + .1)):
        H.part(P, 'trim', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), weak=True, grain='long', area_per=.3, small_v=.004)
    # the flat roof (inside the parapet) + the cornice band + the parapet cap
    H.part(box(-W / 2 + t, top - .26, -D / 2 + t, W / 2 - t, top, D / 2 - t), 'roof', {'+y': (T['CONCRETE'], C['roof']), '-y': (T['PAINT'], C['soffit'])}, (T['WOOD'], C['wood']), grain='z', area_per=1.6, small_v=.02,
           col=[((-W / 2 + t, top - .26, -D / 2 + t), (W / 2 - t, top, D / 2 - t))])
    for z, s in ((D / 2, 1), (-D / 2, -1)):
        H.part(box(-W / 2 - .12, top - .35, min(z, z + s * .22), W / 2 + .12, top - .05, max(z, z + s * .22)), 'trim', {r: (T['PTRIM'], C['trim']) for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['WOOD'], C['wood']), weak=True, grain='x', area_per=.6, small_v=.006)
        H.part(box(-W / 2 - .04, top + .9, min(z - s * t, z + s * .05), W / 2 + .04, top + 1.02, max(z - s * t, z + s * .05)), 'trim', {r: conc for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), weak=True, grain='x', area_per=.6, small_v=.006)
    for x, s in ((W / 2, 1), (-W / 2, -1)):
        H.part(box(min(x - s * t, x + s * .05), top + .9, -D / 2 + t, max(x - s * t, x + s * .05), top + 1.02, D / 2 - t), 'trim', {r: conc for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), weak=True, grain='z', area_per=.6, small_v=.006)
    # the stoop: 4 concrete steps + a landing
    for k in range(4):
        H.part(box(d0 - .35, 0, D / 2 + .05 + k * .3, d1 + .35, fb * (4 - k) / 4, D / 2 + .35 + k * .3), 'found', {r: conc for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, (T['CONCRETE'], C['stonecut']), area_per=.6, small_v=.01,
               col=[((d0 - .35, 0, D / 2 + .05 + k * .3), (d1 + .35, fb * (4 - k) / 4, D / 2 + .35 + k * .3))])
    # a chimney stack on the side wall's top
    H.part(box(-W / 2 + .05, top - .26, -1.6, -W / 2 + .85, top + 2.0, -.6), 'chimney', {r: brick for r in ('+x', '-x', '+y', '-y', '+z', '-z')}, core, area_per=.6, small_v=.012,
           col=[((-W / 2 + .05, top - .26, -1.6), (-W / 2 + .85, top + 2.0, -.6))])
    winter_caps(H); add_wreath(H, (d0 + d1) / 2, dy1 - 1.05, D / 2 - t * .6 + .06)
    if WINTER:   # (b) the flat roof under snow + snow along the parapet caps
        add_snow_top(H, -W / 2 + t + .02, -D / 2 + t + .02, W / 2 - t - .02, D / 2 - t - .02, top, .16)
        for part in [q for q in H.parts if q['kind'] == 'trim']:
            lo, hi = bounds(part['P'])
            if abs(lo.y - (top + .9)) < .02 and abs(hi.y - (top + 1.02)) < .02: add_snow_top(H, lo.x + .02, lo.z + .02, hi.x - .02, hi.z - .02, hi.y, .08)
    # (b214) the townhouse's EAVE for the lights: along the front of the cornice band (its part = the cornice trim on the front)
    for pi, part in enumerate(H.parts):
        lo, hi = bounds(part['P'])
        if part['kind'] == 'trim' and abs(lo.y - (top - .35)) < .02 and hi.z > D / 2 + .1:
            H.eaves = getattr(H, 'eaves', []) + [[round(lo.x + .05, 3), round(lo.y - .04, 3), round(hi.z + .04, 3), round(hi.x - .05, 3), round(lo.y - .04, 3), round(hi.z + .04, 3), pi]]
    return H



# ---------------------------------------------------------------- (Santa, lane G, push c) HOUSE G: the GINGERBREAD COTTAGE. The same tool, lane C's tiles
# (textures/gingerbread: cookie walls, crumb where it breaks, scalloped chocolate shingles, an icing drape, candy-cane corners, peppermints, gumdrops,
# cookie-stone footing, frosted glowing windows). Its colours are WHITE: lane C's tiles are true colour (the gumdrops' tile is greyed at load and tinted).
# A front gable over the door (ridge front-to-back), a candy-stripe chimney (lane F's chimney house, later), snow + icing drips from push b.
def oct_frustum(cx, cz, r0, r1, y0, y1, n=8):
    a = [V(cx + math.cos(k * 2 * math.pi / n + .39) * r0, y0, cz + math.sin(k * 2 * math.pi / n + .39) * r0) for k in range(n)]
    b = [V(cx + math.cos(k * 2 * math.pi / n + .39) * r1, y1, cz + math.sin(k * 2 * math.pi / n + .39) * r1) for k in range(n)]
    F = [[list(a), 'u'], [list(b), 't']] + [[[a[k], a[(k + 1) % n], b[(k + 1) % n], b[k]], 's'] for k in range(n)]
    return orient(F)
def add_gumdrop(H, x, y, z, col, r=.13):
    H.part(oct_frustum(x, z, r, r * .55, y + .002, y + r * 1.25), 'trim', {q: (T['G_GUM'], col) for q in SNOW_ALL}, (T['G_GUM'], col), weak=True, area_per=.05, small_v=.0008, nbig=1)
def house_g(chim=True, name='house_g'):
    style(HOUSETT, 61); H = House(name, 53)
    WH = (1, 1, 1)
    C = dict(trim=hexc('fbf7f0'), paint=hexc('f1dcc0'), plaster=WH, wood=hexc('c08a55'), roof=WH, soffit=hexc('e9cfa8'), fascia=hexc('fbf7f0'),
             glass=hexc('2a3a48'), glasscut=hexc('f6efe4'), door=hexc('6e3a1c'), conc=WH, stonecut=WH, floor=hexc('b07a48'))
    H.drip = (T['SNOW'], hexc('fffdf8')); H.dripk = .55   # icing drips under the eaves (shorter than icicles)
    W, D, t, fb = 7.0, 6.0, .3, .42
    top = fb + 3.0; pitch = math.radians(52); oh = .45
    ext = (T['G_COOKIE'], WH); inn = (T['PAINT'], C['paint']); core = (T['G_CRUMB'], WH); stone = (T['G_STONE'], WH)
    icing = {r: (T['TRIM'], C['trim']) for r in SNOW_ALL}
    # cookie-stone footing
    H.part(box(-W / 2 - .08, 0, -D / 2 - .08, W / 2 + .08, fb, D / 2 + .08), 'found', {r: stone for r in SNOW_ALL}, core, area_per=1.4, small_v=.03,
           col=[((-W / 2 - .08, 0, -D / 2 - .08), (W / 2 + .08, fb, D / 2 + .08))])
    # walls: front (z+) a door + two windows, back one window, the sides two each
    wy0, wy1 = fb + .95, fb + 2.15
    fh = [(-.55, .55, fb, fb + 2.15), (-2.55, -1.45, wy0, wy1), (1.45, 2.55, wy0, wy1)]
    bh = [(-.6, .6, wy0, wy1)]
    sh = [(-1.9, -.9, wy0, wy1), (.9, 1.9, wy0, wy1)]
    add_wall(H, 'x', D / 2, t, +1, -W / 2, W / 2, fb, top, fh, ext, inn, core)
    add_wall(H, 'x', -D / 2, t, -1, -W / 2, W / 2, fb, top, bh, ext, inn, core)
    add_wall(H, 'z', W / 2, t, +1, -D / 2 + t, D / 2 - t, fb, top, sh, ext, inn, core)
    add_wall(H, 'z', -W / 2, t, -1, -D / 2 + t, D / 2 - t, fb, top, sh, ext, inn, core)
    win = (T['G_WIN'], WH)
    for h in fh[1:]: add_window(H, 'x', D / 2, t, +1, *h, C, mull=False, pane=win)
    for h in bh: add_window(H, 'x', -D / 2, t, -1, *h, C, mull=False, pane=win)
    for h in sh: add_window(H, 'z', W / 2, t, +1, *h, C, mull=False, pane=win); add_window(H, 'z', -W / 2, t, -1, *h, C, mull=False, pane=win)
    # the door: a chocolate slab in an icing frame
    d0, d1, dy0, dy1 = fh[0]
    H.part(box(d0 + .06, dy0, D / 2 - t * .6, d1 - .06, dy1 - .06, D / 2 - t * .6 + .06), 'door', {'+z': (T['DOOR'], C['door']), '-z': (T['DOOR'], C['door'])}, (T['G_CRUMB'], WH), weak=True, grain='y', area_per=.5, small_v=.004)
    for P in (box(d0, dy0, D / 2 - t - .02, d0 + .07, dy1, D / 2 + .05), box(d1 - .07, dy0, D / 2 - t - .02, d1, dy1, D / 2 + .05), box(d0 - .08, dy1 - .06, D / 2 - t - .02, d1 + .08, dy1 + .12, D / 2 + .05)):
        H.part(P, 'trim', icing, (T['G_CRUMB'], WH), weak=True, grain='long', area_per=.3, small_v=.004)
    # CANDY-CANE corners (full height) + the ICING drape along the eave walls' tops
    for x in (-W / 2, W / 2):
        for z in (-D / 2, D / 2):
            sx, sz = (1 if x > 0 else -1), (1 if z > 0 else -1)
            H.part(box(min(x - sx * .1, x + sx * .08), 0, min(z - sz * .1, z + sz * .08), max(x - sx * .1, x + sx * .08), top + .05, max(z - sz * .1, z + sz * .08)), 'post', {r: (T['G_CANDY'], WH) for r in SNOW_ALL}, (T['G_CRUMB'], WH), grain='y', area_per=.35, small_v=.004)
    for x, s in ((W / 2, 1), (-W / 2, -1)):
        H.part(box(min(x, x + s * .05), top - .36, -D / 2 + .1, max(x, x + s * .05), top, D / 2 - .1), 'trim', {r: (T['G_ICING'], WH) for r in SNOW_ALL}, (T['G_CRUMB'], WH), weak=True, grain='z', area_per=.5, small_v=.004)
    # the ceiling (an attic floor on the wall tops): the chimney stands on it
    H.part(box(-W / 2 + t, top - .2, -D / 2 + t, W / 2 - t, top, D / 2 - t), 'floor', {'+y': (T['G_COOKIE'], WH), '-y': (T['PAINT'], C['paint'])}, core, grain='x', area_per=1.6, small_v=.02,
           col=[((-W / 2 + t, top - .2, -D / 2 + t), (W / 2 - t, top, D / 2 - t))])
    # the GABLES front + back (ridge runs front-to-back), each with an icing drape at its foot
    rise = (W / 2) * math.tan(pitch); ry = top + rise
    for z, s in ((D / 2, 1), (-D / 2, -1)):
        zi = z - s * t
        base = [V(-W / 2, top, zi), V(W / 2, top, zi), V(0, ry, zi)]
        H.part(prism(base, V(0, 0, z - zi), top_role='o', base_role='i'), 'wall', {'o': ext, 'i': inn}, core, area_per=.85, small_v=.014,
               col=[((-W / 2, top, min(z, zi)), (W / 2, top + rise * .5, max(z, zi)))])
        H.part(box(-W / 2 + .1, top - .36, min(z, z + s * .05), W / 2 - .1, top, max(z, z + s * .05)), 'trim', {r: (T['G_ICING'], WH) for r in SNOW_ALL}, (T['G_CRUMB'], WH), weak=True, grain='x', area_per=.5, small_v=.004)
    # the roof: chocolate shingles on both slopes, the eaves along the sides (snow + icing drips come with add_roof_slab)
    e = oh; ey = top - e * math.tan(pitch); zo = D / 2 + .4
    Cr = dict(C); Cr['roof'] = WH; Cr['soffit'] = hexc('8a5a32'); Cr['fascia'] = hexc('fbf7f0')
    H.roofT = T['G_CHOC']
    for s in (1, -1):
        add_roof_slab(H, [V(s * (W / 2 + e), ey, zo), V(s * (W / 2 + e), ey, -zo), V(0, ry + .1, -zo), V(0, ry + .1, zo)], .17, Cr)
    H.roofT = None
    H.part(box(-.15, ry - .02, -zo - .02, .15, ry + .2, zo + .02), 'trim', icing, (T['G_CRUMB'], WH), weak=True, grain='z', area_per=.8, small_v=.006)
    # GUMDROPS along the ridge + by the steps
    gum = [hexc(c) for c in ('e8333a', '3fbf5a', 'f2c22e', '9b4fd6', 'ff8a2a', 'ff6fae')]
    for k in range(9): add_gumdrop(H, 0, ry + .2, -zo + .3 + k * (2 * zo - .6) / 8, gum[k % len(gum)])
    for k, (x, z) in enumerate(((-1.15, D / 2 + .35), (-1.2, D / 2 + .85), (1.15, D / 2 + .35), (1.2, D / 2 + .85))): add_gumdrop(H, x, 0, z, gum[(k + 2) % len(gum)], r=.17)   # lining the path
    # PLAQUES: a peppermint on the front gable, iced panels between the side windows, a snowflake on the back
    def plaque(x0, x1, y0, y1, z0, z1, tile, axis='z'):
        H.part(box(x0, y0, z0, x1, y1, z1), 'trim', {r: (tile, WH) for r in SNOW_ALL} | ({'+y': (T['G_COOKIE'], WH), '-y': (T['G_COOKIE'], WH)}), (T['G_CRUMB'], WH), weak=True, area_per=.3, small_v=.003)
    pm = top + rise * .42
    plaque(-.42, .42, pm - .42, pm + .42, D / 2, D / 2 + .05, T['G_MINT'])
    plaque(-.55, .55, top + rise * .3, top + rise * .3 + 1.1, -D / 2 - .05, -D / 2, T['G_FLAKE'])
    for x, s in ((W / 2, 1), (-W / 2, -1)):
        x0, x1 = (x, x + .05) if s > 0 else (x - .05, x)
        plaque(x0, x1, wy0 - .05, wy1 + .05, -.55, .55, T['G_ICED'])
    # the CHIMNEY: a candy-stripe stack through the right slope (lane F's chimney house, later)
    cx0, cx1, cz0, cz1 = 1.1, 1.8, -1.6, -.9
    if not chim:   # (b216) the CHIMNEY HOUSE (house_gc): no chimney of its own -- lane F's soft chimney stands here (json 'chim', the house's frame)
        cx, cz = (cx0 + cx1) / 2, (cz0 + cz1) / 2; ys = lambda x: ry + .1 - abs(x) * math.tan(pitch)   # the slab's top at x (+ the snow on it)
        H.chim = dict(top=[cx, round(ry + .9, 3), cz], base=round(ys(cx), 3), w=[cx1 - cx0, cz1 - cz0],
                      spot=[round(cx - .75, 3), round(ys(cx - .75) + .12, 3), round(cz + 1.0, 3)], ridge=[0, round(ry + .45, 3), 0])
    if chim: H.part(box(cx0, top, cz0, cx1, ry + .9, cz1), 'chimney', {r: (T['G_CANDY'], WH) for r in SNOW_ALL}, core, area_per=.6, small_v=.012,
           col=[((cx0, top, cz0), (cx1, ry + .9, cz1))])
    if chim: H.part(box(cx0 - .07, ry + .9, cz0 - .07, cx1 + .07, ry + 1.04, cz1 + .07), 'trim', icing, (T['G_CRUMB'], WH), weak=True, area_per=.5, small_v=.004)
    # steps: two cookie-stone slabs
    pz = D / 2 + .08
    for k in range(2):
        H.part(box(-.85, 0, pz + k * .34, .85, fb * (2 - k) / 2, pz + .34 + k * .34), 'found', {r: stone for r in SNOW_ALL}, core, area_per=1.0, small_v=.02,
               col=[((-.85, 0, pz + k * .34), (.85, fb * (2 - k) / 2, pz + .34 + k * .34))])
    winter_caps(H); add_wreath(H, (d0 + d1) / 2, dy1 - .62, D / 2 - t * .6 + .06)
    if WINTER: add_snow_top(H, -.83, pz + .36, .83, pz + .66, fb / 2, .05)
    return H


# ---------------------------------------------------------------- (Santa, lane G, b213) SNOWY STREETS: a YARD in front of a house, in the house's own frame (z = 0 is the
# house's front line, +z out to the street; x across, the path to the door at x = 0). Everything real geometry, pre-fractured, breakable: a picket fence,
# a mailbox, a front-yard snowman, the ploughed snowbank along the curb (a gap for the path), a ploughed pile, a lamp post (lit), a parked car snowed in.
# Two variants (yard_1 / yard_2); the runtime places one in front of each house, turned with it.
def beam(p0, p1, w, h=None):
    """a square-section bar from p0 to p1 (any direction): convex"""
    h = h or w; d = (p1 - p0).normalized(); up = V(0, 1, 0) if abs(d.y) < .95 else V(1, 0, 0)
    a = d.cross(up).normalized() * (w / 2); b = a.cross(d).normalized() * (h / 2)
    c = [p0 - a - b, p0 + a - b, p0 + a + b, p0 - a + b]; e = [q + (p1 - p0) for q in c]
    F = [[list(c), 'u'], [list(e), 't']] + [[[c[k], c[(k + 1) % 4], e[(k + 1) % 4], e[k]], 's'] for k in range(4)]
    return orient(F)
def wheel(cx, cy, z0, z1, r, n=8):
    base = [V(cx + math.cos(k * 2 * math.pi / n + .39) * r, cy + math.sin(k * 2 * math.pi / n + .39) * r, z0) for k in range(n)]
    return prism(base, V(0, 0, z1 - z0), top_role='t', base_role='u')
def trap_x(x0, x1, z0, z1, h, top=.45):
    """a ploughed snowbank segment: a trapezoid section (z0..z1 at the foot, narrower on top) run along x"""
    zc, hw = (z0 + z1) / 2, (z1 - z0) / 2 * top
    base = [V(x0, 0, z0), V(x0, 0, z1), V(x0, h, zc + hw), V(x0, h, zc - hw)]
    return prism(base, V(x1 - x0, 0, 0), top_role='t', base_role='u')
def add_snowman(H, x, z, s=1.0, rng=None):
    snow = {q: (T['SNOW'], SNOWC) for q in SNOW_ALL}
    y = 0
    for r in (.42 * s, .31 * s, .22 * s):   # three balls, each two frustums (a squashed sphere)
        H.part(oct_frustum(x, z, r * .7, r, y + .002, y + r * .9), 'snow', snow, (T['SNOW'], SNOWCUT), weak=True, area_per=.4, small_v=.004)
        H.part(oct_frustum(x, z, r, r * .62, y + r * .9, y + r * 1.75), 'snow', snow, (T['SNOW'], SNOWCUT), weak=True, area_per=.4, small_v=.004)
        y += r * 1.72
    hy = y; coal = {q: (T['TRIM'], hexc('1b1b1f')) for q in SNOW_ALL}
    H.part(oct_frustum(x, z, .17 * s, .17 * s, hy - .02, hy + .03), 'trim', coal, (T['TRIM'], hexc('1b1b1f')), weak=True, area_per=.05, small_v=.001, nbig=1)   # the hat's brim
    H.part(oct_frustum(x, z, .11 * s, .11 * s, hy + .03, hy + .26 * s), 'trim', coal, (T['TRIM'], hexc('1b1b1f')), weak=True, area_per=.05, small_v=.001, nbig=1)
    hc = hy - .22 * s * .8   # the head's middle
    H.part(beam(V(x, hc, z + .2 * s), V(x, hc - .02, z + .38 * s), .05), 'trim', {q: (T['TRIM'], hexc('ee7a22')) for q in SNOW_ALL}, (T['TRIM'], hexc('c85a12')), weak=True, area_per=.05, small_v=.0005, nbig=1)   # carrot
    for ex in (-.07, .07): H.part(box(x + ex * s - .025, hc + .06 * s, z + .19 * s, x + ex * s + .025, hc + .11 * s, z + .23 * s), 'trim', coal, (T['TRIM'], hexc('1b1b1f')), weak=True, area_per=.05, small_v=.0005, nbig=1)
    my = .42 * s * 1.72 + .31 * s * .9; stick = {q: (T['WOOD'], hexc('5a3a22')) for q in SNOW_ALL}
    for sx in (-1, 1): H.part(beam(V(x + sx * .26 * s, my, z), V(x + sx * .72 * s, my + .3 * s, z + .05), .04), 'trim', stick, (T['WOOD'], hexc('5a3a22')), weak=True, area_per=.05, small_v=.0006, nbig=1)
    for k in range(3): H.part(box(x - .025, my - .12 + k * .14 - .025, z + .3 * s, x + .025, my - .12 + k * .14 + .025, z + .33 * s), 'trim', coal, (T['TRIM'], hexc('1b1b1f')), weak=True, area_per=.05, small_v=.0005, nbig=1)   # coal buttons
def add_fence(H, x0, x1, z, h=.95, col=hexc('f4f1ea'), gap=.2):
    paint = {q: (T['TRIM'], col) for q in SNOW_ALL}; wood = (T['WOOD'], hexc('b48a5e'))
    n = max(1, int(round((x1 - x0) / 1.8)))
    for k in range(n + 1):
        x = x0 + (x1 - x0) * k / n
        H.part(box(x - .05, 0, z - .05, x + .05, h + .08, z + .05), 'post', paint, wood, grain='y', area_per=.2, small_v=.002, col=[((x - .05, 0, z - .05), (x + .05, h + .08, z + .05))])
        if WINTER: add_snow_top(H, x - .045, z - .045, x + .045, z + .045, h + .08, .05)
    for y in (.28, h - .2): H.part(box(x0 + .05, y, z - .085, x1 - .05, y + .07, z - .05), 'post', paint, wood, grain='x', area_per=.6, small_v=.002)
    x = x0 + .12
    while x < x1 - .1:
        H.part(box(x - .04, .1, z - .11, x + .04, h, z - .085), 'trim', paint, wood, weak=True, grain='y', area_per=.2, small_v=.0008, nbig=1)
        x += gap
    if WINTER: add_snow_top(H, x0 + .05, z - .085, x1 - .05, z - .05, h - .13, .04)
def add_mailbox(H, x, z, col=hexc('2a3f6e')):
    H.part(box(x - .05, 0, z - .05, x + .05, 1.0, z + .05), 'post', {q: (T['WOOD'], hexc('6e4a2c')) for q in SNOW_ALL}, (T['WOOD'], hexc('8a6038')), grain='y', area_per=.2, small_v=.002)
    H.part(box(x - .13, 1.0, z - .26, x + .13, 1.24, z + .26), 'trim', {q: (T['TRIM'], col) for q in SNOW_ALL}, (T['TRIM'], hexc('707680')), area_per=.15, small_v=.0015, nbig=1)
    H.part(box(x + .13, 1.1, z - .02, x + .16, 1.42, z + .04), 'trim', {q: (T['TRIM'], hexc('d42a2a')) for q in SNOW_ALL}, (T['TRIM'], hexc('a01818')), weak=True, area_per=.05, small_v=.0005, nbig=1)
    if WINTER: add_snow_top(H, x - .12, z - .25, x + .12, z + .25, 1.24, .07)
def add_lamp(H, x, z, ax=-1):
    iron = {q: (T['TRIM'], hexc('26282c')) for q in SNOW_ALL}; ic = (T['TRIM'], hexc('3a3c40'))
    H.part(oct_frustum(x, z, .14, .1, 0, .35), 'post', iron, ic, area_per=.3, small_v=.004, col=[((x - .14, 0, z - .14), (x + .14, 3.6, z + .14))])
    H.part(oct_frustum(x, z, .06, .05, .35, 3.5), 'post', iron, ic, grain='y', area_per=.5, small_v=.003)
    H.part(beam(V(x, 3.4, z), V(x + ax * .7, 3.55, z), .06), 'post', iron, ic, area_per=.2, small_v=.002)
    lx = x + ax * .7
    H.part(oct_frustum(lx, z, .14, .2, 3.18, 3.42), 'glass', {q: (T['GLOWWIN'], hexc('ffd28a')) for q in SNOW_ALL}, (T['GLASS'], hexc('c8b08a')), weak=True, area_per=.1, small_v=.001, nbig=1)
    H.part(oct_frustum(lx, z, .24, .05, 3.42, 3.6), 'trim', iron, ic, weak=True, area_per=.1, small_v=.001, nbig=1)
    if WINTER: H.part(oct_frustum(lx, z, .23, .08, 3.6, 3.66), 'snow', {q: (T['SNOW'], SNOWC) for q in SNOW_ALL}, (T['SNOW'], SNOWCUT), weak=True, area_per=.1, small_v=.001, nbig=1)
def add_car(H, x, z, col, rng, L=4.2, Wd=1.8):
    """a parked car along x (its length), centred at (x, z), snowed in: body, cabin, glass, four wheels, lights, snow on the roof / hood / boot"""
    paint = {q: (T['TRIM'], col) for q in SNOW_ALL}; core = (T['TRIM'], hexc('5c6066')); x0, x1, z0, z1 = x - L / 2, x + L / 2, z - Wd / 2, z + Wd / 2
    tyre = {q: (T['TRIM'], hexc('1d1d20')) for q in SNOW_ALL}
    for wx in (x0 + .75, x1 - .75):
        for zz in ((z0 - .02, z0 + .24), (z1 - .24, z1 + .02)): H.part(wheel(wx, .33, zz[0], zz[1], .33), 'post', tyre, (T['TRIM'], hexc('2a2a2e')), area_per=.2, small_v=.004, nbig=1)
    H.part(box(x0, .3, z0, x1, .82, z1), 'car', paint, core, area_per=1.1, small_v=.02, col=[((x0, 0, z0), (x1, .82, z1))])
    cx0, cx1, ch = x0 + 1.15, x1 - .9, .82 + .52
    cab = [V(cx0 - .35, .82, z0 + .08), V(cx1 + .25, .82, z0 + .08), V(cx1 - .1, ch, z0 + .16), V(cx0 + .1, ch, z0 + .16)]
    H.part(prism(cab, V(0, 0, (z1 - .08) - (z0 + .08)), top_role='o', base_role='i'), 'car', paint | {'s': (T['GLASS'], hexc('2a3640'))}, core, area_per=.9, small_v=.015, col=[((cx0, .82, z0), (cx1, ch, z1))])
    for zz in (z0 - .01, z1 - .02):   # side windows
        H.part(box(cx0 + .12, .9, zz, cx1 - .08, ch - .08, zz + .03), 'glass', {q: (T['GLASS'], hexc('2a3640')) for q in SNOW_ALL}, (T['GLASS'], hexc('8fb4c4')), weak=True, area_per=.3, small_v=.0006)
    for zz in (z0 + .25, z1 - .45):   # head + tail lights
        H.part(box(x1 - .02, .55, zz, x1 + .02, .7, zz + .2), 'glass', {q: (T['GLOWWIN'], hexc('fff2c8')) for q in SNOW_ALL}, (T['GLASS'], hexc('c8c0a8')), weak=True, area_per=.05, small_v=.0005, nbig=1)
        H.part(box(x0 - .02, .55, zz, x0 + .02, .7, zz + .2), 'glass', {q: (T['GLOWWIN'], hexc('ff3a2a')) for q in SNOW_ALL}, (T['GLASS'], hexc('a83020')), weak=True, area_per=.05, small_v=.0005, nbig=1)
    if WINTER:
        add_snow_top(H, cx0 + .12, z0 + .2, cx1 - .12, z1 - .2, ch, .2)   # the roof under a fat cap
        add_snow_top(H, x1 - .85, z0 + .1, x1 - .05, z1 - .1, .82, .12); add_snow_top(H, x0 + .05, z0 + .1, x0 + .7, z1 - .1, .82, .1)   # hood + boot
        H.part(trap_x(x0 - .2, x1 + .2, z0 - .55, z0 + .05, .45), 'snow', {q: (T['SNOW'], SNOWC) for q in SNOW_ALL}, (T['SNOW'], SNOWCUT), weak=True, area_per=1.0, small_v=.01)   # drifted against its side
def yard(name, seed, car_col, lamp_x, man_x, pile_x):
    style(HOUSETT, seed); H = House(name, seed); rng = random.Random(seed)
    snow = {q: (T['SNOW'], SNOWC) for q in SNOW_ALL}; sc = (T['SNOW'], SNOWCUT)
    add_fence(H, -5.2, -.9, 1.9); add_fence(H, .9, 5.2, 1.9)
    add_mailbox(H, 1.35, 2.45)
    add_snowman(H, man_x, .95, 1.0, rng)
    # the ploughed snowbank along the curb (a gap for the path), lumpy: segments of their own heights
    for (a0, a1) in ((-5.6, -.9), (.9, 5.6)):
        x = a0
        while x < a1 - .1:
            w = min(a1 - x, rng.uniform(.9, 1.5)); H.part(trap_x(x, x + w, 3.05, 3.95, rng.uniform(.45, .75), rng.uniform(.35, .55)), 'snow', snow, sc, weak=True, area_per=.9, small_v=.012,
                                                           col=[((x, 0, 3.15), (x + w, .45, 3.85))]); x += w
    # a ploughed pile at one end (three heaps)
    for (dx, dz, r, h) in ((0, 0, .95, .9), (.55, .35, .7, .7), (-.5, .4, .6, .55)):
        H.part(oct_frustum(pile_x + dx, 3.5 + dz, r, r * .35, 0, h), 'snow', snow, sc, weak=True, area_per=.8, small_v=.012, col=[((pile_x + dx - r * .6, 0, 3.5 + dz - r * .6), (pile_x + dx + r * .6, h * .7, 3.5 + dz + r * .6))])
    add_lamp(H, lamp_x, 4.15, -1 if lamp_x > 0 else 1)
    add_car(H, -1.2 if pile_x > 0 else 1.2, 5.45, car_col, rng)   # on the street, clear of the pile
    if WINTER: add_snow_top(H, -5.2, .05, -1.2, 1.6, 0, .09); add_snow_top(H, 1.2, .05, 5.2, 1.6, 0, .09)   # the lawns under snow (a path left clear)
    return H
def yard_1(): return yard('yard_1', 71, hexc('b8242a'), 4.6, -2.9, -4.6)
def yard_2(): return yard('yard_2', 83, hexc('2f5a8c'), -4.6, 3.0, 4.6)

# ---------------------------------------------------------------- fracture one house
GRAIN = {'x': (0.35, 1, 1), 'y': (1, 0.35, 1), 'z': (1, 1, 0.35)}

def metric_for(part, P):
    g = part['grain']
    if g is None: return (1, 1, 1)
    if g in GRAIN: return GRAIN[g]
    lo, hi = bounds(P); sz = hi - lo
    if g == 'long':
        ax = max(range(3), key=lambda i: sz[i]); m = [1, 1, 1]; m[ax] = .35; return tuple(m)
    if g == 'slope':  # roof boards run down the slope: stretch along the slab's longest horizontal-ish extent
        ax = 0 if sz.x > sz.z else 2; m = [1, 1, 1]; m[2 - ax if ax == 0 else 0] = .55; return tuple(m)
    return (1, 1, 1)

def major_area(P):
    lo, hi = bounds(P); s = sorted([hi.x - lo.x, hi.y - lo.y, hi.z - lo.z]); return s[1] * s[2], s[0]

# the piece budget, per kind (x the part's own numbers): small_v = target small-chunk volume, area = target big-chunk face area
KSV = dict(wall=2.0, roof=2.0, glass=2.2, trim=2.0, found=2.4, floor=2.0, chimney=2.0, shutter=1.6, post=1.5, door=1.6, ac=1.6, pipe=1.6, neon=2.0, sign=1.6, snow=1.4, ice=1.0, car=1.6)
KA = dict(trim=1.6, glass=1.4, found=1.3, wall=1.15, roof=1.1)
def fracture(H):
    rng = H.rng; bigs = []; smalls = []
    for pi, part in enumerate(H.parts):
        P = part['P']; A, thin = major_area(P)
        n = part['nbig'] or max(1, int(round(A / (part['area_per'] * KA.get(part['kind'], 1)) * rng.uniform(.85, 1.15))))
        M = metric_for(part, P)
        seeds = seeds_in(P, n, rng, part['cluster'] * .5) if n > 1 else []
        cl = cells(P, seeds, M, 'cut') if len(seeds) > 1 else [(0, P)]
        for _, Cb in cl:
            vb = volume(Cb)
            ns = max(2, min(18, int(round(vb / (part['small_v'] * KSV.get(part['kind'], 1)) * rng.uniform(.8, 1.25)))))
            ss = seeds_in(Cb, ns, rng, part['cluster'])
            sc = cells(Cb, ss, M, 'cut') if len(ss) > 1 else [(0, Cb)]
            b = dict(P=Cb, part=pi, vol=vb, smalls=[c for _, c in sc])
            bigs.append(b)
    print(H.name, 'parts', len(H.parts), 'big', len(bigs), 'small', sum(len(b['smalls']) for b in bigs))
    return bigs

def centroid_vol(P):
    c = poly_centroid(P); tot = 0.0; acc = V(0, 0, 0)
    for vs, _ in P:
        for i in range(1, len(vs) - 1):
            v = (vs[0] - c).dot((vs[i] - c).cross(vs[i + 1] - c)) / 6.0; g = (c + vs[0] + vs[i] + vs[i + 1]) / 4.0
            tot += v; acc = acc + g * v
    return (acc / tot) if abs(tot) > 1e-12 else c

def morton(p, lo, hi):
    def spread(v):
        v = int(max(0, min(1023, v))); r = 0
        for i in range(10): r |= ((v >> i) & 1) << (3 * i)
        return r
    q = [(p[i] - lo[i]) / max(1e-6, hi[i] - lo[i]) * 1023 for i in range(3)]
    return spread(q[0]) | (spread(q[1]) << 1) | (spread(q[2]) << 2)

def neighbours(bigs, parts):
    """two big chunks touch: a face of one lies on a face of the other (coplanar, opposite normals, overlapping) -- within a part (the Voronoi
    faces) and between parts (a wall piece on the foundation, a window frame in its hole, the roof on the wall tops)"""
    F = []
    for bi, b in enumerate(bigs):
        lo, hi = bounds(b['P']); b['lo'], b['hi'] = lo, hi
        for vs, _ in b['P']:
            n = face_normal(vs).normalized(); F.append((bi, n, n.dot(vs[0]), vs))
    # a coarse grid over the box of every chunk to find candidates
    cand = set(); cell = .6; grid = {}
    for bi, b in enumerate(bigs):
        lo, hi = b['lo'], b['hi']
        for gx in range(int(math.floor((lo.x - .03) / cell)), int(math.floor((hi.x + .03) / cell)) + 1):
            for gy in range(int(math.floor((lo.y - .03) / cell)), int(math.floor((hi.y + .03) / cell)) + 1):
                for gz in range(int(math.floor((lo.z - .03) / cell)), int(math.floor((hi.z + .03) / cell)) + 1):
                    grid.setdefault((gx, gy, gz), []).append(bi)
    for L in grid.values():
        for i in range(len(L)):
            for j in range(i + 1, len(L)):
                a, b = L[i], L[j]
                if a == b: continue
                A, B = bigs[a], bigs[b]
                if A['lo'].x > B['hi'].x + .03 or B['lo'].x > A['hi'].x + .03 or A['lo'].y > B['hi'].y + .03 or B['lo'].y > A['hi'].y + .03 or A['lo'].z > B['hi'].z + .03 or B['lo'].z > A['hi'].z + .03: continue
                cand.add((min(a, b), max(a, b)))
    nb = [set() for _ in bigs]
    for a, b in cand:
        # contact: a vertex of one within 2 cm of the other's convex volume (all face planes), both ways -- a cheap "they touch" test
        def inside(p, P, tol):
            for vs, _ in P:
                n = face_normal(vs).normalized()
                if n.dot(p) - n.dot(vs[0]) > tol: return False
            return True
        A, B = bigs[a]['P'], bigs[b]['P']
        hits = sum(1 for f in A for p in f[0] if inside(p, B, .02)) + sum(1 for f in B for p in f[0] if inside(p, A, .02))
        if hits >= 3: nb[a].add(b); nb[b].add(a)
    return nb

def uv_of(p, n, tile, fit=None):
    m = TILE_M.get(tile, 1.5)
    if abs(n.y) > .95: u, v = V(1, 0, 0), V(0, 0, 1)
    else:
        u = V(0, 1, 0).cross(n).normalized(); v = n.cross(u).normalized()
    if fit and tile in FITV:
        (u0, u1, v0, v1) = fit; h = max(1e-6, v1 - v0)
        return ((p.dot(u) - u0) / h, (p.dot(v) - v0) / h)
    if fit:
        (u0, u1, v0, v1) = fit
        return ((p.dot(u) - u0) / max(1e-6, u1 - u0), (p.dot(v) - v0) / max(1e-6, v1 - v0))
    return (p.dot(u) / m, p.dot(v) / m)

class Mesh:
    def __init__(s): s.pos, s.nrm, s.uv, s.col, s.tile, s.chunk, s.idx = [], [], [], [], [], [], []
    def face(s, vs, n, tile, colr, chunk, origin, fit, jitter=1.0):
        b = len(s.pos) // 3
        for p in vs:
            uu = uv_of(p, n, tile, fit)
            q = p - origin; s.pos += [q.x, q.y, q.z]; s.nrm += [n.x, n.y, n.z]; s.uv += [uu[0], uu[1]]
            # baked grounding: the outside darkens a little toward the ground (AO-ish), every chunk a hair different
            g = .78 + .22 * min(1.0, max(0.0, p.y / 1.4)); k = g * jitter
            s.col += [max(0, min(255, int(c * k * 255 + .5))) for c in colr] + [255]
            s.tile.append(float(tile)); s.chunk.append(float(chunk))
        for i in range(1, len(vs) - 1): s.idx += [b, b + i, b + i + 1]

def surface(part, role):
    if role == 'cut': return part['core']
    return part['mats'].get(role, part['core'])

def fit_rect(part, P, n):
    """for FIT tiles: the part's face extent in that face's own (u, v)"""
    if abs(n.y) > .95: u, v = V(1, 0, 0), V(0, 0, 1)
    else: u = V(0, 1, 0).cross(n).normalized(); v = n.cross(u).normalized()
    pts = [p for f in P for p in f[0]]
    us = [p.dot(u) for p in pts]; vs = [p.dot(v) for p in pts]
    return (min(us), max(us), min(vs), max(vs))

def emit(M, P, part, chunk, origin, rng, orig=None):
    """orig: the part's original polytope (FIT tiles measure across IT, so a broken door's pieces still show their bit of the panels)"""
    jit = rng.uniform(.93, 1.05)
    for vs, role in P:
        n = face_normal(vs).normalized(); tile, colr = surface(part, role)
        fit = fit_rect(part, orig or P, n) if (tile in FIT or tile in FITV) and role != 'cut' else None
        j = jit * (rng.uniform(.9, 1.04) if role == 'cut' else 1.0)
        M.face(vs, n, tile, colr, chunk, origin, fit, j)

def place(H):
    """(mixed styles) H.lift (m up) + H.rot90 (a quarter turn about Y): baked into every part (its faces keep their surfaces) and its collision boxes"""
    lift, rot = getattr(H, 'lift', 0.0), getattr(H, 'rot90', False)
    if not lift and not rot: return
    tf = (lambda p: V(p.z, p.y + lift, -p.x)) if rot else (lambda p: V(p.x, p.y + lift, p.z))
    for part in H.parts:
        part['P'] = [[[tf(v) for v in vs], role] for vs, role in part['P']]
        if part['col']:
            nc = []
            for a, b in part['col']:
                pts = [tf(V(x, y, z)) for x in (a[0], b[0]) for y in (a[1], b[1]) for z in (a[2], b[2])]
                nc.append(((min(q.x for q in pts), min(q.y for q in pts), min(q.z for q in pts)), (max(q.x for q in pts), max(q.y for q in pts), max(q.z for q in pts))))
            part['col'] = nc
def build(Hf):
    H = Hf(); place(H); bigs = fracture(H); rng = random.Random(7)
    # order the big chunks by a Morton code of their centre (a blast's chunks then sit in one short index range)
    for b in bigs: b['c'] = centroid_vol(b['P'])
    lo = V(min(b['c'].x for b in bigs), min(b['c'].y for b in bigs), min(b['c'].z for b in bigs)); hi = V(max(b['c'].x for b in bigs), max(b['c'].y for b in bigs), max(b['c'].z for b in bigs))
    bigs.sort(key=lambda b: morton(b['c'], lo, hi))
    nb = neighbours(bigs, H.parts)
    intact, big, small = Mesh(), Mesh(), Mesh()
    O = V(0, 0, 0)
    for part in H.parts: emit(intact, part['P'], part, 0, O, rng)
    meta_b, meta_s, sidx = [], [], 0
    for bi, b in enumerate(bigs):
        part = H.parts[b['part']]; c = b['c'] = V(round(b['c'].x, 4), round(b['c'].y, 4), round(b['c'].z, 4))
        emit(big, b['P'], part, bi, c, rng, part['P'])
        i0 = sidx; t0 = len(small.idx)
        for sP in b['smalls']:
            sc = centroid_vol(sP); sc = V(round(sc.x, 3), round(sc.y, 3), round(sc.z, 3)); emit(small, sP, part, sidx, sc, rng, part['P'])  # the json centre exactly
            slo, shi = bounds(sP)
            meta_s.append(dict(c=[round(sc.x, 3), round(sc.y, 3), round(sc.z, 3)], h=[round((shi.x - slo.x) / 2, 3), round((shi.y - slo.y) / 2, 3), round((shi.z - slo.z) / 2, 3)], b=bi))
            sidx += 1
        lo_, hi_ = b['lo'], b['hi']
        meta_b.append(dict(c=[round(c.x, 4), round(c.y, 4), round(c.z, 4)], lo=[round(lo_.x - c.x, 3), round(lo_.y - c.y, 3), round(lo_.z - c.z, 3)], hi=[round(hi_.x - c.x, 3), round(hi_.y - c.y, 3), round(hi_.z - c.z, 3)],
                           v=round(b['vol'], 5), p=b['part'], n=sorted(nb[bi]), a=1 if (lo_.y < .03 or H.parts[b['part']].get('anchor')) else 0, bb=1 if any(abs(lo_.y - y) < .04 for y in getattr(H, 'btops', [])) else 0, s0=i0, sn=sidx - i0, i0=t0, i1=len(small.idx)))
    parts = []
    for part in H.parts:
        lo_, hi_ = bounds(part['P'])
        parts.append(dict(k=part['kind'], w=1 if part['weak'] else 0, col=[[list(map(lambda q: round(q, 3), a)), list(map(lambda q: round(q, 3), b))] for a, b in (part['col'] or [])],
                          lo=[round(lo_.x, 3), round(lo_.y, 3), round(lo_.z, 3)], hi=[round(hi_.x, 3), round(hi_.y, 3), round(hi_.z, 3)]))
    allp = [p for part in H.parts for f in part['P'] for p in f[0]]
    meta = dict(name=H.name, lo=[round(min(p.x for p in allp), 3), round(min(p.y for p in allp), 3), round(min(p.z for p in allp), 3)],
                hi=[round(max(p.x for p in allp), 3), round(max(p.y for p in allp), 3), round(max(p.z for p in allp), 3)],
                parts=parts, eaves=getattr(H, 'eaves', []), wins=getattr(H, 'wins', []), porch=getattr(H, 'porch', []), chim=getattr(H, 'chim', None), blocks=[[round(v, 3) for v in b[:6]] + [b[6]] for b in getattr(H, 'blocks', [])], big=meta_b, small=meta_s, tris=dict(intact=len(intact.idx) // 3, big=len(big.idx) // 3, small=len(small.idx) // 3),
                verts=dict(intact=len(intact.pos) // 3, big=len(big.pos) // 3, small=len(small.pos) // 3))
    return H, intact, big, small, meta

# ---------------------------------------------------------------- a plain glb writer (three meshes, one primitive each, every attribute exactly as wanted)
def write_glb(path, meshes):
    bins = bytearray(); views, accs, gmeshes, nodes = [], [], [], []
    def add(data, fmt, comp, typ, count, target=None, norm=False, mm=None):
        while len(bins) % 4: bins.append(0)
        off = len(bins); bins.extend(struct.pack('<%d%s' % (len(data), fmt), *data))
        v = dict(buffer=0, byteOffset=off, byteLength=len(bins) - off)
        if target: v['target'] = target
        views.append(v); a = dict(bufferView=len(views) - 1, componentType=comp, count=count, type=typ)
        if norm: a['normalized'] = True
        if mm: a['min'], a['max'] = mm
        accs.append(a); return len(accs) - 1
    for name, M in meshes:
        n = len(M.pos) // 3
        xs, ys, zs = M.pos[0::3], M.pos[1::3], M.pos[2::3]
        attrs = dict(POSITION=add(M.pos, 'f', 5126, 'VEC3', n, 34962, mm=([min(xs), min(ys), min(zs)], [max(xs), max(ys), max(zs)])),
                     TEXCOORD_0=add(M.uv, 'f', 5126, 'VEC2', n, 34962),  # no NORMAL: every face is flat, the runtime shades flat (flatShading = screen-space derivatives) -- 12 bytes a vertex saved
                     COLOR_0=add(M.col, 'B', 5121, 'VEC4', n, 34962, norm=True), _TILE=add(M.tile, 'f', 5126, 'SCALAR', n, 34962), _CHUNK=add(M.chunk, 'f', 5126, 'SCALAR', n, 34962))
        ind = add(M.idx, 'I', 5125, 'SCALAR', len(M.idx), 34963)
        gmeshes.append(dict(name=name, primitives=[dict(attributes=attrs, indices=ind, mode=4)])); nodes.append(dict(name=name, mesh=len(gmeshes) - 1))
    while len(bins) % 4: bins.append(0)
    J = dict(asset=dict(version='2.0', generator='jax tools/fracture/houses.py'), scene=0, scenes=[dict(nodes=list(range(len(nodes))))], nodes=nodes, meshes=gmeshes,
             accessors=accs, bufferViews=views, buffers=[dict(byteLength=len(bins))])
    js = json.dumps(J, separators=(',', ':')).encode()
    while len(js) % 4: js += b' '
    with open(path, 'wb') as f:
        f.write(struct.pack('<III', 0x46546C67, 2, 12 + 8 + len(js) + 8 + len(bins)))
        f.write(struct.pack('<II', len(js), 0x4E4F534A)); f.write(js)
        f.write(struct.pack('<II', len(bins), 0x004E4942)); f.write(bins)

if __name__ == '__main__':
    os.makedirs(WORK, exist_ok=True); os.makedirs(OUT, exist_ok=True)
    want = [a for a in sys.argv[1:] if not a.startswith('-')]
    def house_gc(): return house_g(False, 'house_gc')
    for Hf in (house_a, house_b, house_c, house_g, house_gc, yard_1, yard_2):
        if want and Hf.__name__ not in want: continue
        H, intact, big, small, meta = build(Hf)
        write_glb(os.path.join(WORK, H.name + '.glb'), [('intact', intact), ('big', big), ('small', small)])
        with open(os.path.join(OUT, H.name + '.json'), 'w') as f: json.dump(meta, f, separators=(',', ':'))
        print(H.name, 'tris', meta['tris'], 'verts', meta['verts'])
