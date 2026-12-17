// POWER ORBS + SIGNATURE BLASTS (his, build 64: "little power-up balls... designing the visual around what they do when they explode... like
// Rocket League goal explosions... noise on balls, cheap, using the shader"). Everything here is a NOISE BALL: an icosphere whose surface is
// pushed in and out along its normals by animated 3D simplex noise, coloured across two tones by the same noise, rim-lit (fresnel), additive
// and over-bright so the bloom catches it. The kinds:
//   PLASMA  (cyan / magenta, x3): a boiling plasma sphere that swells to the blast edge and tears apart, a shock ring on the ground
//   CLUSTER (gold / hot pink, x2): a small pop that throws five bomblets, each its own firework star burst
//   VORTEX  (violet / mint, x1): pulls everything in for a beat inside a spinning wire icosahedron, then a geometric shard blast
import * as THREE from 'three';

export const ORB_KINDS = {
  plasma: { name: 'PLASMA', a: 0x36f4ff, b: 0xff3ad2, charges: 3, R: 3.6 },
  cluster: { name: 'CLUSTER', a: 0xffc23a, b: 0xff3a7a, charges: 2, R: 1.6 },
  vortex: { name: 'VORTEX', a: 0x9a5cff, b: 0x5fffc8, charges: 1, R: 4.4 },
};

const NOISE = `
vec3 mod289(vec3 x){return x-floor(x*(1./289.))*289.;} vec4 mod289(vec4 x){return x-floor(x*(1./289.))*289.;}
vec4 permute(vec4 x){return mod289(((x*34.)+1.)*x);} vec4 taylorInvSqrt(vec4 r){return 1.79284291400159-.85373472095314*r;}
float snoise(vec3 v){ const vec2 C=vec2(1./6.,1./3.); const vec4 D=vec4(0.,.5,1.,2.);
  vec3 i=floor(v+dot(v,C.yyy)); vec3 x0=v-i+dot(i,C.xxx); vec3 g=step(x0.yzx,x0.xyz); vec3 l=1.-g; vec3 i1=min(g.xyz,l.zxy); vec3 i2=max(g.xyz,l.zxy);
  vec3 x1=x0-i1+C.xxx; vec3 x2=x0-i2+C.yyy; vec3 x3=x0-D.yyy; i=mod289(i);
  vec4 p=permute(permute(permute(i.z+vec4(0.,i1.z,i2.z,1.))+i.y+vec4(0.,i1.y,i2.y,1.))+i.x+vec4(0.,i1.x,i2.x,1.));
  float n_=.142857142857; vec3 ns=n_*D.wyz-D.xzx; vec4 j=p-49.*floor(p*ns.z*ns.z); vec4 x_=floor(j*ns.z); vec4 y_=floor(j-7.*x_);
  vec4 x=x_*ns.x+ns.yyyy; vec4 y=y_*ns.x+ns.yyyy; vec4 h=1.-abs(x)-abs(y); vec4 b0=vec4(x.xy,y.xy); vec4 b1=vec4(x.zw,y.zw);
  vec4 s0=floor(b0)*2.+1.; vec4 s1=floor(b1)*2.+1.; vec4 sh=-step(h,vec4(0.)); vec4 a0=b0.xzyw+s0.xzyw*sh.xxyy; vec4 a1=b1.xzyw+s1.xzyw*sh.zzww;
  vec3 p0=vec3(a0.xy,h.x); vec3 p1=vec3(a0.zw,h.y); vec3 p2=vec3(a1.xy,h.z); vec3 p3=vec3(a1.zw,h.w);
  vec4 norm=taylorInvSqrt(vec4(dot(p0,p0),dot(p1,p1),dot(p2,p2),dot(p3,p3))); p0*=norm.x; p1*=norm.y; p2*=norm.z; p3*=norm.w;
  vec4 m=max(.6-vec4(dot(x0,x0),dot(x1,x1),dot(x2,x2),dot(x3,x3)),0.); m=m*m;
  return 42.*dot(m*m,vec4(dot(p0,x0),dot(p1,x1),dot(p2,x2),dot(p3,x3))); }`;

