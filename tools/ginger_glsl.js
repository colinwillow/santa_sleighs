/* GINGERBREAD BLOCK PAINT (lane C) -- the GLSL that swaps Cyanide's PJ block styles for textures/gingerbread/ginger_atlas.webp.
   Lane A pastes GIN + GINCODE into the src part that holds PJCODE (01_world), ahead of it, and makes pjPaint call ginPaint
   (docs/GINGERBREAD_BLOCKS.md has the exact diff). tools/ginger_preview.html imports this file, so the preview renders the same code.

   ginPaint(st, u, top, W, c, g): the PJ signature. st = block style, u = the face's 0..1 uv (image top = face top), top = 1 on an up face,
   W = world position (the per-cell hash + the toasted mottling), c = albedo out, g = glow out (pjMat adds g * PJ.glow to the emissive).
   ATLAS: 4 x 4 cells of 512 px in 2048, each a 480 px seamless face + a 16 px wrapped gutter; tile t = row * 4 + col, row 0 at the top. */
export const GIN = {
  inset: 16 / 512,
  /* PJ style -> atlas tile on a SIDE face. 0-10 are Cyanide's styles, 11-15 are new Santa styles ('pj11'...'pj15' families) */
  side: [0, 7, 6, 5, 11, 10, 15, 8, 9, 7, 7, 4, 13, 0, 14, 12],
  /* ... and on a TOP face: 12 snow, 14 sugar-dusted cookie, 4 crumb */
  top: [12, 12, 12, 12, 14, 12, 12, 12, 12, 12, 12, 4, 12, 14, 14, 12],
  /* style 0 (the plain wall) dresses a share of its cells: iced panel, swirl, snowflake (the rest plain cookie). Per-cell hash, stable */
  iced: .07, swirl: .06, flake: .06,
  toast: .22,   /* toasted mottling: world-space noise (continuous across cells), +- share of the colour */
  cell: .07,    /* per-cell brightness jitter */
  glow: .75,    /* glow texel scale (pjMat multiplies by PJ.glow, 2.4, on top) */
  k: 1.0,       /* albedo scale: lane A tunes it to the city's light (PJ grey was ~.25) */
};
const ginF = v => (+v).toFixed(4);   /* (one game module: a short top-level name would clash) */
export const GINCODE = `
uniform sampler2D uGin; uniform sampler2D uGinG;
const float GIN_SIDE[16] = float[16](${GIN.side.map(ginF).join(', ')});
const float GIN_TOP[16] = float[16](${GIN.top.map(ginF).join(', ')});
float ginH(vec3 p) { return fract(sin(dot(p, vec3(12.9898, 78.233, 37.719))) * 43758.5453); }
float ginN(vec3 p) { vec3 i = floor(p), q = fract(p); q = q * q * (3. - 2. * q);
  return mix(mix(mix(ginH(i), ginH(i + vec3(1,0,0)), q.x), mix(ginH(i + vec3(0,1,0)), ginH(i + vec3(1,1,0)), q.x), q.y),
             mix(mix(ginH(i + vec3(0,0,1)), ginH(i + vec3(1,0,1)), q.x), mix(ginH(i + vec3(0,1,1)), ginH(i + vec3(1,1,1)), q.x), q.y), q.z); }
/* the cell this fragment's face belongs to: floor of the .5 m grid, but an axis that does not change across the face (the face's own
   plane, or a voxel's cell centre) is nudged first, so a face lying exactly on a grid plane never flickers between two cells */
vec3 ginCell(vec3 W) { vec3 a = W * 2., fw = fwidth(a); return floor(a + .25 * step(fw, vec3(1e-4))); }
void ginPaint(float st, vec2 u, float top, vec3 W, inout vec3 c, out vec3 g) {
  int s = int(clamp(floor(st + .5), 0., 15.)); vec3 cid = ginCell(W); float h = ginH(cid + 17.31);
  float t = top > .5 ? GIN_TOP[s] : GIN_SIDE[s];
  if (top < .5 && (s == 0)) t = h < ${ginF(GIN.iced)} ? 1. : h < ${ginF(GIN.iced + GIN.swirl)} ? 2. : h < ${ginF(GIN.iced + GIN.swirl + GIN.flake)} ? 3. : 0.;
  vec2 o = vec2(mod(t, 4.), 3. - floor(t / 4.)), uu = clamp(u, 0., 1.);
  vec2 uv = (o + ${ginF(GIN.inset)} + uu * ${ginF(1 - 2 * GIN.inset)}) * .25;
  /* mip from the CONTINUOUS uv: a greedy voxel quad wraps u with fract(), so drop the jumps of ~1 before scaling */
  vec2 dx = dFdx(u), dy = dFdy(u); dx -= floor(dx + .5); dy -= floor(dy + .5); dx *= ${ginF((1 - 2 * GIN.inset) * .25)}; dy *= ${ginF((1 - 2 * GIN.inset) * .25)};
  c = textureGrad(uGin, uv, dx, dy).rgb;
  g = textureGrad(uGinG, uv, dx, dy).rgb * ${ginF(GIN.glow)};
  bool cookie = t < .5 || (t > .5 && t < 3.5) || t > 13.5 || (t > 12.5 && t < 13.5 && u.y < .62) || t > 9.5 && t < 10.5;
  if (cookie) c *= 1. + ${ginF(GIN.toast)} * (ginN(W * 1.7) * 2. - 1.) * .6 + ${ginF(GIN.cell)} * (h * 2. - 1.);
  c *= ${ginF(GIN.k)};
}`;
