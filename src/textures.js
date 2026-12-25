// Every surface in the city is one layer of a texture array, painted here on a canvas.
// RGB = albedo (tinted per building), A = "glass" mask (glossy, untinted, lights up at night).
import * as THREE from 'three';
import { L } from './layers.js';
export { L };
const S = 256;
let seed = 7; const R = (a = 1, b) => { seed = (seed * 16807) % 2147483647; const r = seed / 2147483647; return b === undefined ? r * a : a + r * (b - a); };
export function makeTextures(aniso) {
  const cv = document.createElement('canvas'); cv.width = cv.height = S; const g = cv.getContext('2d', { willReadFrequently: true });
  const n = Object.keys(L).length, data = new Uint8Array(S * S * 4 * n);
  let glass = [];
  const f = (c, x = 0, y = 0, w = S, h = S) => { g.fillStyle = c; g.fillRect(x, y, w, h); };
  const noise = (amt, cnt = 5000, sz = 2) => { for (let i = 0; i < cnt; i++) { const v = R() < .5 ? 0 : 255; g.fillStyle = `rgba(${v},${v},${v},${R(amt)})`; const s = R(1, sz + 1); g.fillRect(R(S), R(S), s, s); } };
  const grime = (a = .1) => { for (let i = 0; i < 14; i++) { const x = R(S), gr = g.createLinearGradient(0, 0, 0, S); gr.addColorStop(0, `rgba(60,45,30,${R(a)})`); gr.addColorStop(1, 'rgba(60,45,30,0)'); g.fillStyle = gr; g.fillRect(x, 0, R(3, 16), S); } };
  const pane = (x, y, w, h, c = '#33424d') => { const gr = g.createLinearGradient(x, y, x + w * .4, y + h); gr.addColorStop(0, '#6f8794'); gr.addColorStop(.5, c); gr.addColorStop(1, '#1d262d'); g.fillStyle = gr; g.fillRect(x, y, w, h); glass.push([x, y, w, h]); };
  const win = (x, y, w, h, fr = '#efeadf', cols = 2, bars = false) => { f('rgba(0,0,0,.28)', x - 5, y - 3, w + 12, h + 12); f(fr, x - 5, y - 5, w + 10, h + 10); const cw = w / cols; for (let i = 0; i < cols; i++) pane(x + i * cw + 2, y + 2, cw - 4, h - 4); if (bars) { g.fillStyle = 'rgba(25,25,25,.8)'; for (let i = 6; i < w; i += 12) g.fillRect(x + i, y, 2, h); for (let i = 14; i < h; i += 24) g.fillRect(x, y + i, w, 2); } f('#d9d2c3', x - 9, y + h + 5, w + 18, 6); };
  // a lit interior: back wall, shelves of small stock on one side, clothes on dummies on the other
  const shop = (x, y, w, h, c) => { const gr = g.createLinearGradient(0, y, 0, y + h); gr.addColorStop(0, '#f0d9a8'); gr.addColorStop(.3, '#b8925c'); gr.addColorStop(1, '#4a3826'); g.fillStyle = gr; g.fillRect(x, y, w, h); for (let i = 0; i < 5; i++) f('#fff4d2', x + 14 + i * w / 5, y + 6, 16, 5); const m = x + w / 2, tone = c ? ['#7a2f2c', '#d9c9a8', '#2f4a5c', '#8d7a55', '#e8e0d0'] : ['#c9b48a', '#8c4a38', '#e6ddc8', '#56705c', '#3d4c63', '#b98a3e'];
    for (let r = 0; r < 4; r++) { const sy = y + 46 + r * 34; f('#3a2a1c', x + 8, sy, w / 2 - 18, 3); for (let i = x + 11; i < m - 18;) { const bw = R(4, 9), bh = R(9, 22); f(tone[R(tone.length) | 0], i, sy - bh, bw, bh); i += bw + 1.5; } }
    for (let i = 0; i < 2; i++) { const cx = m + w * (.14 + i * .22), by = y + h - 12, k = tone[(i * 2 + c) % tone.length]; g.fillStyle = '#e9d6bd'; g.beginPath(); g.ellipse(cx, by - 116, 7, 9, 0, 0, 7); g.fill(); f('#e9d6bd', cx - 3, by - 108, 6, 8); g.fillStyle = k; g.beginPath(); g.moveTo(cx - 15, by - 98); g.lineTo(cx + 15, by - 98); g.lineTo(cx + 11, by - 62); g.lineTo(cx + 19, by - 18); g.lineTo(cx - 19, by - 18); g.lineTo(cx - 11, by - 62); g.fill(); f('#5a4a38', cx - 2, by - 18, 4, 18); }
    g.fillStyle = 'rgba(210,228,238,.13)'; g.beginPath(); g.moveTo(x + w * .2, y); g.lineTo(x + w * .42, y); g.lineTo(x + w * .16, y + h); g.lineTo(x - 0, y + h); g.lineTo(x, y + h * .8); g.fill(); glass.push([x, y, w, h]); };
  const ac = (x, y) => { f('rgba(0,0,0,.3)', x + 3, y + 4, 46, 32); f('#e8e6df', x, y, 46, 30); g.fillStyle = '#8d8d88'; g.beginPath(); g.arc(x + 17, y + 15, 11, 0, 7); g.fill(); g.fillStyle = '#4a4a48'; g.beginPath(); g.arc(x + 17, y + 15, 4, 0, 7); g.fill(); f('#8a6a50', x + 5, y + 30, 3, 14); };
  const railing = (y, h, c = '#2b2b2e') => { g.fillStyle = c; g.fillRect(0, y, S, 5); g.fillRect(0, y + h - 4, S, 4); for (let i = 4; i < S; i += 13) g.fillRect(i, y, 3, h); };
  const shutter = (x, y, w, h, c) => { f(c, x, y, w, h); for (let i = 0; i < h; i += 7) { f('rgba(0,0,0,.22)', x, y + i, w, 2); f('rgba(255,255,255,.16)', x, y + i + 3, w, 1); } };
  const P = {
    asphalt() { f('#57575a'); noise(.12, 9000, 2); g.strokeStyle = 'rgba(25,25,28,.35)'; for (let i = 0; i < 5; i++) { g.lineWidth = R(1, 2); g.beginPath(); let x = R(S), y = R(S); g.moveTo(x, y); for (let j = 0; j < 6; j++) g.lineTo(x += R(-30, 30), y += R(-30, 30)); g.stroke(); } for (let i = 0; i < 3; i++) f(`rgba(35,35,38,${R(.12, .3)})`, R(200), R(200), R(20, 60), R(15, 40)); },
    paver() { f('#a9998a'); for (let y = 0; y < 16; y++) for (let x = 0; x < 9; x++) { const c = R(-14, 14); f(`rgb(${172 + c},${142 + c},${124 + c})`, x * 32 - (y % 2) * 16 + 1, y * 16 + 1, 30, 14); } noise(.1, 3000); },
    grass() { f('#6b7a3c'); for (let i = 0; i < 9000; i++) { g.fillStyle = `hsla(${R(62, 92)},${R(25, 50)}%,${R(20, 42)}%,.6)`; g.fillRect(R(S), R(S), 1.5, R(2, 6)); } for (let i = 0; i < 8; i++) { g.fillStyle = 'rgba(150,120,75,.15)'; g.beginPath(); g.ellipse(R(S), R(S), R(10, 34), R(8, 24), 0, 0, 7); g.fill(); } },
    soil() { f('#a8957a'); noise(.1, 8000, 2); for (let i = 0; i < 500; i++) { g.fillStyle = `rgba(${R(80, 110)},${R(85, 110)},55,.35)`; g.fillRect(R(S), R(S), 2, 3); } },
    water() { f('#4c6a68'); for (let i = 0; i < 60; i++) f('rgba(190,215,215,.12)', R(S), R(S), R(20, 70), 2); glass.push([0, 0, S, S, 90]); },
    kerb() { for (let i = 0; i < 4; i++) f(i % 2 ? '#d9b52c' : '#26262a', i * 64, 0, 64, S); noise(.25, 5000, 3); },
    concrete() { f('#b5afa5'); noise(.1, 6000); grime(.14); },
    roof() { f('#b3a693'); noise(.12, 6000, 3); g.strokeStyle = 'rgba(70,55,40,.2)'; g.lineWidth = 2; for (let i = 0; i <= 4; i++) { g.strokeRect(-1, i * 64, S + 2, 64); g.strokeRect(i * 64, -1, 64, S + 2); } },
    pitch() { f('#b98f62'); noise(.09, 9000); for (let i = 0; i < 1200; i++) { g.fillStyle = 'rgba(110,125,60,.3)'; g.fillRect(R(S), R(S), 2, 3); } },
    paint() { f('#e6e3d8'); noise(.2, 3500, 3); },
    plaster() { f('#f0ece2'); noise(.05, 5000); grime(.12); },
    brick() { f('#b9a996'); for (let y = 0; y < 32; y++) for (let x = 0; x < 13; x++) { const c = R(-18, 18); f(`rgb(${166 + c},${92 + c},${66 + c})`, x * 22 - (y % 2) * 11 + 1, y * 8 + 1, 20, 6); } noise(.12, 3000); },
    kWin() { P.plaster(); win(58, 66, 140, 112, '#6b4a33', 3); f('#e2dccd', 40, 44, 176, 10); if (1) ac(196, 196); },
    kDoor() { P.plaster(); win(36, 34, 184, 200, '#4d3626', 4); railing(158, 92); },
    kGlass() { f('#8a6d55'); for (let i = 0; i < S; i += 16) f('rgba(40,22,10,.35)', 0, i, S, 2); f('#efeae0', 0, 0, S, 26); pane(22, 34, 212, 186); f('#22252a', 126, 34, 5, 186); f('#d8d2c4', 0, 228, S, 28); },
    kGate() { f('#c9b79d'); for (let y = 0; y < 8; y++) for (let x = 0; x < 5; x++) { const c = R(-14, 14); f(`rgb(${196 + c},${176 + c},${148 + c})`, x * 64 - (y % 2) * 32 + 1, y * 32 + 1, 62, 30); } f('#2a2725', 44, 62, 168, 194); for (let i = 50; i < 208; i += 14) f('#4a4440', i, 68, 6, 186); f('#b08d4a', 120, 140, 14, 26); },
    kStilt() { f('#e8e2d6'); f('#26231f', 10, 30, 236, 226); const gr = g.createLinearGradient(0, 30, 0, 256); gr.addColorStop(0, 'rgba(0,0,0,.6)'); gr.addColorStop(1, 'rgba(140,125,105,.55)'); g.fillStyle = gr; g.fillRect(10, 30, 236, 226); f('#cfc7b8', 0, 0, S, 30); f('#7e8890', 40, 170, 96, 44); f('#30363b', 56, 150, 62, 24); f('#111', 50, 206, 20, 22); f('#111', 108, 206, 20, 22); f('#fff2c8', 180, 36, 26, 6); glass.push([180, 36, 26, 6]); },
    vWin() { P.plaster(); f('rgba(120,95,70,.12)'); win(84, 74, 88, 96, '#48655c', 2, true); f('#c2bbae', 66, 54, 124, 9); grime(.25); f('#777', 232, 0, 6, S); },
    vShut() { P.plaster(); shutter(26, 60, 126, 196, '#5d7f8d'); f('#4b3425', 176, 84, 60, 172); f('#2d2018', 182, 90, 48, 76); grime(.2); f('rgba(40,30,20,.3)', 0, 244, S, 12); },
    fWin() { P.plaster(); f('#c9998a', 0, 0, S, 16); win(66, 70, 124, 104, '#e9e6de', 2, true); ac(18, 176); },
    fBalc() { P.plaster(); f('#5b5046', 22, 24, 212, 232); win(60, 60, 134, 150, '#dcd7cc', 3); f('#ded8cb', 0, 168, S, 88); for (let i = 14; i < S; i += 32) f('#c7bfae', i, 180, 18, 64); for (const [x, c] of [[40, '#b5473c'], [70, '#e0c14a'], [98, '#4c78a8'], [150, '#d8d8d8'], [180, '#6fa06a']]) f(c, x, 146, 22, 34); },
    sGlass() { f('#2a2b2e'); shop(12, 66, 232, 176, 0); f('#1b1b1d', 126, 66, 5, 180); f('#8c8478', 0, 242, S, 14); },
    sShut() { P.plaster(); shutter(10, 62, 236, 194, '#8b8f92'); f('#33507a', 30, 120, 196, 42); g.fillStyle = '#eee'; g.font = 'bold 26px sans-serif'; g.fillText('TO LET', 80, 150); },
    sUp() { P.plaster(); win(20, 60, 216, 118, '#39393c', 4); f('#d4cbbb', 0, 226, S, 30); ac(20, 190); ac(180, 190); },
    oRib() { f('#c8c3b8'); pane(0, 58, S, 122, '#2b4a5c'); for (let i = 0; i < S; i += 64) f('#58606a', i, 58, 5, 122); noise(.06, 3000); },
    oGrid() { f('#d6d0c3'); for (let i = 0; i < 2; i++) { f('#a89f90', i * 128, 0, 16, S); pane(i * 128 + 24, 52, 96, 144, '#30414c'); f('#8f887b', i * 128 + 20, 200, 104, 14); } grime(.14); },
    oLob() { f('#4a4744'); pane(8, 40, 240, 206, '#3c4c55'); f('#b9b4aa', 0, 0, S, 34); for (let i = 60; i < 240; i += 60) f('#22252a', i, 40, 5, 206); },
    cUp() { f('#f3efe4'); f('#ddd6c6', 0, 0, S, 14); f('#e8e2d3', 0, 230, S, 26); f('rgba(0,0,0,.12)', 0, 226, S, 4); for (let i = 0; i < 2; i++) { const x = i * 128 + 26; f('#d5cdbb', x - 6, 40, 88, 156); win(x + 4, 62, 68, 122, '#fbf8ef', 3); g.fillStyle = '#e7e0d0'; g.beginPath(); g.arc(x + 38, 62, 40, Math.PI, 0); g.fill(); g.fillStyle = '#4a565c'; g.beginPath(); g.arc(x + 38, 60, 30, Math.PI, 0); g.fill(); f('#fbf8ef', x + 36, 32, 4, 30); f('#f8f4ea', i * 128 - 5, 14, 14, 216); } for (let i = 6; i < S; i += 16) f('#cfc6b3', i, 206, 7, 20); grime(.05); },
    cShop() { f('#efe9db'); f('#1f1f22', 12, 70, 232, 186); shop(18, 76, 220, 172, 1); f('#1b1b1d', 126, 72, 6, 184); },
    stone() { for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) { const c = R(-20, 20); f(`rgb(${150 + c},${126 + c},${102 + c})`, x * 52 - (y % 2) * 26 + 1, y * 32 + 1, 50, 30); } noise(.14, 6000); grime(.2); },
    mis() { f('#e9e6de'); for (let y = 0; y < 20; y++) for (let x = 0; x < 9; x++) f(`rgba(120,112,100,${R(.05, .16)})`, x * 32 - (y % 2) * 16 + 1, y * 13 + 1, 30, 11); f('#6e675d', 20, 84, 216, 10); win(28, 98, 200, 84, '#4d5152', 4, true); for (const x of [0, 236]) { f('#cdc7ba', x, 0, 20, S); f('rgba(0,0,0,.25)', x + 20, 0, 6, S); } f('#d3cdc0', 0, 0, S, 18); f('rgba(0,0,0,.25)', 0, 18, S, 7); },
    misG() { P.mis(); f('#5b4636', 96, 110, 66, 146); f('#3b2c21', 126, 110, 4, 146); },
    iWin() { P.plaster(); f('#b06a52', 0, 0, S, 18); win(24, 62, 92, 110, '#dfd9cc', 2); win(142, 62, 92, 110, '#dfd9cc', 2); f('#cfc8b9', 0, 210, S, 10); },
    bwall() { P.brick(); f('#d7cdbb', 0, 0, S, 40); f('rgba(0,0,0,.2)', 0, 40, S, 5); f('#cdbfa8', 0, 0, 26, S); },
    rail() { g.clearRect(0, 0, S, S); glass.push([0, 0, S, S, 0]); const c = '#3f6b4b'; f(c, 0, 20, S, 12); f(c, 0, 214, S, 12); for (let i = 6; i < S; i += 32) f(c, i, 4, 9, 252); },
    lamp() { f('#fff3d6'); glass.push([0, 0, S, S, 255]); },
    metal() { f('#dcdcdc'); noise(.08, 2500); },
    marble() { f('#f4f2ec'); g.strokeStyle = 'rgba(150,150,155,.25)'; for (let i = 0; i < 4; i++) g.strokeRect(-1, i * 64, S + 2, 64); noise(.03, 2000); },
    solid() { f('#fff'); },
  };
  for (const [name, i] of Object.entries(L)) {
    glass = []; g.clearRect(0, 0, S, S); P[name]();
    const d = g.getImageData(0, 0, S, S).data, o = i * S * S * 4;
    const mask = new Uint8Array(S * S); for (const [x, y, w, h, v = 255] of glass) for (let yy = Math.max(0, y | 0); yy < Math.min(S, y + h); yy++) for (let xx = Math.max(0, x | 0); xx < Math.min(S, x + w); xx++) mask[yy * S + xx] = v;
    for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const s = (y * S + x) * 4, t = o + ((S - 1 - y) * S + x) * 4; data[t] = d[s]; data[t + 1] = d[s + 1]; data[t + 2] = d[s + 2]; data[t + 3] = name === 'rail' ? d[s + 3] : mask[y * S + x]; }
  }
  const t = new THREE.DataArrayTexture(data, S, S, n); t.format = THREE.RGBAFormat; t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.minFilter = THREE.LinearMipmapLinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = true; t.anisotropy = aniso; t.needsUpdate = true; return t;
}
export const shared = { uNight: { value: 0 }, uTime: { value: 0 }, uWet: { value: 0 } };
export function worldMaterial(tex) {
  const m = new THREE.MeshStandardMaterial({ roughness: .92, metalness: 0, side: THREE.DoubleSide });
  m.onBeforeCompile = s => {
    s.uniforms.tArr = { value: tex }; s.uniforms.uNight = shared.uNight; s.uniforms.uWet = shared.uWet;
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nattribute vec2 auv; attribute vec4 ameta; attribute vec3 acol; varying vec2 vA; varying vec3 vC; flat varying vec2 vL;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\nvA=auv; vC=acol; vL=ameta.xy;`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform mediump sampler2DArray tArr; uniform float uNight; uniform float uWet; varying vec2 vA; varying vec3 vC; flat varying vec2 vL; float glassy; vec4 tx; float h21(vec2 p){p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y);}`)
      .replace('#include <color_fragment>', `float ly=floor(vL.x+.5); tx=texture(tArr,vec3(vA,ly)); if(ly==34.){ if(tx.a<.4) discard; tx.a=0.; tx.rgb/=max(tx.a,1.);} glassy=tx.a; vec3 tint=vC*vC; diffuseColor.rgb=tx.rgb*mix(tint,vec3(1.),glassy); float flat1=ly<.5?1.:0.; float pud=flat1*smoothstep(.35,.7,sin(vA.x*.9+sin(vA.y*.7)*1.3)*sin(vA.y*.8+cos(vA.x*.5))*.5+.5); diffuseColor.rgb*=1.-uWet*(.22+.18*flat1);`)
      .replace('#include <roughnessmap_fragment>', `float roughnessFactor=mix(roughness,.12,glassy); roughnessFactor=mix(roughnessFactor,mix(.42,.06,pud),uWet*flat1);`)
      .replace('#include <emissivemap_fragment>', `float on=step(.52,h21(floor(vA)+vL.y*.37)); if(ly==35.) on=1.; if(ly==21.||ly==28.) on=step(.15,h21(floor(vA)+vL.y)); if(ly==4.) on=0.; totalEmissiveRadiance+=glassy*on*uNight*mix(vec3(1.,.66,.3),vec3(.8,.9,1.),step(.8,h21(floor(vA)*1.7+vL.y)))*(ly==35.?2.6:.85)*(.25+tx.rgb);`);
  };
  return m;
}
