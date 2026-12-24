// ================================================================ SPEED TEST, the shader half (docs/areas/speedtest.md). Runs only on index.html?speedtest=1: two switches inside the lit
// materials, so snow on things and lights of zero strength can be turned off without building a single shader anew. Must stand before any material is compiled.
const SPTU = new Float32Array(4);
if (window.SPEEDTEST && SNOWC.on) { const C = THREE.ShaderChunk; for (const k of ['standard', 'physical']) Object.assign(THREE.ShaderLib[k].uniforms, { uSpT: { value: SPTU } });
  C.common += '\n#ifdef STANDARD\nuniform highp vec4 uSpT;\n#define SPTLIT ( uSpT.y < .5 || directLight.color.r + directLight.color.g + directLight.color.b > 0.0 )\n#else\n#define SPTLIT true\n#endif\n';
  C.project_vertex = C.project_vertex.replace('vSnK = 1.0;', 'vSnK = uSpT.x > .5 ? 0.0 : 1.0;'); C.lights_fragment_begin = C.lights_fragment_begin.replace(/RE_Direct\( directLight/g, 'if ( SPTLIT ) RE_Direct( directLight'); }
