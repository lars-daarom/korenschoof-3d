// Bouwstenen: textuur, materiaal en geometrie. Assen in meters: x = links-rechts, y = hoogte, z = 0 achtergevel tot 10.6 voorgevel.
import * as THREE from 'three';
export const EMAX = 9;
let seed = 7;
export const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
export const reseed = s => { seed = s; };
const rr = (a, b) => a + rnd() * (b - a);

/* ---------- texturen ---------- */
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; };
const hex = (c, k = 1) => { const n = new THREE.Color(c); return `rgb(${[n.r, n.g, n.b].map(v => Math.round(255 * Math.min(1, Math.pow(v, 1 / 2.2) * k))).join(',')})`; };
function noise(n, oct = 4, base = 4, sx = 1, sy = 1) { // naadloze ruis 0..1
  const out = new Float32Array(n * n); let amp = 1, tot = 0;
  for (let o = 0; o < oct; o++) {
    const gx = Math.max(1, Math.round(base * sx)) << o, gy = Math.max(1, Math.round(base * sy)) << o, g = new Float32Array(gx * gy).map(rnd);
    for (let y = 0; y < n; y++) { const fy = y / n * gy, y0 = fy | 0, ty = fy - y0, sty = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < n; x++) { const fx = x / n * gx, x0 = fx | 0, tx = fx - x0, s = tx * tx * (3 - 2 * tx);
        const a = g[y0 % gy * gx + x0 % gx], b = g[y0 % gy * gx + (x0 + 1) % gx], c = g[(y0 + 1) % gy * gx + x0 % gx], d = g[(y0 + 1) % gy * gx + (x0 + 1) % gx];
        out[y * n + x] += amp * ((a + (b - a) * s) * (1 - sty) + (c + (d - c) * s) * sty); } }
    tot += amp; amp *= .5; }
  return out.map(v => v / tot);
}
function paint(n, fn) { const [c, g] = cv(n, n), im = g.createImageData(n, n); for (let i = 0; i < n * n; i++) { const [r, gg, b] = fn(i % n, i / n | 0, i); im.data.set([r, gg, b, 255], i * 4); } g.putImageData(im, 0, 0); return c; }
const rgb = c => { const n = parseInt(c.slice(1), 16); return [n >> 16, n >> 8 & 255, n & 255]; };
const lerp3 = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

function woodTex(dark, light, n = 512) { // nerf loopt langs u
  const a = noise(n, 5, 2, 1, 14), b = noise(n, 3, 2, 1, 3), D = rgb(dark), L = rgb(light);
  const f = i => { const r = (b[i] * 9 + a[i] * 1.6) % 1, ring = Math.abs(r - .5) * 2; return Math.min(1, Math.max(0, .12 + ring * .38 + a[i] * .62)); };
  return { map: paint(n, (x, y, i) => lerp3(D, L, f(i))), bump: paint(n, (x, y, i) => { const v = 255 * f(i); return [v, v, v]; }) };
}
function herringbone(N = 1024) {
  const U = N / 20, [c, g] = cv(N, N), [bc, bg] = cv(N, N), w = woodTex('#a98558', '#dcbd8e', 512).map;
  const wv = document.createElement('canvas'); wv.width = wv.height = 512; const wg = wv.getContext('2d'); wg.translate(512, 0); wg.rotate(Math.PI / 2); wg.drawImage(w, 0, 0);
  bg.fillStyle = '#000'; bg.fillRect(0, 0, N, N); g.fillStyle = '#5f452a'; g.fillRect(0, 0, N, N);
  const plank = (x, y, pw, ph) => { const hz = pw > ph, sx = rnd() * (512 - (hz ? 330 : 66)), sy = rnd() * (512 - (hz ? 66 : 330)), tone = rnd(), lv = Math.floor(rr(205, 255));
    for (const ox of [-N, 0, N]) for (const oy of [-N, 0, N]) { const X = x * U + ox + .8, Y = y * U + oy + .8, A = pw * U - 1.6, B = ph * U - 1.6; if (X > N || Y > N || X + A < 0 || Y + B < 0) continue;
      g.drawImage(hz ? w : wv, sx, sy, hz ? 330 : 66, hz ? 66 : 330, X, Y, A, B);
      g.fillStyle = tone < .5 ? `rgba(70,42,18,${.24 * (1 - tone * 2)})` : `rgba(255,236,200,${.22 * (tone - .5) * 2})`; g.fillRect(X, Y, A, B);
      bg.fillStyle = `rgb(${lv},${lv},${lv})`; bg.fillRect(X, Y, A, B); } };
  for (let i = 0; i < 20; i++) for (let m = 0; m < 2; m++) { plank((i + 10 * m) % 20, i, 5, 1); plank((i + 10 * m + 5) % 20, (i - 4 + 20) % 20, 1, 5); }
  return { map: c, bump: bc };
}
function bricks() {
  const N = 1024, [c, g] = cv(N, N), [bc, bg] = cv(N, N), pal = ['#d6b180', '#cda672', '#dcc094', '#c39a65', '#d1a873', '#e0c79e', '#b98c58', '#cbb084'];
  g.fillStyle = '#b3a78f'; g.fillRect(0, 0, N, N); bg.fillStyle = '#222'; bg.fillRect(0, 0, N, N);
  for (let r = 0; r < 16; r++) for (let k = 0; k < 8; k++) { const col = pal[rnd() * 8 | 0], j = rr(-1.5, 1.5), lv = rr(170, 255) | 0;
    for (const ox of [0, -N]) { const x = (k + (r % 2) / 2) * 128 + ox + 6, y = r * 64 + 6 + j; g.fillStyle = col; g.fillRect(x, y, 117, 52); bg.fillStyle = `rgb(${lv},${lv},${lv})`; bg.fillRect(x, y, 117, 52);
      } }
  const s = noise(256, 4, 16); g.globalAlpha = .28; g.globalCompositeOperation = 'multiply'; g.drawImage(paint(256, (x, y, i) => { const v = 120 + 135 * s[i]; return [v, v, v]; }), 0, 0, N, N);
  bg.globalAlpha = .4; bg.globalCompositeOperation = 'multiply'; bg.drawImage(paint(256, (x, y, i) => { const v = 90 + 165 * s[i]; return [v, v, v]; }), 0, 0, N, N);
  return { map: c, bump: bc };
}
function weave(a, b, n = 256, th = 32) { const A = rgb(a), B = rgb(b), s = noise(n, 3, 8), h = i => { const x = i % n, y = i / n | 0, q = n / th, u = (x % q) / q, v = (y % q) / q, o = ((x / q | 0) + (y / q | 0)) % 2; return (o ? Math.sin(u * Math.PI) * .6 + .4 * Math.sin(v * Math.PI) : Math.sin(v * Math.PI) * .6 + .4 * Math.sin(u * Math.PI)); };
  return { map: paint(n, (x, y, i) => lerp3(A, B, h(i) * .6 + s[i] * .4)), bump: paint(n, (x, y, i) => { const v = 255 * (h(i) * .8 + s[i] * .2); return [v, v, v]; }) }; }
