// The player's hands in the headset. One hand is modelled here from round shapes, then bent by 25 joints:
// the headset's own finger tracking when it has it, or poses worked out from the controller's trigger and grip.
const HANDS = (() => {
  // Joints in the headset's order: wrist, thumb (1-4), index (5-9), middle (10-14), ring (15-19), little (20-24). Right hand, palm down, fingers along -z, in metres.
  const mulM = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k]; return r; };
  const move = (x, y, z) => new Float32Array([1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1]), bend = t => { const c = Math.cos(t), s = Math.sin(-t); return new Float32Array([1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]); }, sway = t => { const c = Math.cos(t), s = Math.sin(t); return new Float32Array([c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]); };
  const unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  // A frame looking along f with its back towards u.
  const frame = (f, u, o) => { const z = unit(f).map(v => -v), x = unit(cross(u, z)), y = cross(z, x); return new Float32Array([...x, 0, ...y, 0, ...z, 0, ...o, 1]); };
  // Undoes a turn and a move.
  const undo = m => { const d = i => -(m[i] * m[12] + m[i + 1] * m[13] + m[i + 2] * m[14]); return new Float32Array([m[0], m[4], m[8], 0, m[1], m[5], m[9], 0, m[2], m[6], m[10], 0, d(0), d(4), d(8), 1]); };
  const FINGERS = [ // start of the palm bone, knuckle, three lengths, sideways fan
    [[-.022, .001, -.034], [-.0255, .002, -.094], [.041, .025, .0225], .07], [[-.003, .003, -.034], [-.0035, .004, -.097], [.045, .028, .0235], .01],
    [[.0115, .001, -.034], [.0165, .001, -.091], [.041, .026, .0235], -.05], [[.0225, -.003, -.033], [.0335, -.004, -.082], [.032, .0195, .021], -.13]];
  const THUMB = frame([-.64, -.24, -.73], [-.62, .74, .25], [-.019, -.011, -.024]), TL = [.044, .032, .027];
  // A pose: thumb [base, middle, tip, sideways], then for each finger [knuckle, middle, tip], in radians, then how far the fingers fan out.
  const POSES = {
    rest: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1.7], open: [.1, .2, .2, 0, .28, .4, .24, .38, .5, .28, .46, .55, .3, .5, .52, .3, 1.1],
    point: [.42, .55, .6, -.5, .04, .1, .06, 1.22, 1.6, .8, 1.32, 1.6, .8, 1.36, 1.5, .8, .5], press: [.3, .42, .42, -.42, .62, .95, .5, 1.22, 1.6, .8, 1.32, 1.6, .8, 1.36, 1.5, .8, .5],
    fist: [.5, .65, .7, -.6, 1.3, 1.65, .85, 1.32, 1.65, .85, 1.36, 1.62, .85, 1.38, 1.55, .85, .3] };
  const joints = q => {
    const J = [move(0, 0, 0)]; let m = J[1] = mulM(mulM(THUMB, sway(q[3])), bend(q[0])); J[2] = m = mulM(mulM(m, move(0, 0, -TL[0])), bend(q[1])); J[3] = m = mulM(mulM(m, move(0, 0, -TL[1])), bend(q[2])); J[4] = mulM(m, move(0, 0, -TL[2]));
    FINGERS.forEach(([a, k, l, fan], i) => { const n = 5 + i * 5, c = 4 + i * 3; J[n] = frame(k.map((v, j) => v - a[j]), [0, 1, 0], a); J[n + 1] = m = mulM(mulM(move(...k), sway(fan * q[16])), bend(q[c])); J[n + 2] = m = mulM(mulM(m, move(0, 0, -l[0])), bend(q[c + 1])); J[n + 3] = m = mulM(mulM(m, move(0, 0, -l[1])), bend(q[c + 2])); J[n + 4] = mulM(m, move(0, 0, -l[2])); });
    return J;
  };
  const REST = joints(POSES.rest), BACK = REST.map(undo), FLIP = new Float32Array([-1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]);
  // Bones for the surface, from joint places in the room. Left hands are the same model in a mirror.
  const bones = (J, left) => { const out = new Float32Array(400); J.forEach((m, i) => out.set(mulM(left ? mulM(m, FLIP) : m, BACK[i]), i * 16)); return out; };
  const pose = (q, wrist, left) => joints(q).map(m => mulM(wrist, left ? mulM(mulM(FLIP, m), FLIP) : m));

  // ── The surface ──
  const model = () => {
    const at = i => [REST[i][12], REST[i][13], REST[i][14]], mid = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
    const seg = (a, b, r, s, bone) => ({ a, d: b.map((v, i) => v - a[i]), r, s, bone, l: a.reduce((n, v, i) => n + (b[i] - v) ** 2, 0) });
    const digits = [[1, .0125, .0116, .0102, .0088], ...[[.0096, .0088, .0079, .0068], [.0098, .009, .0081, .007], [.0093, .0084, .0076, .0066], [.0082, .0074, .0067, .0058]].map((r, i) => [6 + i * 5, ...r])].map(([j, ...r]) => [0, 1, 2].map(k => seg(at(j + k), k < 2 ? at(j + k + 1) : mid(at(j + 2), at(j + 3), .72), r[k], r[k + 1], j + k)));
    const palm = [0, 1, 2, 3].map(i => seg(at(5 + i * 5), at(6 + i * 5), .0135 - i * .0006, .0122 - i * .0009, 5 + i * 5)); palm.push(seg([-.014, -.011, -.02], mid(at(1), at(2), .72), .0165, .0135, 1), seg([.019, -.009, -.012], [.0305, -.0085, -.068], .0145, .0115, 20));
    const arm = seg([0, -.001, .07], [0, -.001, -.012], .021, .0205, 0);
    const near = (g, x, y, z) => { const px = x - g.a[0], py = y - g.a[1], pz = z - g.a[2], t = Math.max(0, Math.min(1, (px * g.d[0] + py * g.d[1] + pz * g.d[2]) / g.l)); near.t = t; return Math.hypot(px - g.d[0] * t, py - g.d[1] * t, pz - g.d[2] * t); };
    const round = (g, x, y, z) => { const d = near(g, x, y, z), t = near.t; return d - (g.r + (g.s - g.r) * t - .0002 * Math.sin(Math.PI * t)); }, melt = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
    const shape = (x, y, z) => { let p = round(arm, x * .74, y, z) ; for (const g of palm) p = melt(p, round(g, x, y, z), .016); let all = 1; for (const f of digits) { let d = 1; for (const g of f) d = melt(d, round(g, x, y, z), .0008); all = Math.min(all, d); } return melt(p, all, .009); };
    // Finds the surface on a fine grid: one point per crossed cell, joined to its neighbours.
    const S = .0024, lo = [-.105, -.05, -.2], N = [68, 34, 104], id = (x, y, z) => x + N[0] * (y + N[1] * z), F = new Float32Array(N[0] * N[1] * N[2]), cell = new Int32Array(F.length).fill(-1), P = [], I = [];
    for (let z = 0; z < N[2]; z++) for (let y = 0; y < N[1]; y++) for (let x = 0; x < N[0]; x++) F[id(x, y, z)] = shape(lo[0] + x * S, lo[1] + y * S, lo[2] + z * S);
    const step = [1, N[0], N[0] * N[1]];
    for (let z = 0; z < N[2] - 1; z++) for (let y = 0; y < N[1] - 1; y++) for (let x = 0; x < N[0] - 1; x++) {
      const o = id(x, y, z); let n = 0, sx = 0, sy = 0, sz = 0; for (let c = 0; c < 8; c++) for (let ax = 0; ax < 3; ax++) { if (c >> ax & 1) continue; const v = F[o + (c & 1) * step[0] + (c >> 1 & 1) * step[1] + (c >> 2) * step[2]], e = c | 1 << ax, w = F[o + (e & 1) * step[0] + (e >> 1 & 1) * step[1] + (e >> 2) * step[2]]; if (v < 0 === w < 0) continue; const t = v / (v - w); sx += (c & 1) + (ax === 0 ? t : 0); sy += (c >> 1 & 1) + (ax === 1 ? t : 0); sz += (c >> 2) + (ax === 2 ? t : 0); n++; }
      if (n) { cell[o] = P.length; P.push([lo[0] + (x + sx / n) * S, lo[1] + (y + sy / n) * S, lo[2] + (z + sz / n) * S]); }
    }
    for (let z = 1; z < N[2] - 1; z++) for (let y = 1; y < N[1] - 1; y++) for (let x = 1; x < N[0] - 1; x++) for (let ax = 0; ax < 3; ax++) { const o = id(x, y, z); if (F[o] < 0 === F[o + step[ax]] < 0) continue; const u = step[(ax + 1) % 3], v = step[(ax + 2) % 3], q = [cell[o], cell[o - u], cell[o - u - v], cell[o - v]]; if (q.some(c => c < 0)) continue; I.push(q[0], q[1], q[2], q[0], q[2], q[3]); }
    // Each point: place, direction, four bones and their pull, place on its fingertip (for the nail), material, how open it is to light.
    const V = [], all = [arm, ...palm, ...digits.flat()], put = (p, n, b, w, l, m, o) => V.push(...p, ...n, ...b, ...w, ...l, m, o);
    for (const p of P) {
      const e = .0008, g = unit([shape(p[0] + e, p[1], p[2]) - shape(p[0] - e, p[1], p[2]), shape(p[0], p[1] + e, p[2]) - shape(p[0], p[1] - e, p[2]), shape(p[0], p[1], p[2] + e) - shape(p[0], p[1], p[2] - e)]);
      let best = 0, bd = 1; digits.forEach((f, i) => { for (const s of f) { const d = round(s, ...p); if (d < bd) { bd = d; best = i; } } });
      const pull = new Map(); for (const s of [arm, ...palm, ...digits[best]]) { const w = Math.pow(near(s, ...p) + .001, -8); pull.set(s.bone, Math.max(pull.get(s.bone) || 0, w)); }
      const top = [...pull].sort((a, b) => b[1] - a[1]).slice(0, 4), sum = top.reduce((n, t) => n + t[1], 0), tip = best ? 3 + best * 5 : 3, B = BACK[tip], s = digits[best][2], k = [0, 1, 2].map(i => B[i] * p[0] + B[i + 4] * p[1] + B[i + 8] * p[2] + B[i + 12]);
      const open = Math.max(0, Math.min(1, .35 + .65 * shape(p[0] + g[0] * .009, p[1] + g[1] * .009, p[2] + g[2] * .009) / .009));
      put(p, g, top.map(t => t[0]), top.map(t => t[1] / sum), [k[0] / s.r, k[1] / s.r, -k[2] / Math.sqrt(s.l)], 0, open);
    }
    // Shirt cuff and jacket sleeve.
    const sleeve = (m, rings) => { const from = V.length / 19, R = 40; rings.forEach(([z, a, b, nz], i) => { for (let j = 0; j <= R; j++) { const t = j / R * 2 * Math.PI, c = Math.cos(t), s = Math.sin(t); put([c * a, s * b - .001, z], unit([c * (nz === -9 ? -1 : 1), s * a / b * (nz === -9 ? -1 : 1), nz === -9 ? 0 : nz]), [0, 0, 0, 0], [1, 0, 0, 0], [9, -9, -9], m, nz === -9 ? .25 : 1); if (i && j < R) { const o = from + i * (R + 1) + j, q = o - R - 1; I.push(q, q + 1, o, q + 1, o + 1, o); } } }); };
    sleeve(2, [[.05, .0315, .0255, -9], [.0125, .0315, .0255, -9], [.0105, .0325, .0265, -1], [.0125, .0345, .0285, .1], [.05, .0355, .0295, 0]]);
    sleeve(1, [[.06, .0365, .0305, -9], [.0265, .0365, .0305, -9], [.0235, .038, .032, -1], [.0265, .0402, .0342, .1], [.05, .0415, .0355, 0], [.1, .044, .039, 0], [.17, .049, .045, 0], [.172, .02, .02, 1]]);
    return { V: new Float32Array(V), I: new Uint16Array(I), points: V.length / 19 };
  };
  const TONES = [[.80, .52, .39], [.66, .39, .265], [.47, .25, .15], [.27, .13, .075], [.115, .055, .034]];
  return { POSES, pose, bones, frame, mulM, model, TONES };
})();

