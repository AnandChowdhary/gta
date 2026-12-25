// node test/shot.mjs <out> <region> <time> <x> <z> <yaw> <pitch> <dist> [quality]  -> screenshot of one view
import { createRequire } from 'module'; import { existsSync } from 'fs';
const req = createRequire(existsSync('/workspace/tools/package.json') ? '/workspace/tools/' : import.meta.url); const { chromium } = req('playwright');
const [, , out, reg, time, x, z, yaw, pitch, dist, q = 'low', js = ''] = process.argv;
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 1120, height: 630 } });
p.on('pageerror', e => console.log(out, 'ERR', e.message.slice(0, 300), (e.stack || '').split('\n')[1])); p.on('console', m => m.type() === 'error' && console.log(out, 'CON', m.text().slice(0, 600)));
const t0 = Date.now(); await p.goto('http://localhost:4173/?q=' + q); await p.waitForFunction('window.__g&&__g.ready', null, { timeout: 60000 }); const t1 = Date.now();
const r = await p.evaluate(async ([reg, time, x, z, yaw, pitch, dist, js]) => { const g = __g; document.querySelector('#title').hidden = true; document.querySelector('#hud').hidden = false; if (reg !== 'south') await g.goRegion(reg); g.time = +time; g.warp(+x, +z); await g.settle(20000); g.step(60); g.warp0 = [g.P.x, g.P.z]; if (js) await eval('(async()=>{' + js + '})()'); g.cam(+yaw, +pitch, +dist); g.render(); g.render(); return { calls: g.info.render.calls, tris: g.info.render.triangles, cars: g.cars.length, peds: g.peds.length, at: g.warp0.map(Math.round), out: g.out }; }, [reg, time, x, z, yaw, pitch, dist, js]);
await p.screenshot({ path: `/workspace/research/shots/${out}.png` }); console.log(out, 'load', t1 - t0, 'ms', JSON.stringify(r)); await b.close();