function boucle(a, b) { const n = 256, A = rgb(a), B = rgb(b), g = 26, pts = Array.from({ length: g * g }, (_, i) => [(i % g + rnd()) / g * n, ((i / g | 0) + rnd()) / g * n]);
  const h = new Float32Array(n * n); for (const [px, py] of pts) { const R = 8; for (let y = -R; y <= R; y++) for (let x = -R; x <= R; x++) { const d = Math.hypot(x, y) / R; if (d < 1) { const i = ((py + y | 0) + n) % n * n + ((px + x | 0) + n) % n; h[i] = Math.max(h[i], Math.sqrt(1 - d * d)); } } }
  return { map: paint(n, (x, y, i) => lerp3(A, B, h[i])), bump: paint(n, (x, y, i) => { const v = 255 * h[i]; return [v, v, v]; }) }; }
function mottled(a, b, base = 3, oct = 5, n = 512, veins = 0) { const s = noise(n, oct, base), t = noise(n, 5, 2), A = rgb(a), B = rgb(b);
  return { map: paint(n, (x, y, i) => { let c = lerp3(A, B, s[i]); if (veins) { const v = Math.max(0, 1 - Math.abs(t[i] - .5) * 60) * veins; c = lerp3(c, [210, 205, 196], v); } return c; }) }; }
function tiles(col, joint, n = 512) { const s = noise(n, 5, 3), A = rgb(col), J = rgb(joint), e = 2; return { map: paint(n, (x, y, i) => x < e || y < e ? J : A.map(v => v * (.93 + .12 * s[i]))) }; }
function rugTex() { const [c, g] = cv(1024, 1024), s = noise(256, 4, 24); g.fillStyle = '#d9d2c4'; g.fillRect(0, 0, 1024, 1024); g.fillStyle = '#8c8272';
  for (let y = 24, k = 0; y < 1010; y += 34, k++) for (let x = 24 - (k % 2) * 60; x < 1000; x += 122) { const X = Math.max(24, x), E = Math.min(1000, x + 100); if (E > X) g.fillRect(X, y, E - X, 7); }
  g.globalAlpha = .35; g.globalCompositeOperation = 'multiply'; g.drawImage(paint(256, (x, y, i) => { const v = 110 + 145 * s[i]; return [v, v, v]; }), 0, 0, 1024, 1024); return { map: c }; }
function roofTex() { const n = 256, [c] = [paint(n, (x, y) => { const row = y / 64 | 0, sh = (x + (row % 2) * 32) % 64, e = y % 64; const v = 46 + 14 * Math.sin(sh / 64 * Math.PI) - (e < 5 ? 24 : 0) - (sh < 2 ? 18 : 0); return [v, v + 1, v + 5]; })]; return { map: c, bump: paint(n, (x, y) => { const row = y / 64 | 0, sh = (x + (row % 2) * 32) % 64; const v = 90 + 100 * Math.sin(sh / 64 * Math.PI) * (.6 + .4 * (y % 64) / 64); return [v, v, v]; }) }; }
function paving() { const [c, g] = cv(512, 512), pal = ['#97918a', '#a39d95', '#8d8780', '#aaa49b']; g.fillStyle = '#6f6a63'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) { g.fillStyle = pal[rnd() * 4 | 0]; g.fillRect(x * 128 + 2, y * 128 + 2, 124, 124); } return { map: c }; }
function clinker() { const [c, g] = cv(512, 512), pal = ['#8a5a4a', '#94634f', '#7d5144', '#9b6c58']; g.fillStyle = '#5b4038'; g.fillRect(0, 0, 512, 512); for (let y = 0; y < 16; y++) for (let x = -1; x < 8; x++) { g.fillStyle = pal[rnd() * 4 | 0]; g.fillRect(x * 64 + (y % 2) * 32 + 1, y * 32 + 1, 62, 30); } return { map: c }; }

