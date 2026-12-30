// Every GPU program. Shared pieces first, then one string per pass.
const G_HEAD = `#version 300 es
precision highp float; precision highp int; precision highp sampler2D; precision highp sampler3D; precision highp sampler2DShadow; precision highp sampler2DArray; precision highp samplerCube;
const float PI=3.14159265, BRIGHT=1.2;
// Colours are squeezed into 0..1 before storage, so one very bright pixel cannot spoil an average.
vec3 pack(vec3 c){ c=max(c,0.); return c/(1.+max(c.r,max(c.g,c.b))); }
vec3 unpack(vec3 c){ return c/max(1.-max(c.r,max(c.g,c.b)),.004); }
float ign(vec2 p){ return fract(52.9829189*fract(dot(p,vec2(.06711056,.00583715)))); }
float h1(vec3 p){ p=fract(p*.3183+.1); p*=17.; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
`;
const G_FILM = `vec3 film(vec3 c){ const mat3 I=mat3(.59719,.076,.0284,.35458,.90834,.13383,.04823,.01566,.83777), O=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); c=I*c; c=(c*(c+.0245786)-.000090537)/(c*(.983729*c+.432951)+.238081); return clamp(O*c,0.,1.); }
vec3 srgb(vec3 c){ return mix(c*12.92,1.055*pow(max(c,0.),vec3(1./2.4))-.055,step(.0031308,c)); }`;
const G_FULL = `#version 300 es
out vec2 uv; void main(){ uv=vec2(gl_VertexID==1?2.:0.,gl_VertexID==2?2.:0.); gl_Position=vec4(uv*2.-1.,0.,1.); }`;

const G_VERT = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec3 c; layout(location=3) in vec2 t; layout(location=4) in float m;
uniform mat4 vp, model; out vec3 vp3, vc; centroid out vec3 vn; out vec2 vt; flat out float vm; invariant gl_Position;
void main(){ vec4 w=model*vec4(p,1.); vp3=w.xyz; vn=mat3(model)*n; vc=c; vt=t; vm=m; gl_Position=vp*w; }`;

// Tileable surface detail, made once at start: colour and roughness in one image, bumps in another.
const G_SURFACE = G_HEAD + `
in vec2 uv; layout(location=0) out vec4 A; layout(location=1) out vec4 B; uniform int layer, textureSize_;
float hs(vec2 p){ uvec2 q=uvec2(ivec2(p)+4096)*uvec2(1597334677u,3812015801u); uint n=(q.x^q.y)*1597334677u; n^=n>>15; n*=2246822519u; n^=n>>13; return float(n>>8)/16777215.; }
float vn(vec2 x, vec2 per){ vec2 i=floor(x), f=x-i; f=f*f*f*(f*(f*6.-15.)+10.); vec2 a=mod(i,per), b=mod(i+1.,per);
  return mix(mix(hs(a),hs(vec2(b.x,a.y)),f.x),mix(hs(vec2(a.x,b.y)),hs(b),f.x),f.y); }
