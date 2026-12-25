// The print shop: one ink material for everything, a baked sun shadow, and a finishing pass that draws the key line.
(function (g) {
  var SP = g.SP, T = g.THREE;
  // Shared by every ink material
  var G = SP.INK = { sunDir: { value: new T.Vector3(.4, .8, .3) }, sunCol: { value: new T.Color('#fff') }, shade: { value: new T.Color('#6a55a0') }, fogCol: { value: new T.Color('#f4d') }, fog: { value: new T.Vector2(18, 70) }, shMap: { value: null }, shMat: { value: new T.Matrix4() }, shOn: { value: 0 }, aoMap: { value: null }, aoBox: { value: new T.Vector4(1, 1, 0, 0) }, time: { value: 0 }, dot: { value: 5 }, lampP: { value: new T.Vector4(0, 0, 0, 1) }, lampC: { value: new T.Vector4(1, .8, .3, 0) }, lampP2: { value: new T.Vector4(0, 0, 0, 1) }, lampC2: { value: new T.Vector4(1, .5, .2, 0) }, alarm: { value: 0 } };
  var VS = 'attribute vec3 color;attribute vec2 aux;varying vec3 vW,vN,vC;varying vec2 vA;varying float vZ;\n#ifdef BONES\nattribute float bone;uniform mat4 bones[NB];\n#endif\nuniform float puff;\n' +
    'void main(){vec3 p=position;vec3 n=normal;vC=color;vA=aux;\n#ifdef BONES\nmat4 B=bones[int(bone+.5)];p=(B*vec4(p,1.)).xyz;n=mat3(B)*n;\n#endif\n#ifdef USE_INSTANCING\np=(instanceMatrix*vec4(p,1.)).xyz;n=mat3(instanceMatrix)*n;\n#ifdef USE_INSTANCING_COLOR\nvC*=instanceColor;\n#endif\n#endif\n' +
    'vec4 w=modelMatrix*vec4(p,1.);vW=w.xyz;vN=normalize(mat3(modelMatrix)*n);vec4 v=viewMatrix*w;vZ=-v.z;gl_Position=projectionMatrix*v;}';
  var FS = 'precision highp float;varying vec3 vW,vN,vC;varying vec2 vA;varying float vZ;uniform vec3 sunDir,sunCol,shade,fogCol,flash;uniform vec2 fog;uniform sampler2D shMap,aoMap;uniform mat4 shMat;uniform float shOn,time,dot_,flashK,alarm,fade;uniform vec4 aoBox,lampP,lampC,lampP2,lampC2;' +
    'float h1(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}' +
    'float ln(float x,float w){float f=fwidth(x);float d=abs(fract(x-.5)-.5);return (1.-smoothstep(w,w+f*1.2,d))*clamp(1.3-f*3.,0.,1.);}' +
    'float shadow(vec3 p,vec3 n){vec4 s=shMat*vec4(p+n*.06,1.);vec3 q=s.xyz*.5+.5;if(q.x<0.||q.y<0.||q.x>1.||q.y>1.)return 1.;float r=0.;vec2 px=vec2(.0006);r+=step(q.z-.0022,texture2D(shMap,q.xy+px*vec2(-1.,-.4)).r);r+=step(q.z-.0022,texture2D(shMap,q.xy+px*vec2(.4,-1.)).r);r+=step(q.z-.0022,texture2D(shMap,q.xy+px*vec2(1.,.4)).r);r+=step(q.z-.0022,texture2D(shMap,q.xy+px*vec2(-.4,1.)).r);return r*.25;}' +
    'void main(){vec3 n=normalize(vN);if(!gl_FrontFacing)n=-n;vec3 c=vC;float glow=max(0.,vA.y);vec2 uv=abs(n.y)>.7?vW.xz:abs(n.x)>abs(n.z)?vW.zy:vW.xy;int k=int(vA.x+.5);float dk=0.;\n' +
    '#ifndef PLAIN\n' +
    'if(k==1){dk=max(ln(uv.x/1.6,.012),ln(uv.y/1.6,.012))*.35;c*=.95+.07*step(.5,h1(floor(uv/1.6)));}' +
    'else if(k==2){float r=floor(uv.y/.32);dk=max(ln(uv.y/.32,.04),ln(uv.x/2.4+r*.37,.006))*.3;c*=.9+.14*h1(vec2(r,floor(uv.x/2.4+r*.37)));}' +
    'else if(k==3){float a=max(ln(uv.x/2.,.018),ln(uv.y/2.2+.08,.014));vec2 q=abs(fract(vec2(uv.x/2.,uv.y/2.2+.08))-.5);float b=max(q.x*2.,q.y*2.2);float f=fwidth(b);dk=max(a*.4,(1.-smoothstep(.02,.02+f*1.5,abs(b-.82)))*.3);}' +
    'else if(k==4){vec2 q=uv/vec2(1.5,1.9);vec2 id=floor(q),l=fract(q);float on=step(.52,h1(id+floor(vW.xz*.02)));float w=step(.18,l.x)*step(l.x,.82)*step(.2,l.y)*step(l.y,.8);if(abs(n.y)<.5){c=mix(c,mix(c*.6,vec3(1.,.83,.25),on),w);glow=max(glow,w*on*.9);}}' +
    'else if(k==5){vec2 q=uv/1.1;vec2 l=abs(fract(q)-.5);float d=l.x+l.y;float f=fwidth(d);c*=1.-.16*(1.-smoothstep(.2,.2+f,d));dk=(1.-smoothstep(.02,.02+f,abs(d-.42)))*.22*clamp(1.4-f*6.,0.,1.);}' +
    'else if(k==6){float r=floor(vW.y/.285);vec2 q=vec2((abs(n.x)>.7?vW.z:vW.x)/.86+mod(r,2.)*.5,vW.y/.285);if(abs(n.y)>.7)q=vec2(vW.x/.86,vW.z/.4);dk=max(ln(q.x,.03),ln(q.y,.06))*.5;c*=.9+.16*h1(floor(q));}' +
    'else if(k==7){vec2 q=uv*1.1;float a=sin(q.x*2.1+time*1.3+sin(q.y*1.7+time))+sin(q.y*2.7-time*1.1+sin(q.x*2.3-time*.7));c=mix(c,vec3(1.),smoothstep(1.25,1.4,a)*.85);c*=1.-.14*smoothstep(-.6,-.9,a);}' +
    'else if(k==8){dk=max(ln(uv.x/3.4,.006),ln(uv.y/2.4,.008))*.4;float s=h1(floor(uv*5.));c*=.965+.06*step(.72,s);}' +
    'else if(k==9){float a=fract((uv.x+uv.y)*1.6);float f=fwidth((uv.x+uv.y)*1.6);c=mix(c,vec3(.1,.04,.16),smoothstep(.5-f,.5+f,a)*step(a,1.-f));}' +
    'else if(k==10){vec2 q=uv/vec2(.95,.62);vec2 l=fract(q);dk=max(ln(q.x,.03),ln(q.y,.045))*.6;c*=.88+.2*h1(floor(q));float f=fwidth(q.x);c=mix(c,vec3(1.,.76,.2),(1.-smoothstep(.06,.06+f*2.,length((l-vec2(.78,.5))*vec2(.95,.62))))*clamp(1.4-f*8.,0.,1.));}' +
    'else if(k==11){dk=ln((abs(n.y)>.7?vW.z:vW.z)/.42,.04)*.35;}' +
    'else if(k==12){vec2 q=vW.xz*4.+vW.y*7.;c*=.78+.34*h1(floor(q));}' +
    'else if(k==13){c*=1.-.35*step(.5,fract(uv.x*1.2));}' +
    'else if(k==14){dk=ln(vW.y/.42,.05)*.4;float w=step(.3,fract(uv.x*1.2))*step(fract(uv.x*1.2),.7)*step(.35,fract(vW.y/.42))*step(fract(vW.y/.42),.65);c=mix(c,vec3(.97,.94,.86),w*step(abs(n.y),.5));}' +
    'else if(k==15){float a=mod(floor(uv.x/1.6)+floor(uv.y/1.6),2.);c=mix(c,vec3(.23,.17,.36),a);dk=max(ln(uv.x/1.6,.01),ln(uv.y/1.6,.01))*.2;}\n' +
    '#endif\n' +
    'dk*=1.-smoothstep(20.,46.,vZ);c*=1.-dk;' +
    'float nl=dot(n,sunDir);float s=shOn>.5?shadow(vW,n):1.;float lit=smoothstep(.02,.3,nl)*s;float t=.17+.26*(n.y*.5+.5)+lit*.68;\n#ifdef BONES\nt+=.16*max(0.,dot(n,normalize(cameraPosition-vW)));\n#endif\n' +
    '\n#ifndef PLAIN\nif(vW.y<1.4){vec2 a=(vW.xz-aoBox.zw)/aoBox.xy*.5+.5;float ao=texture2D(aoMap,a).r;float up=step(.7,n.y);t-=up*(1.-ao)*.42*(1.-smoothstep(0.,.3,vW.y));t-=(1.-up)*.2*(1.-smoothstep(0.,.8,vW.y));}\n#endif\n' +
    // Lamps: muzzle flash and explosions
    'vec3 L=lampP.xyz-vW;float ld=length(L);float a1=lampC.a*max(0.,1.-ld/lampP.w)*(.35+.65*max(0.,dot(n,L/ld)));L=lampP2.xyz-vW;ld=length(L);float a2=lampC2.a*max(0.,1.-ld/lampP2.w)*(.35+.65*max(0.,dot(n,L/ld)));t+=(a1+a2)*.8;' +
    // Tone goes through a dot screen turned 30 degrees
    'vec2 f=mat2(.866,.5,-.5,.866)*gl_FragCoord.xy/dot_;float d=length(fract(f)-.5)*1.35;float q=smoothstep(.14,.92,t);float m=smoothstep(d-.12,d+.12,q*1.12-.03);m=mix(m,q,.34);' +
    '\n#ifdef BONES\nm=min(1.,m*.8+.2);vec3 o=mix(c*mix(shade,vec3(1.),.38),c*sunCol,m);\n#else\nvec3 o=mix(c*shade,c*sunCol,m);\n#endif\no+=c*(lampC.rgb*a1+lampC2.rgb*a2)*.6;' +
    'if(vA.y<-.5){vec3 V=normalize(cameraPosition-vW);vec3 H=normalize(V+sunDir);float sp=pow(max(0.,dot(n,H)),60.);o=mix(o,vec3(1.),smoothstep(.35,.45,sp)*.9);float rim=pow(1.-max(0.,dot(n,V)),3.);o+=c*rim*.25;}' +
    'o=mix(o,vC*1.12,min(1.,glow));o=mix(o,flash,flashK);float fg=smoothstep(fog.x,fog.y,vZ);o=mix(o,fogCol,fg*(1.-min(1.,glow)*.5)*.92);o=mix(o,o*vec3(1.25,.5,.5),alarm*.5);gl_FragColor=vec4(o,1./max(vZ,.05)*(1.-fg*.6));}';
  FS = FS.replace(/dot_/g, 'dotS');
  SP.inkMat = function (o) {
    o = o || {}; var u = { flash: { value: new T.Color('#fff') }, flashK: { value: 0 }, puff: { value: 0 }, fade: { value: 1 } }, k; for (k in G) u[k === 'dot' ? 'dotS' : k] = G[k]; if (o.bones) { var a = []; for (var i = 0; i < o.bones; i++) a.push(new T.Matrix4()); u.bones = { value: a }; } if (o.view) u.shOn = { value: 0 }; if (o.view) u.fog = { value: new T.Vector2(500, 900) };
    var d = {}; if (o.bones) { d.BONES = 1; d.NB = o.bones; } if (o.plain || o.view) d.PLAIN = 1; var m = new T.ShaderMaterial({ vertexShader: VS, fragmentShader: FS, uniforms: u, defines: d, side: o.double ? T.DoubleSide : T.FrontSide, extensions: { derivatives: true } }); return m;
  };
  // Flat things that sit over the picture: sprites, words, rings. They leave the line-drawing channel alone.
  SP.overMat = function (o) { var m = new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: o.depth !== false, side: T.DoubleSide, uniforms: o.uniforms || {}, vertexShader: o.vs, fragmentShader: o.fs }); m.blending = T.CustomBlending; m.blendSrc = o.add ? T.OneFactor : T.SrcAlphaFactor; m.blendDst = o.add ? T.OneFactor : T.OneMinusSrcAlphaFactor; m.blendSrcAlpha = T.ZeroFactor; m.blendDstAlpha = T.OneFactor; if (o.offset) { m.polygonOffset = true; m.polygonOffsetFactor = -2; m.polygonOffsetUnits = -4; } return m; };

  SP.Renderer = function (canvas, o) {
    o = o || {}; this.lite = !!o.lite; var r = this.r = new T.WebGLRenderer({ canvas: canvas, antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }); r.outputColorSpace = T.LinearSRGBColorSpace; r.toneMapping = T.NoToneMapping; r.autoClear = false; r.info.autoReset = false;
    this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(70, 1, .06, 220); this.view = new T.Scene(); this.vcam = new T.PerspectiveCamera(52, 1, .02, 10);
    this.main = new T.WebGLRenderTarget(4, 4, { type: T.HalfFloatType, samples: o.samples === undefined ? (this.lite ? 2 : 4) : o.samples, depthBuffer: true, minFilter: T.LinearFilter, magFilter: T.LinearFilter });
    var sm = this.sm = new T.WebGLRenderTarget(2048, 2048, { depthBuffer: true }); sm.depthTexture = new T.DepthTexture(2048, 2048, T.UnsignedIntType); sm.depthTexture.minFilter = sm.depthTexture.magFilter = T.NearestFilter; this.scam = new T.OrthographicCamera(-30, 30, 30, -30, 1, 110); this.depthMat = new T.MeshBasicMaterial({ side: T.DoubleSide });
    this.out = new T.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { a: { value: this.main.texture }, px: { value: new T.Vector2() }, ink: { value: new T.Color('#1b0b2e') }, mis: { value: new T.Vector2() }, hurt: { value: 0 }, low: { value: 0 }, white: { value: 0 }, mono: { value: 0 }, dash: { value: 0 }, dotS: G.dot, t: G.time, asp: { value: 1 }, lw: { value: 1 }, dim: { value: 0 }, red: { value: new T.Color('#e8202c') } },
      vertexShader: 'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader: 'precision highp float;varying vec2 u;uniform sampler2D a;uniform vec2 px,mis;uniform vec3 ink,red;uniform float hurt,low,white,mono,dash,dotS,t,asp,lw,dim;' +
        'float h(float n){return fract(sin(n*91.7)*4371.3);}' +
        'void main(){vec4 c=texture2D(a,u);vec2 w=px*lw;float z=c.a;float l=texture2D(a,u-vec2(w.x,0.)).a,r=texture2D(a,u+vec2(w.x,0.)).a,d=texture2D(a,u-vec2(0.,w.y)).a,p=texture2D(a,u+vec2(0.,w.y)).a;float m=max(z,max(max(l,r),max(d,p)));float e=(abs(l+r-2.*z)+abs(d+p-2.*z))/max(m,.004);' +
        'float far=smoothstep(.012,.05,m);e=smoothstep(mix(.3,.045,far),mix(.6,.13,far),e);' +
        'vec3 o=c.rgb;if(dot(mis,mis)>.01){o.r=texture2D(a,u+mis*px).r;o.b=texture2D(a,u-mis*px).b;}' +
        'o=mix(o,ink,e*mix(.55,1.,far));' +
        'float g=dot(o,vec3(.3,.59,.11));o=mix(o,mix(ink,vec3(.98,.94,.84),smoothstep(.15,.75,g)),mono);' +
        'vec2 v=(u-.5)*vec2(asp,1.)/max(1.,asp)*2.;float rr=length((u-.5)*2.);vec2 f=mat2(.866,.5,-.5,.866)*gl_FragCoord.xy/(dotS*1.5);float dd=length(fract(f)-.5)*1.4;' +
        'float hu=max(hurt,low);if(hu>.01){float k=smoothstep(1.15-hu*.75,1.5,rr)*1.25*min(1.,hu*1.6);o=mix(o,red,smoothstep(dd-.08,dd+.08,k)*.92);}' +
        'if(dash>.01){float an=atan(v.y,v.x)*22.;float s=step(.62,h(floor(an)+floor(t*24.)));float k=smoothstep(1.05-.45*h(floor(an)*3.1),1.5,rr);float tri=step(abs(fract(an)-.5),k*.5);o=mix(o,vec3(1.,.97,.9),s*tri*dash*.85);}' +
        'float vg=smoothstep(.85,1.65,rr);o*=1.-vg*.32;o=mix(o,vec3(1.,.97,.9),white);o=mix(o,ink,dim);' +
        'float n=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453);o*=.985+.03*n;gl_FragColor=vec4(o,1.);}' });
    this.quad = new T.Mesh(new T.PlaneGeometry(2, 2), this.out); this.quad.frustumCulled = false; this.qs = new T.Scene(); this.qs.add(this.quad); this.qc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 1); this.w = this.h = 4; this.scale = 1; this.dpr = 1;
  };
  var P = SP.Renderer.prototype;
  P.size = function (w, h, dpr) { this.w = w; this.h = h; this.dprMax = Math.min(dpr || 1, this.lite ? 2 : 1.75); this.apply(); };
  P.apply = function () {
    var w = this.w, h = this.h, d = this.dpr = Math.max(.6, this.dprMax * this.scale); this.r.setPixelRatio(d); this.r.setSize(w, h, false); var W = Math.max(8, Math.round(w * d)), H = Math.max(8, Math.round(h * d)); this.main.setSize(W, H); this.out.uniforms.px.value.set(1 / W, 1 / H); this.out.uniforms.asp.value = w / h; G.dot.value = Math.max(3.4, 3.7 * d); this.out.uniforms.lw.value = Math.max(1, d * .8);
    this.cam.aspect = this.vcam.aspect = w / h; var a = w / h; this.fov = SP.clamp(2 * Math.atan(1.24 / a) * 57.2958, 56, 86); this.cam.fov = this.fov; this.vcam.fov = a < 1 ? 66 : 50; this.cam.updateProjectionMatrix(); this.vcam.updateProjectionMatrix();
  };
  // Sun shadow of everything that never moves: drawn once per place
  P.bake = function (mesh, dir, half) {
    var c = this.scam, r = this.r; c.left = c.bottom = -half; c.right = c.top = half; c.position.copy(dir).multiplyScalar(50); c.lookAt(0, 0, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(); var s = new T.Scene(), p = mesh.parent; s.overrideMaterial = this.depthMat; s.add(mesh); r.setRenderTarget(this.sm); r.clear(); r.render(s, c); r.setRenderTarget(null); if (p) p.add(mesh); else s.remove(mesh);
    G.shMat.value.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); G.shMap.value = this.sm.depthTexture; G.shOn.value = 1; G.sunDir.value.copy(dir).normalize();
  };
  P.draw = function (hideView) { var r = this.r; r.info.reset(); r.setRenderTarget(this.main); r.clear(); r.render(this.scene, this.cam); if (!hideView) { r.clearDepth(); r.render(this.view, this.vcam); } r.setRenderTarget(null); r.render(this.qs, this.qc); };
})(typeof window !== 'undefined' ? window : globalThis);
