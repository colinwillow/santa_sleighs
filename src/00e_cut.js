// ---------------------------------------------------------------- THE CUT (SANTA b101): Cyanide's cyber-only parts are not loaded (README.md "Kept / dropped").
// The names the kept parts still touch live on here as inert stand-ins: off switches (on: 0), empty lists, no-op functions, the street plane at 0.
// Generated from the parts' cross-references, then hand-set where a return value matters. Bring a part back = delete its names here + put it in PARTS.
const CZFR = [];
const UGU = { uUGH: { value: Array.from({ length: 8 }, () => new THREE.Vector4(1e9, 1e9, -1e9, -1e9)) } };
const UGHFS = 'uniform vec4 uUGH[8];\nbool ugHoleHit(vec2 p) { for (int i = 0; i < 8; i++) { vec4 r = uUGH[i]; if (p.x > r.x && p.x < r.z && p.y > r.y && p.y < r.w) return true; } return false; }\n';
const CZ = { on: 0, built: 0, body: { geometry: 0, position: 0 }, h: 0, mats: [], c: new THREE.Vector3(), bare: 0, floatBtn: 0, float: 0 };
function cubeZoneBuild() {}
function puzzleBuild() {}
function terSkip() {}
function jkUnload() {}
function bkChunkSkip() {}
function ugChunk() {}
function jkChunk() {}
const ugDeep = () => false;
function ugFloor() { return 0; }
function bkGroundAt() {}
function craneBlast() {}
function cpBlast() {}
function towerBlast() {}
function paintExplode() {}
function puzzleBlast() {}
const CZFACES = [];
function czWorld() {}
const cenBandMat = null;
const cenEyeMat = null;
function centiHurt() {}
function terKO() {}
function cpKO() {}
function terRespawn() {}
function cpRespawn() {}
function arnGrad() { return new THREE.Vector3(0, 1, 0); }
function arnSDF() { return Infinity; }
function czFlyer() {}
function ugAir() { return false; }
function craneAt() {}
var CP = { on: 0 };
function secHost() {}
function cyScore() {}
function secTick() {}
function rbgTick() {}
function secDomeAt() {}
function secUnhost() {}
function rbgQuiet() {}
function czPaint() {}
function czRoundBox() {}
const CEN = { on: 0 };
const centis = [];
function craneHurt() {}
const CR = { melee: 0 };
function lcrRemove() {}
const SFJ_VS = 'varying vec2 vU; void main(){ vU = vec2(uv.x, 1. - uv.y); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }';
var ARNCEIL = { on: 0, minV: 0 };
var ARN = { H: 0, rc: 0, g: { add: () => {} }, ax: 0, az: 0, c: { x: 0, z: 0 }, draws: 0, tris: 0, built: 0, err: 0 };
var RIDE = { tq: 0 };
var ABK = { on: 0 };
function arnLater() {}
var BCAM = null;
function jkMats() { if (JK.mat) return; JK.mat = JK.tex === false ? new THREE.MeshStandardMaterial({ color: 0x35304c, roughness: .5, metalness: .35 }) : new THREE.MeshStandardMaterial({ color: 0x9a92ae, roughness: .88, metalness: .08, map: typeof STREETTEX !== 'undefined' ? STREETTEX.walk : null });   /* (Colin, Dec 16: 'they just look like shiny blackness') the ramps take the painted sidewalk concrete, matte; RAMP TEXTURE OFF = the old */ JK.mat.name = 'jump kit';
  JK.glow = new THREE.MeshBasicMaterial({ color: new THREE.Color(.35, 2.6, 3.0), toneMapped: false }); JK.glow.name = 'jump kit lip'; JK.haz = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 1.5, .12), toneMapped: false }); JK.haz.name = 'jump kit chevrons'; }
const JK = { on: 0, tex: true, mat: null, glow: null, haz: null };
var CON = { on: 0, st: 0, err: 0 };
const CONIN = { ph: 0, want: 0, t: { toFixed: () => {} } };
const BIKE = { on: 0, city: 0, err: 0 };
const JETV = { pad: 0, err: 0, root: 0, ride: 0, _farHid: 0 };
function bkOverlaps() {}
function conOverlaps() {}
const PZ = { arm: 0, fore: 0, bar: 0 };
const RB = {};
function cubeZoneEnter() {}
const BBG = { b: 0 };
function wakeAfter() {}
function rbgStart() {}
function conTone() {}
const CONSD = { ph: 0 };
const _cw = new THREE.Vector3();
function cpMelee() {}
const JV = { sprK: 0 };
function towerShot() {}
function paintShot() {}
function cpShot() {}
function puzzleShot() {}
function cubeShot() {}
function centiShot() {}
function centiBullet() {}
function craneRopeHurt() {}
const PK = { err: 0 };
function jetPre() {}
function bikePre() {}
function bcamYaw() {}
function conPush() {}
function arnRLCam() {}
function bcamPos() {}
function arnFadeSet() {}
function arnRLLook() {}
function ugCam() {}
function bcamOwn() {}
function cpTick() {}
function terTick() {}
function craneTick() {}
function sfTick() {}
const SF = { err: 0 };
function pkTick() {}
function cubeZoneTick() {}
function updateCentipedes() {}
function puzzleTick() {}
function rubikTick() {}
function armsTick() {}
function ugTick() {}
function arnTick() {}
const HUBL = { err: 0 };
function conTick() {}
function lcrHolo() {}
function bkPuppets() {}
function bikePost() {}
function jetPost() {}
const SHAFT = { on: 0, err: 0 };
function shaftCam() {}
function spl3Frame() {}
const CZFLOAT = {};
function czFloat() {}
const SEC = { list: [] };
function bkNetOut() {}
function secLightQuiet() {}
function secArmed() {}
function cenSetOn() {}
function secMapFill() {}
const CONRV = { ph: 0 };
const CONW = { t: -1 };
const CONDM = { t: -1 };
const CONAR = { ph: 0 };
const CONDSC = { k: { toFixed: () => {} } };
const IRH = { holoLoading: 0, holo: 0 };