float fbm(vec2 u, vec2 per, int oct){ float s=0., w=.5, t=0.; for(int i=0;i<oct;i++){ s+=w*vn(u*per+float(i)*17.,per); t+=w; w*=.5; per*=2.; } return s/t; }
vec2 cell(vec2 u, float n){ vec2 x=u*n, i=floor(x), f=x-i; float a=9., b=9.; for(int k=0;k<9;k++){ vec2 g=vec2(k%3-1,k/3-1), c=mod(i+g,n); vec2 r=g+vec2(hs(c),hs(c+71.))-f; float d=dot(r,r); if(d<a){b=a;a=d;}else if(d<b)b=d; } return sqrt(vec2(a,b)); }
// x height, y rough, z tone
vec3 mat(vec2 u){
  if(layer==0){ float w=fbm(u,vec2(2,3),4), rings=fract(u.y*9.+w*6.+.5*fbm(u,vec2(5,24),3)); float late=smoothstep(.1,.86,rings)*(1.-smoothstep(.9,1.,rings));
    float fib=vn(u*vec2(14,380),vec2(14,380)), pore=smoothstep(.66,.86,vn(u*vec2(46,512),vec2(46,512)))*(.35+.65*late), broad=fbm(u+.3,vec2(2,5),3);
    float band=smoothstep(.52,.60,rings)*(1.-smoothstep(.90,.97,rings)); // Painted grain: clean bands, very little speckle
    return vec3(.7-.12*pore-.14*band+.04*fib,.45+.1*pore,(1.08-.26*band)*(1.-.06*pore)*(.88+.22*broad)*(.96+.08*fib)); }
  if(layer==1){ float a=fbm(u,vec2(4),4), b=fbm(u,vec2(90),3); return vec3(a*.5+b*.55,.45+.2*b,.97+.03*a+.03*b); }
  if(layer==2){ vec2 q=u*48.; float over=mod(floor(q.x)+floor(q.y),2.); vec2 f=fract(q)-.5; float x=sqrt(max(0.,1.-3.6*f.y*f.y))*(over>.5?1.:.55), y=sqrt(max(0.,1.-3.6*f.x*f.x))*(over>.5?.55:1.); float h=max(x,y), z=vn(u*300.,vec2(300)); return vec3(h*.8+z*.2,.55,.5+.5*h+.24*(z-.5)+.2*(fbm(u,vec2(6),3)-.5)); }
  if(layer==3){ vec2 c=cell(u+.012*fbm(u,vec2(9),3),46.); float e=smoothstep(0.,.3,c.y-c.x), a=fbm(u,vec2(3),4); return vec3(e*.75+.25*a,.62-.25*e+.2*a,(.62+.38*e)*(.75+.5*a)); }
  if(layer==4){ float a=fbm(u,vec2(3),5), s=0.; for(int i=0;i<3;i++){ vec2 k=vec2(i==1?3:210,i==1?210:3+i); s+=smoothstep(.93,1.,vn(u*k+float(i*9),k)); } return vec3(.6-.12*s+.05*a,.38+.34*a+.18*s,.94+.1*a); }
  float a=fbm(u,vec2(3),5), b=fbm(u,vec2(70),2); return vec3(b*.35+.3,.36+.36*a,.93+.12*a);
}
void main(){ vec3 a=mat(uv); float e=1./float(textureSize_), k=layer==0?2.2:layer==1?1.6:layer==2?2.6:layer==3?3.2:layer==4?.8:1.;
  vec2 d=vec2(mat(uv-vec2(e,0)).x-mat(uv+vec2(e,0)).x,mat(uv-vec2(0,e)).x-mat(uv+vec2(0,e)).x)*k;
  vec3 tone=vec3(a.z); if(layer==0) tone=pow(vec3(max(a.z,.05)),vec3(.92,1.05,1.2));
  A=vec4(clamp(tone*.5,0.,1.),a.y); B=vec4(clamp(d*.5+.5,0.,1.),a.x,1.); }`;

const G_LIGHT = `
uniform sampler2DShadow sunS, lampS, skyS; uniform sampler2D sunZ, lampZ; uniform mat4 sunM, lampM, skyM;
uniform sampler3D shR, shG, shB;
const vec3 SUN=normalize(vec3(-.74,.52,.36)), LAMP=vec3(0.,2.24,.1);
uniform float lite;
vec2 disc(int i, float n, float a){ float r=sqrt((float(i)+.5)/n), t=float(i)*2.39996+a; return r*vec2(cos(t),sin(t)); }
bool into(mat4 M, vec3 q, out vec3 u){ vec4 k=M*vec4(q,1.); u=k.xyz/k.w*.5+.5; return k.w>0.&&all(greaterThan(u,vec3(0)))&&all(lessThan(u,vec3(1))); }
// Shadows sharpen near what casts them and soften further away.
float sunAt(vec3 q, float a){ vec3 u; if(!into(sunM,q,u)) return 0.;
#ifdef FAST
  if(lite>.5) return texture(sunS,vec3(u.xy,u.z-.0011)); float s0=0.; for(int i=4;i>1;i--) s0+=texture(sunS,vec3(u.xy+disc(i,5.,a)*.0018,u.z-.0011)); if(s0<.01||s0>2.99) return s0/3.; for(int i=0;i<2;i++) s0+=texture(sunS,vec3(u.xy+disc(i,5.,a)*.0018,u.z-.0011)); return s0/5.;
#endif
  float b=0., n=0.;
  for(int i=0;i<6;i++){ float z=texture(sunZ,u.xy+disc(i,6.,a)*.006).r; if(z<u.z-.001){ b+=z; n+=1.; } } if(n<.5) return 1.;
  float w=clamp((u.z-b/n)*16.*.0016,.001,.007), s=0.; for(int i=0;i<12;i++) s+=texture(sunS,vec3(u.xy+disc(i,12.,a)*w,u.z-.0011)); return s/12.; }
float lin(float z){ return 2.5/(5.25-(z*2.-1.)*4.75); }
float lampAt(vec3 q, float a){ vec3 u; if(!into(lampM,q,u)) return 1.;
#ifdef FAST
  float s0=0.; for(int i=6;i>3;i--) s0+=texture(lampS,vec3(u.xy+disc(i,7.,a)*.009,u.z-.0012)); if(lite>.5||s0<.01||s0>2.99) return s0/3.; for(int i=0;i<4;i++) s0+=texture(lampS,vec3(u.xy+disc(i,7.,a)*.009,u.z-.0012)); return s0/7.;
#endif
  float r=lin(u.z), b=0., n=0.;
  for(int i=0;i<6;i++){ float z=lin(texture(lampZ,u.xy+disc(i,6.,a)*.022).r); if(z<r-.02){ b+=z; n+=1.; } } if(n<.5) return 1.; b/=n;
  float w=clamp((r-b)/b*.05,.0012,.03), s=0.; for(int i=0;i<12;i++) s+=texture(lampS,vec3(u.xy+disc(i,12.,a)*w,u.z-.0009)); return s/12.; }
// Beside the window the map runs out, so its edge fades into a steady value.
float skyAt(vec3 q, float a){ vec3 u; if(!into(skyM,q,u)) return .45; vec2 ed=abs(u.xy*2.-1.); float edge=1.-smoothstep(.72,.98,max(ed.x,ed.y));
#ifdef FAST
  if(edge<.01) return .45; float s0=0.; for(int i=7;i>3;i--) s0+=texture(skyS,vec3(u.xy+disc(i,8.,a)*.045,u.z-.003)); if(lite>.5||s0<.01||s0>3.99) return mix(.45,s0*.25,edge); for(int i=0;i<4;i++) s0+=texture(skyS,vec3(u.xy+disc(i,8.,a)*.045,u.z-.003)); return mix(.45,s0*.125,edge);
#endif
  float s=0.; for(int i=0;i<10;i++) s+=texture(skyS,vec3(u.xy+disc(i,10.,a)*.05,u.z-.003)); return mix(.45,s/10.,edge); }
