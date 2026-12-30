import * as THREE from 'three';
import { gunzipSync } from 'fflate';
import { makeMaterials, MAT, MATW, uni } from './core.js';
import { Game } from './game.js';
import { Glass, Thumb } from './glass.js';
import { Reflector } from 'three/examples/jsm/objects/Reflector.js';
const $ = i => document.getElementById(i), c = $('c'), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, PI = Math.PI;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t;
/* kamers: f = verdieping, r = [x0,x1,z0,z1], e = oogpunt, k = kijkpunt [x,y,z] boven de vloer */
const FY = [.12, 3.1, 6.1], K = [
  { id: 'woon', n: 'Woonkamer', f: 0, r: [.3, 6.3, 6.4, 10.3], e: [1.0, 6.95], k: [4.75, .65, 8.6], l: [2.6, 8.3] },
  { id: 'eet', n: 'Eethoek', f: 0, r: [.3, 2.92, .3, 6.4], e: [2.45, 5.6], k: [1.35, .95, 1.6], l: [1.5, 2.6] },
  { id: 'keuken', n: 'Keuken', f: 0, r: [2.92, 6.3, .3, 2.92], e: [2.35, .75], k: [5.6, 1.0, 2.2], l: [4.7, 1.5], u: { e: [2.3, -.35], k: [5.2, .95, 2.0], r: [2.92, 6.3, -.9, 2.92] } },
  { id: 'hal', n: 'Hal', f: 0, r: [4.02, 6.3, 4.68, 6.3], e: [6.05, 5.3], k: [4.2, 1.15, 5.25], l: [5.1, 5.4], all: 1 },
  { id: 'toilet', n: 'Toilet', f: 0, r: [5.25, 6.3, 3.05, 4.57], e: [5.95, 4.45], k: [5.65, .55, 3.2], l: [5.75, 3.8] },
  { id: 'slaap1', n: 'Slaapkamer 1', f: 1, r: [.3, 3.25, .3, 4.25], e: [1.15, 3.95], k: [2.6, .75, 1.75], l: [1.9, 2.2] },
  { id: 'bad', n: 'Badkamer', f: 1, r: [3.35, 6.2, .43, 2.85], e: [4.02, 1.32], k: [5.6, .45, 1.62], l: [4.8, 1.6] },
  { id: 'kind', n: 'Kinderkamer', f: 1, r: [.3, 3.25, 6.07, 10.3], e: [2.15, 6.35], k: [1.5, .75, 9.4], l: [1.75, 8.4] },
  { id: 'slaap3', n: 'Slaapkamer 3', f: 1, r: [3.35, 6.3, 6.07, 10.3], e: [4.75, 6.3], k: [4.85, .75, 9.4], l: [4.85, 8.4] },
  { id: 'overloop', n: 'Overloop', f: 1, r: [1.85, 6.3, 4.62, 5.97], e: [2.2, 5.5], k: [5.8, .9, 4.6], l: [4.1, 5.35], all: 1 },
  { id: 'gym', n: 'Homegym', f: 2, r: [.3, 6.3, 2.4, 7.35], e: [5.0, 4.95], k: [2.0, .8, 5.9], l: [2.9, 5.6], all: 1 },
  { id: 'werk', n: 'Werkkamer', f: 2, r: [.3, 6.3, 7.45, 10.3], e: [4.5, 7.75], k: [2.3, .75, 9.6], l: [3.2, 8.9], all: 1 },
  { id: 'was', n: 'Was en techniek', f: 2, r: [.3, 6.3, .3, 2.29], e: [3.3, 2.1], k: [1.6, .7, .4], l: [2.4, 1.3], all: 1 }];
let game = null; const S = { view: 'huis', room: null, back: 'pui', night: false, n: 0 }; let tour = 0;

