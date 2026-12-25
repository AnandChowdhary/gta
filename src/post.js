// Picture pipeline for medium and high: smooth-edged HDR image -> contact shadows (ambient occlusion) -> glow -> film grade.
import * as THREE from 'three';
const VS = 'varying vec2 u; void main(){ u=uv; gl_Position=vec4(position.xy,0.,1.); }', H = THREE.HalfFloatType;
const pass = (uniforms, fs, extra) => new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader: 'varying vec2 u;\n' + fs, depthTest: false, depthWrite: false, toneMapped: false, ...extra });
const rt = (o = {}) => new THREE.WebGLRenderTarget(4, 4, { type: H, depthBuffer: false, ...o }), U = v => ({ value: v });
export class Post {
  constructor(R, high) {
    this.R = R; this.high = high; this.ao = true; this.S = new THREE.Vector2(); this.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 2, 0, 0, 2], 2)); this.q = new THREE.Mesh(g); this.q.frustumCulled = false; this.sc = new THREE.Scene(); this.sc.add(this.q);
    this.main = rt({ depthBuffer: true, samples: 4, depthTexture: new THREE.DepthTexture(4, 4, THREE.UnsignedIntType) }); this.a = rt(); this.b = rt(); this.g = [0, 1, 2].map(() => [rt(), rt()]);
    this.mAO = pass({ tD: U(this.main.depthTexture), P: U(new THREE.Matrix4()), I: U(new THREE.Matrix4()), px: U(new THREE.Vector2()) }, `uniform highp sampler2D tD; uniform mat4 P,I; uniform vec2 px;
      vec3 V(vec2 c){ vec4 p=I*vec4(vec3(c,texture2D(tD,c).r)*2.-1.,1.); return p.xyz/p.w; }
      void main(){ float d=texture2D(tD,u).r; if(d>=.99999){ gl_FragColor=vec4(1.,9999.,0.,1.); return; } vec3 p=V(u),l=V(u-vec2(px.x,0.)),r=V(u+vec2(px.x,0.)),b=V(u-vec2(0.,px.y)),t=V(u+vec2(0.,px.y));
        vec3 dx=abs(l.z-p.z)<abs(r.z-p.z)?p-l:r-p, dy=abs(b.z-p.z)<abs(t.z-p.z)?p-b:t-p, n=normalize(cross(dx,dy)); float z=-p.z, a=0., rot=fract(52.9829*fract(dot(floor(gl_FragCoord.xy),vec2(.06711,.005837))))*6.2832, asp=px.x/px.y;
        for(int i=0;i<${high ? 16 : 11};i++){ float f=(float(i)+.5)/${high ? '16.' : '11.'}, R=mix(.12,2.2,f*f), s=min(.22,R*P[1][1]*.5/z), th=rot+float(i)*2.39996; vec3 v=V(u+vec2(cos(th)*asp,sin(th))*s)-p; float L=length(v)+1e-4; a+=clamp(dot(n,v)/L-.1,0.,1.)*smoothstep(R*2.4,R*.5,L); }
        a=1.-a*2.7/${high ? '16.' : '11.'}; a=clamp(a,0.,1.); gl_FragColor=vec4(mix(a,1.,smoothstep(45.,110.,z)),z,0.,1.); }`);
    this.mBl = pass({ t: U(null), px: U(new THREE.Vector2()) }, `uniform sampler2D t; uniform vec2 px; void main(){ vec2 c=texture2D(t,u).rg; float s=0.,w=0.; for(int y=-2;y<2;y++) for(int x=-2;x<2;x++){ vec2 q=texture2D(t,u+(vec2(x,y)+.5)*px).rg; float k=exp(-abs(q.y-c.y)/(.03*c.y+.05)); s+=q.x*k; w+=k; } gl_FragColor=vec4(w>.001?s/w:c.x,c.y,0.,1.); }`);
    this.mBr = pass({ t: U(this.main.texture), px: U(new THREE.Vector2()) }, `uniform sampler2D t; uniform vec2 px; vec3 f(vec2 o){ vec3 c=min(texture2D(t,u+o*px).rgb,vec3(8.)); float l=max(c.r,max(c.g,c.b)); return c*smoothstep(1.05,2.4,l); } void main(){ gl_FragColor=vec4((f(vec2(-1.))+f(vec2(1.))+f(vec2(1.,-1.))+f(vec2(-1.,1.)))*.25,1.); }`);
    this.mG = pass({ t: U(null), d: U(new THREE.Vector2()) }, `uniform sampler2D t; uniform vec2 d; void main(){ vec3 c=texture2D(t,u).rgb*.227; c+=(texture2D(t,u+d*1.385).rgb+texture2D(t,u-d*1.385).rgb)*.3162; c+=(texture2D(t,u+d*3.23).rgb+texture2D(t,u-d*3.23).rgb)*.0703; gl_FragColor=vec4(c,1.); }`);
    this.mF = pass({ t: U(this.main.texture), tA: U(this.b.texture), g0: U(this.g[0][0].texture), g1: U(this.g[1][0].texture), g2: U(this.g[2][0].texture), aoK: U(1), night: U(0), px: U(new THREE.Vector2()) }, `uniform sampler2D t,tA,g0,g1,g2; uniform float aoK,night; uniform vec2 px;
      void main(){ vec3 c=texture2D(t,u).rgb; vec3 n=texture2D(t,u+vec2(px.x,0.)).rgb+texture2D(t,u-vec2(px.x,0.)).rgb+texture2D(t,u+vec2(0.,px.y)).rgb+texture2D(t,u-vec2(0.,px.y)).rgb; c=max(c+clamp(c*4.-n,-.12,.12)*.16,0.);
        float a=mix(1.,texture2D(tA,u).r,aoK); c*=mix(vec3(a),vec3(1.),(1.-a)*vec3(.22,.12,.06)); c+=(texture2D(g0,u).rgb*.5+texture2D(g1,u).rgb*.32+texture2D(g2,u).rgb*.24)*mix(.28,.46,night);
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        vec3 k=gl_FragColor.rgb; float l=dot(k,vec3(.2126,.7152,.0722)); k=mix(vec3(l),k,1.1); k=mix(k,k*k*(3.-2.*k),.16); vec2 v=u-.5; k*=1.-dot(v,v)*.34; gl_FragColor=vec4(k,1.);
        #include <colorspace_fragment>
        gl_FragColor.rgb+=(fract(52.9829*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))-.5)/255.; }`, { toneMapped: true });
  }
  run(m, to) { this.q.material = m; this.R.setRenderTarget(to); this.R.render(this.sc, this.cam); }
  render(scene, cam, night) {
    const R = this.R, s = R.getDrawingBufferSize(this.S), w = s.x, h = s.y; if (this.w !== w || this.h !== h) { this.w = w; this.h = h; this.main.setSize(w, h); const a = w >> 1, b = h >> 1; this.a.setSize(a, b); this.b.setSize(a, b); this.g.forEach(([p, q], i) => { const W = Math.max(2, w >> (i + 2)), Hh = Math.max(2, h >> (i + 2)); p.setSize(W, Hh); q.setSize(W, Hh); }); this.mAO.uniforms.px.value.set(1 / a, 1 / b); this.mBl.uniforms.px.value.set(1 / a, 1 / b); this.mBr.uniforms.px.value.set(1.5 / w, 1.5 / h); this.mF.uniforms.px.value.set(1 / w, 1 / h); }
    R.setRenderTarget(this.main); R.render(scene, cam); const au = R.shadowMap.autoUpdate; R.shadowMap.autoUpdate = false;
    if (this.ao) { this.mAO.uniforms.P.value.copy(cam.projectionMatrix); this.mAO.uniforms.I.value.copy(cam.projectionMatrixInverse); this.run(this.mAO, this.a); this.mBl.uniforms.t.value = this.a.texture; this.run(this.mBl, this.b); }
    let src = null; this.g.forEach(([p, q], i) => { if (!i) this.run(this.mBr, p); else { this.mG.uniforms.t.value = src.texture; this.mG.uniforms.d.value.set(.5 / src.width, .5 / src.height); this.run(this.mG, p); } this.mG.uniforms.t.value = p.texture; this.mG.uniforms.d.value.set(1 / p.width, 0); this.run(this.mG, q); this.mG.uniforms.t.value = q.texture; this.mG.uniforms.d.value.set(0, 1 / p.height); this.run(this.mG, p); src = p; });
    this.mF.uniforms.aoK.value = this.ao ? 1 : 0; this.mF.uniforms.night.value = night; this.run(this.mF, null); R.shadowMap.autoUpdate = au;
  }
}
