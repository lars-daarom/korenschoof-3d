// Liquid Glass: bedieningsvlakken die het 3D-beeld erachter breken, vervagen en langs de rand oplichten.
import * as THREE from 'three';
const V = `varying vec2 vP; uniform vec2 uC, uH, uV; void main(){ vP = position.xy*(uH+44.); vec2 q = (uC+vP)/uV; gl_Position = vec4(q.x*2.-1., 1.-q.y*2., 0., 1.); }`;
const F = `precision highp float; varying vec2 vP; uniform sampler2D tS; uniform vec2 uC, uH, uV; uniform float uR, uD, uA, uT, uLod, uPress; uniform vec4 uTh; uniform float uThR, uLift, uThA;
float rr(vec2 p, vec2 h, float r){ vec2 q = abs(p)-h+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
vec2 gr(vec2 p, vec2 h, float r){ const vec2 e = vec2(.6,0.); return normalize(vec2(rr(p+e.xy,h,r)-rr(p-e.xy,h,r), rr(p+e.yx,h,r)-rr(p-e.yx,h,r))+1e-5); }
vec3 bg(vec2 px, float lod){ vec2 u = clamp(px/uV, .002, .998); u.y = 1.-u.y; return textureLod(tS, u, lod).rgb; }
vec3 blur(vec2 px, float rad, float lod){ vec3 s = bg(px,lod)*1.5; float w = 1.5; for(int i=0;i<14;i++){ float a = float(i)*2.39996, r = rad*sqrt((float(i)+.6)/14.); s += bg(px+vec2(cos(a),sin(a))*r, lod); w += 1.; } return s/w; }
void main(){
  float d = rr(vP,uH,uR), ds = rr(vP-vec2(0.,7.),uH,uR); float cov = clamp(.5-d*uLod,0.,1.);
  float sh = (d>0.?1.:0.)*(.10*exp(-max(ds,0.)*max(ds,0.)/420.)+.07*exp(-max(d,0.)*max(d,0.)/14.));
  if(cov<=0.){ gl_FragColor = vec4(0.,0.,0.,sh*uA*(uD>.5?1.5:1.)); return; }
  vec2 n = gr(vP,uH,uR); float B = min(20., min(uH.x,uH.y)*.62), t = clamp(-d/B,0.,1.), e = 1.-t, lens = 1.-sqrt(max(0.,1.-e*e));
  vec2 px = uC+vP-n*lens*30.;
  float dt = 1e3; vec2 nt = vec2(0.); if(uThA>0.){ vec2 q = vP-uTh.xy; dt = rr(q,uTh.zw,uThR); nt = gr(q,uTh.zw,uThR); float et = clamp(1.+dt/13.,0.,1.); if(dt<0.) px -= nt*(1.-sqrt(1.-et*et))*22.*uLift; }
  vec3 soft = blur(px, 13., 3.4+log2(max(uLod,1.))), rim = vec3(bg(px+n*1.5,1.5).r, bg(px,1.5).g, bg(px-n*1.5,1.5).b);
  vec3 col = mix(soft, rim, smoothstep(.62,1.,e)*.75);
  float l = dot(col,vec3(.3,.59,.11)); col = max(vec3(0.), mix(vec3(l),col,1.55));
  float tint = uT*(1.-.30*smoothstep(.7,1.,e)); col = mix(col, uD>.5?vec3(.085,.095,.11):vec3(1.), tint);
  if(uThA>0.){ float ct = clamp(.5-dt*uLod,0.,1.)*uThA; vec3 rest = uD>.5?col*.72+vec3(.20):col*.885; vec3 up = mix(col, uD>.5?vec3(.36):vec3(1.), .30); col = mix(col, mix(rest,up,uLift), ct);
    float rt = smoothstep(-1.7,-.2,dt)*ct; col += rt*(.16+.55*uLift*pow(abs(dot(nt,normalize(vec2(-.55,-.83)))),2.)); }
  float k = dot(n,normalize(vec2(-.5,-.86))); float line = smoothstep(-1.9,-.35,d), wide = smoothstep(-9.,0.,d);
  col += line*(.16+.80*pow(max(k,0.),1.6)+.45*pow(max(-k,0.),2.2))*(uD>.5?.62:1.) + wide*.07*max(k,0.);
  col -= wide*(1.-line)*.05*max(-k,0.); col += uPress*(.10+.10*t);
  gl_FragColor = vec4(mix(vec3(0.),col,cov), mix(sh,1.,cov)*uA);
}`;
export class Glass {
  constructor(R) { this.R = R; this.items = new Map(); this.sc = new THREE.Scene(); this.cam = new THREE.Camera(); this.geo = new THREE.PlaneGeometry(2, 2); this.a = null; this.k = 0; this.fade = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ transparent: true, depthTest: false, depthWrite: false, uniforms: { t: { value: null }, o: { value: 0 } }, vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', fragmentShader: 'varying vec2 u;uniform sampler2D t;uniform float o;void main(){gl_FragColor=vec4(texture2D(t,u).rgb,o);}' })); this.fade.frustumCulled = false; this.fs = new THREE.Scene(); this.fs.add(this.fade); }
  size(w, h) { this.w = w; this.h = h; const s = this.R.getDrawingBufferSize(new THREE.Vector2()), mk = () => { const t = new THREE.FramebufferTexture(s.x, s.y); t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; return t; }; this.a?.dispose(); this.b?.dispose(); this.a = mk(); this.b = mk(); this.k = 0; this.lod = s.x / w; }
  hold() { [this.a, this.b] = [this.b, this.a]; this.k = 1; } // vorige beeld vasthouden voor een vloeiende overgang
  add(el, o = {}) { const m = new THREE.Mesh(this.geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, transparent: true, depthTest: false, depthWrite: false, vertexShader: V, fragmentShader: F, uniforms: Object.fromEntries(['uC', 'uH', 'uV'].map(k => [k, { value: new THREE.Vector2() }]).concat(['uR', 'uD', 'uA', 'uT', 'uLod', 'uPress', 'uThR', 'uLift', 'uThA'].map(k => [k, { value: 0 }]), [['uTh', { value: new THREE.Vector4() }], ['tS', { value: null }]])) })); m.frustumCulled = false; m.renderOrder = o.z || 0; this.sc.add(m); this.items.set(el, { m, ...o }); return m; }
  draw(night, solid, uit) { const R = this.R, ac = R.autoClear; R.autoClear = false; if (this.k > 0) { this.fade.material.uniforms.t.value = this.b; this.fade.material.uniforms.o.value = this.k; R.render(this.fs, this.cam); }
    if (uit) { R.copyFramebufferToTexture(this.a); R.autoClear = ac; return; } R.copyFramebufferToTexture(this.a); { const gl = R.getContext(); R.state.bindTexture(gl.TEXTURE_2D, R.properties.get(this.a).__webglTexture); gl.generateMipmap(gl.TEXTURE_2D); R.state.unbindTexture(); } for (const [el, i] of this.items) { const b = el.getBoundingClientRect(), u = i.m.material.uniforms, cs = b.width > 1 && el.offsetParent !== undefined ? getComputedStyle(el) : null, op = cs ? +cs.opacity * (i.alpha ? i.alpha() : 1) : 0; i.m.visible = b.width > 1 && op > .01 && cs.visibility !== 'hidden'; if (!i.m.visible) continue;
        u.tS.value = this.a; u.uC.value.set(b.left + b.width / 2, b.top + b.height / 2); u.uH.value.set(b.width / 2, b.height / 2); u.uV.value.set(this.w, this.h); u.uR.value = Math.min(i.r || 999, b.height / 2, b.width / 2); u.uD.value = night ? 1 : 0; u.uA.value = op; u.uT.value = solid ? .94 : (night ? .56 : .60) + (i.t || 0); u.uLod.value = this.lod; u.uPress.value = 0;
        const th = i.thumb; if (th && th.w > 0) { const s = th.host.getBoundingClientRect(), sc = s.width / (th.host.offsetWidth || 1); u.uTh.value.set(s.left + (th.x + th.w / 2) * sc - u.uC.value.x, s.top + s.height / 2 - u.uC.value.y, th.w / 2 * sc, th.h() / 2 * sc); u.uThR.value = th.r || u.uTh.value.w; u.uLift.value = th.lift; u.uThA.value = 1; } }
    R.render(this.sc, this.cam); R.autoClear = ac; }
}
export class Thumb { // keuzevlak dat met veerkracht meebeweegt en onder je vinger blijft
  constructor(host, calm) { this.host = host; this.calm = calm; this.x = this.w = this.v = this.vw = this.lift = 0; this.tx = this.tw = null; this.held = false; this.pad = 4; }
  h() { const s = Math.min(.18, Math.abs(this.v) / 9000); return this.host.offsetHeight - 2 * this.pad + 10 * this.lift - s * 30; }
  to(el) { if (!el || !el.offsetWidth) return; this.tx = el.offsetLeft; this.tw = el.offsetWidth; if (!this.w || this.calm) { this.x = this.tx; this.w = this.tw; } }
  step(dt) { if (this.tx === null) return false; dt = Math.min(dt, 32) / 1000; const n = 4, k = this.held ? 700 : 330, c = this.held ? 46 : 25; for (let i = 0; i < n; i++) { const h = dt / n; this.v += ((this.tx - this.x) * k - this.v * c) * h; this.x += this.v * h; this.vw += ((this.tw * (1 + .08 * this.lift) - this.w) * k - this.vw * c) * h; this.w += this.vw * h; } const L = this.held ? 1 : Math.min(1, Math.abs(this.v) / 500); this.lift += (L - this.lift) * Math.min(1, dt * 14); return Math.abs(this.v) > 2 || Math.abs(this.tx - this.x) > .3 || Math.abs(this.vw) > 2 || Math.abs(L - this.lift) > .02 || this.held; }
}