/* ---------- renderer ---------- */
THREE.ShaderChunk.tonemapping_pars_fragment = THREE.ShaderChunk.tonemapping_pars_fragment.replace('vec3 CustomToneMapping( vec3 color ) { return color; }', 'vec3 CustomToneMapping( vec3 color ) { vec3 c = AgXToneMapping( color ); c = mix( vec3( dot( c, vec3( .2126, .7152, .0722 ) ) ), c, 1.28 ); return clamp( pow( max( c, 0. ), vec3( 1.14 ) ) * 1.06, 0., 1. ); }');
const R = new THREE.WebGLRenderer({ canvas: c, antialias: true, powerPreference: 'high-performance' });
R.setPixelRatio(Math.min(devicePixelRatio, 2)); R.toneMapping = THREE.CustomToneMapping; R.shadowMap.enabled = true; R.shadowMap.type = THREE.PCFSoftShadowMap; R.shadowMap.autoUpdate = false;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1, .06, 320), H = new THREE.Group(); scene.add(H);
const sun = new THREE.DirectionalLight(new THREE.Color(1, .9, .74), 5.5); { const d = new THREE.Vector3(-.40, .62, .68).normalize(), T = new THREE.Vector3(5, 2, 5); sun.position.copy(T).addScaledVector(d, 40); sun.target.position.copy(T); Object.assign(sun.shadow.camera, { left: -13, right: 13, top: 13, bottom: -13, near: 5, far: 75 }); sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0003; sun.shadow.normalBias = .025; sun.shadow.radius = 2; sun.castShadow = true; } scene.add(sun, sun.target);
const skyU = { a: { value: new THREE.Color() }, b: { value: new THREE.Color() }, s: { value: 1 } };
const sky = new THREE.Mesh(new THREE.SphereGeometry(120, 32, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, uniforms: skyU, vertexShader: 'varying vec3 d;void main(){d=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec3 d;uniform vec3 a,b;uniform float s;void main(){gl_FragColor=vec4(mix(a,b,pow(clamp(d.y,0.,1.),.55))*s,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); sky.renderOrder = -1; scene.add(sky);
const pm = new THREE.PMREMGenerator(R); let envs = {};

/* ---------- model uitpakken ---------- */
const P = {}, OK = { std: ['', 'std', 'nouit'], pui: ['', 'pui', 'nouit'], uit: ['', 'uit'] }, meshes = [], blob = [];
let mirrors = [];
const tick = () => new Promise(r => setTimeout(r, 16)), prog = v => $('laden').querySelector('i').style.setProperty('--p', v + '%');
function unpack() {
  const meta = JSON.parse($('meta').textContent), s = atob($('data').textContent), z = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) z[i] = s.charCodeAt(i); $('data').remove(); const raw = gunzipSync(z);
  for (const m of meta) { let o = m.o; const rd = n => { const a = new Int32Array(n); let v = 0; for (let i = 0; i < n; i++) { const q = raw[o + i] | raw[o + n + i] << 8 | raw[o + 2 * n + i] << 16; v += q >>> 1 ^ -(q & 1); a[i] = v; } o += 3 * n; return a; }, V = m.v;
    const p = new Float32Array(V * 3), n = new Int8Array(V * 4), u = new Float32Array(V * 2); for (let k = 0; k < 3; k++) { const a = rd(V); for (let i = 0; i < V; i++) p[i * 3 + k] = m.pm[k] + a[i] / 65535 * m.ps[k]; } for (let k = 0; k < 3; k++) { const a = rd(V); for (let i = 0; i < V; i++) n[i * 4 + k] = a[i]; } for (let k = 0; k < 2; k++) { const a = rd(V); for (let i = 0; i < V; i++) u[i * 2 + k] = m.um[k] + a[i] / 65535 * m.us[k]; }
    const ix = rd(m.i), gi = {}; let prev = null; for (const st of m.s) { const g = new Uint16Array(V * 4); for (let k = 0; k < 4; k++) { const a = rd(V); for (let i = 0; i < V; i++) g[i * 4 + k] = a[i] + (prev ? prev[i * 4 + k] : 0); } prev = g; gi[st] = g; }
    for (const st in gi) { gi[st] = new THREE.BufferAttribute(gi[st].map(v => Math.round(v / 1023 * 65535)), 4, true); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.BufferAttribute(n, 4, true)); g.setAttribute('uv', new THREE.BufferAttribute(u, 2)); g.setIndex(new THREE.BufferAttribute(V > 65535 ? new Uint32Array(ix) : new Uint16Array(ix), 1)); g.setAttribute('aG', gi[m.s[0]]); g.computeBoundingSphere(); g.computeBoundingBox();
    const mat = (/^[wf]\d/.test(m.p) ? MATW : MAT)[m.m], d = mat.userData, me = new THREE.Mesh(g, mat); me.castShadow = !d.op && !d.glow; me.receiveShadow = !d.glow; if (d.op) me.renderOrder = d.glass ? 3 : 2; me.userData = { gi, mat: m.m }; if (m.m === 'mirror') { me.visible = false; } const G = P[m.p] ||= new THREE.Group(); G.add(me); H.add(G); meshes.push(me); }
}
function addMirrors() { // echte spiegeling in badkamer en toilet
  const mk = (w, h, x, y, z, ry, part) => { const m = new Reflector(new THREE.PlaneGeometry(w, h), { textureWidth: 640, textureHeight: Math.round(640 * h / w), color: 0xb8bdbd }); m.position.set(x, y, z); m.rotation.y = ry; m.visible = false; H.add(m); mirrors.push([m, part]); };
  mk(1.18, .78, 3.378, 4.75, 1.27, PI / 2, 'bad'); mk(.36, .6, 5.275, 1.62, 4.17, PI / 2, 'toilet');
}
/* ---------- zichtbaarheid en licht ---------- */
const base = p => p.split('@')[0], tag = p => p.split('@')[1] || '';
const fl = b => b === 'rw' || b === 're' ? 3 : /^[cdf]?\d/.test(b) ? +b.replace(/[cdf]/, '')[0] : b[0] === 'w' ? +b[1] : -1;
function vis() {
  const v = S.view, room = S.room && !fly.on; const all = !S.room ? false : S.room.all, f = S.view === 'huis' ? -1 : +v;
  const ca = new THREE.Vector3().subVectors(cam.position, orb.t), lo = ca.y / ca.length() < .985, dir = { n: -ca.z, s: ca.z, e: ca.x, w: -ca.x }, m = .12 * ca.length();
  for (const p in P) { const b = base(p), g = P[p]; let on = OK[S.back].includes(tag(p)); if (on && b[0] === 'd' && game?.on) on = false; if (on) { const q = fl(b);
    if (v === 'huis') on = true; else if (game?.on) on = q === f ? b[0] !== 'c' : b === 'garden' || b === 'shed' || (b === 'shedroof' && f > 0) || (q >= 0 && q < f && (q === f - 1 || b[0] === 'w' || b[0] === 'c'));
    else if (room) on = base(p) === 'garden' || b.startsWith('shed') || all || q === f || (q === 3 && f === 2);
    else { on = q === f && b[0] !== 'c'; if (b === 'shed') on = f === 0 && !(lo && ca.x > 0); if (on && b[0] === 'w') { const s = b[2]; if (lo && dir[s] > m) on = false; } } }
    g.visible = on; }
  for (const [m, id] of mirrors) m.visible = !!room && S.room.id === id;
  sky.visible = v === 'huis' || !!room || !!game?.on;
}
let shadowDirty = true;
function shadow() { if (!shadowDirty) return; shadowDirty = false; const sv = meshes.map(m => m.visible), pv = Object.values(P).map(g => g.visible); for (const p in P) P[p].visible = OK[S.back].includes(tag(p)); const cp = cam.position.clone(), cq = cam.quaternion.clone(); const t = new THREE.WebGLRenderTarget(4, 4); cam.position.set(0, 500, 0); cam.lookAt(0, 900, 1); cam.updateMatrixWorld(); R.shadowMap.needsUpdate = true; R.setRenderTarget(t); const sk = sky.visible; sky.visible = false; const mv = mirrors.map(m => m[0].visible); mirrors.forEach(m => m[0].visible = false); R.render(scene, cam); R.setRenderTarget(null); t.dispose(); sky.visible = sk; mirrors.forEach((m, i) => m[0].visible = mv[i]); cam.position.copy(cp); cam.quaternion.copy(cq); Object.values(P).forEach((g, i) => g.visible = pv[i]); meshes.forEach((m, i) => m.visible = sv[i]); }
const lampC = new THREE.Color(1, .77, .53), mean = {};
function luma(key, f, r) { // gemiddelde lichtsterkte van een ruimte, voor de belichting
  const k = key + S.back; if (mean[k]) return mean[k]; let d = 0, l = 0, n = 0; for (const p in P) { if (fl(base(p)) !== f || !OK[S.back].includes(tag(p))) continue; for (const m of P[p].children) { const D = MAT[m.userData.mat].userData; if (D.ext || D.op || D.glow || D.c === '#2b2d31') continue; const a = m.geometry.attributes.position.array, g = (m.userData.gi[S.back] || Object.values(m.userData.gi)[0]).array; for (let i = 0; i < a.length / 3; i += 7) { if (r && (a[i * 3] < r[0] || a[i * 3] > r[1] || a[i * 3 + 2] < r[2] || a[i * 3 + 2] > r[3])) continue; const q = v => { v /= 65535; return Math.sqrt(v * v * 9 + .002); }; d += q(g[i * 4 + 1]); l += q(g[i * 4 + 3]); n++; } } }
  return mean[k] = [Math.pow(d / n, 2), Math.pow(l / n, 2)]; }
let expo = 1, outK = 1; const DIM = { hal: .8, toilet: 1, overloop: .8, bad: .6, gym: .8, was: 1, werk: .5, keuken: .4 };
const cA = new THREE.Color(), cB = new THREE.Color();
function light() { // n loopt van 0 (overdag) naar 1 (avond); daglicht en lampen zijn apart doorgerekend en worden hier gemengd
  const n = S.n, d = Math.pow(1 - n, 2.2), out = S.view === 'huis', room = S.room && !fly.on, dim = out ? 0 : room ? (DIM[S.room.id] || .22) : .6, lit = Math.max(dim * (1 - n), Math.min(1, n * 1.5)), warm = Math.sin(Math.min(1, n * 1.35) * PI) * .5;
  uni.uDay.value.setRGB(mix(.013, 1, d) * (1 + warm * .25), mix(.017, 1, d) * (1 - warm * .05), mix(.032, 1, d) * (1 - warm * .3)); if (out) uni.uDay.value.multiplyScalar(1 + 3.5 * n * n); cA.setRGB(1, .86, .7).lerp(lampC, n); uni.uLamp.value.copy(cA).multiplyScalar(lit); uni.uAmb.value = out || room ? 0 : .02 * (1 - n);
  sun.intensity = 5.5 * Math.max(0, 1 - n * 1.5); sun.color.setRGB(1, .9 - warm * .35, .74 - warm * .6);
  skyU.a.value.set('#dfe9f0').lerp(cB.set('#f0b98a'), warm * 1.3).lerp(cB.set('#4a4f6b'), n * n); skyU.b.value.set('#5f9ad6').lerp(cB.set('#0d1428'), n);
  const lm = out ? null : room ? luma(S.room.id, S.room.f, roomDef(S.room).r) : luma('f' + S.view, +S.view), sk = mix(.05, 1, d);
  if (out) { expo = mix(.8, 2.4, n); outK = 1; skyU.s.value = mix(1.75, .10, Math.sqrt(n)); }
  else { const e = lm[0] * mix(.015, 1, d) + lit * lm[1] * .8; expo = clamp(mix(game?.on ? 1.42 : 1.75, 1.35, n) / Math.pow(e, .8), .8, 14); outK = mix(clamp((room ? 1.7 : 1.0) / expo, .08, 1), 1, n * n); skyU.s.value = mix(1.9 / expo, .06, Math.sqrt(n)); }
  uni.uOut.value = outK * (game?.on ? 1.15 : 1); R.toneMappingExposure = expo; const gl = mix(out ? .1 : 1.6, 9, n) / expo; for (const M of [MAT, MATW]) { M.glow.emissiveIntensity = gl; M.shade.emissiveIntensity = gl * .35; M.glass.opacity = out ? mix(.42, .12, n) : .08; }
  S.night = n > .5; R.setClearColor(cA.set('#e3e6e8').lerp(cB.set('#15181c'), n), 1); document.documentElement.toggleAttribute('data-avond', S.night); $('maan').setAttribute('aria-pressed', S.night); $('izon').toggleAttribute('hidden', !S.night); $('imaan').toggleAttribute('hidden', S.night); $('uur').value = n * 100; $('uur').style.setProperty('--w', n * 100 + '%');
}
function env() { // spiegeling: buitenlucht, of een opname vanuit de kamer zelf
  const room = S.room && !fly.on, key = (S.view === 'huis' ? 'huis' : room ? S.room.id + S.back : 'pop') + S.n.toFixed(game?.on ? 1 : 2); if (!envs[key]) {
    const ks = Object.keys(envs).filter(k => k !== 'basis' && envs[k].texture !== scene.environment); if (ks.length > 7) { envs[ks[0]].dispose(); delete envs[ks[0]]; }
    if (room) { scene.environment = envs['basis'].texture; scene.environmentIntensity = .15; const rt = new THREE.WebGLCubeRenderTarget(128, { type: THREE.HalfFloatType, generateMipmaps: false }), cc = new THREE.CubeCamera(.05, 150, rt), r = S.room.r; cc.position.set((r[0] + r[1]) / 2, FY[S.room.f] + 1.5, (r[2] + r[3]) / 2); const mv = mirrors.map(m => m[0].visible); mirrors.forEach(m => m[0].visible = false); cc.update(R, scene); mirrors.forEach((m, i) => m[0].visible = mv[i]); envs[key] = pm.fromCubemap(rt.texture); rt.dispose(); }
    else { const s = new THREE.Scene(); if (S.view === 'huis') { const k = sky.clone(); s.add(k); const g = new THREE.Mesh(new THREE.CircleGeometry(100, 20), new THREE.MeshBasicMaterial({ color: new THREE.Color('#5d6349').lerp(new THREE.Color('#040506'), S.n) })); g.rotation.x = -PI / 2; g.position.y = -1; s.add(g); envs[key] = pm.fromScene(s, 0, .1, 200); } else { s.background = new THREE.Color(.55, .55, .56); for (const [x, y, z, w] of [[0, 6, 0, 5], [-6, 2, 3, 3]]) { const q = new THREE.Mesh(new THREE.PlaneGeometry(w, w), new THREE.MeshBasicMaterial({ color: new THREE.Color(3, 3, 3), side: 2 })); q.position.set(x, y, z); q.lookAt(0, 0, 0); s.add(q); } envs[key] = pm.fromScene(s, .04); } } }
  scene.environment = envs[key].texture; scene.environmentIntensity = S.view === 'huis' || room ? 1 : .55 / expo * (1 - .75 * S.n); }
function relight() { for (const m of meshes) { const g = m.userData.gi; m.geometry.setAttribute('aG', g[S.back] || Object.values(g)[0]); } shadowDirty = true; }
let dirty = true; const ask = () => { dirty = true; };
function refresh() { vis(); light(); shadow(); env(); ask(); }

/* ---------- camera ---------- */
const orb = { t: new THREE.Vector3(), th: 0, ph: 1, r: 20 }, eye = { p: new THREE.Vector3(), yaw: 0, pitch: 0, z: 1 }, fly = { on: false }, vel = { a: 0, b: 0 };
const HOME = () => { const p = innerWidth < innerHeight, u = S.back === 'uit' ? -.6 : 0; return { huis: { t: p ? [4.3, 3.2, 5.3] : [5.2, 3.6, 5.3], th: .62, ph: 1.28, r: p ? 43 : 25 }, 0: { t: [3.3, .8, 5.3 + u], th: -.16, ph: .5, r: p ? 25.5 : 18.5 }, 1: { t: [3.3, 3.8, 5.3], th: -.16, ph: .5, r: p ? 23 : 17.5 }, 2: { t: [3.3, 7, 5.3], th: -.16, ph: .5, r: p ? 25 : 19 } }[S.view]; };
const orbPos = (o = orb) => new THREE.Vector3(o.t.x + o.r * Math.sin(o.ph) * Math.sin(o.th), o.t.y + o.r * Math.cos(o.ph), o.t.z + o.r * Math.sin(o.ph) * Math.cos(o.th));
const roomFov = () => (innerWidth < innerHeight ? 80 : 62) / eye.z;
let shift = 0; const shiftOf = () => clamp(eye.pitch, -.36, .36); // kleine kanteling als lensverschuiving: verticalen blijven recht, zoals in interieurfotografie
function setHome() { const h = HOME(); orb.t.set(...h.t); orb.th = h.th; orb.ph = h.ph; orb.r = h.r; vel.a = vel.b = 0; }
function place() { if (fly.on) return; if (S.room) { cam.position.copy(eye.p); cam.quaternion.copy(qRoom()); cam.fov = roomFov(); shift = shiftOf(); } else { cam.position.copy(orbPos()); cam.lookAt(orb.t); cam.fov = game?.on ? 36 : 40; shift = 0; } if (game?.on) { const s = Math.sin(orb.th), q = Math.cos(orb.th); uni.uCut.value.set(orb.t.x, orb.t.z, s, q); uni.uCutY.value.set(FY[+S.view], .14, 1.22, Math.min(1, orb.ph / .5)); } else uni.uCutY.value.w = 0; offset(); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); }
function offset() { // model midden in de vrije ruimte boven de bediening
  const w = innerWidth, h = innerHeight, y = (w < 840 ? (S.room ? 40 : S.view === 'huis' ? 10 : game?.on ? 34 : 20) : 0) - Math.tan(shift) / Math.tan(cam.fov * PI / 360) * h / 2; cam.setViewOffset(w, h, 0, y, w, h); }