/* abstracte prints, eigen ontwerp */
function art(k) { const [c, g] = cv(512, 640); const P = [['#e9e4da', '#23262b', '#b5735f', '#8d8a80'], ['#ece8df', '#5d6a55', '#c9a06a', '#2c2f33'], ['#e4e6e6', '#3d5668', '#b98a55', '#23262b']][k % 3]; g.fillStyle = P[0]; g.fillRect(0, 0, 512, 640);
  if (k % 3 === 0) { g.fillStyle = P[2]; g.beginPath(); g.arc(310, 235, 120, 0, 7); g.fill(); g.fillStyle = P[1]; g.beginPath(); g.moveTo(70, 560); g.quadraticCurveTo(120, 250, 300, 330); g.quadraticCurveTo(450, 400, 440, 560); g.fill(); }
  if (k % 3 === 1) { [[1, 110, 300], [2, 230, 210], [3, 350, 360]].forEach(([i, x, h]) => { g.fillStyle = P[i]; g.beginPath(); g.moveTo(x - 60, 560); g.lineTo(x - 60, 560 - h + 60); g.arc(x, 560 - h + 60, 60, Math.PI, 0); g.lineTo(x + 60, 560); g.fill(); }); }
  if (k % 3 === 2) { g.strokeStyle = P[1]; g.lineWidth = 9; for (let i = 0; i < 11; i++) { g.beginPath(); g.moveTo(60, 150 + i * 36); g.bezierCurveTo(180, 60 + i * 40, 320, 260 + i * 26, 452, 130 + i * 38); g.stroke(); } g.fillStyle = P[2]; g.beginPath(); g.arc(150, 130, 56, 0, 7); g.fill(); }
  return { map: c }; }

