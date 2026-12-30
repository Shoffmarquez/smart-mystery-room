// Flames, smoke, spray, sparks and the hose. Everything here is a flat card turned to the player, drawn by one small program,
// so it runs the same on an iPhone, a computer and a headset.
const FX_V = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec2 t; layout(location=2) in vec4 c; layout(location=3) in vec2 k; uniform mat4 vp; out vec2 uv; out vec4 tint; flat out vec2 kind; void main(){ uv=t; tint=c; kind=k; gl_Position=vp*vec4(p,1.); }`;
// HDR: into the desktop's bright picture. FAST: straight to a headset. PLAIN: straight to a phone's screen.
const FX_F = mode => G_HEAD + `#define ${mode}\n${G_FILM}
in vec2 uv; in vec4 tint; flat in vec2 kind; out vec4 o; uniform float tick;
#ifdef HDR
const float FLAME=1.15;
#else
const float FLAME=1.;
#endif
float hs(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float nz(vec2 p){ vec2 i=floor(p), f=p-i; f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1,0)),f.x),mix(hs(i+vec2(0,1)),hs(i+1.),f.x),f.y); }
void put(vec3 c, float a, float cover){
#ifdef HDR
  o=vec4(pack(c)*a,a*cover);
#elif defined(FAST)
  o=vec4(srgb(film(c*BRIGHT))*a,a*cover);
#else
  o=vec4(srgb(film(c))*a,a*cover);
#endif
}
void main(){ float k=kind.x, s=kind.y; vec2 q=uv*2.-1.; float r=length(q);
  if(k<.5){ // One sheet of fire. uv is in metres, tint.a is how tall the fire stands here. Rising, bending noise tears it into tongues and loose licks.
    float H=max(tint.a,.001), y=uv.y/H, up=uv.y-tick*1.55, x=uv.x+(nz(vec2(uv.x*2.4+s*9.,up*1.7))-.5)*.34*min(y,1.)+(nz(vec2(uv.x*7.-s*5.,up*4.2))-.5)*.09;
    float a=nz(vec2(x*6.2+s*31.,up*1.55)), b=nz(vec2(x*13.-s*17.,up*3.4-tick*.5)), f=nz(vec2(x*27.+s*7.,up*7.-tick*.9)), n=a*.62+b*.27+f*.11;
    float d=n*1.5-.12-y*(.62+.38*y)*1.02, edge=smoothstep(.0,.05+.16*b,uv.y)*smoothstep(.03,.14,H), al=smoothstep(.02,.30,d)*edge; if(al<.004) discard;
    float h=clamp(d*1.15+(1.-y)*.12,0.,1.); vec3 warm=tint.b>tint.r?vec3(.55,.82,1.):vec3(1.,.66,.16), core=mix(tint.rgb,warm,.8);
    vec3 c=mix(tint.rgb*tint.rgb*vec3(.42,.30,.3),tint.rgb*vec3(1.,.82,.8),smoothstep(.04,.38,h)); c=mix(c,core,smoothstep(.36,.80,h)); c*=.55+1.15*h*h; if(tint.b>.7&&tint.r>.7) c=mix(c,vec3(1.,.97,.9),.5)*(1.2+2.4*h);
    put(c*FLAME,al*(.6+.36*smoothstep(.1,.6,h)),.95); return; }
  if(k<1.5){ // Smoke, steam, powder and foam.
    float n=nz(uv*2.6+s*9.+vec2(0.,-tick*.25)), a=smoothstep(1.,.15,r+(n-.5)*.75)*tint.a; put(tint.rgb*(.72+.5*n+.18*q.y),a*smoothstep(1.,.92,r),1.); return; }
  if(k<2.5){ float a=max(0.,1.-r); put(tint.rgb*3.,a*a*tint.a,0.); return; } // Sparks and glow
  if(k<3.5){ float x=abs(q.x); put(tint.rgb*(.35+.9*sqrt(max(0.,1.-x*x))),tint.a,1.); return; } // Hose
  if(k<4.5){ float a=max(0.,1.-abs(q.x)); put(tint.rgb*4.,a*a*tint.a,.2); return; } // Electric arc
  float n=nz(vec2(uv.x*5.,uv.y*7.-tick*17.)), e=1.-abs(q.x); put(tint.rgb*(.8+.5*n),smoothstep(0.,.5,e)*(.35+.9*n)*smoothstep(1.,.8,uv.y)*tint.a,1.); // The jet
}`;

function makeFx(gl, mode) {
  const p = gl.createProgram();
  for (const [t, s] of [[gl.VERTEX_SHADER, FX_V], [gl.FRAGMENT_SHADER, FX_F(mode)]]) { const k = gl.createShader(t); gl.shaderSource(k, s); gl.compileShader(k); gl.attachShader(p, k); }
  gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(p) + gl.getAttachedShaders(p).map(k => gl.getShaderInfoLog(k)).join('\n'));
  const vp = gl.getUniformLocation(p, 'vp'), tick = gl.getUniformLocation(p, 'tick'), shape = gl.createVertexArray(), buf = gl.createBuffer(); let count = 0;
  gl.bindVertexArray(shape); gl.bindBuffer(gl.ARRAY_BUFFER, buf); [[3, 0], [2, 3], [4, 5], [2, 9]].forEach(([n, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 44, at * 4); }); gl.bindVertexArray(null);
  return {
    set(V) { count = V.length / 11; gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, V, gl.DYNAMIC_DRAW); },
    // Leaves its own shape bound, so the caller puts back the room's.
    draw(m, time) { if (!count) return; gl.useProgram(p); gl.uniformMatrix4fv(vp, false, m); gl.uniform1f(tick, time % 600); gl.bindVertexArray(shape); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); gl.drawArrays(gl.TRIANGLES, 0, count); },
  };
}

// How each fire looks: flame colour, height and width in metres, smoke shade, sparks a second.
const BLAZES = [
  { flame: [1, .36, .05], tall: .95, wide: .52, smoke: .15, sparks: 14 }, { flame: [1, .33, .04], tall: 1.05, wide: .56, smoke: .04, sparks: 2 },
  { flame: [1, .5, .1], tall: .85, wide: .36, smoke: .09, sparks: 9 }, { flame: [1, .4, .05], tall: 1.0, wide: .48, smoke: .11, sparks: 3 },
  { flame: [1, .95, .86], tall: .62, wide: .44, smoke: .85, sparks: 26 }, { flame: [.22, .42, 1], tall: .9, wide: .3, smoke: 0, sparks: 0 }];
// How each extinguisher's spray looks: colour, thickness, how far it spreads, and whether it stays on the fuel.
const SPRAYS = [
  { c: [.72, .86, 1], a: .5, spread: .5, stay: 0 }, { c: [1, 1, .97], a: .8, spread: .8, stay: .9 }, { c: [.78, .85, .98], a: .42, spread: 1.7, stay: .4 },
  { c: [.94, .97, 1], a: .32, spread: 1.6, stay: 0 }, { c: [.86, .94, .9], a: .34, spread: 1.1, stay: .75 }, { c: [.93, .88, .66], a: .62, spread: .7, stay: 1 }];

function makeEffects(light) {
  const smoke = [], spray = [], sparks = [], balls = [], cover = new Float32Array(7), rnd = (a = 1) => (Math.random() * 2 - 1) * a; let V = [], eye, owed = { smoke: 0, spray: 0, sparks: 0 }, arcs = [], arcAge = 0, was = 0;
  const corner = (p, u, v, c, k, s) => V.push(p[0], p[1], p[2], u, v, c[0], c[1], c[2], c[3], k, s);
  const strip = (a, b, c, d, col, k, s) => { corner(a, 0, 0, col, k, s); corner(b, 1, 0, col, k, s); corner(c, 1, 1, col, k, s); corner(a, 0, 0, col, k, s); corner(c, 1, 1, col, k, s); corner(d, 0, 1, col, k, s); };
  // A card centred on p, w and h half its size. Flames stay upright, everything else leans to face the eye.
  const card = (p, w, h, col, k, s, upright) => {
    const f = [eye[0] - p[0], eye[1] - p[1], eye[2] - p[2]], l = Math.hypot(f[0], f[2]) || 1, L = Math.hypot(...f) || 1, r = [f[2] / l, 0, -f[0] / l], u = upright ? [0, 1, 0] : [-f[1] * f[0] / (l * L), l / L, -f[1] * f[2] / (l * L)];
    const e = (a, b) => [p[0] + r[0] * a + u[0] * b, p[1] + r[1] * a + u[1] * b, p[2] + r[2] * a + u[2] * b]; strip(e(-w, -h), e(w, -h), e(w, h), e(-w, h), col, k, s);
  };
  // A line with width, turned to the eye.
  const line = (a, b, w, col, k, end = 1) => { const d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], f = [eye[0] - a[0], eye[1] - a[1], eye[2] - a[2]], x = [d[1] * f[2] - d[2] * f[1], d[2] * f[0] - d[0] * f[2], d[0] * f[1] - d[1] * f[0]], l = w / (Math.hypot(...x) || 1), o = x.map(v => v * l); strip(a.map((v, i) => v - o[i]), a.map((v, i) => v + o[i]), b.map((v, i) => v + o[i] * end), b.map((v, i) => v - o[i] * end), col, k, 0); };
  const due = (n, rate, dt) => { owed[n] += rate * dt; const k = owed[n] | 0; owed[n] -= k; return Math.min(k, 8); };
  const age = (list, dt) => { for (let i = list.length; i--;) if ((list[i].t += dt) > list[i].life) list.splice(i, 1); };
  return {
    clear() { smoke.length = spray.length = sparks.length = balls.length = 0; cover.fill(0); arcs = []; },
    // s is the fire's state from drill.js. Returns the cards to draw and the light the fire gives.
    update(s, from, dt, time) {
      V = []; eye = from; const B = BLAZES[s.fire], [w, y, z] = s.base, up = s.rise > .9 ? 1 : 0, flared = s.phase === 5 && (s.reason !== 3 || s.since > 1.4), gas = s.fire === 5;
      const patch = i => [-w + 2 * w * i / 6, y, z];
      age(smoke, dt); age(spray, dt); age(sparks, dt); age(balls, dt);
      const heat = s.heat.map(h => h * up), all = heat.reduce((a, b) => a + b, 0) / 7, rich = light ? .5 : 1;
      // Smoke climbs to the hood. Steam and powder make it pale.
      for (let n = due('smoke', (all * (gas ? 0 : 7) + Math.max(...s.steam) * 5) * rich, dt); n--;) { const i = Math.random() * 7 | 0, wet = s.steam[i], g = B.smoke + (.85 - B.smoke) * wet, p = patch(i); if (heat[i] + wet > .08) smoke.push({ p: [p[0] + rnd(.08), y + B.tall * (.35 + heat[i] * .5), z + rnd(.1)], v: [rnd(.07), .62 + Math.random() * .3, rnd(.05)], g, t: 0, life: 1.7 + Math.random() * .7, r: .13 + Math.random() * .07, s: Math.random(), a: .2 + .3 * Math.max(heat[i], wet) }); }
      for (const q of smoke) { const k = q.t / q.life, r = q.r * (1 + k * 2.1), h = Math.min(2.42, q.p[1] + q.v[1] * q.t * (1 - k * .2)); card([q.p[0] + q.v[0] * q.t, h, q.p[2] + q.v[2] * q.t], r, r, [q.g, q.g, q.g * 1.02, q.a * Math.min(1, k * 7) * (1 - k)], 1, q.s); }
      // What the extinguisher leaves on the fuel.
      const S = s.tool < 6 ? SPRAYS[s.tool] : null;
      if (S && S.stay && !gas) for (let i = 0; i < 7; i++) { if (s.on && s.steam[i] > .3) cover[i] = Math.min(1, cover[i] + dt * .9); if (cover[i] > .02) { const p = patch(i); for (let k = 0; k < 2; k++) card([p[0] + (k - .5) * w * .22, y + .015 + k * .02, z - .1 + k * .16], w * .3, .05 + .035 * cover[i], [...S.c.map(v => v * .85), cover[i] * S.stay], 1, i * .31 + k * .5); } }
      // Flames: a few sheets, one behind the other, each as long as the fuel and as tall as the heat under it.
      if (all > .004) {
        const lean = Math.atan2(eye[0], Math.abs(eye[2] - z) + .01) * .75, ax = Math.cos(lean), az = Math.sin(lean) * Math.sign(eye[2] - z || -1), pad = B.wide * .2, xs = [-w - pad, ...heat.map((_, i) => patch(i)[0]), w + pad], rows = light ? 2 : 4;
        const tallAt = heat.map((h, i) => { const near = Math.max(h, .45 * ((heat[i - 1] || 0) + (heat[i + 1] || 0))); return near < .012 ? 0 : B.tall * Math.min(1.3, .3 + near) * (.92 + .16 * Math.sin(time * 2.3 + i * 1.9)) * (1.12 - (gas ? .75 : .3) * ((i - 3) / 3) ** 2); });
        for (let row = 0; row < rows; row++) {
          const back = rows - 1 - row, orange = gas && back > 0, tall = [0, ...tallAt, 0].map(h => h * (gas ? (orange ? 1.25 : .62) : 1.42 - .16 * (rows === 2 ? row * 2 : row))), dz = (back / (rows - 1) - .5) * .3, col = orange ? [1, .42, .07] : B.flame;
          for (let i = 1; i < 9; i++) {
            const a = xs[i - 1], b = xs[i], ha = tall[i - 1], hb = tall[i]; if (ha + hb < .02) continue; const s = row * .31 + .07, top = Math.max(ha, hb) * 1.12, at = (x, h) => [x * ax, y - (gas ? .09 : .03) + h, z - x * az + dz];
            const v = (x, h, H) => corner(at(x, h), x, h, [...col, H], 0, s); v(a, 0, ha); v(b, 0, hb); v(b, top, hb); v(a, 0, ha); v(b, top, hb); v(a, top, ha);
          }
        }
      }
      if (all > .02) card([0, y + .25, z - .2], w * 1.7, .75, [...B.flame.map((v, i) => v * [.5, .42, .4][i]), .05 * all], 2, 0);
      // Sparks and embers.
      const zap = s.on && s.grade === 0 && (s.fire === 2 || s.fire === 4);
      for (let n = due('sparks', (all * B.sparks + (zap ? 60 : 0)) * rich * up, dt); n--;) { const p = patch(Math.random() * 7 | 0), hot = s.fire === 2 ? [.65, .85, 1] : s.fire === 4 ? [1, .97, .85] : [1, .55, .15]; sparks.push({ p: [p[0], y + .1 + Math.random() * .2, z], v: s.fire === 0 ? [rnd(.2), .9 + Math.random() * .6, rnd(.2)] : [rnd(1.3), 1 + Math.random() * 1.8, rnd(1)], g: s.fire === 0 ? .1 : 3.6, c: hot, r: .009 + Math.random() * .013, t: 0, life: s.fire === 0 ? .8 + Math.random() * .9 : .5 + Math.random() * .6 }); }
      for (const q of sparks) { const k = q.t / q.life, p = [q.p[0] + q.v[0] * q.t, q.p[1] + q.v[1] * q.t - q.g * q.t * q.t * .5, q.p[2] + q.v[2] * q.t]; if (p[1] > 0) card(p, q.r, q.r, [...q.c, 1 - k], 2, 0); }
      // Electricity running back along the water.
      if (zap && s.fire === 2) { arcAge -= dt; if (arcAge < 0) { arcAge = .16; arcs = [0, 1].map(() => { const a = [], n = 9; for (let i = 0; i <= n; i++) { const k = i / n, j = Math.sin(k * Math.PI) * .13; a.push([0, 1, 2].map(m => s.hit[m] + (s.nozzle[m] - s.hit[m]) * k + rnd(j))); } return a; }); } for (const a of arcs) for (let i = 1; i < a.length; i++) line(a[i - 1], a[i], .012, [.5, .75, 1, .9], 4); } else arcs = [];
      // A flare-up, or gas catching light.
      if (flared && !was) for (let i = 0; i < (light ? 12 : 26); i++) { const a = Math.random() * 6.28, v = (gas ? 1.7 : 1) * (.4 + Math.random()); balls.push({ p: [rnd(w), y + .1, z], v: [Math.cos(a) * v, .7 + Math.random() * 1.1, Math.sin(a) * v * .6 - (gas ? .5 : .15)], t: -Math.random() * .12, life: .8 + Math.random() * .7, r: .2 + Math.random() * .22, s: Math.random() }); } was = flared;
      for (const q of balls) { if (q.t < 0) continue; const k = q.t / q.life, m = 1 - Math.exp(-q.t * 2.4), r = q.r * (.5 + 1.5 * Math.sqrt(k)), c = k < .45 ? [3.2 - k * 2, 1.5 - k * 1.6, .32] : [.9 - k * .7, .34 - k * .26, .12]; card([q.p[0] + q.v[0] * m, q.p[1] + q.v[1] * m, q.p[2] + q.v[2] * m], r, r, [...c, (1 - k) * .85], 1, q.s); }
      // Gas still escaping after the flame is gone.
      if (gas && s.phase === 5 && !flared) for (let i = 0; i < 3; i++) { const k = (time * .8 + i / 3) % 1; card([Math.sin(i * 9 + time) * .1 * k, y + k * .7, z - .05], .06 + .2 * k, .06 + .2 * k, [.8, .88, .95, .22 * (1 - k)], 1, i * .3); }
      if (S && s.on) line(s.nozzle, s.hit, .02, [...S.c, Math.min(.85, S.a * 1.5)], 5, 2.5 + 4.5 * S.spread);
      // The spray: puffs that cross to where the player aims, then billow.
      if (S && s.on) for (let n = due('spray', light ? 34 : 64, dt); n--;) spray.push({ a: s.nozzle.slice(), b: s.hit.slice(), j: [rnd(), rnd(), rnd()], t: 0, life: 0, fly: 0, s: Math.random(), S });
      for (const q of spray) {
        if (!q.life) { const d = Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1], q.b[2] - q.a[2]); q.fly = d / 7.5; q.life = q.fly + .28 + .25 * Math.random(); }
        const k = Math.min(1, q.t / q.fly), late = Math.max(0, q.t - q.fly), wide = .1 * q.S.spread * k + late * .7 * q.S.spread, r = .018 + .085 * q.S.spread * k + late * .32;
        card([0, 1, 2].map(i => q.a[i] + (q.b[i] - q.a[i]) * k + q.j[i] * wide + (i === 1 ? -.1 * k * (1 - k) * 4 * .4 + late * .25 : 0)), r, r, [...q.S.c, q.S.a * Math.min(1, (q.life - q.t) * 4)], 1, q.s);
      }
      // The hose, hanging from the extinguisher's valve to the nozzle.
      if (s.phase >= 3 && s.phase < 6 && s.tool < 6) {
        const h = s.tool === 3 ? .62 : .545, a = [s.hold[0], s.hold[1] + h, s.hold[2]], b = s.nozzle, d = [0, 1, 2].map(i => s.hit[i] - b[i]), l = Math.hypot(...d) || 1, e = b.map((v, i) => v - d[i] / l * .05), away = [0, 1, 2].map(i => a[i] + [Math.cos(s.turn), 0, -Math.sin(s.turn)][i] * -.16), low = Math.min(a[1], b[1]) - .16, n = light ? 9 : 14; let last = a;
        for (let i = 1; i <= n; i++) { const t = i / n, u = 1 - t, c1 = [away[0], a[1] - .05, away[2]], c2 = [e[0] - d[0] / l * .2, low, e[2] - d[2] / l * .2], q = [0, 1, 2].map(m => u * u * u * a[m] + 3 * u * u * t * c1[m] + 3 * u * t * t * c2[m] + t * t * t * e[m]); line(last, q, .0115, [.03, .03, .035, 1], 3); last = q; }
      }
      const boom = balls.length ? .9 : 0, flick = .9 + .1 * Math.sin(time * 11) * Math.sin(time * 7.3);
      return { V: new Float32Array(V), light: { at: [0, y + .42, z - .3], power: (all * .8 + boom) * flick * s.rise, colour: gas && !boom ? [.55, .62, 1] : s.fire === 4 ? [1, .93, .8] : [1, .5, .17] } };
    },
  };
}