function glide(p1, q1, f1, ms, done) { if (calm) ms = 1; Object.assign(fly, { on: true, p0: cam.position.clone(), q0: cam.quaternion.clone(), f0: cam.fov, s0: shift, p1, q1, f1, ms, t: performance.now(), done }); ask(); }
const qRoom = () => new THREE.Quaternion().setFromEuler(new THREE.Euler(eye.pitch - shiftOf(), eye.yaw, 0, 'YXZ'));
const roomDef = r => S.back === 'uit' && r.u ? { ...r, ...r.u } : r;
function aim(r) { const d = roomDef(r); eye.p.set(d.e[0], FY[r.f] + 1.5, d.e[1]); const v = new THREE.Vector3(d.k[0], FY[r.f] + d.k[1], d.k[2]).sub(eye.p); eye.yaw = Math.atan2(-v.x, -v.z); eye.pitch = clamp(Math.atan2(v.y, Math.hypot(v.x, v.z)), -.5, .3); eye.z = 1; }
function enter(r, swift) {
  const was = S.room; S.room = r; const sameF = S.view === String(r.f); S.view = String(r.f); vel.a = vel.b = 0; aim(r); ui();
  if (was || !sameF || swift) { fade(() => { fly.on = false; place(); refresh(); }); } else { glide(eye.p.clone(), qRoom(), roomFov(), 1100, () => { place(); refresh(); }); refresh(); }
  tip(once('kijk') ? 'Sleep om rond te kijken, tik op de vloer om te lopen' : '', 1);
}
function show(v) { if (game?.on) { if (v === 'huis') return quit(); game.follow = false; game.closeMenu(); return floor(+v); } stopTour(); const from = S.room; S.view = v; S.room = null; fly.on = false; ui(); setHome(); const go = () => { place(); refresh(); }; from || true ? fade(go) : go(); if (v !== 'huis') tip(once('kamer') ? 'Tik op een kamer om naar binnen te gaan' : ''); else tip(''); }
const seen = {}; const once = k => seen[k] ? false : (seen[k] = true);
let tipT; function tip(t) { clearTimeout(tipT); const e = $('tip'); if (t) { e.textContent = t; tipT = setTimeout(() => tip(''), 4500); } e.classList.toggle('aan', !!t); busy(400); }
let fadeT = 0, busyT = 0; const busy = ms => { busyT = Math.max(busyT, performance.now() + ms); ask(); };
function fade(fn) { if (!calm && glass.a) { glass.hold(); fadeT = performance.now(); } fn(); busy(420); }
const glass = new Glass(R), solid = matchMedia('(prefers-reduced-transparency:reduce),(prefers-contrast:more)').matches;
document.querySelectorAll('[data-glas]').forEach(e => glass.add(e, e.dataset.r ? { r: +e.dataset.r, z: 2, t: .07 } : e.closest('.onder') ? { alpha: () => +getComputedStyle(e.parentNode).opacity } : {})); const tabTh = new Thumb($('tabs'), calm), keusTh = new Thumb($('keus'), calm); glass.items.get($('tabs')).thumb = tabTh; keusTh.r = 20; glass.add($('blad'), { r: 36, z: 5, t: .06, thumb: keusTh });