/* ---------- materialen ---------- */
// size: hoeveel meter een textuurtegel beslaat. wood: nerf volgt de langste kant. ext: buitenmateriaal.
export const uni = { uDay: { value: new THREE.Color(1, 1, 1) }, uLamp: { value: new THREE.Color(0, 0, 0) }, uOut: { value: 1 }, uAmb: { value: 0 }, uCut: { value: new THREE.Vector4(0, 0, 0, 0) }, uCutY: { value: new THREE.Vector4(0, 0, 0, 0) } };
export const MAT = {}, MATW = {}; const DEF = {}; const LAAG = /^(wall|blue|taupe|sage|gtile|btile|brick|poche)$/;
export function makeMaterials(aniso = 4) {
  reseed(7);
  const oak = woodTex('#8f6538', '#c79a63'), wal = woodTex('#3b2415', '#7a5133'), lOak = woodTex('#b89467', '#dcc199'), her = herringbone(), lin = weave('#cfc8bb', '#e9e4da'), fab = weave('#33353a', '#54575d', 256, 42), pk = weave('#a96f66', '#cb958b', 256, 48), bou = boucle('#b9afa0', '#ece5d8'), lea = noise(256, 4, 10);
  const pl = noise(256, 5, 6), plB = paint(256, (x, y, i) => { const v = 255 * pl[i]; return [v, v, v]; });
  Object.assign(DEF, {
    wall: { c: '#ece9e3', r: .95, bump: plB, bs: .25, size: 1.1 }, ceil: { c: '#f6f5f2', r: 1 }, blue: { c: '#b3cddd', r: .95, bump: plB, bs: .25, size: 1.1 }, taupe: { c: '#a39788', r: .95, bump: plB, bs: .3, size: 1.1 }, sage: { c: '#a3ab98', r: .95, bump: plB, bs: .3, size: 1.1 },
    kgrey: { c: '#3f4246', r: .62, bump: plB, bs: .12, size: .9 }, kstone: { ...mottled('#36383c', '#4a4d51', 9, 5, 256), r: .42, size: 1.1 },
    poche: { c: '#2b2d31', r: 1 }, floor: { ...her, r: .52, bs: .6, size: 2, rot: 1 }, white: { c: '#f3f2ee', r: .45 }, lacq: { c: '#f5f4f1', r: .25 }, ceramic: { c: '#f8f8f6', r: .08 },
    oak: { ...oak, r: .55, bs: .5, size: 1.1, wood: 1 }, loak: { ...lOak, r: .6, bs: .4, size: 1.1, wood: 1 }, walnut: { ...wal, r: .48, bs: .4, size: 1.2, wood: 1 },
    black: { c: '#17181a', r: .5 }, steel: { c: '#141517', r: .38, m: .6 }, inox: { c: '#b9bcbf', r: .28, m: 1 }, blackglass: { c: '#060708', r: .06 }, screen: { c: '#050607', r: .12 },
    island: { c: '#1d1f22', r: .55 }, stone: { ...mottled('#1b1c1e', '#36373a', 4, 5, 512, .22), r: .24, size: 1.4 }, sill: { ...mottled('#c9c5bc', '#e2dfd8', 10, 4, 256), r: .35, size: .8 },
    sofa: { ...fab, r: .95, bs: 1.1, size: .16 }, sofa2: { ...fab, c: '#dadce2', r: .95, bs: 1.1, size: .16 }, boucle: { ...bou, r: 1, bs: 1.1, size: .17 }, pink: { ...pk, r: .8, bs: .6, size: .12 }, linen: { ...lin, r: 1, bs: .8, size: .1 }, bed: { ...lin, c: '#ffffff', r: 1, bs: .4, size: .12 }, duvet: { ...lin, c: '#cbb394', r: 1, bs: .7, size: .1 }, headb: { ...lin, c: '#6e6a66', r: 1, bs: 1, size: .14 }, rust: { ...lin, c: '#a5614a', r: 1, bs: 1, size: .12 }, olive: { ...lin, c: '#6f7459', r: 1, bs: 1, size: .12 }, greyfab: { ...lin, c: '#8d8f92', r: 1, bs: 1, size: .12 },
    curtain: { ...lin, c: '#f0ebe2', r: 1, bs: .6, size: .12, dbl: 1 }, sheer: { c: '#ffffff', r: 1, dbl: 1, op: .45 }, rug: { ...rugTex(), r: 1, fit: 1 }, rug2: { ...bou, c: '#efe9dc', r: 1, bs: 1, size: .22 }, rug3: { ...weave('#7f7b74', '#a7a299', 256, 24), r: 1, bs: 1.4, size: .3 },
    table: { ...mottled('#6a6d70', '#8a8d8f', 6, 5, 256), r: .5, size: .9 }, gtile: { ...tiles('#b4b7b9', '#93979a'), r: .42, size: 1 }, btile: { ...tiles('#d3c4a6', '#b5a481'), r: .45, size: 1 }, shower: { c: '#d2d4d4', r: .5 },
    beige: { c: '#d6c7ab', r: .6 }, cream: { c: '#ece3d1', r: .8 }, rubber: { c: '#303236', r: .95, bump: plB, bs: .8, size: .3 }, grey: { c: '#8b9096', r: .5 }, book1: { c: '#b9b2a5', r: .8 }, book2: { c: '#5d6a63', r: .8 }, book3: { c: '#a4674f', r: .8 }, terra: { c: '#b0745a', r: .85 }, clay: { ...mottled('#cfc6b6', '#e6dfd2', 8, 4, 256), r: .9, size: .5 },
    pot: { c: '#2d2e31', r: .8 }, soil: { c: '#3a2c20', r: 1 }, leaf: { c: '#46683a', r: .6, dbl: 1 }, leaf2: { c: '#6f8a55', r: .65, dbl: 1 }, dleaf: { c: '#2f4d30', r: .5, dbl: 1 }, bark: { c: '#6b5a48', r: 1 }, yellow: { c: '#e5cf93', r: .8 }, rose: { c: '#dfb0b4', r: .8 },
    art0: { ...art(0), r: .7, fit: 1 }, art1: { ...art(1), r: .7, fit: 1 }, art2: { ...art(2), r: .7, fit: 1 },
    glow: { c: '#fff3df', r: 1, glow: 1 }, shade: { c: '#f2e6d0', r: 1, glow: .35, dbl: 1 },
    glass: { c: '#dfe9ea', r: .03, op: .1, glass: 1 }, sglass: { c: '#e4eeee', r: .03, op: .16, glass: 1 }, mirror: { c: '#e8ecec', r: .02, m: 1 },
    brick: { ...bricks(), r: .95, bs: 1.4, size: 1.76, sizeV: 1, ext: 1 }, frame: { ...oak, c: '#a98a70', r: .6, bs: .3, size: 1.1, wood: 1, ext: 1 }, fdoor: { ...wal, r: .5, bs: .4, size: 1.2, wood: 1, ext: 1 }, clad: { ...oak, r: .65, bs: .6, size: 1.1, wood: 1, ext: 1 }, roof: { ...roofTex(), c: '#dccbb4', r: 1, bs: 2.4, size: 1.2, ext: 1 }, zinc: { c: '#55585c', r: .5, m: .4, ext: 1 }, bitumen: { c: '#4b4c50', r: 1, ext: 1 }, exsill: { c: '#c5c0b5', r: .8, ext: 1 },
    grass: { ...mottled('#66783f', '#8b9a58', 16, 5, 512), r: 1, size: 3, ext: 1 }, pave: { ...paving(), r: .95, size: 1.6, ext: 1 }, clinker: { ...clinker(), r: .95, size: 1.6, sizeV: 1.6, ext: 1 }, hedge: { c: '#3f5e30', r: .9, dbl: 1, ext: 1 }, tleaf: { c: '#62813f', r: .85, dbl: 1, ext: 1 }, xbark: { c: '#64523f', r: 1, ext: 1 }, conc: { c: '#9d9a93', r: .95, ext: 1 }, screed: { ...mottled('#9a9892', '#b4b1aa', 5, 5, 256), r: .8, size: 2 }, exterior2: { c: '#cfc9bd', r: 1, ext: 1 },
  });
  const tcache = new Map(), T = (c, srgb, d) => { if (!c) return null; const k = c; let t = tcache.get(k); if (!t) { t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = aniso; if (srgb) t.colorSpace = THREE.SRGBColorSpace; tcache.set(k, t); } return t; };
  for (const laag of [0, 1]) for (const [n, d] of Object.entries(DEF)) {
    const lo = laag || LAAG.test(n), m = new THREE.MeshStandardMaterial({ color: d.c || '#ffffff', roughness: d.r, metalness: d.m || 0, map: T(d.map, 1), bumpMap: T(d.bump), bumpScale: d.bs || 1, side: d.dbl ? THREE.DoubleSide : THREE.FrontSide });
    if (d.op) { m.transparent = true; m.opacity = d.op; m.depthWrite = false; }
    if (d.glow) { m.emissive = new THREE.Color('#ffd9a0'); m.emissiveIntensity = 0; }
    m.name = n; m.userData = d;
    m.onBeforeCompile = s => { Object.assign(s.uniforms, uni);
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec4 aG; varying vec3 vG; varying vec3 vW; uniform vec3 uDay, uLamp; uniform float uAmb; uniform vec4 uCut, uCutY;`).replace('#include <begin_vertex>', `#include <begin_vertex>\nvW = (modelMatrix*vec4(position,1.)).xyz; vec4 gq = aG*aG*${EMAX.toFixed(1)}; vG = gq.rgb*uDay + gq.w*uLamp + uAmb;`).replace('#include <project_vertex>', `#include <project_vertex>\n${!d.dbl && !d.op ? 'if(uCutY.w>.001 ' + (lo ? '' : '&& dot(vW.xz-uCut.xy,uCut.zw)>-.1') + ' && dot(normalize(normalMatrix*normal),mvPosition.xyz)>0.){ vec4 pc = mvPosition; pc.xyz *= 1.-' + (lo ? '.009' : '.0035') + '/length(pc.xyz); gl_Position = projectionMatrix*pc; }' : ''}`);
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vG; varying vec3 vW; uniform float uOut; uniform vec4 uCut, uCutY;`)
        .replace('#include <clipping_planes_fragment>', `if(uCutY.w>.001){ float q = dot(vW.xz-uCut.xy,uCut.zw), lim = uCutY.x+mix(4.4, ${lo ? d.dbl && laag ? '-.1' : 'uCutY.y' : 'uCutY.z'}, smoothstep(.10,.13,q)*uCutY.w); if(vW.y>lim) discard; }\n#include <clipping_planes_fragment>`)
        .replace('#include <lights_fragment_end>', `vec3 LB = (viewMatrix*vec4(.38,.8,.46,0.)).xyz; iblIrradiance = vG*clamp(1.+.9*(dot(normal,LB)-dot(nonPerturbedNormal,LB)),.3,1.8); irradiance = vec3(0.);\n#include <lights_fragment_end>`)
        .replace('#include <opaque_fragment>', (d.dbl || d.op ? '' : '#ifdef TONE_MAPPING\nif(uCutY.w>.001 && !gl_FrontFacing) outgoingLight = vec3(.52,.51,.49)/max(toneMappingExposure,.5);\n#endif\n') + (d.ext ? 'outgoingLight *= uOut;\n' : '') + '#include <opaque_fragment>'); };
    m.customProgramCacheKey = () => 'gi' + (d.ext ? 1 : 0) + (lo ? 'l' + laag : 'h') + (d.dbl || d.op ? 'd' : ''); (laag ? MATW : MAT)[n] = m;
  }
  return MAT;
}
export function albedo(n) { const d = DEF[n], c = new THREE.Color(d.c || '#ffffff'); if (d.map) { const [k, g] = cv(8, 8); g.drawImage(d.map, 0, 0, 8, 8); const p = g.getImageData(0, 0, 8, 8).data, s = [0, 0, 0]; for (let i = 0; i < 256; i += 4) for (let j = 0; j < 3; j++) s[j] += Math.pow(p[i + j] / 255, 2.2) / 64; c.r *= s[0]; c.g *= s[1]; c.b *= s[2]; } return { rgb: [c.r, c.g, c.b].map(v => Math.min(.85, v * (d.m ? .6 : 1))), glass: !!d.glass || n === 'sheer', dbl: !!d.dbl, glow: d.glow || 0 }; }

