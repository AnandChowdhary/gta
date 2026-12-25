// Small geometry writer shared by the chunk worker and the market builder.
import { ShapeUtils, Vector2 } from 'three';
export class Buf {
  constructor() { this.p = []; this.n = []; this.u = []; this.m = []; this.c = []; this.i = []; this.k = 0; this.lit = 0; }
  v(x, y, z, nx, ny, nz, u, w, l, s, c) { this.p.push(x, y, z); this.n.push(nx * 127, ny * 127, nz * 127, 0); this.u.push(u, w); this.m.push(l, s, this.lit, 0); this.c.push(c[0], c[1], c[2], 255); return this.k++; }
  quad(a, b, c, d, n, uv, l, s, col) { const q = [a, b, c, d].map((p, i) => this.v(p[0], p[1], p[2], n[0], n[1], n[2], uv[i][0], uv[i][1], l, s, col)); const x1 = b[0] - a[0], y1 = b[1] - a[1], z1 = b[2] - a[2], x2 = c[0] - a[0], y2 = c[1] - a[1], z2 = c[2] - a[2]; (y1 * z2 - z1 * y2) * n[0] + (z1 * x2 - x1 * z2) * n[1] + (x1 * y2 - y1 * x2) * n[2] < 0 ? this.i.push(q[0], q[2], q[1], q[0], q[3], q[2]) : this.i.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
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
export const hash = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
// A facade's own axes, seen from the street: s runs left to right, y is up, o comes out towards you.
export class Face {
  constructor(b, lx, lz, rx, rz) { this.b = b; this.x = lx; this.z = lz; const w = this.w = Math.hypot(rx - lx, rz - lz); this.c = (rx - lx) / w; this.q = (rz - lz) / w; this.a = Math.atan2(this.q, this.c); }
  at(s, o) { return [this.x + this.c * s - this.q * o, this.z + this.q * s + this.c * o]; }
  box(s, y, o, hs, hy, ho, l, col, seed = 0, us = .5) { const [x, z] = this.at(s, o); this.b.box(x, y, z, hs, hy, ho, this.a, l, col, seed, us); }
  cyl(s, y0, o, r, h, seg, l, col, r2, cap) { const [x, z] = this.at(s, o); this.b.cyl(x, y0, z, r, h, seg, l, col, r2, cap); }
  // flat panel facing the street; uv defaults to one texture per `m` metres
  pan(s0, s1, y0, y1, o, l, col, m = 0, seed = 0, uv = null) { const [ax, az] = this.at(s0, o), [bx, bz] = this.at(s1, o), t = uv || (m ? [0, 0, (s1 - s0) / m, (y1 - y0) / m] : [0, 0, 1, 1]); this.b.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], [-this.q, 0, this.c], [[t[0], t[1]], [t[2], t[1]], [t[2], t[3]], [t[0], t[3]]], l, seed, col); }
  // panel running away from the street at s; dir is the way it faces along s
  side(s, o0, o1, y0, y1, dir, l, col, m = 0, seed = 0) { const [ax, az] = this.at(s, o0), [bx, bz] = this.at(s, o1), u = m ? Math.abs(o1 - o0) / m : 1, v = m ? (y1 - y0) / m : 1; this.b.quad([ax, y0, az], [bx, y0, bz], [bx, y1, bz], [ax, y1, az], [this.c * dir, 0, this.q * dir], [[0, 0], [u, 0], [u, v], [0, v]], l, seed, col); }
  flat(s0, s1, o0, o1, y, up, l, col, m = 1, seed = 0) { const p = [[s0, o0], [s1, o0], [s1, o1], [s0, o1]].map(([s, o]) => { const [x, z] = this.at(s, o); return [x, y, z]; }); this.b.quad(...p, [0, up, 0], [[0, 0], [(s1 - s0) / m, 0], [(s1 - s0) / m, (o1 - o0) / m], [0, (o1 - o0) / m]], l, seed, col); }
}