/* ---------- interface ---------- */
const NF = ['Begane grond', 'Eerste etage', 'Zolder'], nl = v => v.toFixed(1).replace('.', ',');
function ui() { document.querySelectorAll('#tabs button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === S.view)); const r = S.room; $('stap').hidden = !r; const G = !!game?.on; document.body.classList.toggle('speel', G); $('xrond').hidden = G || !!r && !tour; $('speel').hidden = !!tour; $('trond').textContent = tour ? 'Stop rondleiding' : 'Rondleiding'; $('irond').setAttribute('d', tour ? 'M6 4.500h10a1.500 1.500 0 0 1 1.500 1.500v10a1.500 1.500 0 0 1-1.500 1.500H6A1.500 1.500 0 0 1 4.500 16V6A1.500 1.500 0 0 1 6 4.500z' : 'M7 4.300v13.400c0 .8.900 1.300 1.600.9l10.300-6.700c.6-.4.600-1.300 0-1.700L8.600 3.400c-.7-.4-1.600.1-1.600.9z'); tabTh.to(document.querySelector(`#tabs [data-v="${S.view}"]`)); busy(700); $('titel').hidden = S.view !== 'huis'; $('spel').hidden = !G; $('terug').hidden = !r; if (r) { $('knaam').textContent = r.n; const q = roomDef(r).r; $('kmaat').textContent = r.f === 2 ? NF[2] : `${nl(q[1] - q[0])} × ${nl(q[3] - q[2])} m`; } labels.forEach(l => l.b.hidden = G || !!r || S.view !== String(l.r.f)); if (labels[0]) place(), pins(); }
const labels = K.map(r => { const b = document.createElement('button'); b.innerHTML = '<span></span>'; b.firstChild.textContent = r.n; b.onclick = () => enter(r); $('labels').append(b); glass.add(b.firstChild, { z: -1, alpha: () => +getComputedStyle($('labels')).opacity }); return { r, b }; });
const pv = new THREE.Vector3(); function pins() { if (S.room || S.view === 'huis') return; const w = innerWidth, h = innerHeight, done = []; for (const l of labels) { if (l.b.hidden) continue; pv.set(l.r.l[0], FY[l.r.f] + .9, l.r.l[1]).project(cam); let x = (pv.x + 1) / 2 * w, y = (1 - pv.y) / 2 * h; const bw = l.w ||= l.b.offsetWidth || 90; for (let k = 0; k < 6; k++) { const q = done.find(d => Math.abs(d.x - x) < (d.w + bw) / 2 + 2 && Math.abs(d.y - y) < 38); if (!q) break; y = q.y + (y >= q.y ? 38.5 : -38.5); } done.push({ x, y, w: bw }); x = clamp(x, bw / 2 + 4, w - bw / 2 - 4); l.b.style.transform = `translate(${x}px,${y}px) translate(-50%,-50%)`; } }
{ // tabbalk: tikken of het glas onder je vinger verschuiven
  const T = $('tabs'), bs = [...T.children], near = x => { const b = T.getBoundingClientRect(), q = (x - b.left) / b.width * T.offsetWidth; return [q, bs.reduce((m, e) => Math.abs(e.offsetLeft + e.offsetWidth / 2 - q) < Math.abs(m.offsetLeft + m.offsetWidth / 2 - q) ? e : m)]; }; let cur = null;
  const mark = e => bs.forEach(b => b.setAttribute('aria-pressed', b === e)), mv = x => { const [q, e] = near(x), w = e.offsetWidth; tabTh.tx = clamp(q - w / 2, 4, T.offsetWidth - w - 4); tabTh.tw = w; if (e !== cur) { cur = e; mark(e); } ask(); };
  T.onpointerdown = e => { T.setPointerCapture(e.pointerId); tabTh.held = true; cur = null; mv(e.clientX); T.style.transform = 'scale(1.03)'; busy(600); }; T.onpointermove = e => tabTh.held && mv(e.clientX); T.onpointerup = () => { if (!tabTh.held) return; tabTh.held = false; T.style.transform = ''; show(cur.dataset.v); }; T.onpointercancel = () => { tabTh.held = false; T.style.transform = ''; ui(); };
  T.onclick = e => { if (e.detail === 0) show(e.target.closest('button').dataset.v); }; }
document.addEventListener('pointerdown', () => busy(600), true); document.addEventListener('pointerup', () => busy(600), true);
$('terug').onclick = () => show(S.view);
const step = d => { const i = K.indexOf(S.room); enter(K[(i + d + K.length) % K.length]); };
$('vorige').onclick = () => { stopTour(); step(-1); }; $('volgende').onclick = () => { stopTour(); step(1); };
 $('dicht').onclick = shut;
const open = () => { stopTour(); $('blad').showModal(); document.body.classList.add('open'); keusTh.to($('keus').querySelector('label:has(:checked)')); keusTh.x = keusTh.tx; keusTh.w = keusTh.tw; if (!calm) $('blad').animate([{ transform: 'translateY(60px) scale(.86)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 480, easing: 'cubic-bezier(.25,1.35,.4,1)' }); busy(560); };
function shut() { const b = $('blad'); if (!b.open) return; document.body.classList.remove('open'); const end = () => { b.close(); busy(100); }; if (calm) return end(); b.animate([{ transform: 'none', opacity: 1 }, { transform: 'translateY(50px) scale(.9)', opacity: 0 }], { duration: 220, easing: 'ease-in' }).onfinish = end; busy(400); }
$('opties').onclick = open; $('blad').addEventListener('cancel', e => { e.preventDefault(); shut(); }); $('blad').onclick = e => { const r = $('blad').getBoundingClientRect(); if (e.target === $('blad') && (e.clientY < r.top || e.clientY > r.bottom || e.clientX < r.left || e.clientX > r.right)) shut(); };
$('keus').onchange = e => { const v = e.target.value; keusTh.to(e.target.parentNode); fade(() => { S.back = v; relight(); if (S.room) aim(S.room); else if (S.view === 'huis') { orb.th = PI - .5; orb.ph = 1.22; } ui(); place(); refresh(); }); };
const lightOnly = () => { light(); ask(); }; let lampRun = 0;
$('uur').oninput = e => { lampRun = 0; S.n = e.target.value / 100; lightOnly(); }; $('uur').onchange = () => { refresh(); };
$('maan').onclick = () => { const a = S.n, b = S.night ? 0 : 1, t0 = performance.now(), me = lampRun = Math.random(); const go = t => { if (me !== lampRun) return; const k = calm ? 1 : clamp((t - t0) / 1400, 0, 1); S.n = mix(a, b, k * k * (3 - 2 * k)); if (k < 1) { lightOnly(); requestAnimationFrame(go); } else { S.n = b; refresh(); } }; requestAnimationFrame(go); };
let tourT, tourV = 0; function stopTour() { if (!tour) return; tour = 0; clearInterval(tourT); tourV = 0; ui(); }
$('rond').onclick = () => { if (tour) { stopTour(); return; } tour = 1; let i = 0; enter(K[0], 1); tourV = 1; tourT = setInterval(() => { if (++i >= K.length) { show('huis'); return; } enter(K[i]); }, 7000); };

/* ---------- aanraken ---------- */
const pts = new Map(); let pd = 0, pc = null, tap = null;
const gap = () => { const [a, b] = [...pts.values()]; return Math.hypot(a[0] - b[0], a[1] - b[1]); }, mid = () => { const [a, b] = [...pts.values()]; return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; };
function pan(dx, dy) { if (game?.on) game.follow = false; const k = orb.r * .0011, s = Math.sin(orb.th), q = Math.cos(orb.th); orb.t.x = clamp(orb.t.x - (dx * q + dy * s) * k, -1, 12); orb.t.z = clamp(orb.t.z + (dx * s - dy * q) * k, -2, 12); }
function turn(dx, dy) { if (S.room) { const k = .0042 / eye.z; eye.yaw += dx * k; eye.pitch = clamp(eye.pitch + dy * k, -1.2, 1.1); } else { orb.th -= dx * .007; orb.ph = clamp(orb.ph - dy * .006, game?.on ? .3 : .02, S.view === 'huis' ? 1.5 : game?.on ? 1.12 : 1.2); } }
const zoom = f => { if (S.room) eye.z = clamp(eye.z / f, .8, 2.4); else orb.r = clamp(orb.r * f, S.view === 'huis' ? 11 : game?.on ? 3 : 5, game?.on ? 20 : 48); };
c.addEventListener('pointerdown', e => { if (e.button === 1 || e.button === 2) e.preventDefault(); c.setPointerCapture(e.pointerId); pts.set(e.pointerId, [e.clientX, e.clientY]); vel.a = vel.b = 0; tourV = 0; tap = pts.size === 1 ? [e.clientX, e.clientY, performance.now()] : null; if (pts.size === 2) { pd = gap(); pc = mid(); } if (tour) stopTour(); });
c.addEventListener('pointermove', e => { const o = pts.get(e.pointerId); if (!o || fly.on) return; const dx = e.clientX - o[0], dy = e.clientY - o[1]; pts.set(e.pointerId, [e.clientX, e.clientY]); if (tap && Math.hypot(e.clientX - tap[0], e.clientY - tap[1]) > 8) tap = null;
  if (pts.size === 1) { if ((e.buttons & 2 || e.shiftKey) && !S.room) pan(dx, dy); else { turn(dx, dy); vel.a = dx; vel.b = dy; vel.t = performance.now(); } } else if (pts.size === 2) { const d = gap(), m = mid(); zoom(pd / d); pd = d; if (!S.room) pan(m[0] - pc[0], m[1] - pc[1]); pc = m; } ask(); });
const up = e => { pts.delete(e.pointerId); if (tap && e.type === 'pointerup' && performance.now() - tap[2] < 400) hit(tap[0], tap[1]); tap = null; if (performance.now() - (vel.t || 0) > 60 || calm) vel.a = vel.b = 0; if (pts.size === 1) vel.a = vel.b = 0; ask(); };
c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up); c.addEventListener('contextmenu', e => e.preventDefault());
c.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(clamp(e.deltaY, -120, 120) * .0012)); ask(); }, { passive: false });
c.addEventListener('dblclick', e => e.preventDefault());
addEventListener('keydown', e => { if ($('blad').open || !/^Arrow|^[+=-]$|^Escape$/.test(e.key)) return; if (e.target.closest('#tabs,#labels') && !/Escape/.test(e.key)) return; e.preventDefault(); stopTour(); const k = e.key, s = 24; if (k === 'Escape') { if (game?.on) game.closeMenu() || quit(); else if (S.room) show(S.view); return; } if (S.room && (k === 'ArrowUp' || k === 'ArrowDown')) { walk(eye.p.x - Math.sin(eye.yaw) * (k === 'ArrowUp' ? .5 : -.5), eye.p.z - Math.cos(eye.yaw) * (k === 'ArrowUp' ? .5 : -.5), 200); return; } if (k === 'ArrowLeft') turn(S.room ? s * 1.6 : -s, 0); if (k === 'ArrowRight') turn(S.room ? -s * 1.6 : s, 0); if (k === 'ArrowUp') turn(0, s); if (k === 'ArrowDown') turn(0, -s); if (k === '-') zoom(1.1); if (k === '+' || k === '=') zoom(.9); ask(); });
const ray = new THREE.Raycaster(), inR = (r, x, z, m = 0) => { const q = roomDef(r).r; return x > q[0] + m && x < q[1] - m && z > q[2] + m && z < q[3] - m; };
function hit(x, y) { if (S.view === 'huis' || fly.on) return; ray.setFromCamera({ x: x / innerWidth * 2 - 1, y: 1 - y / innerHeight * 2 }, cam); const f = +S.view;
  if (game?.on) { const p = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -FY[f]), pv); game.tap(x, y, p && p.x > .2 && p.x < 6.4 && p.z > -1 && p.z < 10.4 ? { x: p.x, z: p.z } : null); return; }
  if (!S.room) { const p = ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -FY[f] - .4), pv); if (p) { const r = K.find(r => r.f === f && inR(r, p.x, p.z)); if (r) enter(r); } return; }
  const os = []; for (const p in P) if (P[p].visible) for (const m of P[p].children) if (m.visible && !MAT[m.userData.mat].userData.glass) os.push(m); const h = ray.intersectObjects(os, false)[0]; if (!h || h.point.y > FY[f] + .06 || h.point.y < FY[f] - .1) return; const [wx, wz] = clear(h.point.x, h.point.z, os); walk(wx, wz, 700); }
