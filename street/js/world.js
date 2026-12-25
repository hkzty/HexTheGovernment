// Builds the town once: ground, roads, buildings, trees, lamps, landmarks, crowds. Everything is merged into tiles
// so a phone only draws the few dozen in view. Nothing here moves.
(function () {
  'use strict';
  var HS = window.HS, T = window.THREE, M = HS.map, clamp = HS.clamp, lerp = HS.lerp, hyp = Math.hypot, TILE = 210;
  var K = { PLAIN: 0, BUILD: 1, EMIT: 2, NEON: 3, TREE: 4, SHOP: 5, SIGN: 6, STONE: 7 }, F = { GRASS: 0, ROAD: 1, PATCH: 2, WATER: 3, PAD: 4, CROSS: 5 };

  function Bin() { this.t = {}; }
  Bin.prototype.at = function (x, z) { var k = Math.floor(x / TILE) + ',' + Math.floor(z / TILE); var g = this.t[k] || (this.t[k] = { p: [], n: [], c: [], u: [], i: [] }); if (this.rec && !this.rec.some(function (r) { return r[0] === g; })) this.rec.push([g, g.p.length / 3]); return g; };
  // corners in order, one normal, colour [r,g,b,a], uv per corner [u,v], material
  Bin.prototype.quad = function (a, b, c, d, n, col, mat, uv) {
    var g = this.at((a[0] + c[0]) / 2, (a[2] + c[2]) / 2), o = g.p.length / 3, P = [a, b, c, d], i; uv = uv || Z8;
    for (i = 0; i < 4; i++) { g.p.push(P[i][0], P[i][1], P[i][2]); var N = n.length === 4 ? n[i] : n; g.n.push(N[0], N[1], N[2]); g.c.push(col[0], col[1], col[2], col[3] || 0); g.u.push(uv[i * 2], uv[i * 2 + 1], mat); } g.i.push(o, o + 1, o + 2, o, o + 2, o + 3);
  };
  var Z8 = [0, 0, 0, 0, 0, 0, 0, 0], BOTH = [7, 0, 7, 0, 7, 0, 7, 0], UP = [0, 1, 0];
  Bin.prototype.tri = function (a, b, c, n, col, mat, uv) { var g = this.at(a[0], a[2]), o = g.p.length / 3, P = [a, b, c], i; uv = uv || Z8; for (i = 0; i < 3; i++) { var N = n[0].length ? n[i] : n; g.p.push(P[i][0], P[i][1], P[i][2]); g.n.push(N[0], N[1], N[2]); g.c.push(col[0], col[1], col[2], col[3] || 0); g.u.push(uv[i * 2], uv[i * 2 + 1], mat); } g.i.push(o, o + 1, o + 2); };
  // Box turned to a direction. Walls carry metres as uv
  Bin.prototype.box = function (x, z, tx, tz, hl, hd, y0, y1, col, mat, top) {
    var nx = -tz, nz = tx, s = this, P = function (l, d, y) { return [x + tx * l + nx * d, y, z + tz * l + nz * d]; };
    var wall = function (l0, d0, l1, d1, n, len) { s.quad(P(l0, d0, y0), P(l1, d1, y0), P(l1, d1, y1), P(l0, d0, y1), n, col, mat, [0, 0, len, 0, len, y1 - y0, 0, y1 - y0]); };
    wall(-hl, -hd, hl, -hd, [-nx, 0, -nz], hl * 2); wall(hl, hd, -hl, hd, [nx, 0, nz], hl * 2); wall(hl, -hd, hl, hd, [tx, 0, tz], hd * 2); wall(-hl, hd, -hl, -hd, [-tx, 0, -tz], hd * 2);
    if (top !== false) s.quad(P(-hl, -hd, y1), P(-hl, hd, y1), P(hl, hd, y1), P(hl, -hd, y1), UP, top || col, top ? K.PLAIN : mat === K.BUILD || mat === K.SHOP ? K.PLAIN : mat);
  };
  Bin.prototype.cyl = function (x, z, r0, r1, y0, y1, n, col, mat, lid) {
    for (var i = 0; i < n; i++) { var a = i / n * 6.2832, b = (i + 1) / n * 6.2832, c0 = Math.cos(a), s0 = Math.sin(a), c1 = Math.cos(b), s1 = Math.sin(b), ny = (r0 - r1) / Math.max(.001, y1 - y0), l = hyp(1, ny);
      this.quad([x + c0 * r0, y0, z + s0 * r0], [x + c0 * r1, y1, z + s0 * r1], [x + c1 * r1, y1, z + s1 * r1], [x + c1 * r0, y0, z + s1 * r0], [[c0 / l, ny / l, s0 / l], [c0 / l, ny / l, s0 / l], [c1 / l, ny / l, s1 / l], [c1 / l, ny / l, s1 / l]], col, mat, [a * r0, 0, a * r0, y1 - y0, b * r0, y1 - y0, b * r0, 0]);
      if (r1 > .02 && lid !== false) this.tri([x, y1, z], [x + c1 * r1, y1, z + s1 * r1], [x + c0 * r1, y1, z + s0 * r1], UP, col, mat); }
  };
  var ICO = (function () { var t = 1.618, l = hyp(1, t); return [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(function (v) { return [v[0] / l, v[1] / l, v[2] / l]; }); })();
  var ICI = [0, 11, 5, 0, 5, 1, 0, 1, 7, 0, 7, 10, 0, 10, 11, 1, 5, 9, 5, 11, 4, 11, 10, 2, 10, 7, 6, 7, 1, 8, 3, 9, 4, 3, 4, 2, 3, 2, 6, 3, 6, 8, 3, 8, 9, 4, 9, 5, 2, 4, 11, 6, 2, 10, 8, 6, 7, 9, 8, 1];
  // A clump of leaves: a squashed, dented ball with rounded shading
  Bin.prototype.blob = function (x, y, z, r, ry, col, rnd) { var g = this.at(x, z), o = g.p.length / 3, a = rnd() * 6.28, c = Math.cos(a), s = Math.sin(a), i; for (i = 0; i < 12; i++) { var v = ICO[i], q = .82 + rnd() * .4, vx = (v[0] * c - v[2] * s) * q, vz = (v[0] * s + v[2] * c) * q; g.p.push(x + vx * r, y + v[1] * ry * q, z + vz * r); g.n.push(vx / q, v[1], vz / q); g.c.push(col[0], col[1], col[2], 0); g.u.push(0, 0, K.TREE); } for (i = 0; i < 60; i++) g.i.push(o + ICI[i]); };
  // The shader takes corners as they are. A tile's place is only there so near ones are drawn first and hide the rest
  // Turns every wall to face out, so its unseen side costs nothing. Flat things seen from both sides get a second face
  Bin.prototype.face = function () { for (var k in this.t) { var g = this.t[k], p = g.p, n = g.n, ix = g.i, L = ix.length, i; for (i = 0; i < L; i += 3) { var a = ix[i] * 3, b = ix[i + 1] * 3, c = ix[i + 2] * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], vx = p[c] - p[a], vy = p[c + 1] - p[a + 1], vz = p[c + 2] - p[a + 2], d = (uy * vz - uz * vy) * (n[a] + n[b] + n[c]) + (uz * vx - ux * vz) * (n[a + 1] + n[b + 1] + n[c + 1]) + (ux * vy - uy * vx) * (n[a + 2] + n[b + 2] + n[c + 2]), m = g.u[ix[i] * 3 + 2]; if (d < 0) { var t = ix[i + 1]; ix[i + 1] = ix[i + 2]; ix[i + 2] = t; } if (m === K.NEON || m === K.SIGN || g.u[ix[i] * 3] === 7 && (m === K.PLAIN || m === K.EMIT)) ix.push(ix[i], ix[i + 2], ix[i + 1]); } } return this; };
  Bin.prototype.meshes = function (mat, group) {
    var out = [], k; for (k in this.t) { var g = this.t[k], b = new T.BufferGeometry(), n = new Int8Array(g.n.length), c = new Uint8Array(g.c.length), i; for (i = 0; i < n.length; i++) n[i] = clamp(Math.round(g.n[i] * 127), -127, 127); for (i = 0; i < c.length; i++) c[i] = clamp(Math.round(g.c[i] * 255), 0, 255);
      b.setAttribute('position', new T.BufferAttribute(new Float32Array(g.p), 3)); b.setAttribute('normal', new T.BufferAttribute(n, 3, true)); b.setAttribute('col', new T.BufferAttribute(c, 4, true)); b.setAttribute('uvm', new T.BufferAttribute(new Float32Array(g.u), 3)); b.setIndex(g.p.length / 3 > 65535 ? new T.BufferAttribute(new Uint32Array(g.i), 1) : new T.BufferAttribute(new Uint16Array(g.i), 1));
      b.computeBoundingSphere(); var m = new T.Mesh(b, mat), bc = b.boundingSphere.center; m.matrixAutoUpdate = false; m.matrix.setPosition(bc.x, bc.y, bc.z); m.matrixWorldNeedsUpdate = true; bc.set(0, 0, 0); group.add(m);  out.push(m); g.pos = b.attributes.position; } this.t = {}; return out;
  };

  var VS = 'attribute vec4 col;attribute vec3 uvm;varying vec3 p,n;varying vec4 c;varying vec3 u;void main(){p=position;n=normal;c=col;u=uvm;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}';
  // Ground, road and water
  var FLAT = 'varying vec3 p,n;varying vec4 c;varying vec3 u;' +
    'float ln(float x,float w){float f=fwidth(x)*.9;return 1.-smoothstep(w-f*.5,w+f,abs(x));}' +
    'void main(){vec3 V=p-cameraPosition;float dist=length(V);V/=dist;vec4 N1=texture2D(nz,p.xz*.013),N2=texture2D(nz,p.xz*.11);float m=u.z;vec3 L=pool(p.xz);vec3 H=beam(p,.55);vec3 amb=vec3(.040,.032,.072);vec3 a;float gloss=0.;vec3 em=vec3(0.);float mark=0.;' +
    'if(m<.5){a=mix(vec3(.030,.052,.022),vec3(.075,.078,.032),N1.g)*(.65+.7*N2.b);a*=mix(1.,.6+.8*texture2D(nz,p.xz*.7).b,smoothstep(60.,8.,dist));}' +
    'else if(m<2.5||m>3.5){float near=smoothstep(70.,6.,dist);float gr=texture2D(nz,p.xz*.55).b;a=vec3(.060,.060,.068)*(.72+.5*N2.g)*(1.+(gr-.5)*.7*near);a*=.8+.4*N1.r;gloss=.35+.65*smoothstep(.44,.62,N1.g*.6+N2.r*.4);' +
    ' if(m<1.5){float hw=c.r*25.,x=u.x,ax=abs(x),s=u.y;float body=step(ax,hw);' +
    '  float edge=ln(ax-(hw-.32),.075);float med=step(8.6,hw);float mw=hw>11.?3.1:1.55;' +
    '  if(med>.5){float g=smoothstep(mw+.12,mw-.1,ax);a=mix(a,mix(vec3(.030,.052,.022),vec3(.07,.075,.03),N1.g)*(.6+.8*N2.b),g);gloss*=1.-g;float kb=ln(ax-mw,.16);a=mix(a,vec3(.20,.20,.20),kb);gloss*=1.-kb*.6;mark=max(mark,ln(ax-mw-.42,.07));float lw=(hw-mw-.6)/2.;mark=max(mark,ln(ax-(mw+.35+lw),.065)*step(fract(s/9.),.36));}' +
    '  else if(c.g>.5){mark=max(ln(ax-.14,.055),0.);}else mark=ln(x,.065)*step(fract(s/9.),hw<6.?.34:.4);' +
    '  mark=max(mark,edge*step(6.2,hw));mark*=body*(.55+.6*N2.g);' +
    '  float kerb=step(hw,ax);vec3 kc=mix(vec3(.17,.165,.16),vec3(.115,.112,.108),step(hw+.3,ax))*(.8+.4*N2.g);kc*=1.-.35*ln(fract(s/1.8)-.5,.02)*near;a=mix(a,kc,kerb);gloss*=1.-kerb*.55;' +
    '  float track=exp(-pow((ax-hw*.52)/.55,2.));a*=1.-.16*track*body;gloss=min(1.,gloss+.12*track*body);}' +
    ' if(m>3.5&&m<4.5){vec2 g=vec2(u.x,u.y);float row=step(abs(abs(g.y)-22.),5.2)+step(abs(g.y),5.2);mark=ln(fract(g.x/2.9)-.5,.022)*row*step(abs(g.x),66.)*(.5+.6*N2.g);}' +
    ' if(m>4.5){a=vec3(.17,.17,.165)*(.8+.3*N2.g);gloss*=.6;}' +
    ' a=mix(a,vec3(.62,.62,.58),mark);em+=H*mark*.5;}' +
    'else{ float t2=t*.035;vec2 q=p.xz;vec2 w=(texture2D(nz,q*.021+vec2(t2*.5,t2*.3)).rg+texture2D(nz,q*.057-vec2(t2*.4,-t2*.6)).gr-1.)*.16;w*=smoothstep(900.,40.,dist)+.15;vec3 r=reflect(V,normalize(vec3(w.x,1.,w.y)));r.y=abs(r.y)+.01;float fr=.04+.96*pow(1.-max(0.,-V.y),4.);vec3 s=sky(r);if(mirOn>.5){vec4 mm=texture2D(mir,gl_FragCoord.xy/res+w*vec2(.10,.34));s=mix(s,mm.rgb,.9);}else s+=lamps(p,r,0.)*2.4;' +
    ' vec3 o=vec3(.004,.006,.016)+s*fr*.95+pool(q)*.02;gl_FragColor=vec4(haze(o,p,cameraPosition),1.);return;}' +
    'vec3 lit=amb+L*1.05+H;vec3 o=a*lit+em*.4;' +
    'if(gloss>.01){vec2 w=(texture2D(nz,p.xz*.37).rg-.5)*.05+(texture2D(nz,p.xz*1.9).rg-.5)*.055*smoothstep(50.,5.,dist);vec3 r=reflect(V,normalize(vec3(w.x,1.,w.y)));r.y=abs(r.y);float fr=.05+.85*pow(1.-max(0.,-V.y),3.2);vec3 s=sky(r)*.75+lamps(p,r,.4)*1.7;if(mirOn>.5&&p.y<.3){vec3 mm=texture2D(mir,gl_FragCoord.xy/res+w*vec2(.35,.9)).rgb;s=mix(s,mm*1.15,.72);}o=mix(o,s,0.)+s*fr*gloss*wet;}' +
    'gl_FragColor=vec4(haze(o,p,cameraPosition),1.);}';
  // Buildings, trees, lamps, signs
  var SOLID = 'uniform sampler2D atlas;varying vec3 p,n;varying vec4 c;varying vec3 u;float h1(vec2 q){return texture2D(nz,(floor(q)+.5)/256.).a;}' +
    // Looks through a window into a room c.x wide, c.y high and dp deep, from a point q on the glass. xyz: light, face, depth
    'vec3 room(vec2 q,vec2 c,float dp,vec3 v){vec3 iv=1./(abs(v)+1e-4);vec3 k=vec3((v.x>0.?c.x-q.x:q.x)*iv.x,(v.y>0.?c.y-q.y:q.y)*iv.y,dp*iv.z);float d=min(k.x,min(k.y,k.z));vec3 h=vec3(q,0.)+v*d;float l=1.25/(1.+.10*dot(h-vec3(c.x*.5,c.y,dp*.45),h-vec3(c.x*.5,c.y,dp*.45)));float f=d==k.z?0.:d==k.x?1.:v.y>0.?2.:3.;if(f>1.5&&f<2.5)l=.75+2.2*step(abs(h.x-c.x*.5),c.x*.22)*step(abs(h.z-dp*.45),.35);if(f>2.5)l*=.45;if(f<.5)l*=1.-.55*step(h.y,1.05)*step(.25,fract(h.x*.37+c.y));return vec3(l,h.x+f*7.,h.y);}' +
    'void main(){vec3 V=p-cameraPosition;float dist=length(V);vec3 N=normalize(n);float m=u.z;vec3 L=pool(p.xz)*mix(1.,.0,smoothstep(3.,19.,p.y-c.a*0.));L*=.55+.45*abs(N.y);vec3 amb=vec3(.030,.024,.062)*(.65+.35*N.y)+vec3(.030,.012,.012)*max(0.,-N.z*.5-N.x*.2);float nl=max(0.,dot(N,normalize(hp-p)));vec3 H=beam(p,nl);vec3 a=c.rgb*.5,o;' +
    'if(m<.5){o=a*(amb*1.4+L+H);}' +
    'else if(m<1.5||m>4.5&&m<5.5){float sd=c.a;vec2 cs=sd<.33?vec2(2.6,3.4):sd<.66?vec2(4.2,3.6):vec2(1.7,3.5);float shop=step(4.5,m);vec2 g=vec2(u.x,u.y-shop*4.2)/cs,f=fract(g),id=floor(g)+floor(sd*911.);float aa=max(fwidth(g.x),fwidth(g.y));vec2 lo=sd<.33?vec2(.16,.24):sd<.66?vec2(.04,.34):vec2(.2,.12),hi=vec2(1.)-lo*vec2(1.,.6);vec2 e=vec2(aa)*.7+.02;vec2 w2=smoothstep(lo-e,lo+e,f)*smoothstep(hi+e,hi-e,f);float w=w2.x*w2.y;w=mix(w,(hi.x-lo.x)*(hi.y-lo.y),smoothstep(.35,.9,aa));' +
    ' float r=h1(id),fl=h1(vec2(floor(g.y)*3.+7.,floor(sd*733.)));float dens=mix(.16,.62,fract(sd*7.3));float on=smoothstep(1.-dens*(fl>.6?1.3:.75),1.-dens*(fl>.6?1.3:.75)+.02,r);on=mix(on,dens*.8,smoothstep(.5,1.4,aa));vec3 wc=mix(vec3(1.,.70,.38),vec3(.66,.84,1.),step(.62,fract(sd*3.7+r*.35)));wc*=.35+.9*fract(r*37.);wc*=.7+.5*f.y;vec3 vt=vec3(dot(V,vec3(-N.z,0.,N.x)),V.y,max(.02,-dot(V,N)))/dist;float nr=smoothstep(95.,45.,dist)*step(.5,abs(N.x)+abs(N.z));if(nr*on*w>.02){vec3 rm=room(f*cs,cs,3.4+r*2.,vt);float cur=step(.72,fract(r*91.));float fold=.55+.35*sin(f.x*46.);wc=mix(wc,wc*1.5*mix(rm.x,fold*.8,cur)*(.8+.4*fract(r*53.)),nr);}' +
    ' vec3 gl=vec3(.012,.012,.022);if(w>.01)gl+=sky(reflect(V/dist,N))*.5;float fr2=(w2.x*step(hi.y,f.y)*step(f.y,hi.y+.05)+step(abs(f.x-.5),.012+aa*.5)*w*.8)*smoothstep(.12,.03,aa);float slab=smoothstep(.06,.03,f.y)*smoothstep(.3,.08,aa);a*=(.82+.36*texture2D(nz,u.xy*.09).g)*(1.+.5*slab-.35*smoothstep(.10,.07,f.y)*(1.-slab)*smoothstep(.3,.08,aa));o=a*(amb*1.9+L*1.15+H)*(1.-w*.8)+w*(gl+on*wc*.62)*(1.-.75*step(.5,fr2));' +
    ' if(shop>.5&&u.y<4.2){float b=floor(u.x/6.);float bh=h1(vec2(b,floor(sd*517.)));vec3 sc=bh<.3?vec3(1.,.78,.5):bh<.5?vec3(.55,.85,1.):bh<.66?vec3(1.,.36,.62):bh<.8?vec3(.70,.45,1.):vec3(1.,.9,.72);float fx=fract(u.x/6.);float pane=smoothstep(.03,.05,fx)*smoothstep(.97,.95,fx)*smoothstep(.35,.45,u.y)*smoothstep(2.9,2.8,u.y);float op=step(.22,bh);float mu=smoothstep(.0,.03,abs(fract(fx*3.)-.5)-.0);float inp=pane*op;vec3 rs=vec3(.75,0.,0.);if(nr*inp>.02)rs=room(vec2(fx*6.,u.y),vec2(6.,3.2),5.,vt);float stock=nr*inp<.02?1.:.55+.9*step(.42,texture2D(nz,vec2(rs.y*.11+bh*7.,floor(rs.z*2.4)*.17+.3)).b)*step(.12,fract(rs.z*2.4))*step(rs.z,2.3);float sh=mix(.75,rs.x*stock*1.05,nr)*(.35+.65*mu);float sign=smoothstep(3.05,3.12,u.y)*smoothstep(3.85,3.78,u.y)*smoothstep(.1,.13,fx)*smoothstep(.9,.87,fx);o=a*.7*(amb+L+H)+pane*(op*sc*sh*.62+.015)+sign*(.25+.75*step(.45,texture2D(nz,vec2(u.x*.33+bh*9.,bh)).b))*sc*op*(.95+.25*sin(t*3.+bh*60.)*step(.86,fract(bh*17.)));}}' +
    'else if(m<2.5){o=c.rgb*c.rgb*(1.+c.a*9.);}' +
    'else if(m<3.5){float k=.8+.2*sin(t*2.2+c.a*40.);k*=c.a>.85?step(.16,fract(sin(floor(t*9.+c.a*50.))*43.7)):1.;o=c.rgb*c.rgb*4.2*k;}' +
    'else if(m<4.5){float g=texture2D(nz,p.xz*.31+p.y*.23).b;float lf=texture2D(nz,p.xz*.62+vec2(p.y*.47,-p.y*.39)).b;if(lf>abs(dot(N,V/dist))*1.15+.40)discard;g=mix(g,lf,.5);o=a*(.35+1.3*g)*(amb*2.3*(.8+.5*N.y)+L*(.75-.35*N.y)+H*1.2+vec3(.004));}' +
    'else if(m<6.5){vec4 s=texture2D(atlas,u.xy);o=s.rgb*s.rgb*(amb*2.+L*.7+H*1.6+.10);}' +
    'else{float up=smoothstep(0.,26.,p.y);o=c.rgb*(amb*2.+L+H+vec3(1.,.80,.52)*mix(.62,.16,up)*(.6+.4*texture2D(nz,p.xz*.05+p.y*.04).g));}' +
    'gl_FragColor=vec4(haze(o,p,cameraPosition),1.);}';

  HS.buildWorld = function (scene, lite) {
    var a, b, px, pz, ik, fl = new Bin(), so = new Bin(), lights = [], glow = [], rnd = HS.rng(93), rn2 = HS.rng(41), i, j, r, R, q, roads = M.roads, H = M.height;
    var GREEN = [.13, .26, .11], STONE = [.62, .58, .50], WHITE = [.70, .70, .67], STEEL = [.42, .44, .5], DARK = [.16, .16, .2];
    var lamp = function (x, z, rad, c, k, dot) { lights.push([x, z, rad, c[0], c[1], c[2], k, dot || 0]); }, halo = function (x, y, z, s, c, k) { glow.push([x, y, z, s, c[0] / 255 * k, c[1] / 255 * k, c[2] / 255 * k]); };
    var SODIUM = [255, 150, 62], LED = [214, 226, 255], WARM = [255, 200, 130];

    /* ground, split fine along the shore and on the hills */
    var B = M.BOUND + 260, hillAt = function (x, z, e) { return M.HILLS.some(function (h) { return hyp(x - h[0], z - h[1]) < h[2] + e; }); }, C0 = [0, 0, 0, 0];
    var gq = function (x, z, s, w, hill) { var y = w ? -.12 : -.04, h = hill ? function (a, b) { return H(a, b) - .06; } : function () { return y; }; var P = [[x, h(x, z), z], [x, h(x, z + s), z + s], [x + s, h(x + s, z + s), z + s], [x + s, h(x + s, z), z]]; fl.quad(P[0], P[1], P[2], P[3], hill ? [-(P[3][1] - P[0][1]), s, -(P[1][1] - P[0][1])].map(function (v, i, a) { return v / hyp(a[0], a[1], a[2]); }) : UP, C0, w ? F.WATER : F.GRASS); };
    (function cell(x, z, s) {
      var n = 0, k, pts = [[x, z], [x + s, z], [x, z + s], [x + s, z + s], [x + s / 2, z + s / 2]], hill = hillAt(x + s / 2, z + s / 2, s * .75); for (k = 0; k < 5; k++) if (M.inLake(pts[k][0], pts[k][1])) n++;
      var ain = hill && hyp(x + s / 2 - M.AIN[0], z + s / 2 - M.AIN[1]) < 330, min = hill ? ain ? 5.05 : 13 : 7;
      if (s > 60 || (s > min && (hill || (n > 0 && n < 5) || (s > 30 && M.LAKE.some(function (p) { return p[0] > x && p[0] < x + s && p[1] > z && p[1] < z + s; }))))) { s /= 2; cell(x, z, s); cell(x + s, z, s); cell(x, z + s, s); cell(x + s, z + s, s); return; }
      gq(x, z, s, n > 2, hill);
    })(-1616, -1616, 3232);

    /* roads, kerbs, rails, lamps */
    roads.forEach(function (R) {
      var edge = R.hw + M.SHOULDER, last = R.loop ? R.N : R.N - 1, col = [R.hw / 25, R.hill ? 1 : 0, 0, 0], y0 = function (x, z) { return R.hill ? H(x, z) + .03 : 0; };
      for (i = 0; i < last; i++) {
        j = (i + 1) % R.N; if (R.fl[i] & R.fl[j] & 1) continue; var ax = R.x[i], az = R.z[i], bx = R.x[j], bz = R.z[j], an = [-R.tz[i], R.tx[i]], bn = [-R.tz[j], R.tx[j]], s0 = i * R.ds, s1 = s0 + R.ds;
        var P = function (x, z, n, e) { x += n[0] * e; z += n[1] * e; return [x, y0(x, z), z]; }, cuts = R.hill ? [-edge, -2.5, 2.5, edge] : [-edge, edge];
        for (q = 0; q < cuts.length - 1; q++) fl.quad(P(ax, az, an, cuts[q]), P(ax, az, an, cuts[q + 1]), P(bx, bz, bn, cuts[q + 1]), P(bx, bz, bn, cuts[q]), UP, col, F.ROAD, [cuts[q], s0, cuts[q + 1], s0, cuts[q + 1], s1, cuts[q], s1]);
        if (R.fl[i] & R.fl[j] & 2) for (q = -1; q <= 1; q += 2) {
          var a = [ax + an[0] * edge * q, 0, az + an[1] * edge * q], b = [bx + bn[0] * edge * q, 0, bz + bn[1] * edge * q], up = function (v, y) { return [v[0], y, v[2]]; }, nn = [-an[0] * q, 0, -an[1] * q];
          so.quad(up(a, 0), up(b, 0), up(b, .42), up(a, .42), nn, [.5, .5, .5, 0], K.PLAIN, BOTH); so.quad(up(a, .62), up(b, .62), up(b, .95), up(a, .95), nn, [.62, .62, .66, 0], K.PLAIN, BOTH); so.quad(up(a, -1.4), up(b, -1.4), up(b, 0), up(a, 0), [-nn[0], 0, -nn[2]], [.4, .4, .42, 0], K.PLAIN, BOTH);
          if (i % 3 === 0) so.box(a[0], a[2], R.tx[i], R.tz[i], .07, .07, .4, .7, STEEL, K.PLAIN, false);
        }
        // guard rail on the outside of the hill road, where it drops away
        if (R.hill && i * R.ds > 210 && i % 2 === 0) for (q = -1; q <= 1; q += 2) { var ex = ax + an[0] * (edge + 5) * q, ez = az + an[1] * (edge + 5) * q; if (H(ex, ez) > R.y[i] - .45) continue; var i2 = Math.min(R.N - 1, i + 2), n2 = [-R.tz[i2], R.tx[i2]], ra = [ax + an[0] * (edge + .1) * q, 0, az + an[1] * (edge + .1) * q], rb = [R.x[i2] + n2[0] * (edge + .1) * q, 0, R.z[i2] + n2[1] * (edge + .1) * q], ya = R.y[i], yb = R.y[i2]; so.quad([ra[0], ya + .4, ra[2]], [rb[0], yb + .4, rb[2]], [rb[0], yb + .78, rb[2]], [ra[0], ya + .78, ra[2]], [-an[0] * q, 0, -an[1] * q], [.75, .75, .8, 0], K.PLAIN, BOTH); so.box(ra[0], ra[2], R.tx[i], R.tz[i], .06, .06, ya - .4, ya + .74, [.4, .4, .42], K.PLAIN); if (i % 8 === 0) so.box(ra[0] - an[0] * q * .08, ra[2] - an[1] * q * .08, R.tx[i], R.tz[i], .05, .02, ya + .8, ya + .92, [1, .5, .1, .3], K.EMIT); M.addBox((ra[0] + rb[0]) / 2, (ra[2] + rb[2]) / 2, R.tx[i], R.tz[i], 2.1, .15); }
      }
      var per = Math.round((R.hill ? 46 : M.LAMP) / R.ds), wide = R.hw > 8.6, c = wide || R.claim ? LED : SODIUM, hgt = wide ? 8.4 : 6.6;
      for (i = Math.round(per / 2); i < R.N; i += per) {
        if (R.fl[i] & 1) continue; var k = Math.floor(i / per), n = [-R.tz[i], R.tx[i]], sides = wide ? [0] : [k % 2 ? 1 : -1]; if (R.claim) sides = [-1];
        sides.forEach(function (sd) {
          var e = sd ? (edge + (R.claim ? 1.4 : .6)) * sd : 0, x = R.x[i] + n[0] * e, z = R.z[i] + n[1] * e, y = H(x, z), arms = sd ? [-sd] : [-1, 1]; if (wide && R.hw > 11) y = 0;
          var id = -1, h0 = glow.length; if (sd ? !(R.fl[i] & 2) : R.hw > 8.6) id = M.addDisc(x, z, .12); so.rec = []; so.cyl(x, z, .11, .07, y, y + hgt, 5, [.25, .25, .28], K.PLAIN, false);
          arms.forEach(function (d) { var hx = x + n[0] * 1.9 * d, hz = z + n[1] * 1.9 * d; so.box((x + hx) / 2, (z + hz) / 2, n[0], n[1], .95, .04, y + hgt - .1, y + hgt, [.25, .25, .28], K.PLAIN); so.box(hx, hz, n[0], n[1], .45, .16, y + hgt - .16, y + hgt - .04, [c[0] / 255, c[1] / 255, c[2] / 255, .55], K.EMIT); lamp(hx, hz, wide ? 21 : 19, c, y > 1 ? .55 : .86, 3.4); halo(hx, y + hgt - .1, hz, wide ? 3.6 : 3.2, c, .55); });
          if (id >= 0) M.posts[id] = { x: x, z: z, y: y, h0: h0, h1: glow.length, r: so.rec.map(function (r) { return [r[0], r[1], r[0].p.length / 3]; }) }; so.rec = null;
        });
      }
    });
    M.patches.forEach(function (p) { if (roads[p[3]].hill) return; var n = 30, a, b, y = .006; for (i = 0; i < n; i++) { a = i / n * 6.2832; b = (i + 1) / n * 6.2832; fl.tri([p[0], y, p[1]], [p[0] + Math.cos(b) * p[2], y, p[1] + Math.sin(b) * p[2]], [p[0] + Math.cos(a) * p[2], y, p[1] + Math.sin(a) * p[2]], UP, C0, F.PATCH); } lamp(p[0], p[1], p[2] * 1.5, SODIUM, .28); });
    M.PADS.forEach(function (p) {
      var y = p.round ? M.peak + .05 : .012; if (p.round) { for (i = 0; i < 24; i++) { var a = i / 24 * 6.2832, b = (i + 1) / 24 * 6.2832; fl.tri([p.x, y, p.z], [p.x + Math.cos(b) * 18, y, p.z + Math.sin(b) * 18], [p.x + Math.cos(a) * 18, y, p.z + Math.sin(a) * 18], UP, C0, F.PATCH); } return; }
      fl.quad([p.x - p.hx, y, p.z - p.hz], [p.x - p.hx, y, p.z + p.hz], [p.x + p.hx, y, p.z + p.hz], [p.x + p.hx, y, p.z - p.hz], UP, C0, F.PAD, [-p.hx, -p.hz, -p.hx, p.hz, p.hx, p.hz, p.hx, -p.hz]);
      [[-.5, -1], [.5, -1], [-.5, 1], [.5, 1], [1, 0]].forEach(function (s) { var x = p.x + s[0] * (p.hx + 1), z = p.z + s[1] * (p.hz + 1); so.cyl(x, z, .2, .12, 0, 13, 6, [.3, .3, .33], K.PLAIN, false); M.addDisc(x, z, .25); so.box(x, z, 1, 0, 1.1, .4, 12.6, 13.2, [1, 1, 1, .9], K.EMIT); lamp(x - s[0] * 9, z - s[1] * 13, 46, LED, .72, 5); halo(x, 12.8, z, 7, LED, .7); });
    });

    /* street name signs on an atlas */
    var names = [], atlas = HS.canvas(1024, 1024), ac = atlas.getContext('2d'); ac.fillStyle = '#0b3d26'; ac.fillRect(0, 0, 1024, 1024);
    var signUV = function (s) { var k = names.indexOf(s); if (k < 0) { k = names.length; names.push(s); var x = (k & 1) * 512, y = (k >> 1) * 34; ac.fillStyle = '#0c5a36'; ac.fillRect(x + 1, y + 1, 510, 32); ac.strokeStyle = '#eef6ee'; ac.lineWidth = 2; ac.strokeRect(x + 4, y + 4, 504, 26); ac.fillStyle = '#f4faf4'; ac.font = '700 23px "Barlow Condensed", "Arial Narrow", Arial, sans-serif'; ac.textAlign = 'center'; ac.textBaseline = 'middle'; ac.fillText(s, x + 256, y + 18, 490); } return [(k & 1) * .5, (k >> 1) * 34 / 1024, .5, 34 / 1024]; };
    roads.forEach(function (R) { if (R.loop) return; [[0, 1], [R.N - 1, -1]].forEach(function (e) {
      var i = e[0], g = 0; while (g++ < 30 && i >= 0 && i < R.N && (R.fl[i] & 1)) i += e[1]; i += e[1] * 5; if (i < 2 || i > R.N - 3 || R.fl[i] & 3) return; // on the left as you turn in
      var d = e[1], tx = R.tx[i] * d, tz = R.tz[i] * d, nx = -tz, nz = tx, o = -(R.hw + 2.7), x = R.x[i] + nx * o, z = R.z[i] + nz * o, y = H(x, z), u = signUV(R.name), w = 1.9; so.cyl(x, z, .05, .05, y, y + 2.55, 4, [.6, .6, .62], K.PLAIN, false);
      for (var f = -1; f <= 1; f += 2) { var A = [x - nx * w * f - tx * .04 * f, 0, z - nz * w * f - tz * .04 * f], C = [x + nx * w * f - tx * .04 * f, 0, z + nz * w * f - tz * .04 * f]; so.quad([A[0], y + 2.5, A[2]], [C[0], y + 2.5, C[2]], [C[0], y + 2.95, C[2]], [A[0], y + 2.95, A[2]], [-tx * f, 0, -tz * f], WHITE, K.SIGN, [u[0], u[1] + u[3], u[0] + u[2], u[1] + u[3], u[0] + u[2], u[1], u[0], u[1]]); }
    }); });

    /* roundabout islands and the crowds that watch them */
    var person = function (x, z, y, a) { var c = Math.cos(a), s = Math.sin(a), t = [[.5, .12, .14], [.12, .16, .4], [.32, .32, .34], [.1, .1, .12], [.55, .42, .14], [.3, .14, .42]][Math.floor(rnd() * 6)], h = 1.5 + rnd() * .25; so.box(x, z, c, s, .11, .17, y, y + h * .5, [.09, .09, .13], K.PLAIN); so.box(x, z, c, s, .13, .23, y + h * .5, y + h * .86, t, K.PLAIN); so.box(x, z, c, s, .1, .1, y + h * .88, y + h * 1.03, [.5, .36, .27], K.PLAIN); if (rnd() < .4) so.box(x + c * .34, z + s * .34, c, s, .015, .05, y + h * .82, y + h * .93, [.8, .9, 1, .45], K.EMIT); };
    var crowd = function (x, z, tx, tz, n) { // faces along -normal, behind a concrete barrier
      var nx = -tz, nz = tx; so.box(x, z, tx, tz, n * .62, .22, 0, .82, [.6, .6, .58], K.PLAIN); so.box(x - nx * .23, z - nz * .23, tx, tz, n * .62, .02, .28, .46, [.95, .3, .12, .02], K.EMIT); M.addBox(x, z, tx, tz, n * .62, .25);
      for (var i = 0; i < n * 1.5; i++) { var l = (rnd() - .5) * n * 1.15, d = .7 + rnd() * 1.7; person(x + tx * l + nx * d, z + tz * l + nz * d, 0, Math.atan2(-nz, -nx) + (rnd() - .5) * .8); } lamp(x, z, 13, WARM, .5);
    };
    var keep = []; // circles nothing else may be built on
    roads.forEach(function (R) {
      if (!R.claim) return; var ri = R.r - R.hw - 2.4, x = R.cx, z = R.cz;
      if (R.r < 60) {
        so.cyl(x, z, ri + .15, ri, 0, .2, 36, [.5, .5, .48], K.PLAIN, false); so.cyl(x, z, ri - .3, ri - 1.6, .2, .7, 28, GREEN, K.TREE); M.addDisc(x, z, Math.max(3, ri - 6));
        for (i = 0; i < 12; i++) { var a = i / 12 * 6.2832; so.blob(x + Math.cos(a) * Math.max(3, ri - 7), 1, z + Math.sin(a) * Math.max(3, ri - 7), .8, .7, [.12, .3, .12], rnd); }
        so.cyl(x, z, .22, .12, .5, R.r > 35 ? 24 : 15, 6, [.8, .8, .84], K.STONE, false); var top = R.r > 35 ? 24 : 15; so.quad([x, top - 3, z], [x + 4.6, top - 3.2, z + .5], [x + 4.6, top - .3, z + .5], [x, top - .2, z], [0, 0, 1], [.36, .18, .62, .05], K.EMIT, BOTH);
        lamp(x, z, ri * 2.4, LED, .5, 3); halo(x, 1.4, z, 5, WARM, .35); if (R.r > 35) for (i = 0; i < 9; i++) { a = i / 9 * 6.28 + .3; tree(x + Math.cos(a) * ri * .5, z + Math.sin(a) * ri * .5, .7, 8 + rnd() * 3, 1, true); }
      }
      // crowds on the outside, clear of the roads that join
      var ro = R.r + R.hw + 5.6, made = 0, want = R.r > 100 ? 5 : 3; for (i = 0; i < 40 && made < want; i++) { a = i / 40 * 6.2832 + made * .9; var px = x + Math.cos(a) * ro, pz = z + Math.sin(a) * ro; if (M.inPatch(px, pz, 5) || M.surface(px, pz) || M.nearest(px, pz)[2] < R.hw + 2.4 || M.inLake(px, pz)) continue; crowd(px, pz, Math.sin(a), -Math.cos(a), 6 + Math.floor(rnd() * 4)); keep.push([px, pz, 8]); made++; i += Math.floor(34 / want); }
    });
    var pad = M.PADS[0]; for (i = -1; i <= 1; i++) { crowd(pad.x + i * 34, pad.z - pad.hz - 2.4, -1, 0, 10); crowd(pad.x + i * 34, pad.z + pad.hz + 2.4, 1, 0, 10); }

    /* landmarks: public places everybody in town knows, drawn plainly and lit from below */
    var CAP = M.CAP, WAR = M.WAR, RUS = M.RUS, al = hyp(WAR[0] - CAP[0], WAR[1] - CAP[1]), ad = [(WAR[0] - CAP[0]) / al, (WAR[1] - CAP[1]) / al];
    var S7 = K.STONE;
    so.cyl(CAP[0], CAP[1], 73, 54, 0, 10, 40, GREEN, K.TREE); M.addDisc(CAP[0], CAP[1], 73);
    so.box(CAP[0], CAP[1], ad[0], ad[1], 34, 30, 9, 14.5, WHITE, S7); so.box(CAP[0], CAP[1], ad[0], ad[1], 41, 10, 9, 16, WHITE, S7); for (i = -4; i <= 4; i++) so.box(CAP[0] + ad[0] * 42 - ad[1] * i * 2.6, CAP[1] + ad[1] * 42 + ad[0] * i * 2.6, 1, 0, .3, .3, 9, 16, WHITE, S7);
    for (q = 0; q < 4; q++) { var la = q * 1.5708 + .785, x0 = CAP[0] + Math.cos(la) * 38, z0 = CAP[1] + Math.sin(la) * 38, x1 = CAP[0] + Math.cos(la) * 3, z1 = CAP[1] + Math.sin(la) * 3, w = 1.1, px = -Math.sin(la) * w, pz = Math.cos(la) * w; for (i = 0; i < 2; i++) { var e = i ? [0, 1.8] : [0, 0]; so.quad([x0 + px, 9 + e[1], z0 + pz], [x0 - px, 9 + e[1], z0 - pz], [x1 - px * .5, 62 + e[1], z1 - pz * .5], [x1 + px * .5, 62 + e[1], z1 + pz * .5], [Math.cos(la) * (i ? -1 : 1), .3, Math.sin(la) * (i ? -1 : 1)], [.75, .78, .86, .06], K.EMIT, BOTH); } }
    so.cyl(CAP[0], CAP[1], .7, .4, 60, 84, 6, [.85, .87, .95, .1], K.EMIT); so.quad([CAP[0], 74, CAP[1]], [CAP[0] + 13, 73.4, CAP[1] + 2], [CAP[0] + 13, 80.4, CAP[1] + 2], [CAP[0], 81, CAP[1]], [0, 0, 1], [.16, .2, .66, .16], K.EMIT, BOTH); so.box(CAP[0], CAP[1], 1, 0, .4, .4, 84, 85, [1, .1, .08, .9], K.EMIT); halo(CAP[0], 84.5, CAP[1], 9, [255, 40, 30], .7);
    var place = function (x, z, tx, tz, hl, hd, h, col, k) { so.box(x, z, tx, tz, hl, hd, 0, h, col, k || S7); M.addBox(x, z, tx, tz, hl, hd); keep.push([x, z, hyp(hl, hd) + 3]); lamp(x, z, hyp(hl, hd) * 1.7, WARM, .5); };
    var oph = M.toward(CAP, WAR, 206); place(oph[0], oph[1], -ad[1], ad[0], 40, 11, 9, WHITE); so.box(oph[0], oph[1], -ad[1], ad[0], 13, 15, 0, 12.5, WHITE, S7); for (i = -5; i <= 5; i++) so.box(oph[0] + ad[0] * 15.6 - ad[1] * i * 2.2, oph[1] + ad[1] * 15.6 + ad[0] * i * 2.2, 1, 0, .28, .28, 0, 9.5, WHITE, S7, false);
    var wm = M.toward(WAR, CAP, -74); place(wm[0], wm[1], -ad[1], ad[0], 30, 18, 9, STONE); so.box(wm[0], wm[1], -ad[1], ad[0], 13, 13, 9, 15, STONE, S7); so.cyl(wm[0], wm[1], 12, 9, 15, 20, 16, [.32, .52, .44], S7); so.cyl(wm[0], wm[1], 9, 4, 20, 25, 16, [.32, .52, .44], S7); so.cyl(wm[0], wm[1], 4, 0, 25, 27, 16, [.32, .52, .44], S7); lamp(wm[0], wm[1], 60, WARM, .6);
    var cari = [452, 122]; so.cyl(cari[0], cari[1], 22, 20, -.4, .5, 20, GREEN, K.TREE); for (q = 0; q < 3; q++) { a = q / 3 * 6.2832 + .5; so.box(cari[0] + Math.cos(a) * 4.6, cari[1] + Math.sin(a) * 4.6, Math.cos(a), Math.sin(a), 2.3, 1.7, .5, 46 + q * 4, WHITE, S7); } M.addDisc(cari[0], cari[1], 20); lamp(cari[0], cari[1], 44, WARM, .8, 7);
    so.cyl(RUS[0], RUS[1], 1.6, 1.2, .2, 48, 8, [.7, .72, .76], S7); so.box(RUS[0], RUS[1], .8, .6, 4.6, .5, 48, 50, [.8, .66, .3], S7); so.box(RUS[0], RUS[1], .6, -.8, 1.3, .5, 46, 53, [.8, .66, .3], S7);
    place(66, 318, 1, 0, 24, 13, 15, WHITE); for (i = -9; i <= 9; i++) for (q = -1; q <= 1; q += 2) so.box(66 + i * 2.7, 318 + q * 14.4, 1, 0, .35, .35, 0, 16, WHITE, S7, false);
    place(322, 246, .97, .24, 17, 13, 20, [.34, .36, .42, .4], K.BUILD); place(252, 231, .97, .24, 15, 9, 9, [.36, .3, .28, .1], K.BUILD);
    so.box(-895, 38, .3, .95, 45, 3, -.5, 1.6, [.5, .5, .5], K.PLAIN); M.addBox(-895, 38, .3, .95, 45, 3);
    // the tower on Black Mountain
    var bm = M.BLACK, bt = H(bm[0], bm[1]) - 2; so.cyl(bm[0], bm[1], 7, 4.6, bt, bt + 62, 14, [.6, .6, .64], S7); so.cyl(bm[0], bm[1], 9, 17, bt + 34, bt + 40, 18, [.5, .5, .55], S7); so.cyl(bm[0], bm[1], 17, 17, bt + 40, bt + 44, 18, [1, .75, .45, .10], K.EMIT); so.cyl(bm[0], bm[1], 14, 14, bt + 45, bt + 48, 18, [.45, .7, 1, .10], K.EMIT); so.cyl(bm[0], bm[1], 11, 8, bt + 48, bt + 54, 16, [.5, .5, .55], S7); so.cyl(bm[0], bm[1], 1.3, .3, bt + 62, bt + 112, 6, [.9, .55, .5, .08], K.EMIT); so.box(bm[0], bm[1], 1, 0, 1, 1, bt + 112, bt + 114, [1, .1, .08, .95], K.EMIT); M.addDisc(bm[0], bm[1], 17); halo(bm[0], bt + 113, bm[1], 16, [255, 40, 30], .9); halo(bm[0], bt + 42, bm[1], 34, [255, 190, 120], .22); lamp(bm[0], bm[1], 60, WARM, .7);
    // lookout wall at the top of Mount Ainslie
    var A = M.AIN; for (i = 0; i < 22; i++) { a = i / 22 * 6.2832; px = A[0] + Math.cos(a) * 18.6; pz = A[1] + Math.sin(a) * 18.6; var ent = M.nearest(px, pz); if (ent[2] < 8.5) continue; so.box(px, pz, -Math.sin(a), Math.cos(a), 2.75, .25, M.peak - 1, M.peak + .85, STONE, K.PLAIN); M.addBox(px, pz, -Math.sin(a), Math.cos(a), 2.75, .3); } so.cyl(A[0], A[1], .4, .2, M.peak, M.peak + 16, 6, STEEL, K.PLAIN, false); so.box(A[0], A[1], 1, 0, 1, 1, M.peak + 15.6, M.peak + 16.3, [1, .8, .5, .8], K.EMIT); M.addDisc(A[0], A[1], .6); lamp(A[0], A[1], 38, WARM, .9, 4); halo(A[0], M.peak + 16, A[1], 9, WARM, .8);

    /* gum trees: a leaning trunk and a few clumps */
    function tree(x, z, y, h, kind, soft) {
      var g = kind === 1 ? [.10, .24, .12] : kind === 2 ? [.30, .20, .10] : [.17 + rnd() * .06, .25 + rnd() * .07, .15], t = kind === 1 ? [.2, .15, .12] : [.46, .42, .38], n = kind === 1 ? 2 : 3, cw = h * (kind === 1 ? .16 : .24), lx = (rnd() - .5) * .16 * h, lz = (rnd() - .5) * .16 * h;
      var a = [x + .24, y - .3, z], b = [x - .12, y - .3, z + .2], c = [x - .12, y - .3, z - .2], tp = [x + lx, y + h * .75, z + lz]; so.tri(a, b, tp, [.5, 0, .8], t, K.PLAIN); so.tri(b, c, tp, [-1, 0, 0], t, K.PLAIN); so.tri(c, a, tp, [.5, 0, -.8], t, K.PLAIN);
      for (var i = 0; i < n; i++) { var f = kind === 1 ? .42 + i * .32 : .62 + i * .15; so.blob(x + lx * f + (rnd() - .5) * cw * (kind === 1 ? .2 : 1.5), y + h * f, z + lz * f + (rnd() - .5) * cw * (kind === 1 ? .2 : 1.5), cw * (kind === 1 ? 1.1 - i * .35 : .75 + rnd() * .4), kind === 1 ? h * .27 : cw * (.55 + rnd() * .2), g, rnd); } if (!soft) M.addDisc(x, z, .34);
    }

    /* buildings, houses and trees on a jittered grid, clear of roads, water and each other */
    var placed = {}, pk = function (x, z) { return (Math.floor((x + 2000) / 40) << 10) + Math.floor((z + 2000) / 40); };
    var clear = function (x, z, r) { for (var a = -1; a <= 1; a++) for (var b = -1; b <= 1; b++) { var c = placed[pk(x + a * 40, z + b * 40)]; if (c) for (var i = 0; i < c.length; i++) if (hyp(x - c[i][0], z - c[i][1]) < r + c[i][2]) return false; } for (i = 0; i < keep.length; i++) if (hyp(x - keep[i][0], z - keep[i][1]) < r + keep[i][2]) return false; return !M.onPad(x, z, r + 5); }, mark = function (x, z, r) { var k = pk(x, z); (placed[k] || (placed[k] = [])).push([x, z, r]); };
    var zone = function (x, z) {
      if (M.inLake(x, z)) return null; if (M.HILLS.some(function (h) { return hyp(x - h[0], z - h[1]) < h[2] + 10; })) return 'bush'; var dc = hyp(x - M.CITY[0], z - M.CITY[1]); if (hyp(x - CAP[0], z - CAP[1]) < 172) return 'lawn';
      if (dc < 170) return 'civic'; if (Math.abs(x) < 215 && z < -430 && z > -905) return 'town'; if (hyp(x - M.WODEN[0], z - M.WODEN[1]) < 175) return 'civic'; if (hyp(x - RUS[0], z - RUS[1]) < 170) return 'offices'; if (z > 230 && z < 500 && x > -20 && x < 520) return 'offices';
      if (x > 500 && x < 830 && z > 560 && z < 830) return 'town'; if (z > -160 && z < 20 && x > -480 && x < 760) return 'park'; if (hyp(x - WAR[0], z - WAR[1]) < 165) return 'park'; if (Math.abs(x) > 1290 || Math.abs(z) > 1290) return 'bush'; return 'suburb';
    };
    var tints = [[.36, .32, .42], [.28, .30, .38], [.46, .38, .36], [.24, .25, .30], [.42, .40, .38]], brick = [[.44, .25, .2], [.5, .42, .34], [.36, .32, .34], [.54, .5, .44], [.4, .3, .22]], inks = [[1, .16, .62], [.16, .88, .95], [.70, .42, 1], [.25, 1, .5], [1, .55, .12]];
    var neon = function (x, z, tx, tz, y, s) { // abstract tubes: a hexagon, bars, an arrow
      var ik = inks[Math.floor(rnd() * 5)], c = [ik[0], ik[1], ik[2], rnd()], k = Math.floor(rnd() * 4), seg = function (a, b) { var P = function (l, h, w) { return [x + tx * l, y + h, z + tz * l]; }, dx = b[0] - a[0], dy = b[1] - a[1], l = hyp(dx, dy), ox = -dy / l * .07, oy = dx / l * .07; so.quad(P(a[0] - ox, a[1] - oy), P(b[0] - ox, b[1] - oy), P(b[0] + ox, b[1] + oy), P(a[0] + ox, a[1] + oy), [-tz, 0, tx], c, K.NEON); };
      if (k === 0) for (i = 0; i < 6; i++) { var a = i / 6 * 6.2832 + .5236, b = a + 1.0472; seg([Math.cos(a) * s, Math.sin(a) * s], [Math.cos(b) * s, Math.sin(b) * s]); seg([Math.cos(a) * s * .5, Math.sin(a) * s * .5], [Math.cos(b) * s * .5, Math.sin(b) * s * .5]); } else if (k === 1) for (i = -2; i <= 2; i++) seg([-s, i * s * .3], [s * (1 - Math.abs(i) * .2), i * s * .3]); else if (k === 2) { seg([-s, 0], [s, 0]); seg([s * .3, s * .6], [s, 0]); seg([s * .3, -s * .6], [s, 0]); } else { seg([-s, -s * .6], [-s * .3, s * .6]); seg([-s * .3, s * .6], [s * .3, -s * .6]); seg([s * .3, -s * .6], [s, s * .6]); }
      lamp(x, z, 12, [ik[0] * 255, ik[1] * 255, ik[2] * 255], .62, 3.2); halo(x, y, z, s * 3.4, [ik[0] * 255, ik[1] * 255, ik[2] * 255], .32);
    };
    var parked = [], ntree = 0, STEP = 19, gx, gz;
    for (gx = -1500; gx < 1500; gx += STEP) for (gz = -1500; gz < 1500; gz += STEP) {
      var x = gx + rnd() * STEP, z = gz + rnd() * STEP, zn = zone(x, z); if (!zn) continue; var nr = M.nearest(x, z), RR = roads[nr[0]], ti = nr[1], d = nr[2] - RR.hw - M.SHOULDER, tx = RR.tx[ti], tz = RR.tz[ti], far = nr[2] > 74; if (d < 2.2) continue;
      if (zn === 'bush' || zn === 'park' || zn === 'lawn') { var out = Math.abs(x) > 1352 || Math.abs(z) > 1352, den = zn === 'bush' ? .52 : zn === 'park' ? .34 : .05; if (rnd() < den && d > 2.6 && !M.inPatch(x, z, 3) && clear(x, z, 2.4) && !(hyp(x - A[0], z - A[1]) < 34)) { tree(x, z, H(x, z), 6 + rnd() * 6, zn === 'park' && rnd() < .3 ? 1 : 0, out); mark(x, z, 2); ntree++; } continue; }
      var hl, hd, ht, dens, house = false; if (zn === 'civic') { hl = 8 + rnd() * 8; hd = 7 + rnd() * 7; ht = 13 + Math.pow(rnd(), 1.6) * 44; dens = .95; } else if (zn === 'town') { hl = 7 + rnd() * 8; hd = 6 + rnd() * 5; ht = 8 + rnd() * rnd() * 22; dens = .9; } else if (zn === 'offices') { hl = 13 + rnd() * 14; hd = 9 + rnd() * 8; ht = 11 + rnd() * 15; dens = .4; } else { hl = 5 + rnd() * 3.4; hd = 4 + rnd() * 2; ht = 3 + (rnd() < .25 ? 2.6 : 0); dens = Math.abs(x) > 1240 || Math.abs(z) > 1240 ? 0 : .5; house = true; }
      if (rnd() < dens) {
        var nx = -tz, nz = tx, sg = (x - RR.x[ti]) * nx + (z - RR.z[ti]) * nz > 0 ? 1 : -1, set = RR.hw + M.SHOULDER + (house ? 6 + rnd() * 3 : zn === 'offices' ? 8 : 3.6) + hd, cx = far ? x : RR.x[ti] + nx * set * sg, cz = far ? z : RR.z[ti] + nz * set * sg, ok = clear(cx, cz, Math.max(hl, hd) * .94 + 1) && zone(cx, cz) === zn && !M.inPatch(cx, cz, Math.min(hl, hd) + 5);
        for (q = -1; q <= 1 && ok; q++) for (var q2 = -1; q2 <= 1 && ok; q2 += 2) { var kx = cx + tx * hl * q + nx * hd * q2, kz = cz + tz * hl * q + nz * hd * q2, n3 = M.nearest(kx, kz); if (n3[2] < roads[n3[0]].hw + M.SHOULDER + 2.6 || M.inLake(kx, kz) || M.surface(kx, kz)) ok = false; }
        if (ok) {
          var fx = -nx * sg, fz = -nz * sg; // towards the street
          if (house) {
            var bc = brick[Math.floor(rnd() * 5)], rc = rnd() < .5 ? [.30, .15, .12] : [.2, .2, .24], e2 = .5, rh = ht + 1.7, P3 = function (l, dd, y) { return [cx + tx * l + nx * dd, y, cz + tz * l + nz * dd]; }; so.box(cx, cz, tx, tz, hl, hd, 0, ht, bc, K.PLAIN, false);
            so.quad(P3(-hl - e2, -hd - e2, ht - .1), P3(hl + e2, -hd - e2, ht - .1), P3(hl - 1.6, 0, rh), P3(-hl + 1.6, 0, rh), [-nx * .5, .85, -nz * .5], rc, K.PLAIN); so.quad(P3(hl + e2, hd + e2, ht - .1), P3(-hl - e2, hd + e2, ht - .1), P3(-hl + 1.6, 0, rh), P3(hl - 1.6, 0, rh), [nx * .5, .85, nz * .5], rc, K.PLAIN); so.tri(P3(-hl - e2, hd + e2, ht - .1), P3(-hl - e2, -hd - e2, ht - .1), P3(-hl + 1.6, 0, rh), [-tx * .5, .8, -tz * .5], rc, K.PLAIN); so.tri(P3(hl + e2, -hd - e2, ht - .1), P3(hl + e2, hd + e2, ht - .1), P3(hl - 1.6, 0, rh), [tx * .5, .8, tz * .5], rc, K.PLAIN);
            for (q = -1; q <= 1; q++) { var lit = rnd() < .5, wx = cx + tx * hl * .58 * q + fx * (hd + .03), wz = cz + tz * hl * .58 * q + fz * (hd + .03), wc = !lit ? [.12, .12, .2, 0] : rnd() < .25 ? [.45, .62, 1, .1] : [1, .68, .36, .12]; so.box(wx, wz, tx, tz, q ? .85 : .42, .03, q ? 1 : .1, 2.2, wc, K.EMIT, false); if (lit && !q) lamp(wx + fx * 2, wz + fz * 2, 7, WARM, .5, 1.4); }
            if (rnd() < .35) parked.push([cx + tx * (hl + 1.8) + fx * hd * .6, cz + tz * (hl + 1.8) + fz * hd * .6, Math.atan2(fz, fx)]);
          } else {
            var tt = tints[Math.floor(rnd() * 5)], sd = .02 + rnd() * .96, shop = zn === 'town' || zn === 'civic' && ht < 34; so.box(cx, cz, tx, tz, hl, hd, 0, ht, [tt[0], tt[1], tt[2], sd], shop ? K.SHOP : K.BUILD, [.16, .16, .2]);
            if (ht > 22 && rnd() < .6) { so.box(cx, cz, tx, tz, hl * .6, hd * .6, ht, ht + 5 + rnd() * 6, [tt[0] * .9, tt[1] * .9, tt[2] * .9, sd], K.BUILD, [.14, .14, .18]); } so.box(cx + tx * hl * .4, cz + tz * hl * .4, tx, tz, 1.6, 1.2, ht, ht + 1.5, [.24, .24, .27], K.PLAIN);
            if (ht > 36) { so.box(cx, cz, tx, tz, .3, .3, ht, ht + 12, STEEL, K.PLAIN); so.box(cx, cz, tx, tz, .4, .4, ht + 12, ht + 12.7, [1, .1, .08, .95], K.EMIT); halo(cx, ht + 12.4, cz, 6, [255, 40, 30], .7); if (rnd() < .6) { ik = inks[Math.floor(rnd() * 5)]; so.box(cx, cz, tx, tz, hl + .1, hd + .1, ht - .7, ht - .3, [ik[0], ik[1], ik[2], .12], K.EMIT, false); } }
            if (shop) { so.box(cx + fx * (hd + .9), cz + fz * (hd + .9), tx, tz, hl * .96, .95, 2.95, 3.08, [.2, .2, .24], K.PLAIN); lamp(cx + fx * (hd + 2.4), cz + fz * (hd + 2.4), 16, rnd() < .5 ? WARM : [225, 170, 255], .8, 2.2); if (hl > 9) { lamp(cx + fx * (hd + 2.4) + tx * hl * .6, cz + fz * (hd + 2.4) + tz * hl * .6, 14, WARM, .6, 2); lamp(cx + fx * (hd + 2.4) - tx * hl * .6, cz + fz * (hd + 2.4) - tz * hl * .6, 14, WARM, .6, 2); }
              if (rn2() < .55) { var keepR = rnd; rnd = rn2; var hx = (rnd() - .5) * 1.7 * hl; neon(cx + fx * (hd + 1.15) + tx * hx, cz + fz * (hd + 1.15) + tz * hx, fx, fz, 4.9 + rnd() * Math.max(.3, ht - 8) * .35, .85); rnd = keepR; } if (rnd() < .42) neon(cx + fx * (hd + .16) + tx * (rnd() - .5) * hl, cz + fz * (hd + .16) + tz * (rnd() - .5) * hl, fz, -fx, 5.6 + rnd() * Math.max(.3, ht - 8.5) * .5, 1 + rnd() * .6); if (rnd() < .5) for (q = 0; q < 3; q++) if (rnd() < .6) { var pl = (rnd() - .5) * hl * 1.7; person(cx + fx * (hd + 1.2 + rnd()) + tx * pl, cz + fz * (hd + 1.2 + rnd()) + tz * pl, 0, rnd() * 6.28); } }
          }
          M.addBox(cx, cz, tx, tz, hl, hd); mark(cx, cz, Math.max(hl, hd)); continue;
        }
      }
      if (rnd() < (house ? .34 : zn === 'town' ? .22 : .3) && d > 2.6 && !M.inPatch(x, z, 3) && clear(x, z, 2.2)) { tree(x, z, 0, 5 + rnd() * 5.5, rnd() < .2 ? 2 : 0); mark(x, z, 1.8); ntree++; }
    }
    // strings of bulbs over the shopping streets
    ['Lonsdale Street', 'Giles Street', 'Kennedy Street', 'Woolley Street', 'Jardine Street', 'Mort Street'].forEach(function (nm) { roads.forEach(function (R) { if (R.name !== nm) return; var ds = hyp(R.x[1] - R.x[0], R.z[1] - R.z[0]), st = Math.max(2, Math.round(17 / ds)); for (i = st; i < R.N - st; i += st) { if (R.fl[i] & 1 || M.inPatch(R.x[i], R.z[i], 4)) continue; var nx = -R.tz[i], nz = R.tx[i], W = R.hw + 2.7, c = [[255, 190, 110], [255, 190, 110], [200, 150, 255], [130, 220, 255]][Math.floor(rn2() * 4)], P = function (q) { return [R.x[i] + nx * W * q, 7.4 - 1.3 * (1 - q * q), R.z[i] + nz * W * q]; }; [-1, 1].forEach(function (s) { var x = R.x[i] + nx * W * s, z = R.z[i] + nz * W * s, id = M.addDisc(x, z, .1); so.rec = []; so.cyl(x, z, .07, .05, 0, 7.4, 5, [.2, .2, .23], K.PLAIN); M.posts[id] = { x: x, z: z, y: 0, h0: glow.length, h1: glow.length, r: so.rec.map(function (r) { return [r[0], r[1], r[0].p.length / 3]; }) }; so.rec = null; }); for (var q = -4; q < 4; q++) { var a = P(q / 4), b = P((q + 1) / 4); so.quad(a, b, [b[0], b[1] + .035, b[2]], [a[0], a[1] + .035, a[2]], [R.tx[i], 0, R.tz[i]], [.05, .05, .06], K.PLAIN, BOTH); if (q > -4) { so.box(a[0], a[2], nx, nz, .07, .07, a[1] - .2, a[1] - .03, [c[0] / 255, c[1] / 255, c[2] / 255, .45], K.EMIT, false); halo(a[0], a[1] - .12, a[2], 1.5, c, .34); } } lamp(R.x[i], R.z[i], 15, c, .62, 1.5); } }); });
    // cars parked along the shopping streets and at the ends of the car park
    ['Lonsdale Street', 'Mort Street', 'Condamine Street', 'Watson Street', 'Giles Street', 'Eyre Street', 'Kennedy Street', 'Jardine Street', 'London Circuit'].forEach(function (nm) { roads.forEach(function (R) { if (R.name !== nm) return; for (i = 6; i < R.N - 6; i += 4) { if (R.fl[i] & 1 || rnd() > .34) continue; var sd = rnd() < .5 ? 1 : -1, o = (R.hw + 1.15) * sd, x = R.x[i] - R.tz[i] * o, z = R.z[i] + R.tx[i] * o; if (M.inPatch(x, z, 5) || !clear(x, z, 0)) continue; parked.push([x, z, Math.atan2(R.tz[i], R.tx[i]) + (sd > 0 ? Math.PI : 0)]); } }); });
    for (i = 0; i < 17; i++) if (rnd() < .6) { parked.push([pad.x + pad.hx - 6, pad.z - 48 + i * 6, Math.PI]); }

    var fmat = HS.mat(VS, FLAT, null, { extensions: { derivatives: true } }), smat = HS.mat(VS, SOLID, { atlas: { value: null } }); var at = new T.CanvasTexture(atlas); at.flipY = false; at.anisotropy = 4; smat.uniforms.atlas.value = at;
    var gf = new T.Group(), gs = new T.Group(); gf.matrixAutoUpdate = gs.matrixAutoUpdate = false; var fm = fl.meshes(fmat, gf), sm = so.face().meshes(smat, gs); fm.forEach(function (m) { m.renderOrder = 3; }); sm.forEach(function (m) { m.renderOrder = 2; }); scene.add(gf); scene.add(gs);
    HS.bake(lights, lite); HS.U.nz.value = HS.noise();

    /* halos round every lamp, one draw call */
    var hg = new T.BufferGeometry(), hp = new Float32Array(glow.length * 3), hc = new Float32Array(glow.length * 4); glow.forEach(function (g, i) { hp.set(g.slice(0, 3), i * 3); hc.set([g[4], g[5], g[6], g[3]], i * 4); }); hg.setAttribute('position', new T.BufferAttribute(hp, 3)); hg.setAttribute('gc', new T.BufferAttribute(hc, 4));
    var hm = HS.mat('attribute vec4 gc;varying vec3 c;uniform vec2 res;void main(){vec4 v=viewMatrix*vec4(position,1.);float d=-v.z;c=gc.rgb*smoothstep(1100.,120.,d)*smoothstep(1.,9.,d);v.z+=.6;gl_Position=projectionMatrix*v;gl_PointSize=min(res.y*.5,gc.a*projectionMatrix[1][1]*res.y*.5/d+2.);}', 'varying vec3 c;void main(){vec2 q=gl_PointCoord*2.-1.;float r=dot(q,q);if(r>1.)discard;float k=1.-r;gl_FragColor=vec4(c*(k*k*k*.55+pow(k,24.)*1.1),1.);}', null, { blending: T.AdditiveBlending, transparent: true, depthWrite: false });
    var halos = new T.Points(hg, hm); halos.frustumCulled = false; halos.renderOrder = 7; scene.add(halos);
    // A post that has been hit swings down flat, its glow goes out, and it stands up again once you are well away
    var k; for (k in M.posts) M.posts[k].r.forEach(function (r) { r[0] = r[0].pos; }); var falling = [];
    var put = function (P, a) { var co = Math.cos(a), si = Math.sin(a); P.r.forEach(function (r, q) { var A = r[0], v = A.array, o = P.old[q], n; for (n = 0; n < o.length; n += 3) { var dx = o[n] - P.x, dy = o[n + 1] - P.y, dz = o[n + 2] - P.z, al = dx * P.dx + dz * P.dz, mv = al * co + dy * si - al, w = r[1] * 3 + n; v[w] = o[n] + P.dx * mv; v[w + 1] = P.y + Math.max(dy * co - al * si, a ? .06 : dy); v[w + 2] = o[n + 2] + P.dz * mv; } A.addUpdateRange(r[1] * 3, o.length); A.needsUpdate = true; }); };
    var dark = function (P, on) { for (var n = P.h0; n < P.h1; n++) for (var q = 0; q < 3; q++) hc[n * 4 + q] = on ? glow[n][4 + q] : 0; hg.attributes.gc.needsUpdate = true; };
    var fold = function (id, dx, dz) { var P = M.posts[id], d = hyp(dx, dz) || 1; if (!P || P.old) return; P.id = id; P.dx = dx / d; P.dz = dz / d; P.a = .02; P.w = 3 + d * .12; P.t = 0; P.old = P.r.map(function (r) { return r[0].array.slice(r[1] * 3, r[2] * 3); }); dark(P, false); falling.push(P); };
    var tick = function (dt, x, z) { for (var n = falling.length - 1; n >= 0; n--) { var P = falling[n]; P.t += dt; if (P.a < 1.53) { P.w += dt * 7 * Math.sin(P.a + .3); P.a = Math.min(1.53, P.a + P.w * dt); put(P, P.a); } else if (P.t > 5 && hyp(P.x - x, P.z - z) > 230) { put(P, 0); P.old = null; dark(P, true); M.raise(P.id); falling.splice(n, 1); } } };
    return { flat: gf, solid: gs, fm: fm, sm: sm, smat: smat, fmat: fmat, parked: parked, halos: halos, fold: fold, tick: tick, falling: falling, trees: ntree, lamps: lights.length };
  };
  HS.K = K;
})();