/* ---------- geometrie ---------- */
export const parts = {}; let cur = null, mtx = new THREE.Matrix4(); const stack = [];
let curN = ''; export const part = n => { curN = n; cur = parts[n] ||= {}; }; export const partNu = () => curN;
export const at = (x, y, z, ry, f) => { stack.push(mtx); mtx = mtx.clone().multiply(new THREE.Matrix4().makeRotationY(ry).setPosition(x, y, z)); f(); mtx = stack.pop(); };
const V = new THREE.Vector3(), N = new THREE.Vector3(), nm = new THREE.Matrix3();
export function put(g, mat, m4 = null, grain = null, fit = null) { // geometrie toevoegen, uv op ware grootte
  const d = DEF[mat]; if (!d) throw new Error('materiaal ' + mat); const b = cur[mat] ||= { p: [], n: [], u: [], i: [] }, P = g.attributes.position, Q = g.attributes.normal, U = g.attributes.uv, off = b.p.length / 3;
  g.computeBoundingBox(); const s = g.boundingBox.getSize(new THREE.Vector3()), S = d.size || 1, Sv = d.sizeV || S; let ax = grain; if (d.wood && !ax) ax = s.x >= s.y && s.x >= s.z ? 'x' : s.y >= s.z ? 'y' : 'z';
  const M = m4 ? mtx.clone().multiply(m4) : mtx; nm.getNormalMatrix(M); const W = mtx === stack[0] || !stack.length, jx = d.wood ? rnd() : 0, jy = d.wood ? rnd() : 0;
  for (let i = 0; i < P.count; i++) {
    V.fromBufferAttribute(P, i); N.fromBufferAttribute(Q, i); const an = [Math.abs(N.x), Math.abs(N.y), Math.abs(N.z)], l = V.clone(); if (m4 && !d.wood) l.applyMatrix4(m4);
    V.applyMatrix4(M); N.applyMatrix3(nm).normalize(); if (!(N.lengthSq() > .5)) N.set(0, 1, 0); b.p.push(V.x, V.y, V.z); b.n.push(N.x, N.y, N.z);
    let u, v; const k = an[0] > an[1] && an[0] > an[2] ? 0 : an[1] > an[2] ? 1 : 2;
    if (d.fit) { u = U.getX(i); v = U.getY(i); }
    else if (d.wood) { const a = ax === 'x' ? 0 : ax === 'y' ? 1 : 2, c = [l.x, l.y, l.z], o = [0, 1, 2].filter(q => q !== a && q !== k); u = c[a] / S + jx; v = c[o[0] ?? 0] / S + jy; }
    else { if (k === 0) { u = l.z; v = l.y; } else if (k === 1) { u = l.x; v = l.z; } else { u = l.x; v = l.y; } if (d.rot) [u, v] = [(u + v) * .70711, (v - u) * .70711]; u /= S; v /= Sv; }
    b.u.push(u, v); }
  if (g.index) for (let i = 0; i < g.index.count; i++) b.i.push(g.index.getX(i) + off); else for (let i = 0; i < P.count; i++) b.i.push(i + off);
}
const T4 = (x, y, z, rx = 0, ry = 0, rz = 0) => new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx, ry, rz)).setPosition(x, y, z);
export const G = (g, mat, x, y, z, rx, ry, rz, grain) => put(g, mat, T4(x, y, z, rx, ry, rz), grain);
export let SEG = .16;
export function B(x0, x1, y0, y1, z0, z1, mat, o = {}) { // blok; r = afronding
  const w = x1 - x0, h = y1 - y0, d = z1 - z0, s = o.seg || SEG; if (w <= 0 || h <= 0 || d <= 0) return; let g;
  if (o.r) g = pillowG(w, h, d, { r: o.r, k: 1, m: Math.max(1, Math.min(14, Math.ceil(Math.max(w, h, d) / .25))) });
  else g = new THREE.BoxGeometry(w, h, d, ...[w, h, d].map(q => Math.min(80, Math.max(1, Math.ceil(q / s - .2)))));
  if (o.weg) { const n = g.attributes.normal, ix = []; for (let i = 0; i < g.index.count; i += 3) { const a = g.index.getX(i), k = [n.getX(a), n.getY(a), n.getZ(a)]; if (!o.weg.some(([q, s]) => k[q] * s > .5)) ix.push(a, g.index.getX(i + 1), g.index.getX(i + 2)); } g.setIndex(ix); const used = [...new Set(ix)], re = new Map(used.map((v, i) => [v, i])), h = new THREE.BufferGeometry(); for (const q of ['position', 'normal', 'uv']) { const A = g.attributes[q], z = A.itemSize, f = new Float32Array(used.length * z); used.forEach((v, i) => { for (let c = 0; c < z; c++) f[i * z + c] = A.array[v * z + c]; }); h.setAttribute(q, new THREE.BufferAttribute(f, z)); } h.setIndex(ix.map(v => re.get(v))); g = h; } // vlakken weglaten die tegen een andere muurlaag liggen
  put(g, mat, T4((x0 + x1) / 2, (y0 + y1) / 2, (z0 + z1) / 2), o.g);
}
export function weld(g) { const P = g.attributes.position, m = new Map(), re = [], p = []; for (let i = 0; i < P.count; i++) { const k = [P.getX(i), P.getY(i), P.getZ(i)].map(v => Math.round(v * 2e4)).join(); let j = m.get(k); if (j === undefined) { j = p.length / 3; m.set(k, j); p.push(P.getX(i), P.getY(i), P.getZ(i)); } re.push(j); }
  const o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); const ix = []; for (let i = 0; i < g.index.count; i += 3) { const a = re[g.index.getX(i)], b = re[g.index.getX(i + 1)], c = re[g.index.getX(i + 2)]; if (a !== b && b !== c && a !== c) ix.push(a, b, c); } o.setIndex(ix); o.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(p.length / 3 * 2), 2)); o.computeVertexNormals(); return o; }