const dn = new THREE.Raycaster(), DOWN = new THREE.Vector3(0, -1, 0);
function clear(x, z, os) { // niet in een tafel of stoel gaan staan: stap terug tot er vrije vloer is
  const y = FY[+S.view], dx = eye.p.x - x, dz = eye.p.z - z, L = Math.hypot(dx, dz) || 1, free = (a, b) => [[0, 0], [.24, 0], [-.24, 0], [0, .24], [0, -.24]].every(([u, v]) => { dn.set(new THREE.Vector3(a + u, y + 1.75, b + v), DOWN); const q = dn.intersectObjects(os, false)[0]; return q && q.point.y < y + .1; }); for (let s = 0; s < L; s += .22) { const a = x + dx / L * s, b = z + dz / L * s; if (free(a, b)) return [a, b]; } return [eye.p.x, eye.p.z]; }
function walk(x, z, ms) { const f = +S.view, t = K.find(r => r.f === f && inR(r, x, z)); if (!t) return; if (t !== S.room) { S.room = t; ui(); refresh(); } const q = roomDef(t).r, m = .28; eye.p.x = clamp(x, q[0] + m, q[1] - m); eye.p.z = clamp(z, q[2] + m, q[3] - m); const keep = refresh; glide(eye.p.clone(), qRoom(), roomFov(), ms, null); fly.walk = 1; }

