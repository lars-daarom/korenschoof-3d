import { makeMaterials, albedo, parts, lights, MAT, reseed } from './core.js';
import { buildHouse } from './house.js'; import { buildInterior } from './interior.js';
makeMaterials(); reseed(99); buildHouse(); buildInterior();
const b64 = a => { const u = new Uint8Array(a.buffer); let s = ''; for (let i = 0; i < u.length; i += 32768) s += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(s); };
window.OUT = () => ({ lights, alb: Object.fromEntries(Object.keys(MAT).map(n => [n, albedo(n)])), m: Object.entries(parts).flatMap(([p, ms]) => Object.entries(ms).map(([m, g]) => ({ part: p, mat: m, p: b64(new Float32Array(g.p)), n: b64(new Float32Array(g.n)), u: b64(new Float32Array(g.u)), i: b64(new Uint32Array(g.i)) }))) });
window.READY = 1;