// zacht blok: r = randradius, R = hoekradius in plattegrond [achterlinks, achterrechts, voorrechts, voorlinks], puff = bolling
export function pillowG(w, h, d, { r = .05, R = 0, k = 3, m = 6, puff = 0, warp = null } = {}) {
  const H = [w / 2, h / 2, d / 2]; r = Math.min(r, ...H.map(v => v * .98)); const ms = [w, h, d].map(q => Math.max(1, Math.round(m * q / Math.max(w, h, d)))), g = new THREE.BoxGeometry(2, 2, 2, ...ms.map(v => v + 2 * k)), P = g.attributes.position;
  const rm = (v, a) => { const n = ms[a] + 2 * k, i = Math.round((v + 1) / 2 * n), I = H[a] - r; return i <= k ? -H[a] + r * i / k : i >= n - k ? H[a] - r * (n - i) / k : -I + 2 * I * (i - k) / ms[a]; };
  const Rs = Array.isArray(R) ? R : [R, R, R, R];
  for (let i = 0; i < P.count; i++) { const q = [P.getX(i), P.getY(i), P.getZ(i)].map(rm), c = q.map((v, a) => Math.max(r - H[a], Math.min(H[a] - r, v))), o = q.map((v, a) => v - c[a]), l = Math.hypot(...o) || 1; let on = Math.max(...o.map(Math.abs)) / r; let [x, y, z] = c.map((v, a) => v + o[a] / l * r * on);
    if (puff) { const a = x / H[0], b = z / H[2], e = y / H[1]; y += Math.sign(y) * puff * (1 - a * a) * (1 - b * b); const f = puff * .5 * (1 - e * e); x += Math.sign(a) * f * Math.abs(a) ** 3 * (1 - b * b); z += Math.sign(b) * f * Math.abs(b) ** 3 * (1 - a * a); }
    const Rc = Rs[x < 0 ? (z < 0 ? 0 : 3) : (z < 0 ? 1 : 2)]; if (Rc) { const ax = Math.abs(x) - (H[0] - Rc), az = Math.abs(z) - (H[2] - Rc); if (ax > 0 && az > 0) { const f = Math.max(ax, az) / Math.hypot(ax, az); x = Math.sign(x) * (H[0] - Rc + ax * f); z = Math.sign(z) * (H[2] - Rc + az * f); } }
    if (warp) [x, y, z] = warp(x, y, z); P.setXYZ(i, x, y, z); }
  return weld(g);
}
export const pillow = (x, y, z, w, h, d, mat, o = {}) => put(pillowG(w, h, d, o), mat, T4(x, y, z, o.rx || 0, o.ry || 0, o.rz || 0));
export const cyl = (x, y0, y1, z, r, mat, o = {}) => { const h = y1 - y0, g = new THREE.CylinderGeometry(o.rt ?? r, r, h, o.n || 20, Math.max(1, Math.ceil(h / .25)), !!o.open); put(g, mat, T4(x, (y0 + y1) / 2, z)); };
export const rod = (a, b, r, mat, n = 8) => { const A = new THREE.Vector3(...a), C = new THREE.Vector3(...b), d = C.clone().sub(A), g = new THREE.CylinderGeometry(r, r, d.length(), n, Math.max(1, Math.ceil(d.length() / .4))); put(g, mat, new THREE.Matrix4().compose(A.clone().add(C).multiplyScalar(.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)), 'y'); };
export const sph = (x, y, z, r, mat, sy = 1, n = 20) => put(new THREE.SphereGeometry(r, n, n * .7 | 0), mat, new THREE.Matrix4().makeScale(1, sy, 1).setPosition(x, y, z));
export const lathe = (x, y, z, pts, mat, n = 24) => { const g = new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), n); put(g, mat, T4(x, y, z)); };
export const disc = (x, y, z, r, h, mat, n = 40) => { lathe(x, y, z, [[0, 0], [r * .5, 0], [r - .004, 0], [r, .004], [r, h - .004], [r - .004, h], [r * .5, h], [0, h]], mat, n); };
export const quad = (w, h, mat, x, y, z, rx, ry, rz) => put(new THREE.PlaneGeometry(w, h, Math.max(1, Math.ceil(w / .2)), Math.max(1, Math.ceil(h / .2))), mat, T4(x, y, z, rx, ry, rz));
export function curtain(ax, p, a, b, y0, y1, mat = 'curtain', depth = .045, per = .11) { const L = b - a, n = Math.max(8, Math.round(L / per * 8)), g = new THREE.PlaneGeometry(L, y1 - y0, n, 5), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), t = (P.getY(i) / (y1 - y0) + .5); P.setZ(i, Math.sin((x + L / 2) / per * Math.PI * 2 + Math.sin(x * 7) * .5) * depth * (1.05 - .3 * t)); } g.computeVertexNormals(); put(g, mat, ax === 'x' ? T4((a + b) / 2, (y0 + y1) / 2, p) : T4(p, (y0 + y1) / 2, (a + b) / 2, 0, Math.PI / 2, 0)); }
const leafG = (L, W, bend) => { const g = new THREE.PlaneGeometry(1, 1, 2, 4), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const t = P.getY(i) + .5, s = P.getX(i) * 2, w = W * Math.sin(Math.PI * Math.min(1, t * .92 + .06)) ** .8 / 2; P.setXYZ(i, s * w, L * t * (1 - bend * .25 * t), -L * bend * t * t * .7 + Math.abs(s) * w * .35); } g.computeVertexNormals(); return g; };
export function leaf(x, y, z, L, W, bend, tilt, yaw, mat) { put(leafG(L, W, bend), mat, T4(x, y, z).multiply(new THREE.Matrix4().makeRotationY(yaw)).multiply(new THREE.Matrix4().makeRotationX(tilt))); }
export function bush(cx, cy, cz, rx, ry, rz, n, s, mat, boxy) { // losse blaadjes op een volume
  const b = cur[mat] ||= { p: [], n: [], u: [], i: [] }; for (let k = 0; k < n; k++) { let x, y, z; if (boxy) { x = rr(-1, 1); y = rr(-1, 1); z = rr(-1, 1); const f = rnd() * 3 | 0; if (f === 0) y = Math.sign(y) * rr(.85, 1.05); else z = Math.sign(z) * rr(.85, 1.08); if (y < -1) y = -1; } else { const t = rr(-1, 1), a = rr(0, 6.283), q = Math.sqrt(1 - t * t), R = Math.pow(rnd(), .28) * (1 + .15 * Math.sin(a * 3 + t * 5)); x = q * Math.cos(a) * R; y = t * R; z = q * Math.sin(a) * R; }
    const o = new THREE.Vector3(x, y + .25, z).normalize(), e = new THREE.Euler(rr(0, 6), rr(0, 6), rr(0, 6)), off = b.p.length / 3; for (const [u, v] of [[0, -1], [.55, 0], [0, 1], [-.55, 0]]) { const w = new THREE.Vector3(u * s, v * s, 0).applyEuler(e); b.p.push(cx + x * rx + w.x, cy + y * ry + w.y, cz + z * rz + w.z); b.n.push(o.x, o.y, o.z); b.u.push(u, v); } b.i.push(off, off + 1, off + 2, off, off + 2, off + 3); } }