/* ---------- speelstand ---------- */
const PR = {}; function probe(f) { // gemiddeld gebakken licht per halve meter, zodat het gezin meekleurt met de kamer
  const key = f + S.back; if (PR[key]) return PR[key]; const W = 15, HH = 26, a = new Float32Array(W * HH * 4), n = new Float32Array(W * HH); for (const p in P) { if (fl(base(p)) !== f || !OK[S.back].includes(tag(p))) continue; for (const m of P[p].children) { const D = MAT[m.userData.mat].userData; if (D.ext || D.op || D.glow || m.userData.mat === 'poche') continue; const q = m.geometry.attributes.position.array, g = (m.userData.gi[S.back] || Object.values(m.userData.gi)[0]).array; for (let i = 0; i < q.length / 3; i += 2) { const y = q[i * 3 + 1] - FY[f]; if (y < 0 || y > 2) continue; const u = q[i * 3] / .5 | 0, v = (q[i * 3 + 2] + 1.5) / .5 | 0; if (u < 0 || v < 0 || u >= W || v >= HH) continue; const c = v * W + u; n[c]++; for (let k = 0; k < 4; k++) { const z = g[i * 4 + k] / 65535; a[c * 4 + k] += Math.min(2.5, z * z * 9); } } } }
  for (let c = 0; c < W * HH; c++) if (n[c] > 8) for (let k = 0; k < 4; k++) a[c * 4 + k] /= n[c]; for (let it = 0; it < 4; it++) for (let v = 0; v < HH; v++) for (let u = 0; u < W; u++) { const c = v * W + u; if (n[c] > 8) continue; let s = 0; const t = [0, 0, 0, 0]; for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = u + i, y = v + j; if (x < 0 || y < 0 || x >= W || y >= HH || n[y * W + x] <= 8) continue; s++; for (let k = 0; k < 4; k++) t[k] += a[(y * W + x) * 4 + k]; } if (s) { for (let k = 0; k < 4; k++) a[c * 4 + k] = t[k] / s; n[c] = 9; } } return PR[key] = a; }
