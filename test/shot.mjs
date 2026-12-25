// node test/shot.mjs [quality] name:x,z,yaw,pitch,dist[,hour[,js]] ...  -> several views from one page load
import { createRequire } from 'module'; import { existsSync, writeFileSync } from 'fs';
const req = createRequire(existsSync('/workspace/tools/package.json') ? '/workspace/tools/' : import.meta.url); const { chromium } = req('playwright');
let a = process.argv.slice(2), q = /:/.test(a[0]) ? 'medium' : a.shift(); const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: +(process.env.VW || 960), height: +(process.env.VH || 540) } });
p.on('pageerror', e => console.log('ERR', e.message.slice(0, 300), (e.stack || '').split('\n')[1])); p.on('console', m => m.type() === 'error' && console.log('CON', m.text().slice(0, 600)));
const t0 = Date.now(); await p.goto('http://localhost:4173/?q=' + q); await p.waitForFunction('window.__g&&__g.ready', null, { timeout: 60000 }); console.log('load', Date.now() - t0, 'ms');
await p.evaluate(() => { window.requestAnimationFrame = () => 0; document.querySelector('#title').hidden = true; });
for (const v of a) { const i = v.indexOf(':'), n = v.slice(0, i), s = v.slice(i + 1).split(','), [x, z, yaw, pitch, dist, hr = 11] = s.map(Number), js = s.slice(6).join(','), t = Date.now();
  const r = await p.evaluate(async ([x, z, yaw, pitch, dist, hr, js]) => { const g = __g; g.time = hr; g.warp(x, z); await g.settle(15000); g.step(30); if (js) eval(js); g.cam(yaw, pitch, dist); g.render(); const t = performance.now(); g.render(); const u = g.dbg.R.domElement.toDataURL('image/jpeg', .9), i = g.info.render; return [u, { calls: i.calls, tris: i.triangles, at: [g.P.x, g.P.z].map(v => +v.toFixed(1)), ms: Math.round(performance.now() - t) }]; }, [x, z, yaw, pitch, dist, hr, js]);
  writeFileSync(`/workspace/research/shots/${n}.jpg`, Buffer.from(r[0].split(',')[1], 'base64')); console.log(n, Date.now() - t, 'ms', JSON.stringify(r[1])); }
await b.close();