// the noise ball: uAmp = how far the surface boils, uFreq = how fine, uTear = cut holes where the noise is low (a ball tearing apart)
export function noiseBallMat(a, b, o = {}) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, side: o.side ?? THREE.FrontSide,
    uniforms: { uT: { value: Math.random() * 10 }, uAmp: { value: o.amp ?? .25 }, uFreq: { value: o.freq ?? 2.2 }, uSpeed: { value: o.speed ?? .8 },
      uA: { value: new THREE.Color(a) }, uB: { value: new THREE.Color(b) }, uGlow: { value: o.glow ?? 1.6 }, uFade: { value: 1 }, uTear: { value: 0 } },
    vertexShader: NOISE + `
      uniform float uT, uAmp, uFreq, uSpeed; varying float vN; varying vec3 vNrm, vView;
      void main(){ vec3 p = position; float n = snoise(normalize(p) * uFreq + vec3(0., uT * uSpeed, uT * uSpeed * .6));
        float n2 = snoise(normalize(p) * uFreq * 2.3 - vec3(uT * uSpeed * 1.3)); vN = n * .7 + n2 * .3;
        p += normal * vN * uAmp; vec4 mv = modelViewMatrix * vec4(p, 1.); vView = -mv.xyz; vNrm = normalize(normalMatrix * normal);
        gl_Position = projectionMatrix * mv; }`,
    fragmentShader: `
      uniform vec3 uA, uB; uniform float uGlow, uFade, uTear; varying float vN; varying vec3 vNrm, vView;
      void main(){ float fr = pow(max(0., 1. - abs(dot(normalize(vNrm), normalize(vView)))), 2.2);
        float k = smoothstep(-.5, .6, vN); vec3 c = mix(uA, uB, k);
        if (vN < uTear * 1.6 - .8) discard;                          // tearing: the low-noise skin goes first
        float a = (.25 + .75 * fr + .35 * smoothstep(.2, .7, vN)) * uFade;
        gl_FragColor = vec4(c * uGlow * (.6 + fr * 1.4), a); }`,
  });
}

const ICO = new THREE.IcosahedronGeometry(1, 4), ICO_LO = new THREE.IcosahedronGeometry(1, 2);
// a pickup orb: a calm noise ball with a bright inner core, bobbing
export function makeOrb(kind) {
  const K = ORB_KINDS[kind], g = new THREE.Group();
  const shell = new THREE.Mesh(ICO, noiseBallMat(K.a, K.b, { amp: .12, freq: 2.6, speed: .9, glow: 1.4 })); shell.scale.setScalar(.34);
  const core = new THREE.Mesh(ICO_LO, noiseBallMat(K.b, K.a, { amp: .2, freq: 3.5, speed: 1.6, glow: 2.2 })); core.scale.setScalar(.16);
  g.add(shell, core); g.userData = { kind, shell, core };
  return g;
}
export function tickOrb(g, t) {
  const { shell, core } = g.userData; shell.material.uniforms.uT.value = t; core.material.uniforms.uT.value = t * 1.3;
  shell.rotation.y = t * .6; core.rotation.x = t * 1.1; g.children.forEach(c => c.position.y = Math.sin(t * 2) * .08);
}

// ---------------------------------------------------------------- the blasts: each returns { update(dt) -> alive, dispose() }
const FX = [];
export function updateFX(dt) { for (let i = FX.length - 1; i >= 0; i--) if (!FX[i].update(dt)) { FX[i].dispose(); FX.splice(i, 1); } }
function add(scene, fx) { FX.push(fx); return fx; }