function floor(f) { fade(() => { S.view = String(f); S.room = null; ui(); orb.t.y = FY[f] + .7; game.spd?.(); if (game.follow && game.sel) { orb.t.x = game.sel.x; orb.t.z = game.sel.z; } place(); refresh(); }); }
const dagLicht = m => { const h = m / 60, st = (a, b) => clamp((h - a) / (b - a), 0, 1), s = v => v * v * (3 - 2 * v); return clamp(1 - s(st(5.7, 7.6)) + s(st(17.2, 21.3)), 0, 1); };
function speel() { stopTour(); shut(); if (!game) { game = new Game({ scene, S, R, cam, uni, glass, calm, ask, busy, tip, probe, floor, quit, orb, zoom: f => { const a = orb.r, b = clamp(orb.r * f, 3, 20), t0 = performance.now(); const go = t => { const k = clamp((t - t0) / 260, 0, 1); orb.r = mix(a, b, 1 - (1 - k) ** 3); ask(); if (k < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); }, dicht: (x, y, z) => { const o = new THREE.Vector3(x, y, z), v = o.clone().sub(cam.position), L = v.length(); dn.set(cam.position, v.normalize()); dn.far = L - .25; const os = []; for (const p in P) if (P[p].visible) for (const m of P[p].children) if (/^(wall|blue|taupe|sage|gtile|btile|brick|kgrey)$/.test(m.userData.mat)) os.push(m); const h = dn.intersectObjects(os, false).length > 0; dn.far = Infinity; return h; }, people: JSON.parse(new TextDecoder().decode(gunzipSync(Uint8Array.from(atob($('mensen').textContent), c => c.charCodeAt(0))))), follow: (e, dt) => { if (e.f !== +S.view && !game.wisselt) { game.wisselt = 1; floor(e.f); setTimeout(() => game.wisselt = 0, 500); return; } const k = 1 - Math.exp(-dt * 3.2); orb.t.x += (e.x - orb.t.x) * k; orb.t.z += (e.z - orb.t.z) * k; orb.t.y += (FY[+S.view] + .85 - orb.t.y) * k; } }); try { game.load(JSON.parse(localStorage.getItem('korenschoof-spel'))); } catch { } }
  S.voor = S.n; game.muz.begin(); game.on = true; game.g.visible = true; game.follow = true; game.sel = game.papa; S.view = String(game.sel.f); S.room = null; const p = innerWidth < innerHeight; fade(() => { orb.t.set(game.sel.x, FY[game.sel.f] + .7, game.sel.z); orb.th = -.42; orb.ph = .9; orb.r = p ? 10.5 : 8.6; kwal(true); S.n = dagLicht(game.min); ui(); place(); refresh(); game.avatars(); game.tick(1); game.hud(); game.panel(); game.spd(); }); if (once('spel')) tip('Tik op een voorwerp om iets te laten doen, of op de vloer om te lopen'); }
function bewaar() { if (game) try { localStorage.setItem('korenschoof-spel', JSON.stringify(game.save())); } catch { } }
let kw = 0, fps = 16, fn = 0; function kwal(aan) { const r = Math.min(devicePixelRatio, aan ? 1.8 : 2); kw = r; R.setPixelRatio(r); glass.size(innerWidth, innerHeight); for (const M of [MAT, MATW]) for (const n in M) if (!M[n].userData.dbl && !M[n].userData.op) { M[n].side = aan ? THREE.DoubleSide : THREE.FrontSide; M[n].shadowSide = THREE.BackSide; M[n].needsUpdate = true; } }
function quit() { bewaar(); game.muz.pauze(); game.on = false; game.blad(null); document.body.classList.remove('foto'); kwal(false); game.g.visible = false; game.closeMenu(); game.overlay(); S.n = S.voor ?? 0; S.view = 'huis'; S.room = null; fade(() => { ui(); setHome(); place(); refresh(); }); }
$('speel').onclick = speel; addEventListener('pagehide', bewaar); setInterval(() => game?.on && bewaar(), 15000);
let lichtT = 0; function speelTik(dt) { fps += (dt - fps) * .04; if (++fn > 150 && fps > 27 && kw > 1) { fn = 0; kw = Math.max(1, kw - .3); R.setPixelRatio(kw); glass.size(innerWidth, innerHeight); }  game.tick(dt); lichtT += dt; if (lichtT > 250) { lichtT = 0; const n = dagLicht(game.min); if (Math.abs(n - S.n) > .003) { S.n = n; light(); env(); } } dirty = true; }

/* ---------- beeldlus ---------- */
let last = 0, tail = 0;
function frame(t, force) {
  const dt = Math.min(50, t - last); last = t;
  if (fly.on) { const k = clamp((t - fly.t) / fly.ms, 0, 1), e = k * k * (3 - 2 * k); cam.position.lerpVectors(fly.p0, fly.p1, e); cam.quaternion.slerpQuaternions(fly.q0, fly.q1, e); cam.fov = mix(fly.f0, fly.f1, e); shift = mix(fly.s0, S.room ? shiftOf() : 0, e); offset(); cam.updateProjectionMatrix(); dirty = true; if (k >= 1) { fly.on = false; fly.walk = 0; const d = fly.done; fly.done = null; d && d(); } }
  else if (!pts.size && (Math.abs(vel.a) > .1 || Math.abs(vel.b) > .1)) { turn(vel.a, vel.b); vel.a *= .92; vel.b *= .92; dirty = true; }
  if (tourV && !fly.on && !calm) { eye.yaw += dt * .00005; dirty = true; }
  if (tabTh.step(dt) | keusTh.step(dt) || t < busyT) { dirty = true; tail = 2; } else if (tail) { tail--; dirty = true; }
  if (game?.on && !fly.on && dt > 0) speelTik(dt);
  if (!dirty && !force) return; dirty = false; place(); if (!S.room && S.view !== 'huis') vis(); pins();
  const k = clamp((t - fadeT) / 380, 0, 1); glass.k = glass.k && k < 1 ? 1 - k * k * (3 - 2 * k) : 0; if (game?.on) game.overlay(); R.render(scene, cam); glass.draw(S.night, solid, game?.on); if (glass.k) dirty = true;
}
const loop = t => { frame(t); requestAnimationFrame(loop); };
function size() { R.setSize(innerWidth, innerHeight, false); glass.size(innerWidth, innerHeight); tabTh.w = 0; cam.aspect = innerWidth / innerHeight; labels.forEach(l => l.w = 0); if (!S.room && !game?.on) { const h = HOME(); orb.r = h.r; } place(); ask(); }
(async () => {
  try { await document.fonts.ready; await tick(); makeMaterials(Math.min(8, R.capabilities.getMaxAnisotropy())); prog(55); await tick(); unpack(); prog(85); await tick(); addMirrors(); const s = new THREE.Scene(); s.background = new THREE.Color(.6, .6, .6); envs['basis'] = pm.fromScene(s); glass.size(innerWidth, innerHeight); setHome(); ui(); size(); refresh(); frame(performance.now(), true); $('laden').style.opacity = 0; setTimeout(() => $('laden').remove(), 520); busy(600); addEventListener('resize', size); requestAnimationFrame(loop); window.__k = { get game() { return game; }, speel, quit, S, K, enter, show, refresh, orb, eye, R, scene, P, relight, place, ask, frame, light, get expo() { return expo; }, get outK() { return outK; }, mean, ui }; }
  catch (e) { $('laadtekst').textContent = 'Het 3D-model kon niet laden. Open het bestand in een recente versie van Safari, Chrome of Edge.'; console.error(e); }
})();
