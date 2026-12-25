// Renderer, light, reflections, the shared materials, and the finishing pass (glow, grade, impact blur).
(function () {
  var JR = window.JR, T = window.THREE;
  JR.Renderer = function (canvas, opt) {
    opt = opt || {}; var lite = this.lite = !!opt.lite, i;
    var r = this.r = new T.WebGLRenderer({ canvas: canvas, context: opt.context, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false });
    r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap; r.toneMapping = T.NoToneMapping; r.outputColorSpace = T.LinearSRGBColorSpace;
    this.scene = new T.Scene(); this.scene.background = new T.Color('#1a0b2a'); this.scene.fog = new T.Fog('#402050', 40, 120);
    this.cam = new T.PerspectiveCamera(38, 1, 1, 260);
    var sun = this.sun = new T.DirectionalLight('#fff', 3), c = sun.shadow.camera; sun.castShadow = true; sun.shadow.mapSize.set(lite ? 1024 : 2048, lite ? 1024 : 2048); c.left = -14; c.right = 14; c.bottom = -7; c.top = 11; c.near = 4; c.far = 50; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.03; sun.shadow.radius = 3; this.scene.add(sun); this.scene.add(sun.target);
    this.rim = new T.DirectionalLight('#fff', 1.4); this.scene.add(this.rim); this.hemi = new T.HemisphereLight('#fff', '#fff', 0.6); this.scene.add(this.hemi);
    // One lamp for blasts and lightning
    this.lamp = new T.PointLight('#fff', 0, 16, 1.6); this.scene.add(this.lamp);
    var half = { type: T.HalfFloatType, minFilter: T.LinearFilter, magFilter: T.LinearFilter, depthBuffer: false };
    this.main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: opt.samples == null ? 4 : opt.samples, depthBuffer: true });
    this.down = []; this.up = []; for (i = 0; i < 5; i++) { this.down.push(new T.WebGLRenderTarget(4, 4, half)); if (i < 4) this.up.push(new T.WebGLRenderTarget(4, 4, half)); }
    var vs = 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}', mk = function (fs, un) { return new T.ShaderMaterial({ vertexShader: vs, fragmentShader: fs, uniforms: un, depthTest: false, depthWrite: false }); };
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), null); this.quad.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.quad); this.qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    this.mDown = mk('varying vec2 u;uniform sampler2D a;uniform vec2 px;uniform float first;void main(){vec3 c=texture2D(a,u).rgb*4.;c+=texture2D(a,u+px*vec2(1,1)).rgb+texture2D(a,u+px*vec2(-1,1)).rgb+texture2D(a,u+px*vec2(1,-1)).rgb+texture2D(a,u-px).rgb;c/=8.;if(first>.5){c=min(c,vec3(10.));float l=max(c.r,max(c.g,c.b));c*=smoothstep(.9,1.8,l);}gl_FragColor=vec4(c,1.);}', { a: { value: null }, px: { value: new T.Vector2() }, first: { value: 0 } });
    this.mUp = mk('varying vec2 u;uniform sampler2D a,b;uniform vec2 px;void main(){vec3 c=vec3(0.);c+=texture2D(a,u+px*vec2(-1,0)).rgb+texture2D(a,u+px*vec2(1,0)).rgb+texture2D(a,u+px*vec2(0,1)).rgb+texture2D(a,u+px*vec2(0,-1)).rgb;c*=2.;c+=texture2D(a,u+px).rgb+texture2D(a,u-px).rgb+texture2D(a,u+px*vec2(-1,1)).rgb+texture2D(a,u+px*vec2(1,-1)).rgb;gl_FragColor=vec4(c/12.*.9+texture2D(b,u).rgb,1.);}', { a: { value: null }, b: { value: null }, px: { value: new T.Vector2() } });
    this.mOut = mk('varying vec2 u;uniform sampler2D a,b;uniform vec2 at;uniform float zoom,flash,dark,t,mono,hurt,asp;uniform vec3 tint;vec3 aces(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}' +
      'void main(){vec3 c;if(zoom>.002){c=vec3(0.);vec2 d=(at-u)*zoom;float w=0.;for(int i=0;i<7;i++){float k=float(i)/6.;float g=1.-k*.6;vec2 p=u+d*k;c+=vec3(texture2D(a,p+d*.12).r,texture2D(a,p).g,texture2D(a,p-d*.12).b)*g;w+=g;}c/=w;}else c=texture2D(a,u).rgb;' +
      'c+=texture2D(b,u).rgb*.3;c*=1.-dark;c+=tint*flash;c=aces(c*.95);float l=dot(c,vec3(.3,.59,.11));c=mix(vec3(l),c,1.14-mono);c=mix(c,c*c*(3.-2.*c),.25);' +
      'vec2 v=u-.5;v.x*=min(1.,asp);float vv=dot(v,v);c*=1.-vv*.6;c=mix(c,vec3(.75,.02,.1),hurt*smoothstep(.05,.34,dot(u-.5,u-.5))*.75);float n=fract(sin(dot(gl_FragCoord.xy+t,vec2(12.9898,78.233)))*43758.5453);c=pow(c,vec3(1./2.2))+(n-.5)*.02;gl_FragColor=vec4(c,1.);}',
      { a: { value: null }, b: { value: null }, at: { value: new T.Vector2(0.5, 0.5) }, zoom: { value: 0 }, flash: { value: 0 }, dark: { value: 0 }, mono: { value: 0 }, hurt: { value: 0 }, asp: { value: 1 }, t: { value: 0 }, tint: { value: new T.Color('#fff') } });
  };
  var P = JR.Renderer.prototype;
  // Light and reflections for a place. m: the mood block in world.js
  P.mood = function (m) {
    this.m = m; var es = new T.Scene(), bin = [], i, add = function (g, mt) { var q = new T.Mesh(g, mt); bin.push(q); es.add(q); return q; };
    add(new T.SphereGeometry(60, 24, 16), JR.skyMat(m)); var lamp = function (x, y, z, w, h, c, k) { var q = add(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(k), side: T.DoubleSide })); q.position.set(x, y, z); q.lookAt(0, 0, 0); };
    lamp(m.sunP[0], m.sunP[1], m.sunP[2], 12, 5, m.sun, 7); lamp(-16, 9, 14, 3, 12, m.rim, 5); lamp(17, 12, 10, 2, 14, '#ffffff', 4); for (i = 0; i < 6; i++) lamp((i - 2.5) * 7, 5, -22, 1.2, 3, m.lamp, 9);
    var fl = add(new T.CircleGeometry(60, 24), new T.MeshBasicMaterial({ color: m.ground })); fl.rotation.x = -Math.PI / 2; fl.position.y = -4;
    var pg = new T.PMREMGenerator(this.r); if (this.envT) this.envT.dispose(); this.envT = pg.fromScene(es, 0.02); this.scene.environment = this.envT.texture; pg.dispose(); bin.forEach(function (q) { q.geometry.dispose(); q.material.dispose(); });
    this.scene.fog.color.set(m.fog).multiplyScalar(0.42); this.scene.background.copy(this.scene.fog.color); this.sun.color.set(m.sun); this.sunK = m.sunK; this.sun.intensity = m.sunK; this.sun.position.set(m.sunP[0], m.sunP[1], m.sunP[2]); this.rim.color.set(m.rim); this.rim.intensity = m.rimK; this.rim.position.set(-m.sunP[0], 8, -14); this.hemi.color.set(m.hs); this.hemi.groundColor.set(m.hg); this.hemi.intensity = this.hemK = m.hK; if (this.w) this.frame(this.w, this.h);
  };
  P.size = function (w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr; this.r.setPixelRatio(dpr); this.r.setSize(w, h, false); var W = Math.max(8, Math.round(w * dpr)), H = Math.max(8, Math.round(h * dpr)), i;
    this.main.setSize(W, H); for (i = 0; i < 5; i++) { W = Math.max(2, W >> 1); H = Math.max(2, H >> 1); this.down[i].setSize(W, H); if (i < 4) this.up[i].setSize(W, H); } this.mOut.uniforms.asp.value = w / h; this.frame(w, h);
  };
  // Fit the strip: portrait fits its width, landscape fits its height
  P.frame = function (w, h) {
    var a = w / h, half = 9.05, tall = a < 0.95, fov, H, D, cy; if (tall) { fov = 46; H = half / a; cy = H - 2 * H * 0.27; } else { fov = 33; H = Math.max(7.7, half / a); cy = H - 1.95 - (H - 7.7); } D = H / Math.tan(fov * Math.PI / 360);
    this.cam.aspect = a; this.cam.fov = fov; this.cam.near = Math.max(1, D - 26); this.cam.far = D + 170; this.view = { D: D, cy: cy, H: H, W: H * a, top: cy + H, tall: tall }; this.cam.updateProjectionMatrix(); if (this.m) { this.scene.fog.near = D + this.m.f0; this.scene.fog.far = D + this.m.f1; }
  };
  P.pass = function (m, to) { this.quad.material = m; this.r.setRenderTarget(to); this.r.render(this.qs, this.qc); };
  P.draw = function () {
    var i, src = this.main; this.r.setRenderTarget(this.main); this.r.render(this.scene, this.cam);
    for (i = 0; i < 5; i++) { this.mDown.uniforms.a.value = src.texture; this.mDown.uniforms.px.value.set(1 / src.width, 1 / src.height); this.mDown.uniforms.first.value = i ? 0 : 1; this.pass(this.mDown, this.down[i]); src = this.down[i]; }
    for (i = 3; i >= 0; i--) { this.mUp.uniforms.a.value = src.texture; this.mUp.uniforms.b.value = this.down[i].texture; this.mUp.uniforms.px.value.set(1 / src.width, 1 / src.height); this.pass(this.mUp, this.up[i]); src = this.up[i]; }
    this.mOut.uniforms.a.value = this.main.texture; this.mOut.uniforms.b.value = src.texture; this.mOut.uniforms.t.value = (this.mOut.uniforms.t.value + 1.7) % 100; this.pass(this.mOut, null);
  };

  // ---- the one solid material: colour, roughness, metal and glow all come from the vertices, so a whole street is one draw call
  JR.solid = function (o) {
    o = o || {}; var m = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, metalness: 0, envMapIntensity: o.env == null ? 0.75 : o.env, side: o.double ? T.DoubleSide : T.FrontSide }), un = m.userData.un = { uFlash: { value: 0 }, uTint: { value: new T.Color('#fff') }, uTintK: { value: 0 }, uT: JR.clock };
    m.onBeforeCompile = function (s) {
      for (var k in un) s.uniforms[k] = un[k];
      s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec3 aM;varying vec3 vM;' + (o.sway ? 'uniform float uT;' : '')).replace('#include <begin_vertex>', '#include <begin_vertex>\nvM=aM;' + (o.sway ? 'float sw=max(0.,position.y)*max(0.,position.y);transformed.x+=sin(uT*1.7+position.x*.7+position.z)*.012*sw;' : ''));
      s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec3 vM;uniform float uFlash,uTintK;uniform vec3 uTint;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,uTint,uTintK);').replace('#include <roughnessmap_fragment>', 'float roughnessFactor=vM.x;').replace('#include <metalnessmap_fragment>', 'float metalnessFactor=vM.y;').replace('#include <emissivemap_fragment>', 'totalEmissiveRadiance+=diffuseColor.rgb*vM.z+vec3(1.,.95,.9)*uFlash;');
    }; m.customProgramCacheKey = function () { return 'solid' + (o.sway ? 1 : 0); }; return m;
  };
  JR.clock = { value: 0 };
})();
