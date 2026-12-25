// Plays with real touches, upright and sideways. node test/phone.mjs [url]
import { createRequire } from 'module'; import { existsSync } from 'fs'
const { chromium, devices } = createRequire(existsSync('/workspace/tools/package.json') ? '/workspace/tools/' : import.meta.url)('playwright')
let bad = 0
const url=process.argv[2]||'http://localhost:4173/'
const run=async(name,dev)=>{const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']})
const c=await b.newContext({...devices[dev],deviceScaleFactor:1}),p=await c.newPage(),errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>m.type()==='error'&&errs.push(m.text().slice(0,200)))
await p.goto(url);await p.waitForFunction('window.__g&&__g.ready',null,{timeout:60000});const S=n=>p.screenshot({path:`/workspace/research/shots/ph-${name}${n}.png`,timeout:60000});await S(0)
await p.tap('#go');await p.waitForTimeout(1500);const pos=()=>p.evaluate(()=>[__g.P.x,__g.P.z,__g.P.car?.t??null,document.querySelector('#hint').textContent]);const a=await pos()
const cdp=await c.newCDPSession(p),box=await p.locator('#stick').boundingBox().catch(()=>null);console.log(name,'stick',JSON.stringify(box),'touch visible',await p.isVisible('#touch'))
if(box){const x=box.x+box.width/2,y=box.y+box.height/2,T=(type,pts)=>cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts});await T('touchStart',[{x,y}]);await T('touchMove',[{x,y:y-50}]);await p.waitForFunction(([x,z])=>Math.hypot(__g.P.x-x,__g.P.z-z)>1.5,a,{timeout:40000}).catch(()=>errs.push('stick did not walk'));await T('touchEnd',[])}
await S(1);console.log(name,JSON.stringify(a),JSON.stringify(await pos()))
await p.evaluate(()=>{const g=__g.givers[0];__g.P.x=g.x+1.4;__g.P.z=g.z});await p.waitForTimeout(1500);await p.tap('[data-k=KeyE]').catch(e=>errs.push('E button '+e.message.slice(0,80)));await p.waitForTimeout(1200);await S(2);const id=await p.evaluate(()=>__g.M.cur?.id);if(id!=='mummy')errs.push('Talk did not start the mission');await p.tap('#pz');await p.waitForTimeout(800);if(!await p.isVisible('#menu'))errs.push('pause did not open');bad+=errs.length;console.log(name,'mission',await p.evaluate(()=>__g.M.cur?.id),'errors',errs);await b.close()}
const only=process.argv[3];for(const [n,d] of [['port','iPhone 13'],['land','iPhone 13 landscape']])if(!only||only===n)await run(n,d);process.exit(bad?1:0)
