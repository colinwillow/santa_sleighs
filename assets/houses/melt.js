// THE STREET MELTS INTO THE ROOM. Where one picture is changed for another in one frame (swap.js), the old one stays on the glass a moment and goes away in the game's own dots, from the door outwards.
// const M = melt(r, cam, S.scene);  M.keep(at) just before the change (at = where in the world it opens first), M.step(dt) every frame
import * as T from 'three';
export const MELT = { time: .26, dot: 7, soft: .55 };
export function melt(r, cam, scene) {
  let tex = null, k = 1; const size = new T.Vector2(), v = new T.Vector3(), u = { a: { value: null }, k: { value: 0 }, c: { value: new T.Vector2() }, s: { value: size }, d: { value: 8 }, soft: { value: MELT.soft } }, g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3));
  const m = new T.Mesh(g, new T.ShaderMaterial({ uniforms: u, depthTest: false, depthWrite: false, transparent: true, vertexShader: 'void main(){ gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: 'precision highp float; uniform sampler2D a; uniform vec2 c,s; uniform float k,d,soft; void main(){ vec2 p=gl_FragCoord.xy; float far=length(p-c)/length(max(c,s-c)), on=clamp((k*(1.+soft)-far)/soft,0.,1.); vec2 q=mat2(.707,.707,-.707,.707)*p/d; float dotr=length(fract(q)-.5); if(dotr<on*.75) discard; gl_FragColor=vec4(texture2D(a,p/s).rgb,1.); }' }));
  m.frustumCulled = false; m.renderOrder = 1e5; m.userData.noShadow = m.userData.packed = m.userData.keep = 1; m.visible = false; m.raycast = () => { }; scene.add(m);
  return { get on() { return k < 1; }, keep(at) { r.getDrawingBufferSize(size); if (!tex || tex.image.width !== size.x || tex.image.height !== size.y) { tex?.dispose(); tex = new T.FramebufferTexture(size.x, size.y); u.a.value = tex; } m.visible = false; r.render(scene, cam); r.copyFramebufferToTexture(tex); v.copy(at).project(cam); u.c.value.set((v.x * .5 + .5) * size.x, (v.y * .5 + .5) * size.y); u.d.value = MELT.dot * r.getPixelRatio(); k = u.k.value = 0; m.visible = true; },
    step(dt) { if (k >= 1) return; k = Math.min(1, k + dt / MELT.time); u.k.value = k; if (k >= 1) m.visible = false; } };
}
