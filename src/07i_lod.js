// ================================================================ LIGHT BODIES (LAYOUT, Dec 24, speed): friends and bots wear a light copy of their hero. The one you play keeps the full body.
// The red elf is 12,900 triangles and is drawn twice (street + shadow). Her light copy: 2,600 near, 800 from LITE.far metres on and for every shadow. Made by tools/lod/lod.mjs, which only reads the model files.
// Same bones in the same order, so every clip, gun and hold fits. One geometry and one picture for all copies of a hero; each mesh picks its part (near / far) right before it is drawn.
// A hero without a light copy, or whose file has other bones: the full body, as before. santa.lite = '0' = off. Numbers: JAX.lite
const LITE = { on: (() => { try { return localStorage.getItem('santa.lite') !== '0'; } catch (e) { return true; } })(), far: 20, ids: STOCKY.on ? [] : ['elf_red', 'elf_brown'], L: {}, n: 0, err: '' };
const _ltA = new THREE.Vector3(), _ltB = new THREE.Vector3();
async function liteLoad(id) { const url = x => './models/characters/' + id + '_light.' + x + '?v=' + BUILD;
  const [buf, img] = await Promise.all([fetch(url('bin')).then(r => { if (!r.ok) throw new Error('light body ' + r.status); return r.arrayBuffer(); }), new THREE.ImageLoader().loadAsync(url('webp'))]);
  const H = new Uint32Array(buf, 0, 4); if (H[0] !== 0x3154494c) throw new Error('light body: not one of ours'); const near = H[1] * 3, far = H[2] * 3, n = near + far, g = new THREE.BufferGeometry(); let o = 16;
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(buf, o, n * 3), 3)); o += n * 12; g.setAttribute('normal', new THREE.BufferAttribute(new Int8Array(buf, o, n * 4), 4, true)); o += n * 4;
  g.setAttribute('uv', new THREE.BufferAttribute(new Uint16Array(buf, o, n * 2), 2, true)); o += n * 4; g.setAttribute('skinIndex', new THREE.BufferAttribute(new Uint8Array(buf, o, n * 4), 4)); o += n * 4; g.setAttribute('skinWeight', new THREE.BufferAttribute(new Uint8Array(buf, o, n * 4), 4, true));
  /* three sizes of the picture and no more: smaller ones would mix neighbouring pieces */
  const half = s => { const c = document.createElement('canvas'); c.width = c.height = img.width / s; c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); return c; }, t = new THREE.CanvasTexture(half(1)); t.mipmaps = [t.image, half(2), half(4)]; t.generateMipmaps = false; t.minFilter = THREE.LinearMipmapLinearFilter; t.flipY = false; t.colorSpace = THREE.SRGBColorSpace;
  g.computeBoundingSphere(); g.computeBoundingBox(); return { g, t, near, far, bones: H[3], mats: new Map() }; }
/* the hero's own material with the light picture: same shader, so nothing new to compile */
function liteMat(L, M) { let m = L.mats.get(M); if (m) return m; const u = M.userData; M.userData = {}; try { m = M.clone(); } finally { M.userData = u; } m.userData = u; m.onBeforeCompile = M.onBeforeCompile; m.customProgramCacheKey = M.customProgramCacheKey; m.map = L.t; L.mats.set(M, m); return m; }
function litePick(L, me, far) { const r = L.g.drawRange; if (far) { r.start = L.near; r.count = L.far; } else { r.start = 0; r.count = L.near; } }
function litePut(root, L) { let body = null; root.traverse(o => { if (!body && o.isSkinnedMesh && o.material && o.material.map && o.skeleton.bones.length === L.bones) body = o; }); if (!body) return false; const full = body.geometry;
  root.traverse(o => { if (!o.isSkinnedMesh || o.geometry !== full) return; o.geometry = L.g; if (o.material && o.material.map) o.material = liteMat(L, o.material);
    o.onBeforeRender = (r, s, cam) => { _ltA.setFromMatrixPosition(o.matrixWorld); _ltB.setFromMatrixPosition(cam.matrixWorld); litePick(L, o, _ltA.distanceToSquared(_ltB) > LITE.far * LITE.far); }; o.onBeforeShadow = () => litePick(L, o, true); });
  LITE.n++; return true; }
function liteOn(root, id) { if (!LITE.on || !LITE.ids.includes(id)) return; const P = LITE.L[id] || (LITE.L[id] = { p: null, l: null }); if (P.l) { litePut(root, P.l); return; }
  (P.p || (P.p = liteLoad(id).then(l => { P.l = l; return l; }))).then(l => litePut(root, l)).catch(e => { if (!LITE.err) console.warn('[lite]', e); LITE.err = String(e && e.message || e); }); }
setTimeout(() => { if (window.JAX) window.JAX.lite = LITE; }, 0);

// WARM-UP COPIES lie at y -60 so that their shaders compile while the veil is up. Once he plays they need no drawing (userData.warmOnly); a later warmAll still shows them for its one frame.
setInterval(() => { if (selecting || WARMUP.hold) return; for (const o of scene.children) if (o.userData.warmOnly && o.visible) o.visible = false; }, 3000);