function shockRing(scene, p, col, R, life = .55) {
  const m = new THREE.Mesh(new THREE.RingGeometry(.86, 1, 64), new THREE.MeshBasicMaterial({ color: col, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
  m.rotation.x = -Math.PI / 2; m.position.copy(p); m.position.y += .05; scene.add(m); let t = 0;
  return add(scene, { update(dt) { t += dt; const u = t / life; m.scale.setScalar(.3 + R * (1 - (1 - u) * (1 - u))); m.material.opacity = 1 - u; return u < 1; }, dispose() { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } });
}
// sparks: a burst of short bright streaks (one Points cloud with its own velocities, gravity, fade)
function sparks(scene, p, cols, n, speed, life, grav = 9, size = .22) {
  const pos = new Float32Array(n * 3), col = new Float32Array(n * 3), vel = []; const c = new THREE.Color();
  for (let i = 0; i < n; i++) { pos.set([p.x, p.y, p.z], i * 3); const d = new THREE.Vector3().randomDirection(); d.y = Math.abs(d.y) * .8 + .2;
    vel.push(d.multiplyScalar(speed * (.5 + Math.random() * .7))); c.set(cols[i % cols.length]).multiplyScalar(2.2); col.set([c.r, c.g, c.b], i * 3); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const m = new THREE.Points(g, new THREE.PointsMaterial({ size, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, sizeAttenuation: true }));
  scene.add(m); let t = 0;
  return add(scene, { update(dt) { t += dt; for (let i = 0; i < n; i++) { const v = vel[i]; v.y -= grav * dt; v.multiplyScalar(Math.exp(-1.6 * dt)); pos[i * 3] += v.x * dt; pos[i * 3 + 1] += v.y * dt; pos[i * 3 + 2] += v.z * dt; }
    g.attributes.position.needsUpdate = true; m.material.opacity = Math.max(0, 1 - t / life); return t < life; }, dispose() { scene.remove(m); g.dispose(); m.material.dispose(); } });
}
// a growing / tearing noise ball
function blastBall(scene, p, a, b, R, life, o = {}) {
  const m = new THREE.Mesh(ICO, noiseBallMat(a, b, { amp: o.amp ?? .35, freq: o.freq ?? 2.4, speed: o.speed ?? 2.5, glow: o.glow ?? 2.4, side: THREE.DoubleSide }));
  m.position.copy(p); scene.add(m); let t = 0; const U = m.material.uniforms;
  return add(scene, { update(dt) { t += dt; const u = Math.min(1, t / life), e = 1 - (1 - u) * (1 - u) * (1 - u);
    m.scale.setScalar(.2 + R * e); U.uT.value += dt; U.uAmp.value = (o.amp ?? .35) * (1 + u * 2.5); U.uTear.value = Math.max(0, (u - .35) / .65); U.uFade.value = 1 - u * u;
    m.rotation.y += dt * (o.spin ?? 1); return u < 1; }, dispose() { scene.remove(m); m.material.dispose(); } });
}

// PLASMA: a white-hot core flash, the boiling plasma sphere tearing at the blast edge, a cyan shock ring, magenta / cyan sparks
export function plasmaBlast(scene, p) {
  const K = ORB_KINDS.plasma;
  blastBall(scene, p, K.a, K.b, K.R, .75, { amp: .3, freq: 2.2, speed: 3 });
  blastBall(scene, p, 0xffffff, K.a, K.R * .45, .35, { amp: .15, freq: 4, glow: 3 });
  shockRing(scene, p.clone().setY(p.y - .15), K.a, K.R * 1.15, .5);
  sparks(scene, p, [K.a, K.b, 0xffffff], 70, 13, .9, 6);
}
// one firework star: a bright pop and a sphere of coloured streaks that sag and twinkle out
export function fireworkStar(scene, p, cols) {
  blastBall(scene, p, cols[0], cols[1], 1.4, .4, { amp: .4, freq: 3, glow: 3 });
  sparks(scene, p, cols, 46, 9, 1.1, 5, .18);
}
// the cluster's first pop (the bomblets themselves are thrown by the game)
export function clusterPop(scene, p) { const K = ORB_KINDS.cluster; blastBall(scene, p, K.a, K.b, 1.2, .3, { amp: .3, glow: 2.6 }); sparks(scene, p, [K.a, K.b], 24, 7, .5, 9); }
// VORTEX, phase 1 (the pull): a spinning wire icosahedron that shrinks while rings collapse inward; phase 2 (the blast): shards + ball
export function vortexPull(scene, p, dur) {
  const K = ORB_KINDS.vortex;
  const wire = new THREE.LineSegments(new THREE.WireframeGeometry(new THREE.IcosahedronGeometry(1, 1)), new THREE.LineBasicMaterial({ color: new THREE.Color(K.b).multiplyScalar(2.2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
  const core = new THREE.Mesh(ICO, noiseBallMat(K.a, K.b, { amp: .35, freq: 3, speed: 4, glow: 2.6 }));
  wire.position.copy(p); core.position.copy(p); scene.add(wire, core); let t = 0;
  const rings = []; for (let i = 0; i < 3; i++) { const r = new THREE.Mesh(new THREE.TorusGeometry(1, .025, 6, 48), new THREE.MeshBasicMaterial({ color: new THREE.Color(K.a).multiplyScalar(2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }));
    r.position.copy(p); r.rotation.set(Math.random() * 3, Math.random() * 3, 0); scene.add(r); rings.push(r); }
  return add(scene, { update(dt) { t += dt; const u = Math.min(1, t / dur);
    wire.rotation.x += dt * (2 + u * 9); wire.rotation.y += dt * (3 + u * 12); wire.scale.setScalar(2.6 * (1 - u * .8));
    core.scale.setScalar(.35 + u * .45); core.material.uniforms.uT.value += dt * (1 + u * 3);
    rings.forEach((r, i) => { r.scale.setScalar(K.R * (1 - ((u + i / 3) % 1))); r.rotation.z += dt * (4 + i * 2); r.material.opacity = (u + i / 3) % 1; });
    return u < 1; }, dispose() { scene.remove(wire, core, ...rings); wire.geometry.dispose(); wire.material.dispose(); core.material.dispose(); rings.forEach(r => { r.geometry.dispose(); r.material.dispose(); }); } });
}
export function vortexBlast(scene, p) {
  const K = ORB_KINDS.vortex;
  blastBall(scene, p, K.a, K.b, K.R, .8, { amp: .5, freq: 1.6, speed: 2, spin: 3 });
  shockRing(scene, p.clone().setY(p.y - .2), K.b, K.R * 1.2, .6); shockRing(scene, p.clone().setY(p.y - .1), K.a, K.R * .8, .45);
  // the geometric shards: flat triangles flung out spinning
  const n = 26, tri = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, .32, 0), new THREE.Vector3(-.2, -.16, 0), new THREE.Vector3(.2, -.16, 0)]);
  const shards = []; for (let i = 0; i < n; i++) { const s = new THREE.Mesh(tri, new THREE.MeshBasicMaterial({ color: new THREE.Color(i % 2 ? K.a : K.b).multiplyScalar(2), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false, side: THREE.DoubleSide }));
    s.position.copy(p); const d = new THREE.Vector3().randomDirection(); d.y = Math.abs(d.y) * .7 + .15; s.userData = { v: d.multiplyScalar(9 + Math.random() * 8), w: new THREE.Vector3().randomDirection().multiplyScalar(14) }; scene.add(s); shards.push(s); }
  let t = 0;
  add(scene, { update(dt) { t += dt; for (const s of shards) { const { v, w } = s.userData; v.y -= 8 * dt; v.multiplyScalar(Math.exp(-1.2 * dt)); s.position.addScaledVector(v, dt); s.rotation.x += w.x * dt; s.rotation.y += w.y * dt; s.material.opacity = Math.max(0, 1 - t / 1.1); } return t < 1.1; },
    dispose() { for (const s of shards) { scene.remove(s); s.material.dispose(); } tri.dispose(); } });
  sparks(scene, p, [K.a, K.b, 0xffffff], 50, 11, .8, 4);
}
