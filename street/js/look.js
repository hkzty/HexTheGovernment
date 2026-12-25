// Shared look: the night sky, street light maps, and the shader pieces every material uses.
// The whole town is lit by two pictures seen from above: one of light pools, one of the lamps themselves.
// Wet tarmac, the lake and car paint all follow the reflected ray up to lamp height and read the second picture.
(function () {
  'use strict';
  var HS = window.HS, T = window.THREE, SPAN = HS.SPAN = 2900;
  var U = HS.U = { lmap: { value: null }, dmap: { value: null }, nz: { value: null }, t: { value: 0 }, hp: { value: new T.Vector3(0, -99, 0) }, hd: { value: new T.Vector2(1, 0) }, hon: { value: 1 }, wet: { value: 1 }, mir: { value: null }, mirOn: { value: 0 }, res: { value: new T.Vector2(1, 1) }, stu: { value: 0 }, env: { value: null }, envOn: { value: 0 }, flash: { value: new T.Color(0, 0, 0) }, fpos: { value: new T.Vector3() } };
  HS.GL = {
    sky: 'float nzt(vec2 p){return texture2D(nz,p).r;}' +
      'vec3 sky(vec3 d){float h=max(d.y,0.);float w=pow(max(0.,dot(normalize(d.xz+1e-4),vec2(-.35,-.94))),2.);' +
      'vec3 c=mix(vec3(.098,.030,.105)+vec3(.17,.062,.02)*w,vec3(.020,.010,.054),smoothstep(0.,.26,h));c=mix(c,vec3(.0045,.004,.018),smoothstep(.15,.8,h));return c;}',
    fog: 'vec3 haze(vec3 c,vec3 p,vec3 cam){vec3 d=p-cam;float l=length(d);float f=1.-exp(-pow(l*.00125,1.45));return mix(c,sky(vec3(d.x,max(0.,d.y)*.4,d.z)/l)*1.05,f);}',
    light: 'vec3 pool(vec2 p){vec3 c=texture2D(lmap,p/' + SPAN + '.+.5).rgb;return c*c*2.6;}' +
      'vec3 beam(vec3 p,float n){vec3 d=p-hp;float l=length(d);d/=l;float c=dot(d.xz,hd);float b=smoothstep(.80,.985,c)*(.35+.65*smoothstep(.955,.997,c));b*=smoothstep(1.6,3.4,l)/(1.+l*l*.0011)*smoothstep(2.2+l*.055,.6+l*.03,p.y-hp.y+.6);return vec3(1.,.93,.8)*b*hon*n*2.3+flash*n*14./(4.+dot(p-fpos,p-fpos));}' +
      // follow a reflected ray up to where lamps and signs live
      'vec3 lamps(vec3 p,vec3 r,float j){float y=max(r.y,.045);vec2 k=r.xz/y;vec3 c=texture2D(dmap,(p.xz+k*(6.2-p.y))/' + SPAN + '.+.5).rgb*1.;c+=texture2D(dmap,(p.xz+k*(4.3+j))/' + SPAN + '.+.5).rgb*.7;c+=texture2D(dmap,(p.xz+k*(8.6+j*2.))/' + SPAN + '.+.5).rgb*.55;c+=texture2D(dmap,(p.xz+k*(12.5+j*3.))/' + SPAN + '.+.5).rgb*.3;return c*c*smoothstep(.0,.07,r.y);}',
    head: 'precision highp float;uniform sampler2D lmap,dmap,nz,mir;uniform float t,hon,wet,mirOn;uniform vec3 hp,flash,fpos;uniform vec2 hd,res;'
  };
  HS.mat = function (vs, fs, extra, opt) {
    var un = {}, k; for (k in U) un[k] = U[k]; for (k in extra || {}) un[k] = extra[k];
    return new T.ShaderMaterial(Object.assign({ uniforms: un, vertexShader: vs, fragmentShader: HS.GL.head + HS.GL.sky + HS.GL.fog + HS.GL.light + fs }, opt || {}));
  };
  var cv = HS.canvas = function (w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h || w; return c; };

  // Tiling noise, four different grains in r g b a
  HS.noise = function () {
    var N = 256, d = new Uint8Array(N * N * 4), rnd = HS.rng(7), lat = [4, 16, 64, 128], g = lat.map(function (l) { var a = new Float32Array(l * l); for (var i = 0; i < a.length; i++) a[i] = rnd(); return a; });
    var val = function (q, x, y) { var l = lat[q], u = x / N * l, v = y / N * l, i = Math.floor(u), j = Math.floor(v), f = u - i, e = v - j; f = f * f * (3 - 2 * f); e = e * e * (3 - 2 * e); var a = g[q], A = a[(j % l) * l + i % l], B = a[(j % l) * l + (i + 1) % l], C = a[((j + 1) % l) * l + i % l], D = a[((j + 1) % l) * l + (i + 1) % l]; return (A + (B - A) * f) * (1 - e) + (C + (D - C) * f) * e; };
    for (var y = 0; y < N; y++) for (var x = 0; x < N; x++) { var o = (y * N + x) * 4, a = val(0, x, y), b = val(1, x, y), c = val(2, x, y), e = val(3, x, y); d[o] = 255 * (a * .5 + b * .3 + c * .2); d[o + 1] = 255 * (b * .55 + c * .45); d[o + 2] = 255 * (c * .5 + e * .5); d[o + 3] = 255 * rnd(); }
    var tx = new T.DataTexture(d, N, N); tx.wrapS = tx.wrapT = T.RepeatWrapping; tx.magFilter = T.LinearFilter; tx.minFilter = T.LinearMipmapLinearFilter; tx.generateMipmaps = true; tx.needsUpdate = true; return tx;
  };
  // lights: [x, z, radius, r, g, b, strength, dot size]
  HS.bake = function (lights, lite) {
    var S = lite ? 1536 : 2048, D = lite ? 1024 : 2048, a = cv(S), b = cv(D), ca = a.getContext('2d'), cb = b.getContext('2d'); ca.fillStyle = cb.fillStyle = '#000'; ca.fillRect(0, 0, S, S); cb.fillRect(0, 0, D, D); ca.globalCompositeOperation = cb.globalCompositeOperation = 'lighter';
    // one soft disc per colour, stamped, which is far quicker than a gradient per lamp
    var st = {}, stamp = function (q, tight) { var k = q[3] + '|' + q[4] + '|' + q[5] + tight; if (st[k]) return st[k]; var c = cv(64), x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32), col = 'rgba(' + q[3] + ',' + q[4] + ',' + q[5] + ','; if (tight) { g.addColorStop(0, col + '1)'); g.addColorStop(.35, col + '.9)'); g.addColorStop(1, col + '0)'); } else { g.addColorStop(0, col + '.92)'); g.addColorStop(.18, col + '.72)'); g.addColorStop(.45, col + '.32)'); g.addColorStop(.75, col + '.08)'); g.addColorStop(1, col + '0)'); } x.fillStyle = g; x.fillRect(0, 0, 64, 64); return st[k] = c; };
    lights.forEach(function (q) { var r = q[2] / SPAN * S, x = (q[0] / SPAN + .5) * S, y = (q[1] / SPAN + .5) * S; ca.globalAlpha = Math.min(1, q[6]); ca.drawImage(stamp(q, ''), x - r, y - r, r * 2, r * 2); if (q[7]) { r = q[7] / SPAN * D; x = (q[0] / SPAN + .5) * D; y = (q[1] / SPAN + .5) * D; cb.globalAlpha = Math.min(1, q[6]); cb.drawImage(stamp(q, 't'), x - r, y - r, r * 2, r * 2); } });
    var tex = function (c) { var x = new T.CanvasTexture(c); x.flipY = false; x.generateMipmaps = true; x.minFilter = T.LinearMipmapLinearFilter; x.anisotropy = 4; return x; }; U.lmap.value = tex(a); U.dmap.value = tex(b); HS.lightCanvas = a;
  };
  HS.skyDome = function () {
    var m = HS.mat('varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
      'varying vec3 d;void main(){vec3 n=normalize(d);vec3 c=sky(n);if(n.y>0.){vec2 q=n.xz/(n.y+.22);vec4 a=texture2D(nz,q*.9);vec2 g=q*42.,f=fract(g)-.5,i=floor(g);float s=texture2D(nz,(i+.5)/256.).a;float st=smoothstep(.10,.0,length(f+(texture2D(nz,(i+9.5)/256.).rg-.5)*.6))*step(.93,s);c+=vec3(.9,.92,1.1)*st*smoothstep(.05,.4,n.y)*(.35+.65*fract(s*91.))*(.75+.25*sin(t*2.+s*400.));' +
      'float cl=smoothstep(.46,.74,texture2D(nz,q*.11+t*.0006).r*.65+texture2D(nz,q*.31-t*.0009).g*.35);float lo=smoothstep(.75,.03,n.y);c=mix(c,vec3(.056,.022,.066)*(.5+1.7*lo)+vec3(.10,.04,.02)*lo*lo,cl*.6*smoothstep(0.,.06,n.y));' +
      'vec3 md=normalize(vec3(.62,.34,-.7));float m=dot(n,md);c=mix(c,vec3(1.5,1.42,1.2)*(.75+.5*texture2D(nz,n.xy*3.).g),smoothstep(.99925,.99945,m)*(1.-cl*.55));c+=vec3(.30,.24,.34)*pow(max(m,0.),900.)*.8+vec3(.05,.035,.075)*pow(max(m,0.),40.);}gl_FragColor=vec4(c,1.);}', null, { side: T.BackSide, depthWrite: false, depthTest: true });
    var s = new T.Mesh(new T.SphereGeometry(10, 32, 20), m); s.frustumCulled = false; s.renderOrder = 5; return s;
  };
})();
