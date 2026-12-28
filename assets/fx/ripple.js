// THE RING IN THE AIR (after Cyanide's screen ring, src/03b_warp.js there): where something heavy lands, a ring runs over the picture and bends what is behind it, with a little colour pulled apart at its edge and a thin brush line on its front. No grid.
// It is a pass of its own over the finished picture, and only while a ring runs: nothing to do = one comparison a frame. Runs on the clock, so it goes on while the world stands still.
//   const R = ripple();  R.add(point, k, metres)  k 0..1 how strong   R.step(real)   R.draw(r, cam) right after the picture   R.warm = draw it once unseen
import * as T from 'three';
// life: seconds; size: metres it grows to; bend: how far it pushes the picture (share of its height); wide: how wide the band is (of its radius); split: how far the colours part; line: how much of the brush line is seen (0 since Dec 28: Colin does not like drawn rings, only the air may shiver); near: two that close (metres, seconds) are one
export const RIPPLE = { on: false, /* Dec 28: out, no ring runs over the picture any more; snow and dust fly instead */ life: .44, size: 3.4, bend: .034, wide: .42, split: .2, line: 0, near: [4, .14], most: 2 };
export function ripple() {
  const on = [], v = new T.Vector3(), size = new T.Vector2(), box = new T.Vector4(), scene = new T.Scene(), eye = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); let tex = null, warm = true;
  const u = { tC: { value: null }, uR: { value: [new T.Vector4(), new T.Vector4()] }, uK: { value: [new T.Vector4(), new T.Vector4()] }, uP: { value: new T.Vector2() }, uB: { value: box } };
  const m = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ glslVersion: T.GLSL3, uniforms: u, depthTest: false, depthWrite: false, vertexShader: 'uniform vec4 uB; void main(){ gl_Position=vec4(mix(uB.xy,uB.zw,uv),0.,1.); }',
    // uR: middle (0..1), radius and band in heights of the picture. uK: bend, line, turn
    fragmentShader: `precision highp float; uniform sampler2D tC; uniform vec4 uR[2], uK[2]; uniform vec2 uP; out vec4 o;
void main(){ vec2 s=gl_FragCoord.xy/uP, asp=vec2(uP.x/uP.y,1.), off=vec2(0.); float ink=0.; bool hit=false;
 for(int i=0;i<2;i++){ if(uK[i].x<=0.) continue; vec2 q=(s-uR[i].xy)*asp; float d=length(q)+1e-5, a=atan(q.y,q.x), wob=sin(a*5.+uK[i].z)*.5+sin(a*11.-uK[i].z*2.)*.3+sin(a*23.+uK[i].z)*.2, R=uR[i].z*(1.+wob*.022), x=(d-R)/uR[i].w; if(abs(x)>1.) continue; hit=true;
  off+=q/d/asp*sin(x*3.1416)*(1.-abs(x))*uK[i].x; float w=uR[i].w*(.05+.035*wob)*step(-.62,sin(a*3.+uK[i].z)+.25*wob); ink=max(ink,uK[i].y*smoothstep(w+1.5/uP.y,w,abs(d-R-uR[i].w*.12))); }
 if(!hit) discard; const float C=${RIPPLE.split.toFixed(3)}; vec3 c=vec3(texture(tC,s-off*(1.+C)).r,texture(tC,s-off).g,texture(tC,s-off*(1.-C)).b); o=vec4(mix(c,vec3(.97,.94,.83),ink),1.); }` }));
  m.frustumCulled = false; scene.add(m);
  return {
    get on() { return on.length > 0; },
    add(at, k = 1, metres = RIPPLE.size) { if (!RIPPLE.on || k <= 0) return; const e = on.find(x => x.t < RIPPLE.near[1] && x.p.distanceTo(at) < RIPPLE.near[0]); if (e) { e.k = Math.max(e.k, k); e.m = Math.max(e.m, metres); return; } if (on.length >= RIPPLE.most) on.shift(); on.push({ p: at.clone(), t: 0, k, m: metres, a: Math.random() * 6.28 }); },
    step(real) { for (let i = on.length; i--;) if ((on[i].t += real) >= RIPPLE.life) on.splice(i, 1); },
    draw(r, cam) {
      if (!on.length && !warm) return; r.getDrawingBufferSize(size); const w = size.x | 0, h = size.y | 0, asp = w / h, e5 = cam.projectionMatrix.elements[5]; box.set(9, 9, -9, -9); let n = 0;
      for (let i = 0; i < RIPPLE.most; i++) { const e = on[i], K = u.uK.value[i]; K.set(0, 0, 0, 0); if (!e) continue; v.copy(e.p).applyMatrix4(cam.matrixWorldInverse); const z = -v.z; if (z < .3) continue; v.applyMatrix4(cam.projectionMatrix); const x = e.t / RIPPLE.life, g = 1 - (1 - x) ** 2.4, R = Math.min(.75, e.m * (.12 + .88 * g) * e5 / z * .5), W = Math.max(.02, R * RIPPLE.wide), f = (1 - x) ** 1.3;
        u.uR.value[i].set(v.x * .5 + .5, v.y * .5 + .5, R, W); K.set(RIPPLE.bend * e.k * f, RIPPLE.line * f * Math.min(1, e.k), e.a, 0); const b = (R * 1.03 + W) * 2; box.x = Math.min(box.x, v.x - b / asp); box.y = Math.min(box.y, v.y - b); box.z = Math.max(box.z, v.x + b / asp); box.w = Math.max(box.w, v.y + b); n++; }
      box.x = Math.max(-1, box.x); box.y = Math.max(-1, box.y); box.z = Math.min(1, box.z); box.w = Math.min(1, box.w); if (warm) box.set(-1, -1, -1 + 4 / w, -1 + 4 / h); else if (!n || box.x >= box.z || box.y >= box.w) return; warm = false;
      if (!tex || tex.image.width !== w || tex.image.height !== h) { tex?.dispose(); tex = new T.FramebufferTexture(w, h); tex.minFilter = tex.magFilter = T.LinearFilter; u.tC.value = tex; } u.uP.value.set(w, h);
      const ac = r.autoClear; try { r.copyFramebufferToTexture(tex); r.autoClear = false; r.render(scene, eye); } finally { r.autoClear = ac; } } };
}