const G_HAND_V = `#version 300 es
layout(location=0) in vec3 p; layout(location=1) in vec3 n; layout(location=2) in vec4 b; layout(location=3) in vec4 w; layout(location=4) in vec3 l; layout(location=5) in vec2 m;
uniform mat4 vp, bone[25]; out vec3 vq, vn, vr, vl, vk; out vec2 vm;
void main(){ mat4 M=bone[int(b.x)]*w.x+bone[int(b.y)]*w.y+bone[int(b.z)]*w.z+bone[int(b.w)]*w.w; vec4 q=M*vec4(p,1.); vq=q.xyz; vn=mat3(M)*n; vr=p; vk=n; vl=l; vm=m; gl_Position=vp*q; }`;
const G_HAND_F = G_HEAD + '#define FAST\n' + G_LIGHT + G_FILM + `
in vec3 vq, vn, vr, vl, vk; in vec2 vm; out vec4 o; uniform vec3 eye, tone; uniform float fade, probeOn; uniform samplerCube env;
float soft(vec3 p){ vec3 i=floor(p), f=fract(p); f=f*f*(3.-2.*f); return mix(mix(mix(h1(i),h1(i+vec3(1,0,0)),f.x),mix(h1(i+vec3(0,1,0)),h1(i+vec3(1,1,0)),f.x),f.y),mix(mix(h1(i+vec3(0,0,1)),h1(i+vec3(1,0,1)),f.x),mix(h1(i+vec3(0,1,1)),h1(i+vec3(1,1,1)),f.x),f.y),f.z); }
// Eyes adjust to warm light on skin, so it is drawn a little less orange than on the furniture.
vec3 calm(vec3 c, float skin){ return mix(c,vec3(dot(c,vec3(.3,.6,.1))),.42*skin)*mix(1.,.8,skin); }
void main(){
  vec3 V=normalize(eye-vq), N=normalize(vn); float rough=.46, open=vm.y, skin=1.; vec3 alb;
  if(vm.x<.5){
    // Skin: paler and pinker on the palm, warmer at the knuckles and fingertips, with nails.
    float palm=smoothstep(.25,-.6,vk.y)*smoothstep(.0,-.02,vr.z), mottle=soft((vr+.5)*170.)-.5, fine=soft((vr+.5)*900.)-.5;
    alb=mix(tone,mix(tone,vec3(.74,.43,.33),.45),palm); alb*=1.+mottle*.13+fine*.08; float tipward=smoothstep(.1,1.,vl.z)*step(vl.z,1.6); alb=mix(alb,alb*vec3(1.12,.86,.82),.55*tipward);
    N=normalize(N+(vec3(soft((vr+.5)*620.),soft((vr+.7)*620.),soft((vr+.9)*620.))-.5)*.10);
    vec2 k=vec2(vl.x/.74,(vl.z-.66)/.36); float d=pow(pow(abs(k.x),2.6)+pow(abs(k.y),2.6),1./2.6), e=fwidth(d)+.02, on=step(.1,vl.y);
    float nail=on*(1.-smoothstep(1.-e,1.+e,d)), rim=on*smoothstep(1.32,1.02,d)*(1.-nail);
    alb=mix(alb,mix(tone,vec3(.86,.56,.48),.6),nail); alb=mix(alb,vec3(.86,.78,.70),nail*smoothstep(.72,.86,k.y)*.8); alb*=1.-rim*.28; rough=mix(rough,.2,nail);
  } else { skin=0.; float weave=soft(vr*vec3(900.,900.,1400.)); alb=vm.x>1.5?vec3(.74,.72,.68):vec3(.022,.052,.056); alb*=.82+.36*weave; rough=.9; }
  float jit=ign(gl_FragCoord.xy)*.75, nv=max(dot(N,V),.02), a2=rough*rough*rough*rough; vec3 dif=vec3(0), spe=vec3(0), q=vq+N*.004;
  // Light creeps a little past the edge of skin, and turns red as it does.
  #define SHINE(C,L) { float nl=dot(N,L); vec3 wrap=vec3(.2,.09,.065)*skin; dif+=calm(C,skin)*max((vec3(nl)+wrap)/(1.+wrap),0.); if(nl>0.){ vec3 H=normalize(L+V); float nh=max(dot(N,H),0.), dd=nh*nh*(a2-1.)+1., k=rough*rough*.5; spe+=(C)*nl*a2/(4.*dd*dd)/((nl*(1.-k)+k)*(nv*(1.-k)+k))*(.04+.96*pow(1.-max(dot(H,V),0.),5.)); } }
  vec3 Li=LAMP-vq; float d2=dot(Li,Li); Li/=sqrt(d2); vec3 lampC=vec3(1.,.62,.32)*10.5*mix(.26,1.,smoothstep(-.05,.35,Li.y))/(d2*.62+.95)*lampAt(q,jit); SHINE(lampC,Li)
  float s=sunAt(q,jit); SHINE(vec3(1.,.63,.36)*15.*s,SUN)
  float seen=windowFacing(vq,N); if(seen>.0005) dif+=vec3(.66,.80,1.)*13.*seen*skyAt(q,jit);
  dif+=calm(bounce(vq,N)*probeOn*1.2+vec3(.02,.02,.022),skin)*open; vec3 R=reflect(-V,N); float F=.04+.55*pow(1.-nv,5.)*(1.-rough);
  vec3 c=alb*dif+spe+unpack(textureLod(env,R,rough*5.).rgb)*F*open;
  o=vec4((srgb(film(c*1.42))+(ign(gl_FragCoord.xy)-.5)*.006)*fade,1.);
}`;
