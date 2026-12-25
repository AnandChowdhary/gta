// Turns one chunk of map data into geometry, off the main thread.
import { L } from './layers.js';
import { Buf, Face, hash } from './buf.js';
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
const N0 = [L.plaster];
const UP = [[L.kWin, L.kDoor, L.kGlass, L.kWin], [L.vWin, L.vWin, L.brick], [L.fWin, L.fBalc], N0, N0, N0, [L.stone], N0, [L.iWin]];
const GR = [[L.kGate, L.kStilt, L.kStilt, L.kGate], [L.vShut, L.vWin], [L.fWin, L.kStilt], N0, N0, N0, [L.stone], N0, [L.iWin]];
const W = [255, 255, 255], sc = r => r.map(v => v / 10);
const inside = (x, z, r) => { let c = false; for (let i = 0, j = r.length - 2; i < r.length; j = i, i += 2) if ((r[i + 1] > z) !== (r[j + 1] > z) && x < (r[j] - r[i]) * (z - r[i + 1]) / (r[j + 1] - r[i + 1]) + r[i]) c = !c; return c; };
// The street front of a GK-2 house: stilt parking, deep balconies, cladding, boundary wall and gate.
const PLANT = [[255, 255, 255], [225, 255, 190], [255, 235, 200]], GATES = [L.gateA, L.gateB, L.gateC, L.gateB];
function front(o, p, h, s, col, fb, fh, nf, top) {
  const f = new Face(o, p[2], p[3], p[0], p[1]), w = f.w, st = s % 5, gap = fb / 10, stilt = nf >= 4, h1 = hash(s, 1.7), clad = [[L.stone, [214, 198, 176]], [L.wood, [150, 98, 62]], [L.panel, [92, 92, 96]], [L.brick, W], [L.tile, [206, 180, 150]]][Math.floor(h1 * 5)], trim = [[44, 42, 42], [92, 62, 42], [236, 232, 224]][s % 3];
  const x0 = s % 2 ? .4 : w * .3, x1 = s % 2 ? w * .72 : w - .4, dep = stilt ? 1.35 : 1, um = 2.4, bays = Math.max(1, Math.round((x1 - x0) / 2.6)), bw = (x1 - x0) / bays;
  if (stilt) { const D = 5; f.pan(0, w, 0, fh, -D, L.kGate, [150, 146, 140], 0, s, [0, 0, Math.max(1, Math.round(w / 3.4)), 1]); f.flat(0, w, 0, -D, .06, 1, L.floorA, [190, 182, 172], 1.4, s); f.flat(0, w, 0, -D, fh - .05, -1, L.plaster, W, 3, s); for (const [a, d] of [[0, 1], [w, -1]]) f.side(a, 0, -D, 0, fh, d, L.plaster, col, 3, s); const n = Math.max(2, Math.round(w / 4)); for (let k = 0; k <= n; k++) { const a = Math.min(w - .2, Math.max(.2, w * k / n)); f.box(a, fh / 2, -.25, .19, fh / 2, .22, clad[0], clad[1], s); } f.b.lit = 90; for (let a = 1.5; a < w; a += 3) f.box(a, fh - .08, -2, .12, .03, .12, L.lamp, W); f.b.lit = 0; f.pan(w * .42, w * .42 + 1.3, .06, 2.2, -D + .05, L.gateC, [150, 110, 80]); }
  else { f.pan(0, w, 0, fh, 0, L.plaster, col, 3, s); f.pan(w * .12, w * .12 + 1.15, .1, 2.3, .05, L.gateC, [170, 120, 84]); f.box(w * .12 + .57, 2.5, .4, .9, .06, .45, L.concrete, W); f.pan(w * .45, w * .85, .9, 2.4, .04, L.pane, W, 0, s, [s % 7, 0, s % 7 + .98, .98]); for (let k = 0; k <= 8; k++) f.box(w * (.45 + .05 * k), 1.65, .07, .012, .76, .012, L.solid, DARK2); f.box(w * .65, 2.52, .25, w * .23, .05, .28, L.concrete, W); }
  f.pan(0, w, fh, top, 0, st === 2 ? clad[0] : L.plaster, st === 2 ? clad[1] : col, st === 2 ? um : 3, s); f.pan(0, w, top, h, 0, L.plaster, col, 3, s);
  for (let q = 1; q < nf; q++) {
    const y = q * fh; f.box((x0 + x1) / 2, y, dep / 2, (x1 - x0) / 2 + .1, .11, dep / 2, L.concrete, col); f.flat(x0, x1, 0, dep, y + .115, 1, L.floorA, [206, 170, 140], 1.2);
    for (let k = 0; k < bays; k++) { const a = x0 + bw * k + .22, e = x0 + bw * (k + 1) - .22; f.pan(a, e, y + .12, y + 2.45, .03, L.pane, W, 0, s + q, [k + s % 9, q, k + s % 9 + .98, q + .98]); f.box((a + e) / 2, y + 1.3, .05, .03, 1.18, .035, L.solid, trim); f.box((a + e) / 2, y + 2.48, .05, (e - a) / 2 + .04, .04, .05, L.solid, trim); for (const v of [a, e]) f.box(v, y + 1.3, .05, .035, 1.2, .045, L.solid, trim); }
    const oth = s % 2 ? [w * .72 + .5, w - .3] : [.3, w * .3 - .5]; if (oth[1] - oth[0] > .8) { f.pan(oth[0], oth[1], y + .95, y + 2.3, .03, L.pane, W, 0, s + q, [q + 3, q + s % 5, q + 3.98, q + s % 5 + .98]); f.box((oth[0] + oth[1]) / 2, y + .9, .12, (oth[1] - oth[0]) / 2 + .08, .045, .14, L.concrete, W); f.box((oth[0] + oth[1]) / 2, y + 2.4, .24, (oth[1] - oth[0]) / 2 + .15, .05, .26, L.concrete, W); if (hash(s, q) < .6) { const a = (oth[0] + oth[1]) / 2; f.box(a, y + .48, .24, .4, .28, .16, L.solid, [230, 228, 220]); f.pan(a - .38, a + .38, y + .22, y + .74, .405, L.fan, W); } }
    const po = dep - .05, mid = (x0 + x1) / 2, hw = (x1 - x0) / 2; if (st === 0 || st === 3) { f.pan(x0, x1, y + .12, y + 1, po, L.pane, [190, 220, 215], 0, 0, [20, 20, 20.98, 20.2]); f.box(mid, y + 1.03, po, hw + .02, .025, .035, L.metal, [180, 184, 188]); for (let a = x0; a <= x1 + .01; a += hw * 2 / Math.max(2, Math.round(hw))) f.box(a, y + .57, po, .025, .47, .025, L.metal, [180, 184, 188]); } else if (st === 1 || st === 4) { f.pan(x0, x1, y + .1, y + 1.05, po, L.rail, [90, 88, 92], 0, 0, [0, 0, hw * 1.7, 1]); f.box(mid, y + 1.07, po, hw, .03, .035, L.wood, [130, 84, 52]); } else { f.box(mid, y + .5, po, hw, .42, .09, clad[0], clad[1], s, 1 / um); f.box(mid, y + 1.05, po - .05, hw - .1, .2, .16, L.hedge, PLANT[s % 3], 0, 1); }
    for (let a = x0 + .4; a < x1 - .2; a += .7) if (hash(a * 3, s + q) < .42) { f.cyl(a, y + .11, dep - .32, .12, .24, 7, L.brick, W, .16); const v = .16 + hash(q, a) * .26; f.box(a, y + .33 + v, dep - .32, .17, v, .17, L.hedge, PLANT[q % 3], 0, 1.2); }
    if (st === 4) for (const a of [x0 + .16, x1 - .16]) f.cyl(a, y + .1, dep - .16, .13, fh - .2, 10, L.solid, [246, 242, 232], .11, false);
  }
  if (st === 0) { f.box(x0 - .02, (fh + top) / 2, dep / 2 + .06, .12, (top - fh) / 2 + .15, dep / 2 + .1, clad[0], clad[1], s, 1 / um); f.box(x1 + .02, (fh + top) / 2, dep / 2 + .06, .12, (top - fh) / 2 + .15, dep / 2 + .1, clad[0], clad[1], s, 1 / um); f.box((x0 + x1) / 2, top + .02, dep / 2 + .06, (x1 - x0) / 2 + .14, .13, dep / 2 + .1, clad[0], clad[1], s, 1 / um); }
  else f.box((x0 + x1) / 2, top - .02, dep / 2 + .1, (x1 - x0) / 2 + .2, .08, dep / 2 + .15, L.concrete, col);
  if (st === 3) f.pan(x0 - 1 > .1 ? x0 - 1 : x1 + .05, x0 - 1 > .1 ? x0 - .05 : Math.min(w - .05, x1 + 1), fh, top, .06, L.jaali, W, 1.1);
  f.box(w / 2, h + .03, .02, w / 2, .05, .16, L.concrete, col); if (s % 3 === 0) { for (let k = 0; k < 6; k++) f.box((x0 + x1) / 2, h + 1.5, -.3 - k * .5, (x1 - x0) / 2, .05, .05, L.wood, [130, 88, 58]); for (const a of [x0 + .1, x1 - .1]) for (const q of [-.3, -2.8]) f.box(a, h + .7, q, .06, .8, .06, L.wood, [130, 88, 58]); }
  // boundary
  const g = gap > 2.4 ? gap - 1.3 : .12, gl = GATES[s % 4], gc = s % 4 === 3 ? [235, 235, 232] : W, gw = Math.min(3.5, w * .42), g0 = s % 2 ? w - gw - .5 : .5, wc = clad, H = 1.45 + (s % 3) * .2;
  if (gap > 2.4 || !stilt) for (const [a, e] of [[0, g0 - .25], [g0 + gw + .25, w]]) if (e - a > .3) { f.box((a + e) / 2, H / 2, g, (e - a) / 2, H / 2, .11, s % 2 ? L.plaster : wc[0], s % 2 ? col : wc[1], s, 1 / um); f.box((a + e) / 2, H + .04, g, (e - a) / 2, .04, .16, L.concrete, W); if (s % 3 !== 1) f.box((a + e) / 2, H + .3, g - .05, (e - a) / 2 - .1, .24, .15, L.hedge, PLANT[s % 3], 0, 1); }
  f.pan(g0, g0 + gw, .08, 2.05, g, gl, gc); f.pan(g0, g0 + gw, .08, 2.05, g - .04, gl, gc); for (const a of [g0 - .22, g0 + gw + .22]) { f.box(a, 1.15, g, .2, 1.15, .2, wc[0], wc[1], s, 1 / um); f.box(a, 2.35, g, .25, .05, .25, L.concrete, W); f.b.lit = 30; f.box(a, 2.52, g, .1, .13, .1, L.lamp, [255, 236, 200]); f.b.lit = 0; } f.box(g0 - .22, 1.55, g + .21, .15, .1, .015, L.solid, s % 2 ? [28, 28, 30] : [196, 160, 84]);
  if (gap > 2) { const m = (g + gap) / 2; f.flat(g0 - .1, g0 + gw + .1, g, gap + .2, .15, 1, L.concrete, W, 2); if (s % 4 === 1) for (const a of [.7, w - .7]) if (a < g0 - .4 || a > g0 + gw + .4) f.box(a, .42, Math.min(m, g + .6), .45, .42, .35, L.hedge, PLANT[s % 3], 0, 1); }
}
const DARK2 = [36, 36, 38];
function buildings(o, d, near) {
  const bl = (d.b || []).map(r => { const p = sc(r.slice(3)); let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9; for (let i = 0; i < p.length; i += 2) { x0 = Math.min(x0, p[i]); x1 = Math.max(x1, p[i]); z0 = Math.min(z0, p[i + 1]); z1 = Math.max(z1, p[i + 1]); } return { h: r[0] / 10, t: r[1], s: r[2], p, bb: [x0, z0, x1, z1] }; });
  const fbs = new Map(d.fb || []);
  bl.forEach((b, bi) => {
    const { p, t, s, h } = b; if (t === 9) return; // market plots have their own builder
    const pal = PAL[t], col = pal[s % pal.length], fh = FLOOR[t], nf = Math.max(1, Math.round((h - .6) / fh)), top = nf * fh, par = Math.max(.35, h - top), up = UP[t], gr = GR[t], fb = near ? fbs.get(bi) : 0;
    const area = (b.bb[2] - b.bb[0]) * (b.bb[3] - b.bb[1]);
    for (let i = 0; i < p.length; i += 2) {
      const j = (i + 2) % p.length, ax = p[i], az = p[i + 1], bx = p[j], bz = p[j + 1], dx = bx - ax, dz = bz - az, len = Math.hypot(dx, dz); if (len < .15) continue;
      if (fb && !i) { front(o, p, h, s, col, fb, fh, nf, top); continue; }
      const nx = dz / len, nz = -dx / len, mx = (ax + bx) / 2 + nx * 2.4, mz = (az + bz) / 2 + nz * 2.4;
      let blocked = false; if (near) for (const q of bl) if (q !== b && mx > q.bb[0] && mx < q.bb[2] && mz > q.bb[1] && mz < q.bb[3] && q.h > h * .5 && inside(mx, mz, q.p)) { blocked = true; break; }
      const nb = Math.max(1, Math.round(len / 3.4));
      if (len < 1.6 || blocked || fb && t < 3 && (i === 2 || i === p.length - 2) && hash(s, i) < .5) { o.wall(ax, az, bx, bz, 0, h, 0, len / 3, 0, h / 3, t === 6 ? L.stone : L.plaster, s, col); continue; }
      const strips = near ? nb : 1;
      for (let k = 0; k < strips; k++) {
        const f0 = k / strips, f1 = (k + 1) / strips, sx = ax + dx * f0, sz = az + dz * f0, ex = ax + dx * f1, ez = az + dz * f1, w = near ? 1 : nb, rh = hash(s + (t === 0 ? 0 : k), i + k * .37);
        const lu = t === 0 ? up[(s + ((k * 7 + i) % 3 ? 0 : 1)) % up.length] : up[(s + (t === 2 ? k : 0)) % up.length];
        o.wall(sx, sz, ex, ez, 0, fh, 0, w, 0, 1, fb ? L.vWin : gr[Math.floor(rh * gr.length)], s, col); if (nf > 1) o.wall(sx, sz, ex, ez, fh, top, k, k + w, 1, nf, lu, s, lu === L.brick ? W : col);
      }
      o.wall(ax, az, bx, bz, top, h, 0, len / 3, 0, par / 3, t === 6 ? L.stone : L.plaster, s, col);
      if (near && !fb && t < 3 && len > 4.2 && nf > 1) { const an = Math.atan2(dz, dx), dep = .6, hw = len / 2 * (s % 2 ? .92 : .6), cx = (ax + bx) / 2 + nx * dep, cz = (az + bz) / 2 + nz * dep; for (let q = 1; q < nf; q++) { const y = q * fh; o.box(cx, y, cz, hw, .1, dep, an, L.concrete, col); const rx = cx + nx * dep, rz = cz + nz * dep, ux = dx / len * hw, uz = dz / len * hw; o.wall(rx - ux, rz - uz, rx + ux, rz + uz, y + .05, y + 1.05, 0, hw * 1.6, 0, 1, L.rail, 0, [70, 70, 75]); } }
    }
    o.poly([p], top + .02, L.roof, W, .25, s);
    if (near && area > 30 && t !== 6) { // stair room and water tanks
      const cx = (p[0] + p[Math.floor(p.length / 4) * 2]) / 2, cz = (p[1] + p[Math.floor(p.length / 4) * 2 + 1]) / 2; if (!inside(cx, cz, p)) return;
      o.box(cx, top + 1.2, cz, 1.3, 1.2, 1.6, s, L.plaster, col); const n = 1 + s % 3; for (let k = 0; k < n; k++) { const x = cx + 2.2 + k * 1.5 * Math.cos(s), z = cz + k * 1.5 * Math.sin(s); if (inside(x, z, p)) { const c = s % 5 ? [60, 60, 64] : [225, 225, 225]; o.cyl(x, top + .5, z, .6, 1.05, 12, L.louvre, c, .57); o.cyl(x, top + 1.55, z, .57, .16, 12, L.solid, c, .2); } }
      if (s % 4 === 0 && inside(cx - 3, cz, p)) { o.box(cx - 3, top + .9, cz, .9, .03, .6, s, L.pane, [40, 60, 110]); o.cyl(cx - 3, top + 1.3, cz, .16, 1.4, 8, L.metal, W); }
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
  for (const x of d.x || []) { const k = x[0], p = sc(x.slice(1)); for (let i = 0; i + 3 < p.length; i += 2) { const l = Math.hypot(p[i + 2] - p[i], p[i + 3] - p[i + 1]); if (l < .1) continue; if (k) o.wall(p[i], p[i + 1], p[i + 2], p[i + 3], 0, 1.35, 0, l / 1.35, 0, 1, L.railG, 0, W); else { const an = Math.atan2(p[i + 3] - p[i + 1], p[i + 2] - p[i]); o.box((p[i] + p[i + 2]) / 2, 1.05, (p[i + 1] + p[i + 3]) / 2, l / 2 + .05, 1.05, .13, an, L.bwall, [235, 230, 225], 0, .48); } } }
  for (const r of roads) { const [x0, z0, x1, z1, w, cls, one, dist] = r; if (cls > 3) continue; const len = Math.hypot(x1 - x0, z1 - z0), ux = (x1 - x0) / len, uz = (z1 - z0) / len, st = cls < 3 ? 30 : 38; for (let s = st - (dist % st); s < len; s += st) { const sd = 1, nx = -uz * sd, nz = ux * sd, k = w / 2 + .55, x = x0 + ux * s + nx * k, z = z0 + uz * s + nz * k, H = cls < 3 ? 8.5 : 6; o.cyl(x, 0, z, .1, H, 6, L.metal, [150, 152, 156], .06); const an = Math.atan2(-nz, -nx); o.box(x - nx * .9, H, z - nz * .9, 1, .04, .04, an, L.metal, [150, 152, 156]); o.box(x - nx * 1.9, H - .03, z - nz * 1.9, .38, .05, .14, an, L.lamp, W); for (let k = 0; k < 4; k++) o.cyl(x, k * .32 + .1, z, .11, .32, 6, L.solid, k % 2 ? [236, 190, 40] : [30, 30, 32], .11, false); } }
}
self.onmessage = ({ data: { id, d, roads, near } }) => { const o = new Buf(); ground(o, d, roads, near); buildings(o, d, near); if (near) details(o, d, roads); const g = o.out(); self.postMessage({ id, near, g }, Object.values(g).map(a => a.buffer)); };
