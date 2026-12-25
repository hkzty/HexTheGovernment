// Renderer, chase of quality on slow devices, mirror pass for wet streets, and the finishing pass.
(function () {
  'use strict';
  var HS = window.HS, T = window.THREE;
  HS.Renderer = function (canvas, opt) {
    opt = opt || {}; var r = this.r = new T.WebGLRenderer({ canvas: canvas, context: opt.context, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }); r.toneMapping = T.NoToneMapping; r.outputColorSpace = T.LinearSRGBColorSpace; r.info.autoReset = false; r.sortObjects = true;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(60, 1, .35, 2600); this.q = opt.q || 0; this.world = null;
    var half = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
    this.main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: opt.samples == null ? 4 : opt.samples, depthBuffer: true }); this.mirror = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: true });
    this.down = []; this.up = []; for (var i = 0; i < 5; i++) { this.down.push(new T.WebGLRenderTarget(4, 4, half)); if (i < 4) this.up.push(new T.WebGLRenderTarget(4, 4, half)); }
    var vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', mk = function (fs, un) { return new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false }); };
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), null); this.quad.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.quad); this.qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.mDown = mk('varying vec2 u;uniform sampler2D a;uniform vec2 px;uniform float first;void main(){vec3 c=texture2D(a,u).rgb*4.;c+=texture2D(a,u+px*vec2(1,1)).rgb+texture2D(a,u+px*vec2(-1,1)).rgb+texture2D(a,u+px*vec2(1,-1)).rgb+texture2D(a,u-px).rgb;c/=8.;if(first>.5){c=min(c,vec3(9.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(.55,1.7,l);}gl_FragColor=vec4(c,1.);}', { a: { value: null }, px: { value: new T.Vector2() }, first: { value: 0 } });
    this.mUp = mk('varying vec2 u;uniform sampler2D a,b;uniform vec2 px;void main(){vec3 c=vec3(0.);c+=texture2D(a,u+px*vec2(-1,0)).rgb+texture2D(a,u+px*vec2(1,0)).rgb+texture2D(a,u+px*vec2(0,1)).rgb+texture2D(a,u+px*vec2(0,-1)).rgb;c*=2.;c+=texture2D(a,u+px).rgb+texture2D(a,u-px).rgb+texture2D(a,u+px*vec2(-1,1)).rgb+texture2D(a,u+px*vec2(1,-1)).rgb;gl_FragColor=vec4(c/12.*.95+texture2D(b,u).rgb,1.);}', { a: { value: null }, b: { value: null }, px: { value: new T.Vector2() } });
    // speed: edge streaks. hit: colour split. vig: how closed in the edges are
    this.mOut = mk('varying vec2 u;uniform sampler2D a,b;uniform float speed,hit,dark,t,vig;uniform vec3 tint;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}void main(){vec2 d=u-vec2(.5,.52);float r2=dot(d,d);vec3 c;if(speed>.01||hit>.01){c=vec3(0.);float w=0.;for(int i=0;i<6;i++){float k=float(i)/5.;vec2 q=u-d*r2*k*speed*.34;float g=1.-k*.55;vec2 s=d*hit*.02;c+=vec3(texture2D(a,q+s).r,texture2D(a,q).g,texture2D(a,q-s).b)*g;w+=g;}c/=w;}else c=texture2D(a,u).rgb;c+=texture2D(b,u).rgb*.30;c*=1.-dark;c=aces(c*1.32);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.10);c=mix(c,c*c*(3.-2.*c),.12);c+=tint*r2*.8;c*=1.-r2*vig;float n=fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5453);c=pow(max(c,0.),vec3(1./2.2))+(n-.5)*.018;gl_FragColor=vec4(c,1.);}', { a: { value: null }, b: { value: null }, speed: { value: 0 }, hit: { value: 0 }, dark: { value: 0 }, vig: { value: .85 }, t: { value: 0 }, tint: { value: new T.Color(0, 0, 0) } });
    this.mc = new T.PerspectiveCamera(); this.mc.matrixWorldAutoUpdate = false; this.flip = new T.Matrix4().makeScale(1, -1, 1); this.frame = 0;
  };
  var P = HS.Renderer.prototype;
  // q 0: full, wet mirror and 4x edges. 1: no mirror. 2: smaller picture too. 3: smallest
  P.size = function (w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr; var k = this.q > 2 ? .6 : this.q > 1 ? .78 : 1; dpr *= k; this.r.setPixelRatio(1); var W = Math.max(8, Math.round(w * dpr)), H = Math.max(8, Math.round(h * dpr)); this.r.setSize(W, H, false); this.W = W; this.H = H; HS.U.res.value.set(W, H);
    this.main.setSize(W, H); this.mirror.setSize(this.q ? 4 : W >> 1, this.q ? 4 : H >> 1); W >>= 1; H >>= 1; for (var i = 0; i < 5; i++) { this.down[i].setSize(Math.max(2, W), Math.max(2, H)); if (i < 4) this.up[i].setSize(Math.max(2, W), Math.max(2, H)); W >>= 1; H >>= 1; }
    this.cam.aspect = w / h; this.cam.updateProjectionMatrix();
  };
  P.pass = function (m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.qs, this.qc); };
  // The street as the car sees it, one side of a cube per call, for paint, glass and chrome to reflect
  P.env = function (x, y, z, hide) {
    var r = this.r, U = HS.U, e = this.ec; if (!e) { this.er = new T.WebGLCubeRenderTarget(this.q ? 96 : 160, { type: T.HalfFloatType, generateMipmaps: true, minFilter: T.LinearMipmapLinearFilter, magFilter: T.LinearFilter }); e = this.ec = new T.CubeCamera(.6, 230, this.er); e.coordinateSystem = r.coordinateSystem; e.updateCoordinateSystem(); this.ef = 0; }
    e.position.set(x, y, z); e.updateMatrixWorld(true); var i = this.ef % 6; hide.forEach(function (o) { o.visible = false; }); U.env.value = null; U.envOn.value = 0; var m = U.mirOn.value, a = U.res.value.x, b = U.res.value.y; U.mirOn.value = 0; r.setRenderTarget(this.er, i); r.render(this.scene, e.children[i]); hide.forEach(function (o) { o.visible = true; }); U.mirOn.value = m; U.res.value.set(a, b); this.ef++; U.env.value = this.er.texture; U.envOn.value = this.ef > 5 ? 1 : 0;
  };
  P.draw = function () {
    var U = HS.U, r = this.r, i, W = this.world, c = this.cam; r.info.reset(); c.updateMatrixWorld();
    if (!this.q && W) { // the town upside down, for puddles and the lake
      var m = this.mc; m.projectionMatrix.copy(c.projectionMatrix); m.projectionMatrixInverse.copy(c.projectionMatrixInverse); m.matrixWorldInverse.multiplyMatrices(c.matrixWorldInverse, this.flip); m.matrixWorld.multiplyMatrices(this.flip, c.matrixWorld); m.position.set(c.position.x, -c.position.y, c.position.z);
      U.mirOn.value = 0; W.flat.visible = false; (this.hide || []).forEach(function (o) { o.visible = false; }); U.res.value.set(this.mirror.width, this.mirror.height); r.setRenderTarget(this.mirror); r.render(this.scene, m); U.res.value.set(this.W, this.H); W.flat.visible = true; (this.hide || []).forEach(function (o) { o.visible = true; }); U.mir.value = this.mirror.texture; U.mirOn.value = 1;
    } else U.mirOn.value = 0;
    r.setRenderTarget(this.main); r.render(this.scene, c); var src = this.main;
    for (i = 0; i < 5; i++) { this.mDown.uniforms.a.value = src.texture; this.mDown.uniforms.px.value.set(1 / src.width, 1 / src.height); this.mDown.uniforms.first.value = i ? 0 : 1; this.pass(this.mDown, this.down[i]); src = this.down[i]; }
    for (i = 3; i >= 0; i--) { this.mUp.uniforms.a.value = src.texture; this.mUp.uniforms.b.value = this.down[i].texture; this.mUp.uniforms.px.value.set(1 / src.width, 1 / src.height); this.pass(this.mUp, this.up[i]); src = this.up[i]; }
    this.mOut.uniforms.a.value = this.main.texture; this.mOut.uniforms.b.value = src.texture; this.mOut.uniforms.t.value = (this.mOut.uniforms.t.value + 1.7) % 100; this.pass(this.mOut, null); this.frame++;
  };
})();