// muurlaag met openingen. ax: richting van de muur, p0..p1 dikte, a..b lengte, ops [{a,b,y0,y1}], sk: plintkant (+1/-1)
export function wall(ax, p0, p1, a, b, y0, y1, ops, mat, sk = 0, top = null, hid = 0) {
  const bx = (a0, a1, h0, h1, vul) => { if (a1 - a0 < .004 || h1 - h0 < .004) return; const L = ax === 'x' ? 0 : 2, weg = []; if (hid) weg.push([2 - L, hid]); if (vul) weg.push([L, 1], [L, -1]); const o = { seg: .13, weg: weg.length ? weg : null }; ax === 'x' ? B(a0, a1, h0, h1, p0, p1, mat, o) : B(p0, p1, h0, h1, a0, a1, mat, o); };
  const os = (ops || []).filter(o => o.b > a && o.a < b).sort((u, v) => u.a - v.a), sb = (a0, a1) => { if (!sk || a1 - a0 < .03) return; const f = sk > 0 ? [p1, p1 + .014] : [p0 - .014, p0]; ax === 'x' ? B(a0, a1, y0, y0 + .07, f[0], f[1], 'white') : B(f[0], f[1], y0, y0 + .07, a0, a1, 'white'); };
  let q = a, s = a; for (const o of os) { const A = Math.max(a, o.a), C = Math.min(b, o.b); bx(q, A, y0, y1); bx(A, C, y0, o.y0, 1); bx(A, C, o.y1, y1, 1); q = C; if (o.y0 < y0 + .05) { sb(s, A); s = C; } } bx(q, b, y0, y1); sb(s, b);
  if (top) { ax === 'x' ? B(a, b, y1, y1 + .006, p0, p1, 'poche', { seg: 9 }) : B(p0, p1, y1, y1 + .006, a, b, 'poche', { seg: 9 }); }
}
export function warp(x0, x1, y0, topf, z0, z1, mat, botf) { const g = new THREE.BoxGeometry(x1 - x0, 1, z1 - z0, Math.max(1, Math.ceil((x1 - x0) / .16)), Math.max(1, Math.ceil((topf((x0 + x1) / 2) - y0) / .16)), Math.max(1, Math.ceil((z1 - z0) / .2 - .8))), P = g.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i) + (x0 + x1) / 2, t = P.getY(i) + .5, lo = botf ? botf(x) : y0; P.setXYZ(i, x, lo + (topf(x) - lo) * t, P.getZ(i) + (z0 + z1) / 2); } put(g, mat); }
export const lights = []; // {p:[x,y,z], i:sterkte, s:1 = naar beneden gericht, st: staten}
export const lamp = (x, y, z, i, s = 0, st = null) => { const v = new THREE.Vector3(x, y, z).applyMatrix4(mtx); lights.push({ p: [v.x, v.y, v.z], i, s, st }); };
export { THREE };