// Share of the window seen from a surface.
float windowFacing(vec3 q, vec3 N){ if(dot(N,vec3(-3.95,1.1,.8)-q)<0.&&dot(N,vec3(-3.95,2.4,.8)-q)<0.&&dot(N,vec3(-3.95,2.4,2.2)-q)<0.&&dot(N,vec3(-3.95,1.1,2.2)-q)<0.) return 0.; vec3 c[4]=vec3[](vec3(-3.95,1.1,.8),vec3(-3.95,2.4,.8),vec3(-3.95,2.4,2.2),vec3(-3.95,1.1,2.2)); float s=0.;
  for(int i=0;i<4;i++){ vec3 a=normalize(c[i]-q), b=normalize(c[(i+1)%4]-q); vec3 x=cross(a,b); float l=length(x); if(l>1e-4) s+=acos(clamp(dot(a,b),-1.,1.))*dot(x/l,N); } return max(0.,abs(s)*sign(s)*-1.)/(2.*PI)*step(-3.95,q.x); }
const vec3 GLO=vec3(-3.7,.35,-2.9), GHI=vec3(3.7,2.7,2.9), GN=vec3(8,3,7);
vec3 bounce(vec3 q, vec3 N){ vec3 k=clamp((q-GLO)/(GHI-GLO),0.,1.); k=(k*(GN-1.)+.5)/GN; k=k.xzy; vec4 b=vec4(.282095,.325735*N);
  return max(vec3(dot(texture(shR,k),b),dot(texture(shG,k),b),dot(texture(shB,k),b)),0.); }
