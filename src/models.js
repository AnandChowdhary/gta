// Procedural vehicles, people, animals and trees. No downloaded models.
import * as THREE from 'three';
import { shared } from './textures.js';
const lin = c => new THREE.Color(c);
let HD = 1; // roundness of lofted shapes
export class Geo { // vertex colours + `aM`: x = takes instance paint, y = night emissive, z = gloss
  constructor() { this.p = []; this.n = []; this.c = []; this.m = []; this.j = []; this.i = []; this.k = 0; this.jt = [0, 0, 0, 0]; }
  v(p, n, c, m) { this.p.push(...p); this.n.push(...n); this.c.push(c.r, c.g, c.b); this.m.push(...m); this.j.push(...this.jt); return this.k++; }
  tri(a, b, c) { this.i.push(a, b, c); }
  // rounded loft along z: stations [z, halfW, y0, y1, xoff]; pw = squareness
  loft(st, col, m = [0, 0, .3], seg = 14, pw = 4) {
    seg = Math.max(6, Math.round(seg * HD)); const c = lin(col), rows = st.map(([z, w, y0, y1, xo = 0]) => { const r = [], cy = (y0 + y1) / 2, h = (y1 - y0) / 2; for (let i = 0; i < seg; i++) { const a = i / seg * Math.PI * 2, q = Math.cos(a), s = Math.sin(a), e = 2 / pw; r.push([xo + Math.sign(q) * Math.abs(q) ** e * w, cy + Math.sign(s) * Math.abs(s) ** e * h, z]); } return r; });
    const N = rows.map((r, a) => r.map((p, b) => { const u = r[(b + 1) % seg], d = r[(b + seg - 1) % seg], f = rows[Math.min(rows.length - 1, a + 1)][b], k = rows[Math.max(0, a - 1)][b]; const t = new THREE.Vector3(u[0] - d[0], u[1] - d[1], u[2] - d[2]), l = new THREE.Vector3(f[0] - k[0], f[1] - k[1], f[2] - k[2]); return t.cross(l).normalize().toArray(); }));
    const id = rows.map((r, a) => r.map((p, b) => this.v(p, N[a][b], c, m)));
    for (let a = 0; a + 1 < rows.length; a++) for (let b = 0; b < seg; b++) { const d = (b + 1) % seg; this.tri(id[a][b], id[a][d], id[a + 1][b]); this.tri(id[a][d], id[a + 1][d], id[a + 1][b]); }
    for (const [a, s] of [[0, -1], [rows.length - 1, 1]]) { const r = rows[a].map(p => this.v(p, [0, 0, s], c, m)), z = this.v([(st[a][4] || 0), (st[a][2] + st[a][3]) / 2, st[a][0]], [0, 0, s], c, m); for (let b = 0; b < seg; b++) { const d = (b + 1) % seg; s > 0 ? this.tri(z, r[b], r[d]) : this.tri(z, r[d], r[b]); } }
    return this;
  }
  box(x, y, z, sx, sy, sz, col, m = [0, 0, 0]) { const g = new THREE.BoxGeometry(sx, sy, sz); return this.add(g, x, y, z, col, m); }
  add(g, x, y, z, col, m = [0, 0, 0], rot) { if (rot) g.rotateX(rot[0]).rotateY(rot[1]).rotateZ(rot[2]); g.translate(x, y, z); const c = lin(col), P = g.attributes.position, N = g.attributes.normal, b = this.k; for (let i = 0; i < P.count; i++) this.v([P.getX(i), P.getY(i), P.getZ(i)], [N.getX(i), N.getY(i), N.getZ(i)], c, m); const I = g.index; if (I) for (let i = 0; i < I.count; i++) this.i.push(b + I.getX(i)); else for (let i = 0; i < P.count; i++) this.i.push(b + i); return this; }
  wheel(x, y, z, r, w, col = '#17171a') { this.add(new THREE.CylinderGeometry(r, r, w, 14), x, y, z, col, [0, 0, 0], [0, 0, Math.PI / 2]); this.add(new THREE.CylinderGeometry(r * .68, r * .68, w + .012, 14), x, y, z, '#2a2b2e', [0, 0, .3], [0, 0, Math.PI / 2]); const s = Math.sign(x) || 1, o = x + s * (w / 2 + .012); for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4; const b = new THREE.BoxGeometry(.02, r * .62, r * .17); b.translate(0, r * .33, 0); b.rotateX(a); this.add(b, o, y, z, '#b4b7ba', [0, 0, .7]); } return this; }
  cylY(x, y0, y1, z, r0, r1, col, m = [0, 0, 0]) { return this.add(new THREE.CylinderGeometry(r1, r0, y1 - y0, 8), x, (y0 + y1) / 2, z, col, m); }
  sph(x, y, z, sx, sy, sz, col, m = [0, 0, 0], d = 10) { d = Math.round(d * HD); const g = new THREE.SphereGeometry(1, d, d - 2); g.scale(sx, sy, sz); return this.add(g, x, y, z, col, m); }
  geo() { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); g.setAttribute('aM', new THREE.Float32BufferAttribute(this.m, 3)); g.setAttribute('aJ', new THREE.Float32BufferAttribute(this.j, 4)); g.setIndex(this.i); return g; }
}
export function paintMaterial(off = false) {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .75 }); m.customProgramCacheKey = () => 'paint' + off;
  m.onBeforeCompile = s => {
    s.uniforms.uNight = shared.uNight;
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aM; varying vec3 vM;')
      .replace('#include <color_vertex>', 'vM=aM; vColor.rgb=color;\n#ifdef USE_INSTANCING_COLOR\n vColor.rgb*=mix(vec3(1.),instanceColor.rgb,aM.x);\n#endif');
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vM; uniform float uNight; float ph(float a){return fract(sin(a*91.7)*4375.5);}')
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor=mix(roughness,.1,vM.z);')
      // glossy paint and glass mirror a street: sky above an uneven line of rooftops and trees, dark road below
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>\n if(vM.z>.6){ vec3 vr=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix); float az=atan(vr.x,vr.z)*3.2,hz=.1+.2*mix(ph(floor(az)),ph(floor(az)+1.),smoothstep(.8,1.,fract(az))); float sk=smoothstep(hz-.05,hz+.05,vr.y),gd=smoothstep(.02,-.12,vr.y); float fr=.05+.95*pow(1.-max(dot(normal,normalize(vViewPosition)),0.),4.); reflectedLight.indirectSpecular=reflectedLight.indirectSpecular*mix(.35,1.8,sk)*(1.-.5*gd)+vec3(.8,.9,1.)*sk*fr*(1.-uNight)*.35; reflectedLight.indirectDiffuse*=mix(1.,.86+.2*sk,.6); }`)
      .replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=vColor.rgb*vM.y*' + (off ? '.05' : '(.12+uNight*2.2)') + ';');
  }; return m;
}
const PAINT = [1, 0, .75], GLASS = [0, 0, 1], MATT = [0, 0, .1], LIT = [0, 1, .5];
function lights(g, z0, z1, x, y, w = .18, h = .1) { for (const s of [-1, 1]) { g.box(s * x, y, z1, w * 2, h * 2, .08, '#fff6dc', LIT); g.box(s * x, y + .05, z0, w * 1.5, h * 2, .08, '#d02018', LIT); } }
function plate(g, z0, z1, y, c) { g.box(0, y, z1, .5, .13, .04, c); g.box(0, y, z0, .5, .13, .04, c); }
function pillars(g, pts, hw) { for (const [z0, y0, z1, y1] of pts) for (const s of [-1, 1]) { const A = new THREE.Vector3(s * hw * .99, y0, z0), B = new THREE.Vector3(s * hw * .87, y1 - .02, z1), b = new THREE.BoxGeometry(.05, .06, A.distanceTo(B) + .04); b.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), B.clone().sub(A).normalize())); g.add(b, (A.x + B.x) / 2, (A.y + B.y) / 2, (A.z + B.z) / 2, '#fff', PAINT); } }
// door seams that follow the rounded side of the body (half width w, from y0 to y1), handles, and dark wheel arches
function seams(g, w, y0, y1, a0, a1, zs, hs) { const cy = (y0 + y1) / 2, h = (y1 - y0) / 2, c = lin('#1b1c1f'), X = y => w * (1 - Math.min(.99, Math.abs((y - cy) / h)) ** 4) ** .25 + .005; for (const s of [-1, 1]) { for (const z of zs) { let k = -1; for (let i = 0; i <= 6; i++) { const y = a0 + (a1 - a0) * i / 6, x = s * X(y), a = g.v([x, y, z - .007], [s, 0, 0], c, MATT), b = g.v([x, y, z + .007], [s, 0, 0], c, MATT); if (k >= 0) { if (s > 0) { g.tri(k, a, b); g.tri(k, b, k + 1); } else { g.tri(k, b, a); g.tri(k, k + 1, b); } } k = a; } } for (const z of hs) g.box(s * X(a1 - .1), a1 - .1, z, .03, .028, .15, '#c9ccd0', [0, 0, .8]); } }
function arch(g, W, x) { for (const z of [W.zf, W.zr]) for (const s of [-1, 1]) { const q = new THREE.CylinderGeometry(W.r * 1.2, W.r * 1.2, .3, 14, 1, false, 0, Math.PI); g.add(q, s * (x - .146), W.r, z, '#0d0d0f', MATT, [0, 0, Math.PI / 2]); } return W; }
const wheels = (r, w, x, zf, zr) => ({ r, w, x, zf, zr });
function hatch(g) {
  g.loft([[-1.86, .66, .42, .92], [-1.8, .78, .3, 1.0], [-1.3, .83, .24, 1.03], [0, .84, .22, .98], [1.0, .83, .24, .94], [1.6, .78, .28, .84], [1.88, .62, .36, .72]], '#fff', PAINT);
  g.loft([[-1.72, .62, .9, 1.02], [-1.5, .68, .9, 1.42], [-.9, .7, .9, 1.5], [.1, .69, .9, 1.48], [.65, .66, .9, 1.2], [1.12, .62, .88, .95]], '#141a20', GLASS);
  g.loft([[-1.58, .58, 1.4, 1.47], [-.9, .62, 1.45, 1.54], [.0, .6, 1.44, 1.52], [.25, .55, 1.38, 1.44]], '#fff', PAINT); pillars(g, [[1.1, .92, .2, 1.45], [-.55, .95, -.55, 1.47], [-1.7, .95, -1.5, 1.44]], .675);
  g.box(0, .42, 1.84, 1.1, .16, .1, '#1a1a1c'); g.box(0, .4, -1.84, 1.3, .2, .08, '#1a1a1c'); lights(g, -1.85, 1.8, .58, .72); plate(g, -1.9, 1.91, .5, '#f4f4f0'); for (const s of [-1, 1]) { g.box(s * .9, 1.02, .72, .17, .12, .09, '#fff', PAINT); g.box(s * .76, .97, .72, .16, .04, .06, '#18181a'); };
  seams(g, .835, .23, .99, .36, .9, [.72, -.32, -1.02], [-.18, -.88]); return arch(g, wheels(.3, .2, .755, 1.2, -1.2), .835);
}
function sedan(g) {
  g.loft([[-2.2, .66, .45, .95], [-2.1, .82, .32, 1.04], [-1.4, .87, .24, 1.05], [0, .88, .22, 1.0], [1.2, .87, .24, .96], [1.95, .8, .28, .84], [2.22, .62, .38, .7]], '#fff', PAINT);
  g.loft([[-1.75, .6, .94, 1.03], [-1.1, .7, .92, 1.38], [-.6, .72, .92, 1.47], [.2, .71, .92, 1.45], [.75, .68, .92, 1.2], [1.3, .62, .9, .96]], '#141a20', GLASS);
  g.loft([[-1.05, .6, 1.38, 1.44], [-.55, .64, 1.43, 1.51], [.15, .62, 1.42, 1.49], [.35, .56, 1.37, 1.43]], '#fff', PAINT); pillars(g, [[1.25, .94, .3, 1.43], [-.4, .96, -.4, 1.46], [-1.65, .98, -.95, 1.42]], .695);
  g.box(0, .58, 2.18, .9, .2, .1, '#202226', GLASS); lights(g, -2.18, 2.1, .62, .74); plate(g, -2.23, 2.25, .46, '#f4f4f0'); for (const s of [-1, 1]) { g.box(s * .93, 1.03, .8, .17, .12, .09, '#fff', PAINT); g.box(s * .78, .98, .8, .18, .04, .06, '#18181a'); };
  seams(g, .875, .23, 1.01, .38, .92, [.82, -.2, -.95], [-.06, -.8]); return arch(g, wheels(.32, .21, .79, 1.38, -1.35), .872);
}
function suv(g) {
  g.loft([[-2.0, .78, .5, 1.16], [-1.92, .88, .42, 1.22], [0, .91, .36, 1.18], [1.3, .9, .38, 1.14], [1.9, .86, .42, 1.06], [2.05, .74, .5, .94]], '#fff', PAINT, 14, 7);
  g.loft([[-1.9, .74, 1.1, 1.72], [-1.7, .78, 1.1, 1.78], [.2, .77, 1.1, 1.76], [.7, .73, 1.1, 1.42], [.98, .7, 1.08, 1.18]], '#12171c', GLASS, 14, 7);
  g.loft([[-1.9, .72, 1.74, 1.82], [-.8, .75, 1.76, 1.86], [.25, .72, 1.73, 1.82]], '#fff', PAINT, 14, 7); pillars(g, [[.95, 1.14, .35, 1.76], [-.4, 1.15, -.4, 1.78], [-1.3, 1.15, -1.3, 1.78], [-1.85, 1.15, -1.8, 1.76]], .775);
  g.box(0, .5, 2.0, 1.6, .24, .12, '#18181a'); g.box(0, .5, -2.0, 1.6, .24, .1, '#18181a'); g.box(0, .76, 2.05, .8, .2, .07, '#18181a'); lights(g, -1.99, 2.0, .66, .86, .15, .11); plate(g, -2.06, 2.08, .52, '#f4f4f0'); g.add(new THREE.CylinderGeometry(.36, .36, .2, 14), 0, 1.05, -2.12, '#18181a', MATT, [Math.PI / 2, 0, 0]); for (const s of [-1, 1]) { g.box(s * 1.0, 1.2, .8, .18, .16, .1, '#18181a'); g.box(s * .92, .42, 0, .12, .08, 2, '#18181a'); }
  seams(g, .905, .37, 1.17, .5, 1.08, [.74, -.28, -1.0], [-.14, -.86]); return arch(g, wheels(.38, .25, .81, 1.25, -1.25), .905);
}
function auto(g) { // Delhi CNG auto: green body, yellow canopy
  const G = '#1c7a3c', Y = '#f0b81c';
  g.loft([[-1.25, .55, .35, .95], [-1.15, .64, .3, 1.0], [-.3, .65, .28, .95]], G, [0, 0, .5], 14, 7); g.box(0, .36, .15, 1.24, .12, 1.0, G); g.loft([[.62, .5, .3, .95], [.95, .42, .32, 1.05], [1.22, .26, .42, .95], [1.32, .14, .5, .8]], G, [0, 0, .5]);
  g.loft([[-1.22, .56, 1.5, 1.62], [-1.0, .64, 1.52, 1.72], [.4, .62, 1.55, 1.74], [.8, .54, 1.5, 1.62]], Y, [0, 0, .2], 14, 6); g.box(0, 1.28, -1.2, 1.18, .55, .06, Y);
  g.box(0, .62, -.7, 1.12, .16, .5, '#26211f'); g.box(0, .95, -.98, 1.12, .5, .1, '#26211f'); g.box(0, .68, .3, .5, .1, .36, '#26211f'); g.add(new THREE.PlaneGeometry(.98, .5), 0, 1.28, .78, '#9fb4b8', GLASS, [-.22, 0, 0]);
  for (const s of [-1, 1]) { g.box(s * .52, 1.28, .74, .05, .56, .05, '#1b1b1b'); g.box(s * .6, 1.22, -.3, .04, .62, .05, '#1b1b1b'); g.box(s * .6, .98, .3, .03, .03, 1.1, '#1b1b1b'); g.box(s * .58, .8, -1.24, .1, .14, .04, '#d02018', LIT); } g.sph(0, .86, 1.3, .1, .1, .08, '#fff6dc', LIT); g.box(0, .5, -1.27, .4, .13, .03, '#f2c11d'); g.add(new THREE.TorusGeometry(.2, .02, 5, 10, Math.PI), 0, 1.05, .62, '#111');
  g.wheel(0, .22, .98, .22, .12); g.wheel(.55, .22, -.85, .22, .13); g.wheel(-.55, .22, -.85, .22, .13); return null;
}
function bus(g) { // instance paint: green DTC, blue electric, orange cluster
  g.loft([[-5.8, 1.15, .45, 2.95], [-5.7, 1.24, .38, 3.05], [0, 1.25, .34, 3.08], [5.6, 1.24, .38, 3.05], [5.85, 1.12, .5, 2.9]], '#fff', PAINT, 20, 14);
  for (const s of [-1, 1]) { g.box(s * 1.25, 1.95, -.2, .04, 1.0, 10.6, '#141a20', GLASS); for (let z = -5; z < 5; z += 1.5) g.box(s * 1.265, 1.95, z, .03, 1.0, .1, '#fff', PAINT); g.box(s * 1.262, .95, 0, .02, .1, 11, '#f5f5f5'); g.box(s * 1.35, 2.2, 5.9, .18, .4, .1, '#18181a'); }
  for (const z of [4.6, -.8]) g.box(-1.27, 1.45, z, .04, 1.95, 1.2, '#20262b', GLASS); g.box(0, 1.85, 5.83, 2.1, 1.35, .1, '#141a20', GLASS); g.box(0, 2.76, 5.82, 1.7, .26, .1, '#ff9a1e', LIT); g.box(0, 2.0, -5.8, 1.9, .8, .06, '#141a20', GLASS); g.box(0, 3.2, -1.5, 1.7, .28, 4, '#eee'); lights(g, -5.82, 5.85, .85, .75, .2, .12); plate(g, -5.86, 5.9, .5, '#f2c11d');
  for (const z of [3.6, -3.4]) for (const s of [-1, 1]) g.wheel(s * 1.08, .48, z, .48, .3); return null;
}
function scooter(g) {
  g.loft([[-.85, .1, .55, .72], [-.6, .17, .42, .8], [-.1, .16, .4, .76], [.05, .12, .36, .5]], '#fff', PAINT); g.box(0, .32, .22, .3, .07, .5, '#222'); g.loft([[.42, .17, .3, .95], [.55, .15, .35, 1.0], [.62, .08, .45, .9]], '#fff', PAINT); g.box(0, .82, -.35, .28, .1, .8, '#1a1a1a'); g.box(0, 1.06, .48, .66, .05, .06, '#1a1a1a'); g.sph(0, 1.0, .58, .1, .08, .07, '#fff6dc', LIT); g.box(0, .62, -.88, .16, .08, .04, '#d02018', LIT); g.box(0, .5, -.92, .22, .16, .02, '#f4f4f0');
  g.wheel(0, .23, .68, .23, .09); g.wheel(0, .23, -.62, .23, .1); return null;
}
function bike(g) {
  g.loft([[-.25, .1, .78, .9], [0, .15, .78, 1.02], [.3, .14, .8, 1.04], [.45, .08, .84, .96]], '#fff', PAINT); g.box(0, .84, -.5, .24, .1, .7, '#1a1a1a'); g.box(0, .48, .05, .26, .34, .42, '#777b7e', [0, 0, .6]); g.box(.16, .34, -.5, .07, .08, .9, '#b9bcbe', [0, 0, .9]); g.loft([[-1.0, .06, .78, .84], [-.7, .1, .62, .82], [-.3, .1, .6, .8]], '#fff', PAINT); g.box(0, 1.12, .48, .72, .04, .05, '#1a1a1a'); g.sph(0, .98, .62, .11, .11, .09, '#fff6dc', LIT); g.box(0, .78, -1.0, .14, .08, .04, '#d02018', LIT); g.box(0, .62, -1.02, .2, .14, .02, '#f4f4f0');
  for (const s of [-1, 1]) g.add(new THREE.CylinderGeometry(.025, .025, .8, 6), s * .07, .66, .64, '#999', MATT, [-.35, 0, 0]);
  g.wheel(0, .3, .78, .3, .08); g.wheel(0, .3, -.68, .3, .1); return null;
}
function police(g) { const w = suv(g); g.box(0, 1.92, -.3, 1.1, .12, .26, '#222'); g.box(-.32, 1.98, -.3, .4, .1, .24, '#ff2a1a', [0, 3, 1]); g.box(.32, 1.98, -.3, .4, .1, .24, '#2a55ff', [0, 3, 1]); for (const s of [-1, 1]) g.box(s * .915, .86, 0, .02, .2, 3, '#1d3f94'); return w; }
// len/wid for collisions; vmax m/s; acc; grip
export const VT = [
  { n: 'Maruti hatchback', f: hatch, l: 3.8, w: 1.7, v: 34, a: 7, g: 1, cam: 6.2 }, { n: 'Sedan', f: sedan, l: 4.5, w: 1.78, v: 42, a: 8.5, g: 1, cam: 6.8 }, { n: 'SUV', f: suv, l: 4.2, w: 1.86, v: 40, a: 9, g: .95, cam: 7.2 },
  { n: 'CNG auto', f: auto, l: 2.7, w: 1.35, v: 17, a: 4.5, g: 1.2, cam: 5.2, col: ['#ffffff'] }, { n: 'DTC bus', f: bus, l: 11.8, w: 2.55, v: 22, a: 3.6, g: .8, cam: 14, col: ['#2f9e3f', '#2b6fc4', '#d9641e', '#c23a2c'] },
  { n: 'Scooty', f: scooter, l: 1.8, w: .6, v: 23, a: 6.5, g: 1.3, cam: 4.6, two: 1 }, { n: 'Motorcycle', f: bike, l: 2.0, w: .6, v: 36, a: 10, g: 1.2, cam: 4.8, two: 1 }, { n: 'Delhi Police', f: police, l: 4.2, w: 1.86, v: 38, a: 9.5, g: 1.05, cam: 7.2, col: ['#ffffff'] },
];
export const CARCOL = ['#f4f4f2', '#f4f4f2', '#f4f4f2', '#c9ccd0', '#c9ccd0', '#8e9296', '#3a3d42', '#17181a', '#8e1f1c', '#22406e', '#6b5a48', '#b5462a'];
export const colFor = (t, r) => { const c = VT[t].col || CARCOL; return c[Math.floor(r * c.length) % c.length]; };
export function vehicleGeos(hd = 1) { HD = hd; const o = VT.map(t => { const g = new Geo(), w = t.f(g); if (w) for (const z of [w.zf, w.zr]) for (const s of [-1, 1]) g.wheel(s * w.x, w.r, z, w.r, w.w); return g.geo(); }); HD = 1; return o; }
export function playerVehicle(t, mat) { // separate, steerable wheels
  HD = 1.8; const g = new Geo(), w = VT[t].f(g), grp = new THREE.Group(), body = new THREE.InstancedMesh(g.geo(), mat, 1); body.setMatrixAt(0, new THREE.Matrix4()); body.setColorAt(0, new THREE.Color('#fff')); body.castShadow = true; body.frustumCulled = false; grp.add(body); grp.body = body; grp.wh = [];
  if (w) for (const z of [w.zf, w.zr]) for (const s of [-1, 1]) { const q = new Geo(); q.wheel(0, 0, 0, w.r, w.w); const im = new THREE.InstancedMesh(q.geo(), mat, 1); im.setMatrixAt(0, new THREE.Matrix4()); im.setColorAt(0, new THREE.Color('#fff')); im.castShadow = true; im.frustumCulled = false; const h = new THREE.Group(); h.position.set(s * w.x, w.r, z); h.add(im); h.front = z === w.zf; h.spin = im; h.rotation.order = 'YXZ'; grp.add(h); grp.wh.push(h); }
  HD = 1; grp.rad = w?.r || .3; return grp;
}
// ---------- people: one mesh, limbs swung in the vertex shader
// aJ = (pivotY, pivotZ|kneeY, part, side) part: 0 body 1 thigh 2 shin 3 arm 4 forearm
export function personGeo(v, hd = 1) { // v: 0 man, 1 woman in kurta, 2 kid
  HD = hd;
  const g = new Geo(), SK = [0, 0, 0], SH = [1, 0, 0], PN = [2, 0, 0], skin = '#ffffff', hip = .92, sh = 1.42;
  const lim = (st, m, j, c = '#fff') => { g.jt = j; g.loft(st.map(([y, r, x, z = 0, d = r]) => [y, r, z - d, z + d, x]), c, m, 9, 2.2); };
  const start = g.k; // lofts run along z; build standing people by swapping axes afterwards
  const sw = () => { for (let i = start; i < g.k; i++) { const q = i * 3, y = g.p[q + 1], z = g.p[q + 2]; g.p[q + 1] = z; g.p[q + 2] = y; const a = g.n[q + 1], b = g.n[q + 2]; g.n[q + 1] = b; g.n[q + 2] = a; } for (let i = 0; i < g.i.length; i += 3) { const t = g.i[i]; g.i[i] = g.i[i + 1]; g.i[i + 1] = t; } };
  for (const s of [-1, 1]) {
    lim([[.94, .085, s * .09], [.7, .078, s * .1], [.48, .058, s * .1]], PN, [hip, .5, 1, s]); lim([[.52, .06, s * .1], [.36, .058, s * .1, -.012], [.09, .042, s * .1]], PN, [hip, .5, 2, s]); lim([[.1, .045, s * .1, .02, .07], [.0, .05, s * .1, .05, .13]], SK, [hip, .5, 2, s], v === 1 ? '#8a5a3a' : '#1c1a1a'); if (v !== 1) lim([[.022, .052, s * .1, .05, .136], [0, .053, s * .1, .05, .138]], [0, 0, 0], [hip, .5, 2, s], '#e9e7e2');
    lim([[1.45, .036, s * .182], [1.425, .06, s * .19], [1.34, .064, s * .212], [1.22, .064, s * .228], [1.17, v === 1 ? .05 : .066, s * .234]], SH, [sh, 1.15, 3, s]); lim([[1.16, .042, s * .235], [.92, .032, s * .24]], v === 1 ? SH : [3, 0, 0], [sh, 1.15, 4, s]); lim([[.93, .036, s * .24], [.8, .028, s * .24, .01, .045]], [3, 0, 0], [sh, 1.15, 4, s]);
  }
  g.jt = [0, 0, 0, 0];
  lim([[.88, .15, 0, 0, .1], [1.0, .165, 0, 0, .11], [1.18, .165, 0, .01, .115], [1.34, .188, 0, 0, .12], [1.41, .196, 0, 0, .1], [1.455, .17, 0, 0, .08], [1.49, .1, 0, 0, .064], [1.505, .06, 0, 0, .056]], SH, [0, 0, 0, 0]); if (v !== 1) { lim([[.9, .166, 0, 0, .118], [.94, .17, 0, 0, .121]], [0, 0, .3], [0, 0, 0, 0], '#2a1d16'); lim([[1.485, .068, 0, 0, .066], [1.515, .06, 0, .004, .058]], SH, [0, 0, 0, 0], '#d8d8d8'); }
  if (v === 1) { lim([[.5, .24, 0, 0, .17], [.75, .2, 0, 0, .15], [.98, .168, 0, 0, .118]], SH, [0, 0, 0, 0]); lim([[.62, .035, -.13, .13, .02], [1.1, .05, -.13, .125, .02], [1.46, .06, -.1, .09, .03]], [2, 0, 0], [0, 0, 0, 0]); }
  lim([[1.47, .052, 0], [1.58, .05, 0, .01]], [3, 0, 0], [0, 0, 0, 0]); lim([[1.55, .045, 0, .035, .05], [1.6, .072, 0, .02, .085], [1.68, .08, 0, .012, .098], [1.76, .07, 0, 0, .09], [1.8, .03, 0, 0, .04]], [3, 0, 0], [0, 0, 0, 0]);
  lim(v === 1 ? [[1.3, .07, 0, -.09, .03], [1.5, .088, 0, -.07, .05], [1.68, .094, 0, -.028, .09], [1.79, .078, 0, -.012, .092], [1.83, .03, 0, -.01, .04]] : [[1.625, .06, 0, -.045, .045], [1.67, .079, 0, -.034, .068], [1.735, .084, 0, -.014, .092], [1.785, .078, 0, .002, .096], [1.822, .052, 0, .012, .07], [1.835, .02, 0, .01, .03]], [0, 0, .06], [0, 0, 0, 0], v ? '#15100e' : '#1a1412');
  sw(); for (const q of [-1, 1]) { const J = (m, j, x, y, r, z = 0) => { g.jt = j; g.sph(x, y, z, r, r, r, '#fff', m, 8); }; J(PN, [hip, .5, 1, q], q * .088, .92, .088); J(PN, [hip, .5, 1, q], q * .1, .5, .062); J(SH, [sh, 1.15, 3, q], q * .185, 1.4, .048); J(v === 1 ? SH : [3, 0, 0], [sh, 1.15, 3, q], q * .235, 1.15, .042); J([3, 0, 0], [sh, 1.15, 4, q], q * .24, .84, .036, .006); } g.jt = [0, 0, 0, 0]; if (v !== 1) g.box(0, 1.605, .098, .05, .012, .012, '#5b2f26'); for (const s of [-1, 1]) g.sph(s * .03, 1.685, .098, .011, .009, .006, '#120e0c', [0, 0, 1], 6); g.sph(0, 1.655, .108, .013, .022, .014, '#fff', [3, 0, 0], 6); for (const s of [-1, 1]) { if (v !== 1) g.sph(s * .08, 1.675, .006, .012, .024, .016, '#fff', [3, 0, 0], 6); g.box(s * .031, 1.706, .1, .026, .006, .008, '#15100e'); } HD = 1; return g.geo();
}
export function dogGeo(cow) { const g = new Geo(); return cow ? cowBody(g) : dogBody(g); }
const legs = (g, H, zs, x, r, foot, hoof) => { for (const s of [-1, 1]) for (const z of zs) { g.jt = [H, z, 1.5, s * Math.sign(z)]; g.cylY(s * x, 0, H + .02, z, r * .62, r * 1.25, '#fff', [1, 0, 0]); g.box(s * x, foot * .5, z + r * .4, r * 1.7, foot, r * 2.3, hoof, hoof === '#fff' ? [1, 0, 0] : [0, 0, 0]); } g.jt = [0, 0, 0, 0]; };
function dogBody(g) { // an Indian pariah dog: lean, pricked ears, curled tail
  const c = '#fff', M = [1, 0, 0]; g.loft([[-.31, .05, .36, .47], [-.22, .085, .32, .5], [-.02, .08, .33, .49], [.17, .1, .29, .5], [.27, .07, .34, .5]], c, M, 10, 2.2);
  g.loft([[.2, .065, .37, .52], [.29, .055, .43, .57], [.35, .05, .48, .61]], c, M, 9, 2.2); g.sph(0, .58, .37, .058, .056, .07, c, M, 9); g.loft([[.41, .036, .535, .6], [.48, .026, .535, .58], [.52, .018, .54, .57]], c, M, 8, 2.2); g.sph(0, .568, .523, .015, .012, .012, '#15110f', [0, 0, 1], 6);
  for (const s of [-1, 1]) { g.loft([[.335, .02, .61, .63], [.345, .012, .62, .69], [.36, .003, .64, .7]].map(([z, r, a, b]) => [z, r, a, b, s * .036]), c, M, 6, 2); g.sph(s * .04, .592, .415, .009, .009, .008, '#120d0a', [0, 0, 1], 6); }
  for (let i = 0; i < 6; i++) { const a = i * .62; g.sph(0, .5 + Math.sin(a) * .075, -.33 - .055 + Math.cos(a) * .062, .021, .026, .026, c, M, 6); } legs(g, .38, [-.23, .19], .062, .027, .035, '#fff'); return g.geo(); }
function cowBody(g) { const c = '#fff', M = [1, 0, 0]; g.loft([[-.86, .15, .86, 1.24], [-.7, .27, .72, 1.34], [-.1, .33, .6, 1.3], [.45, .29, .66, 1.36], [.72, .19, .74, 1.32]], c, M, 12, 2.6); g.sph(0, 1.38, .42, .13, .14, .2, c, M, 10);
  g.loft([[.6, .15, .78, 1.3], [.86, .11, .92, 1.36], [1.02, .1, 1.06, 1.42]], c, M, 9, 2.2); g.loft([[.98, .115, 1.12, 1.42], [1.16, .095, 1.06, 1.36], [1.36, .072, 1.02, 1.2], [1.42, .05, 1.04, 1.16]], c, M, 9, 2.6); g.sph(0, 1.1, 1.405, .062, .045, .03, '#3a2c28', [0, 0, .4], 8);
  for (const s of [-1, 1]) { g.box(s * .19, 1.33, 1.02, .17, .05, .09, c, M); g.sph(s * .1, 1.29, 1.14, .018, .02, .02, '#120d0a', [0, 0, 1], 6); g.cylY(s * .085, 1.39, 1.62, 1.0, .022, .006, '#5a4c3e'); } g.cylY(0, .6, 1.22, -.9, .018, .026, c, M); g.sph(0, .56, -.9, .035, .08, .035, '#2a211b', [0, 0, 0], 6); legs(g, .74, [-.6, .5], .17, .06, .07, '#3a302a'); return g.geo(); }
export function personMaterial() {
  const m = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: .85 });
  const patch = s => {
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec3 aM; attribute vec4 aJ; attribute vec4 iA; attribute vec3 iS; attribute vec3 iP; attribute vec3 iK;
vec3 rx(vec3 p,float y,float z,float a){ float c=cos(a),s=sin(a); p.y-=y;p.z-=z; return vec3(p.x,p.y*c-p.z*s+y,p.y*s+p.z*c+z);} 
vec3 pose(vec3 p,bool nrm){ float ph=iA.x,am=iA.y,sit=iA.z,part=aJ.z,sd=aJ.w; float o=nrm?0.:1.; float s=sin(ph)*sd; if(nrm) am=iA.y;
 if(part>.5&&part<2.5&&part!=1.5){ float th=mix(-s*am*.75,-1.45,sit), kn=mix(max(0.,cos(ph)*sd)*am*1.25+.05,1.5,sit); if(part>1.6) p=rx(p,aJ.y*o,0.,kn); p=rx(p,aJ.x*o,0.,th);} 
 else if(part>2.5){ float ar=mix(s*am*.65,-1.0,step(.5,sit)), el=mix(-.18-am*.55,-.35,step(.5,sit)); if(part>3.5) p=rx(p,aJ.y*o,0.,el); p=rx(p,aJ.x*o,0.,ar); }
 else if(part==1.5){ p=rx(p,aJ.x*o,aJ.y*o,s*am*.7); }
 else if(sit<.5) p=rx(p,.95*o,0.,am*.07);
 if(!nrm){ p.y+=abs(cos(ph))*am*.035-sit*.0; } if(iA.w>0.) p=rx(p,0.,0.,-iA.w*1.5); return p; }`)
      .replace('#include <begin_vertex>', 'vec3 transformed=pose(position,false);').replace('#include <beginnormal_vertex>', 'vec3 objectNormal=pose(normal,true);')
      .replace('#include <color_vertex>', 'vec3 tc=aM.x>2.5?iK:aM.x>1.5?iP:aM.x>.5?iS:vec3(1.); vColor.rgb=color*tc;');
  };
  m.onBeforeCompile = patch; const dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }); dm.onBeforeCompile = s => { patch(s); }; m.depthMat = dm; return m;
}
export class Crowd {
  constructor(geo, mat, n, scene) { const g = geo; this.max = n; const at = (k, s) => { const a = new THREE.InstancedBufferAttribute(new Float32Array(n * s), s); a.setUsage(THREE.DynamicDrawUsage); g.setAttribute(k, a); return a; }; this.A = at('iA', 4); this.S = at('iS', 3); this.P = at('iP', 3); this.K = at('iK', 3); this.m = new THREE.InstancedMesh(g, mat, n); this.m.frustumCulled = false; this.m.castShadow = true; this.m.customDepthMaterial = mat.depthMat; this.m.count = 0; scene.add(this.m); this.o = new THREE.Object3D(); }
  begin() { this.k = 0; }
  put(x, y, z, yaw, ph, am, sit, fall, S, P, K, sc = 1, lean = 0) { const i = this.k; if (i >= this.max) return; this.k++; const o = this.o; o.position.set(x, y, z); o.rotation.set(0, yaw, lean, 'YXZ'); o.scale.setScalar(sc); o.updateMatrix(); this.m.setMatrixAt(i, o.matrix); this.A.setXYZW(i, ph, am, sit, fall); this.S.setXYZ(i, S.r, S.g, S.b); this.P.setXYZ(i, P.r, P.g, P.b); this.K.setXYZ(i, K.r, K.g, K.b); }
  end() { this.m.count = this.k; this.m.instanceMatrix.needsUpdate = this.A.needsUpdate = this.S.needsUpdate = this.P.needsUpdate = this.K.needsUpdate = true; }
}
// ---------- trees
function leafTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'); g.scale(2, 2); let s = 3; const R = (a, b) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; };
  g.strokeStyle = '#4a3d28'; g.lineWidth = 1.6; for (let i = 0; i < 9; i++) { const a = i * .7 + R(-.2, .2); g.beginPath(); g.moveTo(128, 128); g.quadraticCurveTo(128 + Math.cos(a + .3) * 50, 128 + Math.sin(a + .3) * 50, 128 + Math.cos(a) * 98, 128 + Math.sin(a) * 98); g.stroke(); }
  for (let i = 0; i < 1050; i++) { const dep = i / 1050, a = R(0, 6.28), r = Math.sqrt(R(0, 1)) * (88 + 32 * Math.sin(a * 5 + 1) * R(.3, 1)), x = 128 + Math.cos(a) * r, y = 128 + Math.sin(a) * r; g.save(); g.translate(x, y); g.rotate(R(0, 6.28)); const l = R(42, 74) + dep * 52; g.fillStyle = `rgb(${l * .95 | 0},${l * 1.12 | 0},${l * .55 | 0})`; g.beginPath(); { const L = R(6.5, 11), w = R(2.4, 4.2); g.moveTo(-L, 0); g.quadraticCurveTo(-L * .2, -w * 1.5, L, 0); g.quadraticCurveTo(-L * .2, w * 1.5, -L, 0); g.fill(); g.strokeStyle = `rgba(225,240,170,.28)`; g.lineWidth = .5; g.beginPath(); g.moveTo(-L * .8, 0); g.lineTo(L * .8, 0); g.stroke(); } g.restore(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
}
function treeGeo(sp, cards) { // sp 0 neem, 1 ashoka, 2 gulmohar, 3 peepal
  const p = [], n = [], u = [], c = [], w = [], ix = []; let k = 0, s = 11 + sp; const R = (a, b) => { s = (s * 16807) % 2147483647; return a + (b - a) * s / 2147483647; };
  const D = [[2.6, 6.2, 3.0, 2.5], [1.4, 6.4, 1.15, 5.0], [2.9, 5.4, 4.0, 1.7], [2.4, 7.2, 4.1, 3.3]][sp], TC = [[.36, .28, .2], [.4, .34, .27], [.38, .32, .26], [.45, .4, .34]][sp], LC = [[.78, .95, .6], [.55, .8, .45], [.9, 1, .6], [.7, .92, .5]][sp];
  const tube = (x0, y0, z0, r0, x1, y1, z1, r1) => { const sg = cards > 60 ? 10 : 6; for (let i = 0; i < sg; i++) for (const a of [i, i + 1]) { const q = a / sg * 6.283, cs = Math.cos(q), sn = Math.sin(q); p.push(x0 + cs * r0, y0, z0 + sn * r0, x1 + cs * r1, y1, z1 + sn * r1); for (let j = 0; j < 2; j++) { n.push(cs, 0, sn); u.push(-1, -1); c.push(...TC); w.push(0); } } for (let i = 0; i < sg; i++) { const b = k + i * 4; ix.push(b, b + 1, b + 2, b + 1, b + 3, b + 2); } k += sg * 4; };
  tube(0, 0, 0, sp === 1 ? .13 : .24, .1, D[0] + .8, .05, sp === 1 ? .09 : .16); if (cards > 12 && sp !== 1) for (let i = 0; i < 4; i++) { const a = i * 1.57 + .4; tube(.1, D[0] + .3, .05, .12, Math.cos(a) * D[2] * .6, D[1] - .3, Math.sin(a) * D[2] * .6, .04); }
  for (let i = 0; i < cards; i++) {
    const a = i * 2.39996, t = (i + .5) / cards, y = 1 - 2 * t, r = Math.sqrt(1 - y * y), rr = (i % 5 === 0 ? .4 : .76) * (cards > 60 ? 1 + .2 * Math.sin(a * 3 + y * 4) : 1), cx = Math.cos(a) * r * D[2] * rr, cy = D[1] + y * D[3] * .78, cz = Math.sin(a) * r * D[2] * rr, sz = (sp === 1 ? 1.15 : 1.75) * (cards < 14 ? 1.75 : cards > 60 ? .74 : 1) * R(.8, 1.25);
    const N = new THREE.Vector3(cx / D[2], (cy - D[1]) / D[3] + .35, cz / D[2]).normalize(), f = N.clone().add(new THREE.Vector3(R(-.6, .6), R(-.4, .6), R(-.6, .6))).normalize(), rt = new THREE.Vector3(0, 1, 0).cross(f).normalize(), up = f.clone().cross(rt), rot = R(0, 6.28), X = rt.clone().multiplyScalar(Math.cos(rot)).addScaledVector(up, Math.sin(rot)), Y = rt.clone().multiplyScalar(-Math.sin(rot)).addScaledVector(up, Math.cos(rot));
    const sh = .55 + .5 * ((cy - D[1]) / D[3] * .5 + .5), hot = sp === 2 && i % 4 === 0; for (const [q, e] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) { p.push(cx + (X.x * q + Y.x * e) * sz, cy + (X.y * q + Y.y * e) * sz, cz + (X.z * q + Y.z * e) * sz); n.push(N.x, N.y, N.z); u.push((q + 1) / 2, (e + 1) / 2); c.push(...(hot ? [2.1 * sh, .75 * sh, .4 * sh] : LC.map(v => v * sh * 1.15))); w.push(1); } ix.push(k, k + 1, k + 2, k, k + 2, k + 3); k += 4;
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aW', new THREE.Float32BufferAttribute(w, 1)); g.setIndex(ix); return g;
}
export class Forest {
  constructor(scene, q = 1) {
    this.tex = leafTex(); const mk = () => { const m = new THREE.MeshStandardMaterial({ vertexColors: true, map: this.tex, side: THREE.DoubleSide, roughness: .95 }); m.onBeforeCompile = s => { s.uniforms.uTime = shared.uTime; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float aW; uniform float uTime; varying vec4 vT;').replace('#include <begin_vertex>', '#include <begin_vertex>\n{vec4 wp=instanceMatrix*vec4(position,1.); vT=vec4(position,fract(sin(dot(instanceMatrix[3].xz,vec2(12.98,78.23)))*4375.5)); transformed.x+=aW*sin(uTime*1.3+wp.x*.6+wp.z*.4)*.07; transformed.y+=aW*sin(uTime*2.1+wp.x)*.03;}'); s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'if(vMapUv.x>=0.){ vec4 t=texture2D(map,vMapUv); if(t.a<.42) discard; float nr=length(vViewPosition); if(nr<3.4&&fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005837))))>smoothstep(2.7,3.4,nr)) discard; diffuseColor.rgb*=t.rgb*1.15; } else { vec2 q=vec2(atan(vT.z,vT.x)*4.,vT.y*1.3); vec2 i=floor(q*vec2(1.6,1.)),f=fract(q*vec2(1.6,1.)); f=f*f*(3.-2.*f); float n=mix(mix(bh(i),bh(i+vec2(1.,0.)),f.x),mix(bh(i+vec2(0.,1.)),bh(i+1.),f.x),f.y)*.6+bh(floor(q*vec2(5.,2.5)))*.4; diffuseColor.rgb*=.5+.75*n; if(vT.w>.5&&vT.y<1.32) diffuseColor.rgb=(vT.y<1.12?vec3(.36,.1,.05):vec3(.8,.78,.72))*(.75+.4*n); }').replace('#include <common>', '#include <common>\nvarying vec4 vT; float bh(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.55);}').replace('#include <normal_fragment_begin>', 'vec3 normal=normalize(vNormal); vec3 nonPerturbedNormal=normal;').replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
#if NUM_DIR_LIGHTS > 0
 if(vMapUv.x>=0.){ float bk=pow(max(dot(normalize(vViewPosition),-directionalLights[0].direction),0.),3.); reflectedLight.directDiffuse+=diffuseColor.rgb*directionalLights[0].color*(.05+.3*bk)*vec3(1.1,1.15,.5); }
#endif`); }; return m; };
    const mat = mk(), dm = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: this.tex, side: THREE.DoubleSide }); dm.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', 'if(vMapUv.x>=0.&&texture2D(map,vMapUv).a<.42) discard;'); };
    this.near = []; this.far = []; for (let sp = 0; sp < 4; sp++) { const a = new THREE.InstancedMesh(treeGeo(sp, q < 1 ? 44 : 120), mat, 900 * q | 0), b = new THREE.InstancedMesh(treeGeo(sp, 10), mat, 4500 * q | 0); for (const m of [a, b]) { m.frustumCulled = false; m.count = 0; m.setColorAt(0, new THREE.Color()); scene.add(m); } a.castShadow = true; a.customDepthMaterial = dm; a.receiveShadow = true; this.near.push(a); this.far.push(b); } this.o = new THREE.Object3D(); this.c = new THREE.Color();
  }
  fill(list, px, pz, rn) { const kn = [0, 0, 0, 0], kf = [0, 0, 0, 0], o = this.o; for (const [x, z, sp, r] of list) { const d = Math.hypot(x - px, z - pz), nr = d < rn, m = (nr ? this.near : this.far)[sp], k = nr ? kn : kf; if (k[sp] >= m.instanceMatrix.count) continue; o.position.set(x, 0, z); o.rotation.set(0, r, 0); const s = .72 + (r * 7 % 50) / 100; o.scale.set(s, s * (.9 + (r % 9) / 40), s); o.updateMatrix(); m.setMatrixAt(k[sp], o.matrix); const v = .8 + (r % 13) / 32; m.setColorAt(k[sp]++, this.c.setRGB(v * (1 + (r % 7) / 40), v, v * .9)); } for (let i = 0; i < 4; i++) { this.near[i].count = kn[i]; this.far[i].count = kf[i]; for (const m of [this.near[i], this.far[i]]) { m.instanceMatrix.needsUpdate = true; m.instanceColor.needsUpdate = true; } } }
}
