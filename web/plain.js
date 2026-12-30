// A second, much simpler way to draw the same room, for iPhones and iPads. One small program, ordinary 8-bit pictures,
// straight to the screen: no light baking, no floating-point buffers, no long shaders. It offers what makeRenderer offers.
function makePlainRenderer(canvas, mesh, partCount) {
  const small = phone.level > 0, gl = canvas.getContext('webgl2', { antialias: !small, alpha: false, stencil: true });
  if (!gl) return null;
  const make = (v, f) => {
    const p = gl.createProgram(); for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const k = gl.createShader(t); gl.shaderSource(k, s); gl.compileShader(k); gl.attachShader(p, k); }
    gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(k => gl.getShaderInfoLog(k)).join('\n'));
    const u = { p }; for (const n of ['vp', 'model', 'eye', 'glow', 'pics', 'wood', 'fire', 'fireC']) u[n] = gl.getUniformLocation(p, n); return u;
  };
  const room = make(`#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; layout(location=3) in vec2 t; layout(location=4) in float m;
uniform mat4 vp, model; out vec3 at, normal, tint; out vec2 uv; flat out float kind;
void main(){ vec4 w=model*vec4(p,1.); at=w.xyz; normal=mat3(model)*n; tint=c; uv=t; kind=m; gl_Position=vp*w; }`, `#version 300 es
precision highp float; in vec3 at, normal, tint; in vec2 uv; flat in float kind; out vec4 o; uniform vec3 eye, fireC; uniform vec4 fire; uniform float glow; uniform sampler2D pics, wood;
${G_FILM}
vec3 picture(float l){ vec2 k=clamp(uv,.012,.988); vec3 c=texture(pics,(vec2(mod(l,4.),floor(l/4.))+k)*.25).rgb; return c*c; }
float spot(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float blot(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return mix(mix(spot(i),spot(i+vec2(1,0)),f.x),mix(spot(i+vec2(0,1)),spot(i+1.),f.x),f.y); }
void show(vec3 c, float a){ o=vec4(srgb(film(c))*a,a); }
void main(){
  float m=floor(kind+.5); vec3 V=normalize(eye-at), G=normalize(normal), N=dot(G,V)<0.?-G:G, an=abs(G), a=tint;
  if(m>=40.){ float l=m-40.; if(l==8.&&length(vec2(fract(uv.x*5.),uv.y)-.5)>.49) discard; show(picture(l)*glow*2.2,1.); return; }
  if(m==4.){ show(a*a*glow*7.,1.); return; }
  if(m==35.){ show(a*(1.3+max(dot(N,V),0.)),1.); return; }
  float rim=pow(1.-max(dot(N,V),0.),3.);
  if(m==30.){ show(vec3(.9,1.,1.)*1.2,.05+.4*rim); return; }
  if(m==31.){ show(tint*1.1,.35+.4*rim); return; }
  float shine=.1; bool flat_=false;
  if(m==29.){ a=picture(14.); shine=0.; flat_=true; }
  else if(m>=10.&&m<29.){ if(m==19.&&length(uv-.5)>.499) discard; a=picture(m-10.); flat_=true; }
  else if(m==6.){ // Floorboards: each plank its own shade, with a gap that fades out in the distance.
    float row=floor(at.x/.15), z=at.z+fract(sin(row*12.9)*437.5)*2.4, seg=floor(z/1.9), k=fract(sin(row*7.3+seg*31.7)*437.5), w=fwidth(at.x)+fwidth(at.z);
    vec2 e=.5-abs(vec2(fract(at.x/.15),fract(z/1.9))-.5); float gap=1.-min(smoothstep(0.,.0025+w,e.x*.15),smoothstep(0.,.0025+w,e.y*1.9));
    a*=vec3(1.05,1.2,1.35)*(.86+.3*k)*mix(.72,1.12,texture(wood,vec2(at.z*.45+k*5.,at.x*1.6+k*3.)).r)*(1.-.55*gap*min(1.,.004/(w+.001))); shine=.22; }
  else if(m==1.||m==7.){ vec2 q=an.y>.6?at.zx:an.x>.6?at.zy:at.xy; if(m==1.) q=uv; a*=vec3(1.04,1.12,1.2)*mix(.78,1.1,texture(wood,q.yx*vec2(.5,1.4)).r);
    if(m==7.&&an.y<.5){ float g=an.x>.5?at.z:at.x; vec2 d=abs(vec2((fract(g/.64)-.5)*.64,at.y-.53))-vec2(.215,.27); float s=max(d.x,d.y), w=fwidth(at.y)+fwidth(g); a*=1.-.3*smoothstep(-.03-w,-.012,s)*(1.-smoothstep(.0,.01+w,s)); if(s<-.03) a*=1.04; } }
  else if(m==37.){ vec2 q=an.y>.6?at.xz:an.x>.6?at.zy:at.xy, e=min(fract(q/1.6),1.-fract(q/1.6))*1.6; float w=fwidth(q.x)+fwidth(q.y), n=.25+.35*blot(q*1.3)+.25*blot(q*4.7+9.)+.15*blot(q*17.), d=an.y>.6?min(e.x,e.y):e.x; a*=mix(.62,1.12,n)*(1.-.5*(1.-smoothstep(0.,.006+w,d))*min(1.,.01/(w+.001))); if(an.y>.6) shine=.3; }
  else if(m==38.){ float g=an.x>.5?at.z:at.x, w=fract(g/.2), f=min(1.,.03/(fwidth(g)+.001)), up=smoothstep(.06,.2,w)-smoothstep(.56,.7,w); a*=mix(.9,.7+.36*up,f); shine=.2; }
  else if(m==2.){ a=a.b>.4||a.r<.3?a:vec3(.95,.68,.26); shine=.8; }
  if(!flat_&&m!=2.){ float g=dot(a,vec3(.3,.6,.1)); a=max(mix(vec3(g),a,1.22),0.); }
  vec3 L=vec3(0.,2.2,.1)-at; float d2=dot(L,L); L/=sqrt(d2);
  vec3 W=vec3(-3.9,1.75,1.5)-at; float w2=dot(W,W); W/=sqrt(w2);
  vec3 light=vec3(.80,.76,.72)+vec3(.10,.10,.12)*N.y;
  light+=vec3(1.,.82,.62)*2.6*max(dot(N,L)*.75+.25,0.)/(d2*.62+.95)+vec3(.72,.86,1.)*1.5*max(dot(N,W),0.)/(w2*.5+1.);
  // Sunshine through the window, worked out straight from the window's shape.
  const vec3 S=vec3(-.7604,.5343,.3699); float k=(at.x+3.95)/.7604; vec3 h=at+S*k; vec2 f=vec2(abs(h.y-1.75)-.64,abs(h.z-1.5)-.68), bar=abs(vec2(h.y-1.95,h.z-1.5));
  if(at.x>-3.9) light+=vec3(1.,.72,.45)*2.*max(dot(N,S),0.)*(1.-smoothstep(-.04,.02,max(f.x,f.y)))*smoothstep(.02,.05,min(bar.x,bar.y));
  if(fire.w>.01){ vec3 F=fire.xyz-at; float f2=dot(F,F); light+=fireC*fire.w*1.5*max(dot(N,F/sqrt(f2))*.8+.2,0.)/(f2+.7); }
  if(at.z<-3.27) light=vec3(1.7,1.25,.8);
  light*=mix(.68,1.,smoothstep(0.,.45,min(min(4.-abs(at.x),3.2-abs(at.z)),min(3.-at.y,at.y+(an.y>.6?1.:.12)))+.1));
  vec3 H=normalize(L+V); float hot=pow(max(dot(N,H),0.),40.);
  show(a*light*vec3(1.62,1.56,1.46)+vec3(1.,.9,.75)*shine*(hot*.9+rim*.18),1.);
}`);
  // Shadows on the floor: everything that stands in the room, pressed flat by the lamp's light.
  const shade = small ? null : make(`#version 300 es
layout(location=0) in vec3 p; layout(location=4) in float m; uniform mat4 vp, model; out float high; flat out float kind;
void main(){ vec3 w=(model*vec4(p,1.)).xyz, L=vec3(0.,2.9,.1); high=w.y; kind=m; float y=min(w.y,1.7); vec2 q=L.xz+(w.xz-L.xz)*L.y/(L.y-y); gl_Position=vp*vec4(q.x,.016,q.y,1.); high=max(high,max(abs(q.x)-4.,abs(q.y)-3.2)>0.?9.:high); }`, `#version 300 es
precision highp float; in float high; flat in float kind; out vec4 o;
void main(){ float m=floor(kind+.5); if(high>2.25||m==3.||m==6.||m==7.||m==29.||m==30.||m==37.||m==38.||m==31.) discard; o=vec4(0.,0.,0.,.2); }`);

  const fx = typeof makeFx === 'function' ? makeFx(gl, 'PLAIN') : null, mainShape = gl.createVertexArray(); let blaze = null;
  gl.bindVertexArray(mainShape); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, mesh.verts, gl.STATIC_DRAW);
  [[3, 0], [3, 3], [3, 6], [2, 9], [1, 11]].forEach(([n, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, at * 4); });
  // All the room's pictures share one sheet, four by four.
  const S = PICTURE_SIZE, sheet = (unit, wrap) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(gl.TEXTURE_2D, t); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, wrap); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, wrap); return t; };
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic');
  sheet(1, gl.REPEAT); { const n = 256, d = new Uint8Array(n * n * 4), wave = (x, y) => Math.sin(6.2832 * (y * 7 + .5 * Math.sin(6.2832 * x) + .35 * Math.sin(6.2832 * (2 * x + y)))); for (let i = 0; i < n * n; i++) { const x = i % n / n, y = (i / n | 0) / n, v = wave(x, y), line = Math.max(0, 1 - Math.abs(v) * 2.2); d.fill(Math.round(200 - 70 * line + 25 * v), i * 4, i * 4 + 3); d[i * 4 + 3] = 255; } gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, n, n, 0, gl.RGBA, gl.UNSIGNED_BYTE, d); gl.generateMipmap(gl.TEXTURE_2D); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
  sheet(0, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAX_LEVEL, 4); if (aniso) gl.texParameterf(gl.TEXTURE_2D, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 4);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, S * 4, S * 4, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.useProgram(room.p); gl.uniform1i(room.pics, 0); gl.uniform1i(room.wood, 1); gl.enable(gl.DEPTH_TEST);

  const paint = (u, parts, ok) => { for (let i = 0; i < partCount; i++) { const o = i * 20; if (!parts[o + 17] || !ok(i, o)) continue; gl.uniformMatrix4fv(u.model, false, parts, o, 16); if (u.glow) gl.uniform1f(u.glow, parts[o + 16]); gl.drawArrays(gl.TRIANGLES, mesh.ranges[i * 2], mesh.ranges[i * 2 + 1]); } };
  const GLASS = 25, WATER = 26, solid = i => i !== GLASS && i !== WATER; let drawn = false;
  return {
    gl, quality: 0, thrifty() {},
    setPicture(layer, el) { gl.activeTexture(gl.TEXTURE0); gl.texSubImage2D(gl.TEXTURE_2D, 0, layer % 4 * S, (layer >> 2) * S, gl.RGBA, gl.UNSIGNED_BYTE, el); },
    finishPictures() { gl.activeTexture(gl.TEXTURE0); gl.generateMipmap(gl.TEXTURE_2D); },
    async prepare() {},
    effects(V, light) { blaze = light; fx?.set(V); },
    draw(cam, parts, w, h, time) {
      if (!drawn) log('drawing the room for the first time', { size: `${w}x${h}` });
      const vp = cam.subarray(0, 16); gl.viewport(0, 0, w, h); gl.clearColor(.5, .42, .3, 1); gl.disable(gl.BLEND); gl.depthMask(true); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT | gl.STENCIL_BUFFER_BIT);
      gl.useProgram(room.p); gl.uniformMatrix4fv(room.vp, false, vp); gl.uniform3fv(room.eye, cam.subarray(16, 19)); if (blaze) { gl.uniform4f(room.fire, ...blaze.at, blaze.power); gl.uniform3f(room.fireC, ...blaze.colour); } paint(room, parts, solid);
      gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false);
      if (shade) { gl.enable(gl.STENCIL_TEST); gl.stencilFunc(gl.EQUAL, 0, 255); gl.stencilOp(gl.KEEP, gl.KEEP, gl.INCR); gl.useProgram(shade.p); gl.uniformMatrix4fv(shade.vp, false, vp); paint(shade, parts, (i, o) => solid(i) && parts[o + 18] > 0); gl.disable(gl.STENCIL_TEST); gl.useProgram(room.p); }
      paint(room, parts, i => i === WATER); paint(room, parts, i => i === GLASS); if (fx) { fx.draw(vp, time); gl.bindVertexArray(mainShape); } gl.depthMask(true); gl.disable(gl.BLEND);
      if (!drawn) { drawn = true; log('step 6: first picture of the room drawn', { size: `${w}x${h}`, problem: gl.getError() }); }
    },
  };
}
