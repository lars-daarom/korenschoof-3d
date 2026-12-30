// Casco: muren, kozijnen, dak, trap, tuin. Binnenmaat 6,0 x 10,0 m, buitenmaat 6,6 x 10,6 m.
import { THREE, B, G, part, at, put, wall, warp, cyl, rod, bush, curtain, sph, lathe, pillow, rnd, lamp, SEG } from './core.js';
export const W = 6.6, D = 10.6, F = [.12, 3.1, 6.1], C = [2.9, 5.9], HE = 6.3, HR = 10.6;
export const roofY = x => HE + Math.min(x, W - x) * (HR - HE) / (W / 2) + .006;
const T = .3, FL = { n: ['x', 0, -1], s: ['x', D, 1], w: ['z', 0, -1], e: ['z', W, 1] };
// blok in gevelcoordinaten: u langs de gevel, w = afstand naar buiten
function fb(s, u0, u1, y0, y1, w0, w1, mat, o, off = 0) { const [ax, p, q] = FL[s], P = p + off, a = P + q * w0, b = P + q * w1, lo = Math.min(a, b), hi = Math.max(a, b); ax === 'x' ? B(u0, u1, y0, y1, lo, hi, mat, o) : B(lo, hi, y0, y1, u0, u1, mat, o); }
function handle(s, u, y, w, off, dir) { fb(s, u - .012, u + .012, y - .09, y + .09, w, w + .012 * Math.sign(w + .2), 'steel', {}, off); }
function win(s, o, off = 0) {
  const { a, b, y0, y1, k = 'raam' } = o, w = b - a, f = .07, door = y0 < .3 || k === 'dicht', bars = o.v || (w > 1.3 ? [(a + b) / 2] : []);
  const ring = (a, b, y0, y1, t, w0, w1, m) => { fb(s, a, a + t, y0, y1, w0, w1, m, {}, off); fb(s, b - t, b, y0, y1, w0, w1, m, {}, off); fb(s, a + t, b - t, y1 - t, y1, w0, w1, m, {}, off); fb(s, a + t, b - t, y0, y0 + (door ? .04 : t), w0, w1, m, {}, off); };
  ring(a, b, y0, y1, f, -.17, -.12, 'white'); ring(a, b, y0, y1, f, -.12, -.05, 'frame');
  if (k === 'dicht') { fb(s, a + f, b - f, y0 + .04, y1 - f, -.15, -.12, 'lacq', {}, off); fb(s, a + f, b - f, y0 + .04, y1 - f, -.12, -.09, 'fdoor', {}, off); for (const q of [.25, .5, .75]) fb(s, a + f + (w - 2 * f) * q - .004, a + f + (w - 2 * f) * q + .004, y0 + .06, y1 - f - .02, -.092, -.086, 'black', {}, off); const h = o.h ? a + .17 : b - .17; for (const d of [-.09, -.18]) { fb(s, h - .012, h + .012, y0 + .95, y0 + 1.25, d - .015, d + .015, 'steel', {}, off); } return; }
  for (const v of bars) { fb(s, v - f / 2, v + f / 2, y0, y1, -.17, -.12, 'white', {}, off); fb(s, v - f / 2, v + f / 2, y0, y1, -.12, -.05, 'frame', {}, off); }
  const e = [a, ...bars, b]; for (let i = 0; i < e.length - 1; i++) { const g0 = e[i] + f * .8, g1 = e[i + 1] - f * .8; let gy = y0 + (door ? .04 : f);
    if (door && k !== 'pui') { ring(g0, g1, gy, y1 - f, .06, -.16, -.07, 'white'); fb(s, g0, g1, gy, gy + .16, -.158, -.068, 'white', {}, off); gy += .16; const h = (o.h ? g0 + .03 : g1 - .03); fb(s, h - .012, h + .012, 1.0, 1.16, -.175, -.16, 'steel', {}, off); fb(s, Math.min(h, h + (o.h ? .12 : -.12)), Math.max(h, h + (o.h ? .12 : -.12)), 1.08, 1.1, -.2, -.18, 'steel', {}, off); }
    if (k === 'pui' && i === 0) { const h = g1 - .02; fb(s, h - .012, h + .012, .85, 1.35, -.2, -.17, 'steel', {}, off); }
    fb(s, g0, g1, gy, y1 - f, -.12, -.108, 'glass', { seg: 2 }, off); }
  if (!door) { fb(s, a - .05, b + .05, y0 - .035, y0, -T - .05, -.17, 'sill', { r: .008 }, off); fb(s, a - .04, b + .04, y0 - .06, y0, -.05, .05, 'exsill', {}, off); }
}
// gevelvlak met binnenlaag (pleister), buitenlaag (steen), kozijnen en zwarte snijrand
function facade(name, s, y0, y1, yi0, yi1, ops, paint = [], tag = '', off = 0, span = null) {
  part(name + tag); const [ax, p, q] = FL[s], P = p + off, z = ax === 'x', a0 = span ? span[0] : z ? 0 : T, b0 = span ? span[1] : z ? W : D - T, i0 = z ? T : a0, i1 = z ? W - T : b0;
  const lay = (w0, w1, A, E, h0, h1, m, sk) => { const hid = m === 'brick' ? -q : q; const a = P + q * w0, b = P + q * w1; wall(ax, Math.min(a, b), Math.max(a, b), A, E, h0, h1, ops, m, sk, null, hid); };
  let c = i0; for (const [u0, u1, m] of [...paint, [i1, i1, 'wall']]) { lay(-T, -.12, c, u0, yi0, yi1, 'wall', -q); if (u1 > u0) lay(-T, -.12, u0, u1, yi0, yi1, m, -q); c = u1; }
  lay(-.12, 0, z ? a0 : a0 - T, z ? b0 : span ? b0 : b0 + T, y0, yi1, 'brick');
  part('c' + name[1] + tag); lay(-.12, 0, z ? a0 : a0 - T, z ? b0 : span ? b0 : b0 + T, yi1, y1, 'brick'); part(name + tag);
  if (z) for (const x of [a0, b0 - T]) fb(s, x + .02, x + T - .02, yi0, yi1, -T, -.12, 'poche', { seg: 9 }, off);
  fb(s, a0, b0, yi1, yi1 + .006, -T, 0, 'poche', { seg: 9 }, off); ops.forEach(o => win(s, o, off));
}
function idoor(ax, p, a, b, y, h, kind = 'wit', hl = 0) { // binnendeur met kozijn
  const bx = (a0, a1, y0, y1, w, m, o) => ax === 'x' ? B(a0, a1, y0, y1, p - w, p + w, m, o) : B(p - w, p + w, y0, y1, a0, a1, m, o), blk = kind === 'staal', m = blk ? 'steel' : 'white', t = blk ? .035 : .05;
  const vl = y < 1 ? 0 : y < 4 ? 1 : 2; part('f' + vl);
  bx(a, a + t, y, y + h, .062, m); bx(b - t, b, y, y + h, .062, m); bx(a + t, b - t, y + h - t, y + h, .062, m);
  const c = a + t + .004, d = b - t - .004, e = y + h - t - .004, l = hl ? c + .07 : d - .07;
  part('d' + vl);
  if (blk) { for (const q of [c, d - .035]) bx(q, q + .035, y + .01, e, .018, m); for (const q of [y + .01, y + .75, y + 1.42, e - .035]) bx(c, d, q, q + .035, .018, m); bx((c + d) / 2 - .012, (c + d) / 2 + .012, y + .01, e, .016, m); bx(c, d, y + .03, e - .02, .003, 'sglass', { seg: 2 }); bx(l - .012, l + .012, y + .8, y + 1.3, .045, m); }
  else { bx(c, d, y + .008, e, .02, 'lacq'); bx(l - .01, l + .01, y + 1.0, y + 1.02, .06, 'steel'); const o = hl ? [l - .01, l + .12] : [l - .12, l + .01]; for (const s of [-1, 1]) ax === 'x' ? B(o[0], o[1], y + 1, y + 1.02, p + s * .055 - .008, p + s * .055 + .008, 'steel') : B(p + s * .055 - .008, p + s * .055 + .008, y + 1, y + 1.02, o[0], o[1], 'steel'); }
  part('' + vl);
}
// binnenmuur: twee lagen zodat elke kamer zijn eigen kleur heeft. m1 = kant van de lage coordinaat
function iw(f, ax, p, a, b, doors = [], m1 = 'wall', m2 = 'wall', t = .1) { const h = 2.12, ops = doors.map(([u, v]) => ({ a: u, b: v, y0: F[f], y1: F[f] + h })), y1 = C[f]; wall(ax, p - t / 2, p, a, b, F[f], y1, ops, m1, -1, 1, 1); wall(ax, p, p + t / 2, a, b, F[f], y1, ops, m2, 1, 1, -1); doors.forEach(([u, v, k, hl]) => idoor(ax, p, u, v, F[f], h, k, hl)); }
const HX = [2.97, 5.12], HZ = [3.05, 4.62];
function slab(y0, y1, mt, mb, hole = true) { const r = hole ? [[T, W - T, HZ[1], D - T], [T, W - T, T, HZ[0]], [T, HX[0], HZ[0], HZ[1]], [HX[1], W - T, HZ[0], HZ[1]]] : [[T, W - T, T, D - T]];
  for (const [a, b, c, d] of r) { if (mt) B(a, b, y1 - .02, y1, c, d, mt, { seg: .13 }); if (mb) B(a, b, y0, y0 + .02, c, d, mb, { seg: .16 }); } }
