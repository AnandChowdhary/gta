// Turns one chunk of map data into geometry, off the main thread.
import { ShapeUtils, Vector2 } from 'three';
import { L } from './layers.js';
const C = 200;
const PAL = [
  [[245, 238, 222], [250, 247, 240], [228, 214, 190], [214, 190, 160], [205, 196, 184], [236, 222, 200], [190, 150, 122], [222, 226, 222]],
  [[240, 205, 170], [205, 222, 215], [240, 232, 210], [214, 170, 150], [190, 208, 222], [238, 222, 160], [225, 190, 200]],
  [[242, 226, 205], [235, 205, 185], [248, 244, 236], [225, 214, 190], [214, 180, 160]],
  [[245, 240, 230], [226, 212, 190], [212, 206, 200], [240, 228, 208]],
  [[235, 230, 222], [200, 205, 210], [222, 205, 180], [245, 245, 245]],
  [[252, 250, 243]], [[235, 220, 200], [215, 195, 175]], [[250, 248, 242]], [[245, 236, 220], [235, 215, 195], [240, 240, 236]],
].map(a => a.map(c => c.map(v => Math.round(Math.sqrt(v / 255) * 255))));
const FLOOR = [3.15, 2.9, 3, 3.5, 3.6, 5.2, 4, 3.7, 3.6];
const UP = [[L.kWin, L.kDoor, L.kGlass, L.kWin], [L.vWin, L.vWin, L.brick], [L.fWin, L.fBalc], [L.sUp], [L.oRib, L.oGrid], [L.cUp], [L.stone], [L.mis], [L.iWin]];
const GR = [[L.kGate, L.kStilt, L.kStilt, L.kGate], [L.vShut, L.vWin], [L.fWin, L.kStilt], [L.sGlass, L.sGlass, L.sGlass, L.sShut], [L.oLob], [L.cShop], [L.stone], [L.misG, L.mis, L.mis], [L.iWin]];
class Buf {
  constructor() { this.p = []; this.n = []; this.u = []; this.m = []; this.c = []; this.i = []; this.k = 0; }
  v(x, y, z, nx, ny, nz, u, w, l, s, c) { this.p.push(x, y, z); this.n.push(nx * 127, ny * 127, nz * 127, 0); this.u.push(u, w); this.m.push(l, s, 0, 0); this.c.push(c[0], c[1], c[2], 255); return this.k++; }
  quad(a, b, c, d, n, uv, l, s, col) { const q = [a, b, c, d].map((p, i) => this.v(p[0], p[1], p[2], n[0], n[1], n[2], uv[i][0], uv[i][1], l, s, col)); this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
  // wall between two ground points; right-hand side seen from outside is `a`
  wall(ax, az, bx, bz, y0, y1, u0, u1, v0, v1, l, s, col, ya, yb) { const dx = bx - ax, dz = bz - az, m = Math.hypot(dx, dz) || 1, n = [dz / m, 0, -dx / m]; this.quad([bx, yb?.[0] ?? y0, bz], [ax, ya?.[0] ?? y0, az], [ax, ya?.[1] ?? y1, az], [bx, yb?.[1] ?? y1, bz], n, [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], l, s, col); }
  box(cx, cy, cz, sx, sy, sz, ang, l, col, s = 0, us = .5) {
    const c = Math.cos(ang), q = Math.sin(ang), P = (x, z) => [cx + x * c - z * q, cz + x * q + z * c], e = [P(-sx, -sz), P(sx, -sz), P(sx, sz), P(-sx, sz)], L4 = [sx, sz, sx, sz];
    for (let i = 0; i < 4; i++) { const a = e[i], b = e[(i + 1) % 4]; this.wall(a[0], a[1], b[0], b[1], cy - sy, cy + sy, 0, L4[i] * 2 * us, 0, sy * 2 * us, l, s, col); }
    for (const y of [1, -1]) { const p = y > 0 ? [e[3], e[2], e[1], e[0]] : e; this.quad(...p.map(v => [v[0], cy + sy * y, v[1]]), [0, y, 0], [[0, 0], [sx * 2 * us, 0], [sx * 2 * us, sz * 2 * us], [0, sz * 2 * us]], l, s, col); }
  }
  cyl(x, y0, z, r, h, seg, l, col, r2 = r, cap = true) { for (let i = 0; i < seg; i++) { const a = i / seg * 6.2832, b = (i + 1) / seg * 6.2832, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b); const q = [this.v(x + ca * r, y0, z + sa * r, ca, 0, sa, i / seg, 0, l, 0, col), this.v(x + cb * r, y0, z + sb * r, cb, 0, sb, (i + 1) / seg, 0, l, 0, col), this.v(x + cb * r2, y0 + h, z + sb * r2, cb, 0, sb, (i + 1) / seg, 1, l, 0, col), this.v(x + ca * r2, y0 + h, z + sa * r2, ca, 0, sa, i / seg, 1, l, 0, col)]; this.i.push(q[0], q[2], q[1], q[0], q[3], q[2]); if (cap) { const t = [this.v(x, y0 + h, z, 0, 1, 0, 0, 0, l, 0, col), this.v(x + ca * r2, y0 + h, z + sa * r2, 0, 1, 0, 0, 0, l, 0, col), this.v(x + cb * r2, y0 + h, z + sb * r2, 0, 1, 0, 0, 0, l, 0, col)]; this.i.push(t[0], t[2], t[1]); } } }
  poly(rings, y, l, col, us = .25, s = 0) {
    const pts = rings.map(r => { const o = []; for (let i = 0; i < r.length; i += 2) o.push(new Vector2(r[i], r[i + 1])); return o; });
    let tr; try { tr = ShapeUtils.triangulateShape(pts[0], pts.slice(1)); } catch { return; }
    const all = pts.flat(), b = this.k; for (const p of all) this.v(p.x, y, p.y, 0, 1, 0, p.x * us, p.y * us, l, s, col);
    for (const [q, w, e] of tr) { const A = all[q], B = all[w], D = all[e]; if (!A || !B || !D) continue; const cr = (B.x - A.x) * (D.y - A.y) - (B.y - A.y) * (D.x - A.x); cr > 0 ? this.i.push(b + q, b + e, b + w) : this.i.push(b + q, b + w, b + e); }
  }
  out() { return { p: new Float32Array(this.p), n: new Int8Array(this.n), u: new Float32Array(this.u), m: new Uint8Array(this.m), c: new Uint8Array(this.c), i: new Uint32Array(this.i) }; }
}
const W = [255, 255, 255], sc = r => r.map(v => v / 10);
const inside = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
const hash = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
function buildings(o, d, near) {
  const bl = (d.b || []).map(r => { const p = sc(r.slice(3)); let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); } return { h: r[0] / 10, t: r[1], s: r[2], p, bb: [x0, z0, x1, z1] }; });
  const ci = new Map((d.ci || []).map(c => [c[0], sc(c.slice(1))]));
  bl.forEach((b, bi) => {
    const { p, t, s, h } = b, pal = PAL[t], col = pal[s % pal.length], fh = FLOOR[t], nf = Math.max(1, Math.round((h - .6) / fh)), top = nf * fh, par = Math.max(.35, h - top), up = UP[t], gr = GR[t], base = t === 0 && s % 3 === 0 ? 1 : 0;
    const area = (b.bb[2] - b.bb[0]) * (b.bb[3] - b.bb[1]);
    const inner = ci.get(bi);
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length, ax = p[i], az = p[i + 1], bx = p[j], bz = p[j + 1], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz); if (len < .15) continue;
      const nx = dz / len, nz = -dx / len, mx = (ax + bx) / 2 + nx * 2.4, mz = (az + bz) / 2 + nz * 2.4;
      let blocked = false; if (near && t !== 5) for (const q of bl) if (q !== b && mx > q.bb[0] && mx < q.bb[2] && mz > q.bb[1] && mz < q.bb[3] && q.h > h * .5 && inside(mx, mz, q.p)) { blocked = true; break; }
      const bay = t === 4 ? 4 : t === 5 ? 6.8 : t === 7 ? 4 : 3.4, nb = Math.max(1, Math.round(len / bay)), y1 = fh;
      if (len < 1.6 || blocked) { const l = blocked && t === 1 ? L.brick : t === 6 ? L.stone : L.plaster; o.wall(ax, az, bx, bz, t === 5 ? fh * .92 : 0, h, 0, len / 3, 0, h / 3, l, s, col); continue; }
      const strips = near ? nb : 1;
      for (let k = 0; k < strips; k++) {
        const f0 = k / strips, f1 = (k + 1) / strips, sx = ax + dx * f0, sz = az + dz * f0, ex = ax + dx * f1, ez = az + dz * f1, w = near ? 1 : nb, rh = hash(s + (t === 0 ? 0 : k), i + k * .37);
        const lu = t === 0 ? up[(s + ((k * 7 + i) % 3 ? 0 : 1)) % up.length] : up[(s + (t === 2 ? k : 0)) % up.length];
        if (t !== 5) o.wall(sx, sz, ex, ez, 0, y1, 0, w, 0, 1, gr[Math.floor(rh * gr.length)], s, t === 3 ? W : col);
        if (nf > 1) o.wall(sx, sz, ex, ez, t === 5 ? fh * .92 : y1, top, k, k + w, 1, nf + (t === 5 ? .08 : 0), lu, s, lu === L.brick ? W : col);
      }
      o.wall(ax, az, bx, bz, top, h, 0, len / 3, 0, par / 3, t === 6 ? L.stone : L.plaster, s, col);
      if (!near) continue;
      if (t === 5) { // the colonnade
        const n = Math.max(1, Math.round(len / 3.4)), iy = fh * .92; for (let k = 0; k < n; k++) { const f = (k + .5) / n, x = ax + dx * f - nx * .45, z = az + dz * f - nz * .45; o.cyl(x, 0, z, .34, iy - .35, 10, L.solid, col, .29, false); const an = Math.atan2(dz, dx); o.box(x, iy - .2, z, .45, .2, .45, an, L.solid, col); o.box(x, .15, z, .46, .15, .46, an, L.solid, col); }
        const an = Math.atan2(dz, dx); o.box((ax + bx) / 2 + nx * .2, iy + .05, (az + bz) / 2 + nz * .2, len / 2 + .2, .16, .3, an, L.solid, col); o.box((ax + bx) / 2 + nx * .25, top, (az + bz) / 2 + nz * .25, len / 2 + .2, .2, .4, an, L.solid, col);
      } else if ((t === 0 || t === 1 || t === 2) && len > 4.2 && nf > 1) { // balconies
        const an = Math.atan2(dz, dx), dep = t === 1 ? .45 : .65, hw = len / 2 * (s % 2 ? .92 : .6), cx = (ax + bx) / 2 + nx * dep, cz = (az + bz) / 2 + nz * dep;
        for (let q = 1; q < nf; q++) { if (t === 1 && hash(s, q + i) < .4) continue; const y = q * fh; o.box(cx, y, cz, hw, .1, dep, an, L.concrete, col); const g = s % 4 === 0; const rx = cx + nx * dep, rz = cz + nz * dep, ux = dx / len * hw, uz = dz / len * hw; if (g || t === 1) { o.box(rx, y + .5, rz, hw, .45, .05, an, L.solid, col); } else o.wall(rx - ux, rz - uz, rx + ux, rz + uz, y + .05, y + 1.05, 0, hw * 1.6, 0, 1, L.rail, 0, [70, 70, 75]); }
      } else if (t === 3 && len > 4) { const an = Math.atan2(dz, dx); o.box((ax + bx) / 2 + nx * .5, 2.72, (az + bz) / 2 + nz * .5, len / 2, .06, .5, an, L.solid, [[190, 70, 55], [60, 110, 80], [60, 80, 130], [200, 160, 70]][s % 4]); }
      if (t === 7 && len > 6) { const n = nb; for (let k = 0; k <= n; k++) { const x = ax + dx * k / n + nx * .3, z = az + dz * k / n + nz * .3; o.box(x, h / 2, z, .16, h / 2, .4, Math.atan2(dz, dx), L.concrete, W); } for (let q = 1; q <= nf; q++) o.box((ax + bx) / 2 + nx * .3, q * fh, (az + bz) / 2 + nz * .3, len / 2, .13, .4, Math.atan2(dz, dx), L.concrete, W); }
    }
    o.poly([p], top + .02, L.roof, W, .25, s);
    if (inner) { const q = inner; for (let i = 0; i < q.length; i += 2) { const j = (i + 2) % q.length, len = Math.hypot(q[j] - q[i], q[j + 1] - q[i + 1]); if (len < .2) continue; const n = near ? Math.max(1, Math.round(len / 4.2)) : 1; for (let k = 0; k < n; k++) { const a = k / n, c = (k + 1) / n, X = v => q[i] + (q[j] - q[i]) * v, Z = v => q[i + 1] + (q[j + 1] - q[i + 1]) * v; o.wall(X(a), Z(a), X(c), Z(c), 0, fh * .92, 0, near ? 1 : len / 4.2, 0, 1, L.cShop, s + k, W); } } if (near) { o.poly([p], fh * .92, L.plaster, col, .3); o.poly([p], .1, L.marble, [235, 222, 208], .5); } }
    if (near && area > 30 && t !== 6) { // rooftop clutter: water tanks, stair room
      const cx = (p[0] + p[Math.floor(p.length / 4) * 2]) / 2, cz = (p[1] + p[Math.floor(p.length / 4) * 2 + 1]) / 2; if (!inside(cx, cz, p)) return;
      if (t < 4) { o.box(cx, top + 1.2, cz, 1.3, 1.2, 1.6, s, L.plaster, col); const n = 1 + s % 3; for (let k = 0; k < n; k++) { const x = cx + 2.2 + k * 1.5 * Math.cos(s), z = cz + k * 1.5 * Math.sin(s); if (inside(x, z, p)) o.cyl(x, top + .5, z, .6, 1.2, 9, L.metal, s % 5 ? [60, 60, 64] : [225, 225, 225], .55); } }
      else for (let k = 0; k < 4; k++) { const x = cx + (hash(s, k) - .5) * 16, z = cz + (hash(k, s) - .5) * 16; if (inside(x, z, p)) o.box(x, top + .8, z, 1.4, .8, 1.1, k, L.metal, [200, 200, 200]); }
    }
  });
}
function ground(o, d, roads, near) {
  o.quad([0, -.04, C], [C, -.04, C], [C, -.04, 0], [0, -.04, 0], [0, 1, 0], [[0, 50], [50, 50], [50, 0], [0, 0]], L.soil, 0, W);
  const S = r => r.map(sc);
  for (const r of d.g || []) o.poly(S(r), 0, L.grass, W);
  for (const r of d.q || []) o.poly(S(r), .015, L.pitch, W);
  for (const r of d.k || []) o.poly(S(r), .01, L.concrete, [200, 198, 195]);
  for (const r of d.w || []) o.poly(S(r), .02, L.water, W, .1);
  const as = (d.a || []).map(S); for (const r of as) o.poly(r, .03, L.asphalt, W, .22);
  for (const r0 of d.f || []) {
    const r = S(r0); o.poly(r, .13, L.paver, W, .5); if (!near) continue;
    r.forEach((q, ri) => { const ccw = ri === 0; for (let i = 0; i < q.length; i += 2) { const j = (i + 2) % q.length, a = [q[i], q[i + 1]], b = [q[j], q[j + 1]]; const e = .05; if ((a[0] < e && b[0] < e) || (a[1] < e && b[1] < e) || (a[0] > C - e && b[0] > C - e) || (a[1] > C - e && b[1] > C - e)) continue; const l = Math.hypot(b[0] - a[0], b[1] - a[1]); if (l < .1) continue; const nx = (b[1] - a[1]) / l, nz = -(b[0] - a[0]) / l, mx = (a[0] + b[0]) / 2 + nx * .35, mz = (a[1] + b[1]) / 2 + nz * .35; let rd = false; for (const k of as) if (inside(mx, mz, k[0])) { rd = true; break; } o.wall(a[0], a[1], b[0], b[1], 0, .13, 0, l / 2.4, 0, .3, rd ? L.kerb : L.concrete, 0, W); } });
  }
  if (!near) return;
  for (const r of roads) { // lane paint: [x0,z0,x1,z1,w,cls,one,dist,junctionStart,junctionEnd]
    const [x0, z0, x1, z1, w, cls, one, dist, js, je] = r; if (cls > 2) continue;
    const len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len, nx = -uz, nz = ux, a0 = js ? 9 : 0, a1 = len - (je ? 9 : 0); if (a1 <= a0) continue;
    const strip = (s, e, off, hw, c) => { s = Math.max(s, a0); e = Math.min(e, a1); if (e - s < .2) return; const P = (d, k) => [x0 + ux * d + nx * k, .045, z0 + uz * d + nz * k]; o.quad(P(s, off - hw), P(e, off - hw), P(e, off + hw), P(s, off + hw), [0, 1, 0], [[0, 0], [(e - s) / 2, 0], [(e - s) / 2, .1], [0, .1]], L.paint, 0, c); };
    const lanes = one ? Math.max(1, Math.round(w / 3.4)) : 2;
    for (let k = 1; k < lanes; k++) for (let s = -(dist % 8); s < len; s += 8) strip(s, s + 3, -w / 2 + w * k / lanes, .07, W);
    for (const sd of [-1, 1]) strip(0, len, sd * (w / 2 - .3), .06, one && sd > 0 ? [245, 215, 110] : W);
  }
}
function details(o, d, roads) {
  for (const x of d.x || []) { const k = x[0], p = sc(x.slice(1)); for (let i = 0; i + 3 < p.length; i += 2) { const l = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); if (l < .1) continue; if (k) o.wall(p[i], p[i + 1], p[i + 2], p[i + 3], 0, 1.25, 0, l / 1.6, 0, 1, L.rail, 0, W); else { const an = Math.atan2(p[i + 3] - p[i + 1], p[i + 2] - p[i]); o.box((p[i] + p[i + 2]) / 2, 1.05, (p[i + 1] + p[i + 3]) / 2, l / 2 + .05, 1.05, .13, an, L.bwall, [235, 230, 225], 0, .48); } } }
  for (const r of roads) { const [x0, z0, x1, z1, w, cls, one, dist] = r; if (cls > 3) continue; const len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len, st = cls < 3 ? 30 : 38; for (let s = st - (dist % st); s < len; s += st) { const sd = 1, nx = -uz * sd, nz = ux * sd, k = w / 2 + .55, x = x0 + ux * s + nx * k, z = z0 + uz * s + nz * k, H = cls < 3 ? 8.5 : 6; o.cyl(x, 0, z, .1, H, 6, L.metal, [150, 152, 156], .06); const an = Math.atan2(-nz, -nx); o.box(x - nx * .9, H, z - nz * .9, 1, .04, .04, an, L.metal, [150, 152, 156]); o.box(x - nx * 1.9, H - .03, z - nz * 1.9, .38, .05, .14, an, L.lamp, W); } }
}
self.onmessage = ({ data: { id, d, roads, near } }) => { const o = new Buf(); ground(o, d, roads, near); buildings(o, d, near); if (near) details(o, d, roads); const g = o.out(); self.postMessage({ id, near, g }, Object.values(g).map(a => a.buffer)); };