`;

// The surface shader. MAIN is what the player sees; MIRROR, CUBE and PROBE are simpler views used for reflections and bounced light.
const G_FRAG = mode => G_HEAD + `#define ${mode}\n` + G_LIGHT + `
in vec3 vp3, vc; centroid in vec3 vn; in vec2 vt; flat in float vm; out vec4 o;
uniform vec3 eye, fireC; uniform vec4 fire; uniform vec2 size; uniform float glow, doorway, screen, mirrorOn, probeOn; uniform mat4 vp;
uniform sampler2DArray pics, surfA, surfB; uniform samplerCube env; uniform sampler2D mirror, occl, behind;
#ifdef FAST
${G_FILM}
// Headsets draw straight to their own screen, so the film response happens here instead of in a later pass.
vec4 emit(vec3 c, float a){ return vec4(srgb(film(c*BRIGHT/max(a,.001)))*a+(ign(gl_FragCoord.xy)-.5)*.006*a,a); }
#else
vec4 emit(vec3 c, float a){ return vec4(pack(c),a); }
#endif
vec3 cube(vec3 P, vec3 R, float rough){
#if defined(CUBE) || defined(PROBE)
  return bounce(P,R);
#else
  vec3 q=clamp(P,vec3(-3.99,.01,-3.19),vec3(3.99,2.99,3.19)), iv=1./(R+vec3(1e-5)), a=(vec3(4.,3.,3.2)-q)*iv, b=(vec3(-4.,0.,-3.2)-q)*iv; vec3 f=max(a,b);
  return unpack(textureLod(env,q+R*min(f.x,min(f.y,f.z))-vec3(0.,1.4,.5),rough*5.).rgb);
#endif
}
vec2 envMix(float r, float nv){ vec4 k=r*vec4(-1.,-.0275,-.572,.022)+vec4(1.,.0425,1.04,-.04); float a=min(k.x*k.x,exp2(-9.28*nv))*k.x+k.y; return vec2(-1.04,1.04)*a+k.zw; }
// A thin line that never gets narrower than a pixel: far away it turns fainter instead of breaking into dots. d is the distance to it, w its width, f the size of a pixel.
float seam(float d, float w, float f){ float r=max(w,f*.75); return (1.-smoothstep(r*.35,r*1.25,d))*min(1.,w/r+.1); }
// Pictures keep their edges when they are small in view. Up close both samples are the same, so nothing changes.
vec3 crisp(vec3 at, vec2 x, vec2 y){ vec3 t=textureGrad(pics,at,x,y).rgb, wide=textureGrad(pics,at,x*2.,y*2.).rgb; return clamp(t+(t-wide)*.3,0.,1.); }
void main(){ float jitter=1.;
#ifdef FAST
  jitter=0.;
#endif
#ifdef MIRROR
  if(vp3.y<.02) discard;
#endif
  vec3 V=eye-vp3; float far=length(V); V/=far; vec3 G=normalize(vn); bool back=dot(G,V)<0.; vec3 N=back?-G:G; float m=floor(vm+.5);
  vec3 px=dFdx(vp3), py=dFdy(vp3), an=abs(G); vec2 tx=dFdx(vt), ty=dFdy(vt);
  bool world=m==37.||m==38.||m==3.||m==6.||m==29.||m==7.;
  vec2 uv=!world?vt:an.y>.6?vp3.zx:an.x>.6?vp3.zy:vp3.xy, ux=!world?tx:an.y>.6?px.zx:an.x>.6?px.zy:px.xy, uy=!world?ty:an.y>.6?py.zx:an.x>.6?py.zy:py.xy;
  float jit=ign(gl_FragCoord.xy)*6.283*jitter;
  if(m>=40.){ float l=m-40.; if(l==8.&&length(vec2(fract(vt.x*5.),vt.y)-.5)>.49) discard;
    float soft=l==10.?5.:1.; vec3 t=l==10.?textureGrad(pics,vec3(vt,l),tx*soft,ty*soft).rgb:crisp(vec3(vt,l),tx,ty); t*=t; t*=glow*(l==10.?2.7:l==8.?2.6:1.9);
    if(l!=10.){ float f=.03+.97*pow(1.-max(dot(N,V),0.),5.); t+=cube(vp3,reflect(-V,N),.06)*f+vec3(.004); }
    o=emit(t,1.); return; }
  if(m==4.){ vec3 t=vc*vc*glow*(vp3.y>2.2&&vp3.z>-3.?26.:7.); o=emit(t,1.); return; }
  if(m==35.){ float y=fract(vt.x*4.); float green=step(vc.r,.5); float nd=max(dot(N,V),0.), low=green>.5?smoothstep(1.13,1.0,vp3.y):smoothstep(2.44,2.2,vp3.y); vec3 t=vc*(back?mix(3.4,2.6,green):mix(.35+1.05*low*low+.35*nd,.12+.55*low*low+.12*nd,green)); float f=.04+.96*pow(1.-max(dot(N,V),0.),5.); t+=cube(vp3,reflect(-V,N),.08)*f; o=emit(t,1.); return; }
  // What each material is made of: detail image, repeats per metre, roughness, bump, shine.
  float L=5., rough=.6, vary=.25, bump=.4, metal=0., thru=0., fuzz=0., sp=.04; vec2 sc=vec2(2.); vec3 a=vc; bool pic=false; vec3 push=vec3(0.); float dark=1.;
  if(m==0.){ rough=.62; }
  else if(m==1.){ L=0.; sc=vec2(.36,1.8); rough=.36; vary=.4; bump=.35; a*=vec3(.95,1.06,1.18); }
  else if(m==2.){ L=4.; sc=vec2(2.6); metal=1.; rough=.2; vary=.34; bump=.15; a=vc.b>.4?vc:vc.r<.3?vc:vec3(.89,.66,.33); }
  else if(m==3.){ L=1.; sc=vec2(.8); rough=.84; vary=.2; bump=.35; }
  else if(m==5.){ L=2.; sc=vec2(7.); rough=.95; bump=.8; fuzz=.5; }
  else if(m==6.){ L=0.; sc=vec2(.30,1.35); rough=.26; vary=.42; bump=.3; a*=vec3(.74,.84,.95);
    float w=.15, row=floor(vp3.x/w), off=h1(vec3(row,3.,1.))*2.4, seg=floor((vp3.z+off)/1.9), k=h1(vec3(row,seg,7.)); vec2 e=vec2(fract(vp3.x/w)-.5,fract((vp3.z+off)/1.9)-.5);
    vec2 g=vec2(smoothstep(.476,.5,abs(e.x)),smoothstep(.498,.5,abs(e.y)))*min(1.,.0035/max(length(px)+length(py),1e-5)); push=vec3(sign(e.x)*g.x,0.,sign(e.y)*g.y)*.5+vec3(k-.5,0.,h1(vec3(seg,row,2.))-.5)*.012; vec2 pf=(abs(px.xz)+abs(py.xz)); dark=1.-.72*max(seam((.5-abs(e.x))*w,.0024,pf.x),seam((.5-abs(e.y))*1.9,.0024,pf.y));
    uv+=vec2(k*5.3,k*3.1); a*=mix(vec3(.80,.78,.76),vec3(1.15),h1(vec3(seg,row,11.))); }
  else if(m==7.){ L=0.; sc=vec2(.36,1.8); rough=.45; vary=.2; bump=.12; float g=an.x>.5?vp3.z:vp3.x; if(an.y<.5){ float id=floor(g/.64); vec2 q=vec2((fract(g/.64)-.5)*.64,vp3.y-.53); vec2 d=abs(q)-vec2(.215,.27); float s=max(d.x,d.y); vec3 dir=d.x>d.y?(an.x>.5?vec3(0,0,1):vec3(1,0,0))*sign(q.x):vec3(0,sign(q.y),0);
      push=dir*(.75*smoothstep(-.075,-.07,s)*(1.-smoothstep(-.014,-.008,s))-1.1*smoothstep(0.,.004,s)*(1.-smoothstep(.012,.018,s))); float pf=length(px)+length(py); push*=min(1.,.03/max(pf,1e-5)); dark=1.-.55*smoothstep(-.012-pf,-.002,s)*(1.-smoothstep(.0,.008+pf,s))*min(1.,.03/max(pf,1e-5)); bool stile=s>.016&&d.x>d.y||s<=.016;
      if(stile){ uv=uv.yx; ux=ux.yx; uy=uy.yx; } uv+=vec2(id*1.37,id*2.31+(stile?0.:.7)); } }
  else if(m==8.){ L=5.; sc=vec2(6.); rough=.36; thru=.75; a*=mix(1.35,.8,smoothstep(.0,.02,vt.y))*(.8+.5*vt.x); }
  else if(m==37.){ sc=vec2(.55); rough=.5; vary=.6; bump=.55; // Concrete, cast in slabs, worn smooth on the floor
    float pf=length(px)+length(py); vec2 g=an.y>.6?vp3.xz:vec2(an.x>.6?vp3.z:vp3.x,9.), e=min(fract(g/1.6),1.-fract(g/1.6))*1.6; dark=1.-.6*seam(min(e.x,an.y>.6?e.y:9.),.006,pf); vec4 big=texture(surfA,vec3(uv*.13,1.)), blot=texture(surfA,vec3(uv*.31+.4,5.)); a*=(.62+.76*big.r)*(.55+.9*blot.a); if(an.y>.6) rough=.34; }
  else if(m==38.){ sc=vec2(1.4); rough=.42; vary=.5; bump=.3; sp=.05; // Ribbed steel sheet
    float g=an.x>.5?vp3.z:vp3.x, pf=(length(px)+length(py)), w=fract(g/.2), up=smoothstep(.06,.2,w)-smoothstep(.56,.7,w), sl=smoothstep(.06,.11,w)*(1.-smoothstep(.15,.2,w))-smoothstep(.56,.61,w)*(1.-smoothstep(.65,.7,w)); push=(an.x>.5?vec3(0,0,1):vec3(1,0,0))*-sl*.9*min(1.,.03/max(pf,1e-5)); dark=.72+.28*up; float y=an.y>.5?vp3.z:vp3.y; dark*=1.-.3*seam(min(fract(y/1.5),1.-fract(y/1.5))*1.5,.004,pf); }
  else if(m==9.){ L=5.; sc=vec2(3.); rough=.5; vary=.2; bump=.25; }
  else if(m==32.){ rough=.14; vary=.2; bump=.12; sp=.045; }
  else if(m==33.){ rough=.4; vary=.35; bump=.5; sc=vec2(4.); }
  else if(m==34.){ L=2.; sc=vec2(9.); rough=.68; bump=.5; vec3 k=floor(vp3*vec3(31.,2.3,0.)); a*=mix(.75,1.1,h1(k+.5))*mix(.8,1.1,smoothstep(.0,.03,abs(fract(vp3.y/.44)-.5))); }
  else if(m==36.){ L=2.; sc=vec2(6.); rough=.95; bump=.6; thru=.6; fuzz=.3; }
  else if(m==29.){ L=2.; sc=vec2(6.); rough=1.; bump=1.; fuzz=.6; vec3 t=crisp(vec3(vt,14.),tx,ty); a=t*t; a*=mix(.85+.3*h1(floor(vp3*260.)),1.,smoothstep(.002,.006,length(px)+length(py))); }
  else if(m>=10.&&m<29.){ float l=m-10.; if(l==9.&&length(vt-.5)>.499) discard; vec3 t=crisp(vec3(vt,l),tx,ty); a=t*t; a*=mix(.3,1.,smoothstep(.02,.35,dot(a,vec3(.3,.6,.1)))); pic=true; rough=l==0.?.3:l==13.||l==12.||l==11.?.35:l==1.?.95:.88; sc=vec2(1.5); bump=l==1.?.0:.15; }
  // Friendlier colours: lighter and a little stronger.
  if(metal<.5&&!pic&&m!=30.&&m!=31.){ float g=dot(a,vec3(.3,.6,.1)); a=max(mix(vec3(g),a,1.22),0.); }
  if(m!=30.&&m!=31.){ vec4 A=textureGrad(surfA,vec3(uv*sc,L),ux*sc,uy*sc), B=textureGrad(surfB,vec3(uv*sc,L),ux*sc,uy*sc);
    a*=mix(vec3(1.),A.rgb*2.,m==7.?.35:1.); rough=clamp(rough+(A.a-.5)*vary,.06,1.);
    vec2 n=(B.xy*2.-1.)*bump; vec3 p2=cross(py,N), p1=cross(N,px), T=p2*ux.x+p1*uy.x, W=p2*ux.y+p1*uy.y; float q=1./sqrt(max(max(dot(T,T),dot(W,W)),1e-24)); vec3 K=N; N=normalize(N+(T*q*n.x+W*q*n.y)+push); if(dot(N,V)<.02) N=normalize(N+V*(.03-dot(N,V))); a*=dark*mix(1.,.55+.45*smoothstep(0.,.7,B.z),pic?0.:L==1.?.18:.6);
    vec3 dn=fwidth(N); rough=sqrt(rough*rough+min(.12,dot(dn,dn)*.35)); }
  float nv=clamp(dot(N,V),.001,1.); vec3 R=reflect(-V,N);
  if(m==30.){ rough=.04; }
  float al=max(rough*rough,.003), a2=al*al; vec3 F0=mix(vec3(sp),a,metal), dif=vec3(0.), spec=vec3(0.), Li; float nl;
  #define ADD(E,D) { vec3 e_=(E); nl=max(dot(N,D),0.); dif+=e_*(nl+thru*.55*max(dot(-N,D),0.)); vec3 H=normalize(D+V); float nh=max(dot(N,H),0.), d_=nh*nh*(a2-1.)+1., k_=al*.5+.0001; spec+=e_*nl*a2/(4.*d_*d_)/((nl*(1.-k_)+k_)*(nv*(1.-k_)+k_))*(F0+(1.-F0)*pow(1.-max(dot(H,V),0.),5.)); }
  vec3 q=vp3+(back?-G:G)*.02; if(m==36.||m==8.) q+=SUN*.03;
  Li=LAMP-vp3; float d2=dot(Li,Li); Li/=sqrt(d2); vec3 lampC=vec3(1.,.81,.60)*12.*mix(.26,1.,smoothstep(-.05,.35,Li.y))/(d2*.62+.95)*lampAt(q,jit);
  { vec3 s0=spec; ADD(lampC,Li) spec=mix(s0,spec,smoothstep(.1,.3,rough)); }
  if(vp3.x>-4.05) ADD(vec3(1.,.63,.36)*15.*(dot(N,SUN)>0.||thru>0.?sunAt(q,jit):0.),SUN)
  float seen=windowFacing(vp3,N); if(seen>.002||thru>0.) { float s=skyAt(q,jit); dif+=vec3(.66,.80,1.)*13.*(seen+thru*.5*windowFacing(vp3,-N))*s; }
  Li=vec3(-3.68,1.05,2.08)-vp3; d2=dot(Li,Li); if(d2<6.){ Li/=sqrt(d2); ADD(vec3(1.,.66,.34)*.42/(d2+.02)*smoothstep(.12,.5,Li.y)*smoothstep(6.,3.,d2),Li) }
  if(screen>.01){ Li=vec3(2.6,1.7,-2.95)-vp3; d2=dot(Li,Li); Li/=sqrt(d2); ADD(vec3(.42,.95,.9)*screen*.8*max(-Li.z,0.)/(d2+.4),Li) }
  if(doorway>.01){ Li=vec3(0.,1.4,-3.5)-vp3; d2=dot(Li,Li); Li/=sqrt(d2); ADD(vec3(1.,.74,.42)*doorway*7./(d2+.6),Li) }
  if(fire.w>.01){ Li=fire.xyz-vp3; d2=dot(Li,Li); Li/=sqrt(d2); ADD(fireC*fire.w*3.6/(d2+.7),Li) }
  vec3 amb=bounce(vp3+N*.25,N)*probeOn*1.25+vec3(.05,.05,.06); if(vp3.z<-3.27) amb=vec3(1.2,.86,.52)*(.25+doorway);
#ifdef PROBE
  o=vec4(min(a*mix(dif+amb,(dif+amb)*.6,metal),vec3(60.)),1.); return;
#endif
  float ao=1.;
#ifdef MAIN
  ao=texture(occl,gl_FragCoord.xy/size).r;
#else
  ao=mix(.55,1.,smoothstep(0.,.4,min(min(4.-abs(vp3.x),3.2-abs(vp3.z)),3.-vp3.y)+.12));
#endif
  vec3 refl=cube(vp3,R,rough); if(metal>.5) refl=min(refl,vec3(1.3)); float so=clamp(pow(nv+ao,exp2(-16.*rough-1.))-1.+ao,0.,1.);
#ifdef MAIN
  if(mirrorOn>.5&&(m==6.||m==37.)&&an.y>.9){ vec2 s=gl_FragCoord.xy/size+N.xz*vec2(.05,.09); refl=mix(unpack(textureLod(mirror,s,clamp(rough*9.-.6,0.,5.)).rgb),refl,smoothstep(.5,.75,rough)); so=mix(so,1.,.5); }
#endif
  vec2 ab=envMix(rough,nv);
  if(m==30.){ float f=.05+.95*pow(1.-nv,5.), rim=pow(1.-nv,2.2); if(vp3.x>3.9) f*=.3; vec3 c=refl*f+min(spec,vec3(6.))*.8+vec3(.5,.66,.6)*amb*rim*.25; o=emit(c,clamp(f+rim*.3+.015,0.,1.)); return; }
#ifdef MAIN
  if(m==31.){ vec3 D=refract(-V,N,.75); vec4 k=vp*vec4(vp3+D*.28,1.); vec3 c=unpack(textureLod(behind,clamp(k.xy/k.w*.5+.5,.002,.998),0.).rgb); float f=.02+.98*pow(1.-nv,5.); o=vec4(pack(c*vc*mix(.72,1.,nv)*(1.-f)+refl*f+spec*.5),1.); return; }
#endif
#ifdef FAST
  if(m==31.){ float f=.02+.98*pow(1.-nv,5.), k=clamp(f+.14,0.,1.); o=emit(refl*f+spec*.5+amb*vc*.05,k); return; }
#endif
  vec3 col=a*(1.-metal)*(dif+amb*ao)+spec*mix(1.,ao,.5)+refl*(F0*ab.x+ab.y)*so*mix(1.,1.7,metal)+a*metal*(dif+amb)*.17*ao;
  if(fuzz>0.) col+=a*fuzz*pow(1.-nv,3.)*(amb+dif*.4)*ao;
  o=emit(col,1.); }`;

const G_DEPTH_V = `#version 300 es
layout(location=0) in vec3 p; uniform mat4 vp, model; void main(){ gl_Position=vp*model*vec4(p,1.); }`;
const G_DEPTH_F = `#version 300 es
precision mediump float; void main(){}`;

// Contact shade in red, sunlit dust haze in green.
const G_AIR = G_HEAD + G_LIGHT + `
in vec2 uv; out vec4 o; uniform sampler2D depth; uniform mat4 inv; uniform vec3 eye; uniform vec2 size; uniform float steps, tan1, tick;
vec3 at(vec2 u){ vec4 k=inv*vec4(vec3(u,texture(depth,u).r)*2.-1.,1.); return k.xyz/k.w; }
void main(){ vec3 P=at(uv); vec2 e=1./size; vec3 a=at(uv+vec2(e.x,0.))-P, b=P-at(uv-vec2(e.x,0.)), c=at(uv+vec2(0.,e.y))-P, d=P-at(uv-vec2(0.,e.y));
  vec3 N=normalize(cross(dot(a,a)<dot(b,b)?a:b,dot(c,c)<dot(d,d)?c:d)), V=P-eye; float far=length(V); V/=far; if(dot(N,V)>0.) N=-N; float r=ign(gl_FragCoord.xy), occ=0.;
  float reach=clamp(.42/(far*tan1)*.5,.004,.25); for(int i=0;i<14;i++){ vec2 k=disc(i,14.,r*6.283)*reach; k.x*=size.y/size.x; vec3 v=at(uv+k)-P; float l=dot(v,v); occ+=max(0.,dot(v,N)-.012*far*.5-.004)/(l+.006)*max(0.,1.-l/.2); }
  float ao=pow(max(0.,1.-occ*.085),1.35), fog=0.;
  if(steps>0.){ float end=min(far,9.), h=end/steps; for(float i=0.;i<steps;i++){ vec3 q=eye+V*(i+r)*h, u; if(q.x>-3.99&&into(sunM,q,u)) fog+=texture(sunS,vec3(u.xy,u.z-.001))*h; } float g=.62, k=dot(V,SUN); fog*=(1.-g*g)/pow(1.+g*g-2.*g*k,1.5)*.5+.18; }
  o=vec4(ao,sqrt(clamp(fog*.2,0.,1.)),0.,1.); }`;
const G_BLUR = G_HEAD + `
in vec2 uv; out vec4 o; uniform sampler2D src, depth; uniform vec2 dir;
float lz(vec2 u){ float z=texture(depth,u).r*2.-1.; return 3./(30.05-z*29.95); }
void main(){ float z=lz(uv), w=0.; vec2 s=vec2(0.); for(int i=-4;i<=4;i++){ vec2 u=uv+dir*float(i); float k=exp(-float(i*i)*.09); vec2 t=texture(src,u).rg; float e=exp(-abs(lz(u)-z)*(18./max(z,.4))); s+=vec2(t.r*e,t.g*max(e,.12))*k; w+=k*e; if(i==4) {} }
  float wg=0.; for(int i=-4;i<=4;i++){ vec2 u=uv+dir*float(i); wg+=exp(-float(i*i)*.09)*max(exp(-abs(lz(u)-z)*(18./max(z,.4))),.12); } o=vec4(s.x/w,s.y/wg,0.,1.); }`;

// Turns 12-pixel views from each light probe into smooth bounced light.
const G_PROBE = (faces) => G_HEAD + `
in vec2 uv; layout(location=0) out vec4 r; layout(location=1) out vec4 g; layout(location=2) out vec4 b; uniform sampler2D atlas; uniform int slice; const int N=12; ${faces}
void main(){ ivec2 c=ivec2(gl_FragCoord.xy); r=g=b=vec4(0.); float t=0.; for(int f=0;f<6;f++) for(int i=0;i<N*N;i++){ ivec2 k=ivec2(i%N,i/N); vec2 s=(vec2(k)+.5)/float(N)*2.-1.; float w=1./pow(1.+dot(s,s),1.5); vec3 d=normalize(FF[f]+FR[f]*s.x+FU[f]*s.y);
    vec3 e=texelFetch(atlas,ivec2((c.x*6+f)*N,(slice*7+c.y)*N)+k,0).rgb*w; vec4 y=vec4(.282095,.488603*d); r+=e.r*y; g+=e.g*y; b+=e.b*y; t+=w; } float n=4.*PI/t; r*=n; g*=n; b*=n; }`;
const G_PREFILTER = (faces) => G_HEAD + `
in vec2 uv; out vec4 o; uniform samplerCube src; uniform int face; uniform float rough; ${faces}
void main(){ vec2 s=uv*2.-1.; vec3 N=normalize(FF[face]+FR[face]*s.x+FU[face]*s.y); if(rough<.01){ o=vec4(textureLod(src,N,0.).rgb,1.); return; }
  vec3 T=normalize(cross(abs(N.y)<.9?vec3(0,1,0):vec3(1,0,0),N)), W=cross(N,T), c=vec3(0.); float a=rough*rough, t=0., j=ign(gl_FragCoord.xy);
  for(int i=0;i<40;i++){ float x=(float(i)+.5)/40., p=float(i)*2.39996+j*.5, ct=sqrt((1.-x)/(1.+(a*a-1.)*x)), st=sqrt(1.-ct*ct); vec3 H=T*st*cos(p)+W*st*sin(p)+N*ct, L=2.*ct*H-N; float nl=dot(N,L); if(nl>0.){ float d=ct*ct*(a*a-1.)+1., pdf=a*a/(PI*d*d)*.25, lod=.5*log2(6.*256.*256./(4.*PI)/(40.*pdf+1e-4)); c+=textureLod(src,L,clamp(lod+.5,0.,7.)).rgb*nl; t+=nl; } } o=vec4(c/t,1.); }`;

const G_DOWN = G_HEAD + `
in vec2 uv; out vec4 o; uniform sampler2D src; uniform vec2 px; uniform float first;
vec3 g(vec2 k){ return texture(src,uv+k*px).rgb; } void main(){ vec3 c=(g(vec2(-1))+g(vec2(1,-1))+g(vec2(-1,1))+g(vec2(1))+g(vec2(0))*2.)/6.; if(first>.5) c=unpack(c); o=vec4(min(c,vec3(30.)),1.); }`;
const G_UP = G_HEAD + `
in vec2 uv; out vec4 o; uniform sampler2D src; uniform vec2 px;
void main(){ vec3 c=texture(src,uv).rgb*4.; for(int i=0;i<4;i++){ vec2 k=i==0?vec2(1,0):i==1?vec2(-1,0):i==2?vec2(0,1):vec2(0,-1); c+=texture(src,uv+k*px).rgb*2.; } for(int i=0;i<4;i++) c+=texture(src,uv+vec2(i%2*2-1,i/2*2-1)*px).rgb; o=vec4(c/16.,.62); }`;
const G_FINAL = G_HEAD + `
in vec2 uv; out vec4 o; uniform sampler2D scene, bloom, air; uniform vec2 size; uniform float bloomOn, seed;
${G_FILM}
void main(){ vec3 c=unpack(texture(scene,uv).rgb); if(bloomOn>.5) c=mix(c,texture(bloom,uv).rgb*.42,.09); float f=texture(air,uv).g; c+=vec3(1.,.66,.40)*f*f*.85;
  vec2 q=uv-.5; c*=1.-.42*dot(q,q)*1.4; c=film(c*BRIGHT); c=srgb(c); float n=h1(vec3(gl_FragCoord.xy,seed)); o=vec4(c+(n-.5)*.018,1.); }`;

const G_DUST_V = G_HEAD + G_LIGHT + `
uniform mat4 vp; uniform float tick, tall; out float v; float r(float n){ return fract(sin(n*12.9898)*43758.5453); }
void main(){ float i=float(gl_VertexID); vec3 q=vec3(r(i+.1),r(i+.2),r(i+.3)); q+=vec3(sin(tick*.05+i),cos(tick*.041+i*1.7)-tick*.012,sin(tick*.037+i*2.3))*.06; q=fract(q); vec3 p=vec3(-3.9+q.x*5.,.05+q.y*2.4,-1.8+q.z*4.2), u; float s=into(sunM,p,u)?texture(sunS,vec3(u.xy,u.z-.001)):0.; gl_Position=vp*vec4(p,1.); float w=gl_Position.w; v=s*smoothstep(.25,.9,w)*(.35+.65*r(i+.7))*(.6+.4*sin(tick*.7+i)); gl_PointSize=clamp(tall*.0021/w*(.5+r(i+.9)),1.,5.); if(s<.05) gl_Position=vec4(9.,9.,9.,1.); }`;
const G_DUST_F = G_HEAD + `in float v; out vec4 o; void main(){ float d=length(gl_PointCoord-.5); o=vec4(vec3(1.,.74,.48)*.5*v*smoothstep(.5,.1,d),0.); }`;

// ── Headset only ──
// Fills in depth first, so each eye shades every pixel once. The cut-out shapes match the ones in G_FRAG.
const G_FIRST = G_HEAD + `in vec2 vt; flat in float vm; out vec4 o; void main(){ float m=floor(vm+.5); if(m==48.&&length(vec2(fract(vt.x*5.),vt.y)-.5)>.49) discard; if(m==19.&&length(vt-.5)>.499) discard; o=vec4(0.); }`;
// Panel, pointers, markers and fades. Kind: 0 plain, 1 panel, 2 label, 3 ring, 4 dot, 5 whole view.
const G_UI_V = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec2 t; layout(location=2) in vec4 c; layout(location=3) in float k; uniform mat4 vp; out vec2 vt; out vec4 vc; flat out float vk; void main(){ vt=t; vc=c; vk=k; gl_Position=k>4.5?vec4(p.xy,0.,1.):vp*vec4(p,1.); }`;
const G_UI_F = G_HEAD + `in vec2 vt; in vec4 vc; flat in float vk; out vec4 o; uniform sampler2D board, tip;
void main(){ float a=vc.a; vec3 c=vc.rgb; if(vk==1.||vk==2.){ vec4 t=vk==1.?texture(board,vt):texture(tip,vt); c*=t.rgb; a*=t.a; } else if(vk==3.||vk==4.){ float r=length(vt-.5)*2., w=fwidth(r); a*=smoothstep(1.,1.-w*1.5,r); if(vk==3.){ float in_=smoothstep(.62-w*1.5,.62,r); a*=mix(.18,1.,in_); } } o=vec4(c*a,a); }`;