function stair(b) { // dichte witte trap met eiken treden, twee kwarten
  const n = 15, rise = 2.98 / n, zc = 3.84, xc = 4.045, top = i => b + rise * (i + 1);
  for (let i = 0; i < 3; i++) { const z = 4.6 - i * .253; B(4.1, 5.07, top(i) - .035, top(i), z - .285, z, 'loak', { r: .006 }); B(4.1, 5.07, top(i) - rise, top(i) - .035, z - .27, z - .25 + .0, 'white'); }
  for (let i = 0; i < 9; i++) { const a0 = i * Math.PI / 9, a1 = a0 + Math.PI / 9, y = top(3 + i), sh = new THREE.Shape(), e = (a, r) => { const c = Math.cos(a), s = Math.sin(a), k = Math.min(1.02 / Math.max(Math.abs(c), .001), .78 / Math.max(Math.abs(s), .001)); return [xc + c * Math.min(k, 9) * r, -(zc - s * Math.min(k, 9) * r)]; };
    const cor = Math.atan2(.78, 1.02), pts = [e(a0, .05), e(a0, 1)]; for (const c of [cor, Math.PI - cor]) if (c > a0 && c < a1) pts.push(e(c, 1)); pts.push(e(a1, 1), e(a1, .05)); pts.forEach((p, k) => k ? sh.lineTo(...p) : sh.moveTo(...p));
    const g = new THREE.ExtrudeGeometry(sh, { depth: .035, bevelEnabled: false }); g.rotateX(-Math.PI / 2); g.translate(0, y - .035, 0); put(g, 'loak', null, 'x'); }
  for (let i = 0; i < 3; i++) { const z = 3.84 + i * .253; B(3.02, 3.99, top(12 + i) - .035, top(12 + i), z, z + .285, 'loak', { r: .006 }); B(3.02, 3.99, top(12 + i) - rise, top(12 + i) - .035, z, z + .02, 'white'); }
  B(4.0, 4.09, b, b + 3.9, 3.8, 3.89, 'white');
}
const foot = (y, k = [0, 1, 2, 3]) => { for (const [a, b, c, d] of k.map(i => [[0, W, 0, T], [0, W, D - T, D], [0, T, T, D - T], [W - T, W, T, D - T]][i])) B(a, b, y, y + .003, c, d, 'poche', { seg: 9 }); };
function rail(y, segs) { for (const [ax, p, a, b] of segs) { const bx = (u, v, y0, y1, w, m) => ax === 'x' ? B(u, v, y0, y1, p - w, p + w, m) : B(p - w, p + w, y0, y1, u, v, m); bx(a, b, y + .93, y + .97, .022, 'loak'); bx(a, b, y + .03, y + .05, .008, 'steel'); const n = Math.round((b - a) / .11); for (let i = 0; i <= n; i++) { const u = a + (b - a - .012) * i / n; bx(u, u + .012, y + .03, y + .93, .006, 'steel'); } } }
export function buildHouse() {
  /* begane grond */
  const E0 = [{ a: 4.9, b: 5.9, y0: .12, y1: 2.45, k: 'dicht' }, { a: 7.8, b: 8.8, y0: 1.0, y1: 2.55 }];
  facade('w0s', 's', 0, 3.1, .12, 2.9, [{ a: .6, b: 3.0, y0: .2, y1: 2.5, k: 'pui' }, { a: 3.9, b: 4.9, y0: .85, y1: 2.5 }]);
  for (let i = 0; i < 8; i++) fb('s', 4.9 + i * .1, 4.995 + i * .1, .85, 2.5, 0, .03, 'clad');
  facade('w0w', 'w', 0, 3.1, .12, 2.9, []); const kd = { a: 1.12, b: 2.12, y0: .12, y1: 2.3, k: 'dicht', h: 1 };
  facade('w0e', 'e', 0, 3.1, .12, 2.9, E0, [], '@nouit'); facade('w0e', 'e', 0, 3.1, .12, 2.9, [kd, ...E0], [], '@uit');
  facade('w0n', 'n', 0, 3.1, .12, 2.9, [{ a: 1.0, b: 2.0, y0: .12, y1: 2.5 }, { a: 2.0, b: 3.0, y0: .12, y1: 2.5, h: 1 }, { a: 4.15, b: 5.25, y0: .12, y1: 2.5 }], [], '@std');
  facade('w0n', 'n', 0, 3.1, .12, 2.9, [{ a: 1.0, b: 4.8, y0: .12, y1: 2.5, k: 'pui', v: [2.27, 3.53] }], [], '@pui');
  part('w0n@uit'); for (const [a, b] of [[0, T], [W - T, W]]) B(a, b, 0, 2.9, 0, T, 'wall'); B(T, W - T, 2.62, 2.9, 0, T, 'wall'); B(0, W, 2.9, 2.906, 0, T, 'poche', { seg: 9 });
  facade('w0n', 'n', 0, 3.0, .12, 2.7, [{ a: 1.0, b: 4.8, y0: .12, y1: 2.5, k: 'pui', v: [2.27, 3.53] }], [], '@uit', -1.2);
  facade('w0w', 'w', 0, 3.0, .12, 2.7, [], [], '@uit', 0, [-.9, 0]); facade('w0e', 'e', 0, 3.0, .12, 2.7, [], [], '@uit', 0, [-.9, 0]);
  part('0@uit'); B(T, W - T, .1, .12, -.9, T, 'floor', { seg: .13 }); B(0, W, -.05, .1, -1.2, 0, 'conc', { seg: 1 });
  part('c0@uit'); B(T, W - T, 2.7, 2.72, -.9, 0, 'ceil'); B(-.08, W + .08, 3.0, 3.12, -1.3, 0, 'bitumen');
  part('0'); B(0, W, -.05, .1, 0, D, 'conc', { seg: 1 }); slab(0, .12, 'floor', null, false);
  part('c0'); slab(2.9, 3.0, null, 'ceil');
  part('0'); iw(0, 'x', 3.0, 2.97, 6.3); iw(0, 'z', 2.97, 3.05, 4.7); iw(0, 'z', 5.2, 3.05, 4.62); iw(0, 'x', 4.62, 5.2, 6.3, [[5.3, 6.2]]);
  iw(0, 'z', 3.96, 4.7, 6.35, [[4.85, 5.75, 'staal']]); iw(0, 'x', 6.35, 3.96, 6.3); iw(0, 'x', 4.7, 2.97, 4.0, [[3.05, 3.95, 'wit', 1]]); stair(.12);
  /* eerste verdieping */
  part('1'); slab(3.0, 3.1, 'floor', null);
  for (const [a, b, c, d] of [[HX[0] - .0, HX[1], HZ[0] - .03, HZ[0]], [HX[1], HX[1] + .02, HZ[0], HZ[1]], [HX[0], HX[1], HZ[1], HZ[1] + .02]]) B(a, b, 2.9, 3.1, c, d, 'white');
  part('c1'); slab(5.9, 6.0, null, 'ceil');
  facade('w1s', 's', 3.1, 6.1, 3.1, 5.9, [{ a: .5, b: 3.0, y0: 4.0, y1: 5.7 }, { a: 4.7, b: 5.8, y0: 4.0, y1: 5.7 }], [[.3, 3.25, 'blue']]);
  for (let i = 0; i < 9; i++) fb('s', 3.8 + i * .1, 3.895 + i * .1, 4.0, 5.7, 0, .03, 'clad');
  facade('w1n', 'n', 3.1, 6.1, 3.1, 5.9, [{ a: .7, b: 3.0, y0: 4.1, y1: 5.7 }, { a: 5.1, b: 6.0, y0: 4.1, y1: 5.7 }]);
  facade('w1w', 'w', 3.1, 6.1, 3.1, 5.9, [], [[.3, 4.3, 'taupe'], [4.98, 10.3, 'blue']]); facade('w1e', 'e', 3.1, 6.1, 3.1, 5.9, [], [[6.07, 10.3, 'sage']]);
  part('1'); iw(1, 'x', 2.9, 3.3, 6.3, [[5.3, 6.15]]); iw(1, 'z', 3.3, .3, 2.95); iw(1, 'x', 2.98, 2.92, 3.35); iw(1, 'z', 2.97, 3.03, 4.3); iw(1, 'x', 4.3, 1.8, 3.02, [[1.95, 2.85]]);
  iw(1, 'x', 6.02, 3.3, 6.3, [[4.0, 4.9, 'wit', 1]]); iw(1, 'x', 6.02, 1.8, 3.3, [[2.15, 3.05]], 'wall', 'blue'); iw(1, 'z', 1.8, 4.3, 4.95); iw(1, 'z', 1.8, 4.95, 6.02, [], 'blue'); iw(1, 'x', 4.95, .3, 1.8, [], 'wall', 'blue'); iw(1, 'z', 3.3, 6.02, 10.3, [], 'blue', 'wall');
  stair(3.1); rail(3.1, [['z', 5.15, 3.05, 4.6]]);
  /* zolder */
  part('2'); slab(6.0, 6.1, 'floor', null); for (const [a, b, c, d] of [[HX[0], HX[1], HZ[0] - .03, HZ[0]], [HX[1], HX[1] + .02, HZ[0], HZ[1]], [HX[0] - .02, HX[0], HZ[0], HZ[1]], [HX[0], HX[1], HZ[1], HZ[1] + .02]]) B(a, b, 5.9, 6.1, c, d, 'white');
  rail(6.1, [['z', 2.94, 3.05, 4.66], ['z', 5.15, 3.05, 4.66], ['x', 3.02, 2.94, 5.15], ['x', 4.66, 4.08, 5.15]]);
  const gable = (s, o) => { part('w2' + s); const [, p, q] = FL[s], z = (a, b) => [p + q * a, p + q * b].sort((m, n) => m - n);
    for (const [w0, w1, m] of [[-T, -.12, 'wall'], [-.12, 0, 'brick']]) { const [z0, z1] = z(w0, w1), x0 = m === 'wall' ? T : 0; for (const [a, b] of [[x0, o.a], [o.b, W - x0]]) for (const [c, d] of a < 3.3 && b > 3.3 ? [[a, 3.3], [3.3, b]] : [[a, b]]) warp(c, d, 6.1, roofY, z0, z1, m); for (const [c, d] of [[o.a, Math.min(3.3, o.b)], [3.3, o.b]]) if (d > c) { B(c, d, 6.1, o.y0, z0, z1, m); warp(c, d, o.y1, roofY, z0, z1, m); } }
    const [z0, z1] = z(-T, 0); for (const [a, b] of [[0, 3.3], [3.3, W]]) warp(a, b, 0, x => roofY(x) + .012, z0, z1, 'poche', x => roofY(x) + .002); win(s, o); };
  gable('s', { a: 2.7, b: 3.3, y0: 7.1, y1: 8.8 }); gable('n', { a: 3.1, b: 3.7, y0: 7.1, y1: 8.8 });
  for (const [n, x] of [['w', 0], ['e', W - T]]) { part('w2' + n); warp(x, x + T, 6.1, roofY, T, D - T, 'wall'); warp(x, x + T, 0, q => roofY(q) + .012, T, D - T, 'poche', q => roofY(q) + .002); B(n === 'w' ? -.002 : W - .1, n === 'w' ? .1 : W + .002, 6.1, 6.3, 0, D, 'brick'); }
  const L = Math.hypot(W / 2, HR - HE), an = Math.atan2(HR - HE, W / 2);
  for (const [n, s] of [['w', -1], ['e', 1]]) { part('r' + n); const cx = W / 2 + s * W / 4, cy = (HE + HR) / 2, nx = s * Math.sin(an), ny = Math.cos(an), ov = .32, slabR = (len, sh, th, off, d, m) => { const g = new THREE.BoxGeometry(len, th, d, Math.ceil(len / .2), 1, Math.ceil(d / .2)); G(g, m, cx + nx * (off + th / 2) + s * Math.cos(an) * sh, cy + ny * (off + th / 2) - Math.sin(an) * sh, D / 2, 0, 0, -s * an); };
    slabR(L, 0, .02, 0, D - 2 * T, 'ceil'); slabR(L + ov, ov / 2, .2, .02, D + .1, 'roof'); const ex = W / 2 + s * (W / 2 + ov * Math.cos(an)), ey = HE - ov * Math.sin(an); B(ex - .07, ex + .07, ey - .02, ey + .1, -.05, D + .05, 'zinc', { r: .03 }); for (const z of [.2]) cyl(W / 2 + s * (W / 2 + .06), 0, ey, z, .04, 'zinc', { n: 10 }); }
  part('rw'); B(W / 2 - .1, W / 2 + .1, HR + .12, HR + .26, -.05, D + .05, 'zinc', { r: .04 });
  // zolderwanden tot het schuine plafond
  part('2'); const aw = (z, x0, x1, dr) => { for (const [a, m, s] of [[z - .05, 'wall', -1], [z, 'wall', 1]]) { const cuts = [x0, ...(dr || []), x1]; for (let i = 0; i < cuts.length - 1; i++) { const u = cuts[i], v = cuts[i + 1], open = dr && i === 1; for (const [c, d] of u < 3.3 && v > 3.3 ? [[u, 3.3], [3.3, v]] : [[u, v]]) { warp(c, d, open ? 8.2 : 6.1, roofY, a, a + .05, m); if (!open) B(c, d, 6.1, 6.17, s > 0 ? z + .05 : z - .064, s > 0 ? z + .064 : z - .05, 'white'); } } } for (const [a, b] of [[x0, Math.min(3.3, x1)], [Math.max(3.3, x0), x1]]) if (b > a) warp(a, b, 0, x => roofY(x) + .01, z - .05, z + .05, 'poche', x => roofY(x) + .002); if (dr) idoor('x', z, dr[0], dr[1], 6.1, 2.1); };
  aw(7.4, T, W - T, [4.1, 5.0]); aw(2.34, 3.58, W - T);
  { const y = roofY(3.63); for (const [a, s] of [[3.58, -1], [3.63, 1]]) { wall('z', a, a + .05, .3, 2.3, 6.1, y - .03, [{ a: 1.35, b: 2.2, y0: 6.1, y1: 8.2 }], 'wall', s); } B(3.58, 3.68, y - .03, y - .024, .3, 2.3, 'poche', { seg: 9 }); idoor('z', 3.63, 1.35, 2.2, 6.1, 2.1); }
  /* berging */
  part('0'); B(W, 13.3, -.03, .06, 0, 3.6, 'screed', { seg: .2 });
  part('shed'); const S = (ax, p0, p1, a, b, ops) => { const lo = p0 < 1; wall(ax, lo ? p0 : p1 - .06, lo ? p0 + .06 : p1, a, b, 0, 3.2, ops, 'brick'); wall(ax, lo ? p0 + .06 : p0, lo ? p1 : p1 - .06, a, b, .06, 3.2, ops, 'wall'); }; const o1 = { a: 7.4, b: 8.5, y0: .06, y1: 2.5 };
  S('x', 0, .12, W, 13.3, [o1]); S('x', 3.48, 3.6, W, 13.3, [{ ...o1, k: 'dicht' }]); S('z', 13.18, 13.3, .12, 3.48, []); for (const [a, b, c, d] of [[W, 13.3, 0, .12], [W, 13.3, 3.48, 3.6], [13.18, 13.3, .12, 3.48]]) B(a, b, 3.2, 3.206, c, d, 'poche', { seg: 9 });
  win('n', o1, -.06); win('s', { ...o1, k: 'dicht' }, 3.66 - D);
  for (const x of [W, 13.14]) B(x, x + .16, 0, 2.6, 3.6, 3.72, 'frame'); B(W, 13.3, 2.6, 2.78, 3.6, 3.72, 'frame'); rod([W + .2, 2.55, 3.66], [W + 2, .12, 3.66], .05, 'frame', 4); rod([11.1, .12, 3.66], [13.1, 2.55, 3.66], .05, 'frame', 4);
  part('shedroof'); B(W, 13.4, 3.2, 3.34, -.1, 3.72, 'bitumen'); B(W, 13.42, 3.3, 3.38, 3.66, 3.76, 'zinc'); 
  /* pergola en tuin */
  part('0'); foot(.12, [1, 2, 3]); part('0@nouit'); foot(.12, [0]); part('0@uit'); for (const [a, b, c, d] of [[0, W, -1.2, -.9], [0, T, -.9, T], [W - T, W, -.9, T]]) B(a, b, .12, .123, c, d, 'poche', { seg: 9 }); part('1'); foot(3.1); part('2'); foot(6.1);
  part('garden'); const zf = D; B(0, W, 2.55, 2.77, zf + 1.02, zf + 1.14, 'clad'); B(0, W, 2.55, 2.77, zf + .0, zf + .1, 'clad'); for (let i = 0; i < 19; i++) { const x = .15 + i * .35; B(x - .025, x + .025, 2.77, 2.89, zf, zf + 1.3, 'clad'); }
  for (const x of [.04, 1.64, 3.24, 4.84, 6.46]) { B(x, x + .1, 0, 2.55, zf + 1.03, zf + 1.13, 'clad'); const s = x > 6 ? -1 : 1; rod([x + .05, 2.05, zf + 1.08], [x + .05 + s * .45, 2.55, zf + 1.08], .035, 'clad', 4); }
  for (const x of [1.69, 3.29, 4.89]) { for (let y = .2; y < 2.6; y += .28) bush(x, y, zf + 1.08, .12, .17, .12, 26, .05, 'tleaf'); bush(x + .3, 2.75, zf + .9, .6, .12, .3, 70, .055, 'tleaf'); }
  { const g = new THREE.CircleGeometry(45, 40, 0, Math.PI * 2); const rg = new THREE.RingGeometry(.01, 45, 48, 40); G(rg, 'grass', W / 2, -.06, D / 2, -Math.PI / 2, 0, 0); }
  B(-.3, 13.6, -.06, -.01, -3.6, 0, 'pave', { seg: .4 }); B(4.6, 8.7, -.06, -.01, D, D + 3.2, 'pave', { seg: .4 }); B(W, 9.2, -.06, -.01, 3.6, D, 'pave', { seg: .4 }); B(-30, 40, -.06, -.02, D + 4.2, D + 8.5, 'clinker', { seg: 1.2 });
  for (let x = -3; x < 16; x += .9) { if (x > 4.4 && x < 8.8) continue; B(x, x + .9, 0, .6, D + 3.25, D + 3.5, 'hedge', { seg: .4 }); bush(x + .45, .36, D + 3.38, .5, .38, .2, 210, .055, 'tleaf', 1); }
  const TD = 8; // diepte achtertuin: achtergevel tot schutting
  for (let x = -3.2; x < 14.6; x += 1.8) { B(x, x + 1.74, 0, 1.8, -TD - .05, -TD, 'clad', { seg: .5 }); } for (const z of [-TD]) for (let x = -3; x < 14; x += 1.6) bush(x + rnd(), .5 + rnd() * .3, z + .7, .8, .7, .5, 160, .1, rnd() < .5 ? 'tleaf' : 'hedge');
  for (const [x, z, h, r] of [[-3.4, D + 1.6, 2.6, 1.5], [14.6, D + 1.4, 2.5, 1.35], [1.2, 1.6 - TD, 2.3, 1.3], [8.6, 1.1 - TD, 2.8, 1.7], [-6.5, 2, 3, 2], [-1.5, D + 11.5, 3, 2], [6.5, D + 12, 3.2, 2.2], [13, D + 11.8, 3, 2]]) { cyl(x, -.05, h + .4, z, .13, 'xbark', { rt: .07, n: 10 }); for (let i = 0; i < 4; i++) rod([x, h * .75, z], [x + Math.cos(i * 1.6) * r * .6, h + r * .5, z + Math.sin(i * 1.6) * r * .6], .035, 'xbark', 5); bush(x, h + r * .55, z, r, r * .95, r, 900, .13, 'tleaf'); bush(x, h + r * .5, z, r * .7, r * .7, r * .7, 300, .16, 'hedge'); }
  for (const [x, y, z, q] of [[W + .06, 2.05, 6.25, 1], [5.6, 2.1, -.06, 0], [.35, 2.1, D + .06, 0], [W + .06, 2.05, 9.3, 1]]) { if (q === 0 && z < 0) part('garden@nouit'); else part('garden'); cyl(x, y - .1, y + .1, z, .045, 'black', { n: 14 }); lamp(x + (q ? .1 : 0), y - .16, z + (q ? 0 : z > 1 ? .1 : -.1), 1.1, 1, z < 0 ? 'nouit' : null); lamp(x + (q ? .1 : 0), y + .16, z + (q ? 0 : z > 1 ? .1 : -.1), .35, 0, z < 0 ? 'nouit' : null); }
}
