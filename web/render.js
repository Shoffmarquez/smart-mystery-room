// Draws what Blood describes. In order: shadows, bounced light and reflections (only when the room changes),
// then every frame the floor's mirror image, contact shade and haze, the room itself, glass, glow and film response.
function makeRenderer(canvas, mesh, partCount) {
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', xrCompatible: !!navigator.xr });
  if (!gl) return null;
  if (!gl.getExtension('EXT_color_buffer_float') && !gl.getExtension('EXT_color_buffer_half_float')) return null;
  const HDR = gl.RGBA16F, WINDOW = 22, GLASS = 25, WATER = 26, LIT = [10, 22, 23], SH = PHONE ? 1024 : 2048, FACE = 256, TILE = 12, GRID = [8, 7, 3];
  const program = (v, f, wire = {}) => {
    const p = gl.createProgram();
    for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) { const k = gl.createShader(t); gl.shaderSource(k, s); gl.compileShader(k); gl.attachShader(p, k); }
    gl.linkProgram(p); const q = { p, wire }; if (PHONE) ready(q); return q; // Phones do these one at a time, to keep the peak down.
  };
  // Checking results only after every program has started lets browsers compile them side by side.
  const ready = q => {
    if (!gl.getProgramParameter(q.p, gl.LINK_STATUS) && !gl.isContextLost()) throw new Error(gl.getProgramInfoLog(q.p) + gl.getAttachedShaders(q.p).map(k => gl.getShaderInfoLog(k)).join('\n'));
    q.u = {}; for (let i = 0; i < gl.getProgramParameter(q.p, gl.ACTIVE_UNIFORMS); i++) { const n = gl.getActiveUniform(q.p, i).name; q.u[n] = gl.getUniformLocation(q.p, n); }
    gl.useProgram(q.p); for (const n in { ...UNITS, ...q.wire }) if (q.u[n]) gl.uniform1i(q.u[n], q.wire[n] ?? UNITS[n]);
  };
  const UNITS = { pics: 0, sunS: 1, lampS: 2, skyS: 3, sunZ: 4, lampZ: 5, surfA: 6, surfB: 7, shR: 8, shG: 9, shB: 10, env: 11, mirror: 12, occl: 13, behind: 14, src: 15, scene: 14, air: 13, bloom: 15, atlas: 15, board: 15, tip: 14 };
  // Cube faces: forward, right, up, in the order graphics cards store them.
  const F = [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]], Rt = [[0, 0, -1], [0, 0, 1], [1, 0, 0], [1, 0, 0], [1, 0, 0], [-1, 0, 0]], Up = [[0, -1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1], [0, -1, 0], [0, -1, 0]];
  const faces = [['FF', F], ['FR', Rt], ['FU', Up]].map(([n, v]) => `const vec3 ${n}[6]=vec3[](${v.map(a => `vec3(${a})`)});`).join('');
  const P = {
    main: program(G_VERT, G_FRAG('MAIN')), mirror: program(G_VERT, G_FRAG('MIRROR')), cube: program(G_VERT, G_FRAG('CUBE')), probe: program(G_VERT, G_FRAG('PROBE')),
    depth: program(G_DEPTH_V, G_DEPTH_F), surface: program(G_FULL, G_SURFACE), air: program(G_FULL, G_AIR, { depth: 15 }), blur: program(G_FULL, G_BLUR, { src: 14, depth: 15 }), sh: program(G_FULL, G_PROBE(faces)), pre: program(G_FULL, G_PREFILTER(faces)),
    down: program(G_FULL, G_DOWN), up: program(G_FULL, G_UP), final: program(G_FULL, G_FINAL), dust: program(G_DUST_V, G_DUST_F),
  };
  Object.values(P).forEach(ready);

  const room = gl.createVertexArray(), none = gl.createVertexArray();
  gl.bindVertexArray(room); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, mesh.verts, gl.STATIC_DRAW);
  [[3, 0], [3, 3], [3, 6], [2, 9], [1, 11]].forEach(([n, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 48, at * 4); });
  const bind = (unit, kind, t) => { gl.activeTexture(gl.TEXTURE0 + unit); gl.bindTexture(kind, t); };
  const texture = (unit, kind, min, mag, wrap, store) => { const t = gl.createTexture(); bind(unit, kind, t); store(); for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, min], [gl.TEXTURE_MAG_FILTER, mag], [gl.TEXTURE_WRAP_S, wrap], [gl.TEXTURE_WRAP_T, wrap], [gl.TEXTURE_WRAP_R, wrap]]) gl.texParameteri(kind, k, v); return t; };
  const flat = (w, h, fmt, levels = 1, min = gl.LINEAR, mag = gl.LINEAR) => texture(15, gl.TEXTURE_2D, min, mag, gl.CLAMP_TO_EDGE, () => gl.texStorage2D(gl.TEXTURE_2D, levels, fmt, w, h));
  const target = (colors, depth) => { const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f); colors.forEach((t, i) => gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, gl.TEXTURE_2D, t, 0)); if (depth) depth instanceof WebGLRenderbuffer ? gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth) : gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, depth, 0); if (!colors.length) { gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE); } return f; };
  const zbuffer = (w, h, samples = 0, fmt = gl.DEPTH_COMPONENT24) => { const r = gl.createRenderbuffer(); gl.bindRenderbuffer(gl.RENDERBUFFER, r); gl.renderbufferStorageMultisample(gl.RENDERBUFFER, samples, fmt, w, h); return r; };
  const aniso = gl.getExtension('EXT_texture_filter_anisotropic'), sharp = kind => { if (aniso) gl.texParameterf(kind, aniso.TEXTURE_MAX_ANISOTROPY_EXT, 8); };
  const full = () => { gl.bindVertexArray(none); gl.disable(gl.DEPTH_TEST); gl.drawArrays(gl.TRIANGLES, 0, 3); gl.enable(gl.DEPTH_TEST); gl.bindVertexArray(room); };
  const use = q => { gl.useProgram(q.p); return q.u; };

  // Shadow maps. The raw samplers read the same images as plain depth, to measure how far away a blocker is.
  const shadow = (unit, n) => { const t = texture(unit, gl.TEXTURE_2D, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE, () => gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n)); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE); return { t, n, f: target([], t) }; };
  const maps = [shadow(1, SH), shadow(2, SH), shadow(3, 1024)], raw = gl.createSampler();
  for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.samplerParameteri(raw, k, v);
  gl.bindSampler(4, raw); gl.bindSampler(5, raw); bind(4, gl.TEXTURE_2D, maps[0].t); bind(5, gl.TEXTURE_2D, maps[1].t);
  const mul = (a, b) => { const r = new Float32Array(16); for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) r[i * 4 + j] += a[k * 4 + j] * b[i * 4 + k]; return r; };
  const viewTo = (e, f, up) => { const c = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], n = a => { const l = Math.hypot(...a); return a.map(v => v / l); }, d = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; f = n(f); const r = n(c(f, up)), u = c(r, f); return [r[0], u[0], -f[0], 0, r[1], u[1], -f[1], 0, r[2], u[2], -f[2], 0, -d(r, e), -d(u, e), d(f, e), 1]; };
  const lens = (half, n, f) => { const t = 1 / Math.tan(half); return [t, 0, 0, 0, 0, t, 0, 0, 0, 0, -(f + n) / (f - n), -1, 0, 0, -2 * f * n / (f - n), 0]; };
  const S = 5.2, mats = { sunM: mul([1 / S, 0, 0, 0, 0, 1 / S, 0, 0, 0, 0, -2 / 16, 0, 0, 0, -1, 1], viewTo([-5.92, 5.36, 2.88], [.74, -.52, -.36], [0, 1, 0])), lampM: mul(lens(1.2, .25, 5), viewTo([0, 2.24, .1], [0, -1, 0], [0, 0, -1])), skyM: mul(lens(1.25, .06, 9), viewTo([-3.86, 1.75, 1.5], [1, -.08, 0], [0, 1, 0])) };

  // Pictures and surface detail.
  const LAYERS = 15, pics = texture(0, gl.TEXTURE_2D_ARRAY, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE, () => gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(PICTURE_SIZE)) + 1, gl.RGBA8, PICTURE_SIZE, PICTURE_SIZE, LAYERS)); sharp(gl.TEXTURE_2D_ARRAY);
  const surf = [6, 7].map(u => { const t = texture(u, gl.TEXTURE_2D_ARRAY, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.REPEAT, () => gl.texStorage3D(gl.TEXTURE_2D_ARRAY, Math.floor(Math.log2(SURFACE_SIZE)) + 1, gl.RGBA8, SURFACE_SIZE, SURFACE_SIZE, 6)); sharp(gl.TEXTURE_2D_ARRAY); return t; });
  { const f = gl.createFramebuffer(), u = use(P.surface); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.viewport(0, 0, SURFACE_SIZE, SURFACE_SIZE); gl.uniform1i(u.textureSize_, SURFACE_SIZE); for (let i = 0; i < 6; i++) { surf.forEach((t, k) => gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + k, t, 0, i)); gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]); gl.uniform1i(u.layer, i); full(); } gl.deleteFramebuffer(f); surf.forEach((t, k) => { bind(6 + k, gl.TEXTURE_2D_ARRAY, t); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); }); }

  // Bounced light: a grid of tiny all-round views, and a mirror ball for reflections.
  const [GX, GZ, GY] = GRID, PROBES = GX * GZ * GY, volumes = [0, 1].map(() => [8, 9, 10].map(u => texture(u, gl.TEXTURE_3D, gl.LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE, () => gl.texStorage3D(gl.TEXTURE_3D, 1, HDR, GX, GZ, GY))));
  const atlas = flat(GX * 6 * TILE, GZ * GY * TILE, HDR, 1, gl.NEAREST, gl.NEAREST), atlasF = target([atlas], zbuffer(GX * 6 * TILE, GZ * GY * TILE)), shF = gl.createFramebuffer();
  const ball = () => texture(11, gl.TEXTURE_CUBE_MAP, gl.LINEAR_MIPMAP_LINEAR, gl.LINEAR, gl.CLAMP_TO_EDGE, () => gl.texStorage2D(gl.TEXTURE_CUBE_MAP, 8, HDR, FACE, FACE)), seen = ball(), env = ball(), cubeF = gl.createFramebuffer(), cubeZ = zbuffer(FACE, FACE);
  let front = 0; const showVolumes = () => volumes[front].forEach((t, i) => bind(8 + i, gl.TEXTURE_3D, t)); showVolumes();

  let W = 0, H = 0, T = null, quality = phone.level ? 0 : matchMedia('(pointer:coarse)').matches ? 1 : 2, built = -1;
  const resize = (w, h) => {
    if (w === W && h === H && built === quality) return;
    if (T) { T.textures.forEach(t => gl.deleteTexture(t)); T.buffers.forEach(b => gl.deleteRenderbuffer(b)); T.frames.forEach(f => gl.deleteFramebuffer(f)); }
    W = w; H = h; built = quality; const hw = Math.max(2, w >> 1), hh = Math.max(2, h >> 1), mw = quality > 1 ? hw : Math.max(2, w >> 2), mh = quality > 1 ? hh : Math.max(2, h >> 2);
    const samples = Math.min(phone.level ? 0 : quality > 1 ? 4 : 2, Math.max(0, ...(gl.getInternalformatParameter(gl.RENDERBUFFER, HDR, gl.SAMPLES) || [0])));
    const color = zbuffer(w, h, samples, HDR), z = zbuffer(w, h, samples), scene = flat(w, h, HDR), mirror = flat(mw, mh, HDR, 6, gl.LINEAR_MIPMAP_LINEAR), mz = zbuffer(mw, mh), half = flat(hw, hh, gl.DEPTH_COMPONENT24, 1, gl.NEAREST, gl.NEAREST), air = flat(hw, hh, gl.RGBA8), air2 = flat(hw, hh, gl.RGBA8);
    const big = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, big); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.RENDERBUFFER, color); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, z);
    const bloom = []; for (let i = 0, a = hw, b = hh; i < 6 && a > 8 && b > 8; i++, a >>= 1, b >>= 1) { const t = flat(a, b, HDR); bloom.push({ t, w: a, h: b, f: target([t]) }); }
    T = { hw, hh, mw, mh, scene, mirror, half, air, air2, big, bloom, sceneF: target([scene]), mirrorF: target([mirror], mz), halfF: target([], half), airF: target([air]), air2F: target([air2]) };
    T.textures = [scene, mirror, half, air, air2, ...bloom.map(b => b.t)]; T.buffers = [color, z, mz]; T.frames = [big, T.sceneF, T.mirrorF, T.halfF, T.airF, T.air2F, ...bloom.map(b => b.f)];
  };

  const paint = (u, parts, ok) => { for (let i = 0; i < partCount; i++) { const o = i * 20; if (!parts[o + 17] || !ok(i, o)) continue; gl.uniformMatrix4fv(u.model, false, parts, o, 16); if (u.glow) gl.uniform1f(u.glow, parts[o + 16]); gl.drawArrays(gl.TRIANGLES, mesh.ranges[i * 2], mesh.ranges[i * 2 + 1]); } };
  const solid = i => i !== GLASS && i !== WATER;
  // Flames, smoke and spray, for trainings that have them (web/fire/fx.js).
  const fx = typeof makeFx === 'function' ? makeFx(gl, 'HDR') : null, fxVR = fx && navigator.xr ? makeFx(gl, 'FAST') : null; let blaze = null;
  let probeOn = 0;
  const lights = (u, parts) => { for (const n in mats) if (u[n]) gl.uniformMatrix4fv(u[n], false, mats[n]); gl.uniform1f(u.screen, parts[216]); gl.uniform1f(u.doorway, Math.max(0, 1 - parts[20])); gl.uniform1f(u.probeOn, probeOn); if (blaze) { gl.uniform4f(u.fire, ...blaze.at, blaze.power); gl.uniform3f(u.fireC, ...blaze.colour); } };
  const facing = (e, f, near, far) => { const a = (far + near) / (far - near), b = -2 * far * near / (far - near), d = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2], r = Rt[f], u = Up[f], v = F[f]; return new Float32Array([r[0], u[0], a * v[0], v[0], r[1], u[1], a * v[1], v[1], r[2], u[2], a * v[2], v[2], -d(r, e), -d(u, e), -a * d(v, e) + b, -d(v, e)]); };
  const castShadows = parts => { const u = use(P.depth); gl.enable(gl.POLYGON_OFFSET_FILL); gl.polygonOffset(1.5, 3); [['sunM', 0], ['lampM', 1], ['skyM', 2]].forEach(([m, k]) => { gl.bindFramebuffer(gl.FRAMEBUFFER, maps[k].f); gl.viewport(0, 0, maps[k].n, maps[k].n); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(u.vp, false, mats[m]); paint(u, parts, (i, o) => parts[o + 18] > 0); }); gl.disable(gl.POLYGON_OFFSET_FILL); };
  // Looks out from some probes. After the last one, the new light replaces the old, which the next round then bounces again.
  let cursor = 0, rounds = 0;
  const bake = (parts, count) => {
    const u = use(P.probe); gl.bindFramebuffer(gl.FRAMEBUFFER, atlasF); gl.enable(gl.SCISSOR_TEST); lights(u, parts); gl.uniform4f(u.fire, 0, 0, 0, 0); gl.clearColor(0, 0, 0, 1);
    for (; count-- && cursor < PROBES; cursor++) {
      const x = cursor % GX, z = (cursor / GX | 0) % GZ, y = cursor / (GX * GZ) | 0, e = [-3.7 + 7.4 * x / (GX - 1), .35 + 2.35 * y / (GY - 1), -2.9 + 5.8 * z / (GZ - 1)]; gl.uniform3fv(u.eye, e);
      for (let f = 0; f < 6; f++) { const a = (x * 6 + f) * TILE, b = (y * GZ + z) * TILE; gl.viewport(a, b, TILE, TILE); gl.scissor(a, b, TILE, TILE); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(u.vp, false, facing(e, f, .04, 20)); paint(u, parts, i => solid(i) && !LIT.includes(i)); }
    }
    gl.disable(gl.SCISSOR_TEST); if (cursor < PROBES) return;
    cursor = 0; rounds--; const s = use(P.sh), next = 1 - front; bind(15, gl.TEXTURE_2D, atlas); gl.bindFramebuffer(gl.FRAMEBUFFER, shF); gl.viewport(0, 0, GX, GZ);
    for (let y = 0; y < GY; y++) { volumes[next].forEach((t, i) => gl.framebufferTextureLayer(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0 + i, t, 0, y)); gl.drawBuffers([0, 1, 2].map(i => gl.COLOR_ATTACHMENT0 + i)); gl.uniform1i(s.slice, y); full(); }
    front = next; probeOn = 1; showVolumes();
  };
  // One piece at a time: headsets spread these over several frames.
  function* reflections(parts) {
    for (let f = 0; f < 6; f++) { const u = use(P.cube), e = [0, 1.4, .5]; lights(u, parts); gl.uniform4f(u.fire, 0, 0, 0, 0); gl.uniform3fv(u.eye, e); gl.uniform2f(u.size, FACE, FACE); gl.bindFramebuffer(gl.FRAMEBUFFER, cubeF); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, cubeZ); gl.viewport(0, 0, FACE, FACE); gl.clearColor(0, 0, 0, 1);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, seen, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(u.vp, false, facing(e, f, .04, 20)); paint(u, parts, solid); gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, null); yield; }
    bind(11, gl.TEXTURE_CUBE_MAP, seen); gl.generateMipmap(gl.TEXTURE_CUBE_MAP); bind(11, gl.TEXTURE_CUBE_MAP, env); yield;
    for (let l = 0; l < 6; l++) { bind(11, gl.TEXTURE_CUBE_MAP, seen); const s = use(P.pre); gl.uniform1i(s.src, 11); gl.bindFramebuffer(gl.FRAMEBUFFER, cubeF); for (let f = 0; f < 6; f++) { gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_CUBE_MAP_POSITIVE_X + f, env, l); gl.viewport(0, 0, FACE >> l, FACE >> l); gl.uniform1i(s.face, f); gl.uniform1f(s.rough, l / 5); full(); } bind(11, gl.TEXTURE_CUBE_MAP, env); gl.texParameteri(gl.TEXTURE_CUBE_MAP, gl.TEXTURE_MAX_LEVEL, 5); yield; }
  }
  const reflectRoom = parts => { for (const _ of reflections(parts)); };
  const BIG = [1, 10, 11, 18], look = parts => BIG.flatMap(i => [parts[i * 20], parts[i * 20 + 12], parts[i * 20 + 16]]).map(v => v.toFixed(2)).join();
  let last = '', lit = '', moved = '', still = 0, mirrored = new Float32Array(16);
  const invert = m => { const M = new DOMMatrix(Array.from(m)).inverse(); return M.toFloat32Array(); };
  // Redraws shadows when something moves, and bounced light once it has settled.
  let pending = null;
  const refresh = (parts, probes, again, gentle) => {
    let key = ''; for (let i = 0; i < partCount; i++) if (parts[i * 20 + 18]) for (let k = 0; k < 18; k++) key += parts[i * 20 + k].toFixed(3) + ',';
    if (key !== last) { last = key; castShadows(parts); }
    const now = look(parts); if (now !== moved) { moved = now; still = 0; } else still++;
    if (now !== lit && still > 6) { lit = now; rounds = again; cursor = 0; pending = null; }
    if (rounds > 0) { bake(parts, probes); if (!rounds) { if (gentle) pending = reflections(parts); else reflectRoom(parts); } }
    else if (pending && pending.next().done) pending = null;
  };

  // ── Headset ──
  let H3 = null;
  const readyVR = () => {
    if (H3) return H3;
    const q = { fast: program(G_VERT, G_FRAG('FAST')), first: program(G_VERT, G_FIRST), ui: program(G_UI_V, G_UI_F), hand: program(G_HAND_V, G_HAND_F) }; Object.values(q).forEach(ready);
    const vao = gl.createVertexArray(), buf = gl.createBuffer(); gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    [[3, 0], [2, 3], [4, 5], [1, 9]].forEach(([n, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 40, at * 4); }); gl.bindVertexArray(room);
    const skin = HANDS.model(), hands = gl.createVertexArray(); gl.bindVertexArray(hands); gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, skin.V, gl.STATIC_DRAW); gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, skin.I, gl.STATIC_DRAW);
    [[3, 0], [3, 3], [4, 6], [4, 10], [3, 14], [2, 17]].forEach(([n, at], i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, 76, at * 4); }); gl.bindVertexArray(room);
    const sheet = (w, h) => { const levels = Math.floor(Math.log2(Math.max(w, h))) + 1, t = flat(w, h, gl.RGBA8, levels, gl.LINEAR_MIPMAP_LINEAR); sharp(gl.TEXTURE_2D); return t; };
    return H3 = { ...q, vao, buf, hands, corners: skin.I.length, board: sheet(1536, 1800), tip: sheet(1024, 192) };
  };
  gl.enable(gl.DEPTH_TEST);
  return {
    readyVR, mul,
    // Headsets have little to spare: fine texture filtering is turned down while one is on.
    thrifty(on) { if (aniso) for (const [u, t, n] of [[0, pics, 8], [6, surf[0], 6], [7, surf[1], 2]]) { bind(u, gl.TEXTURE_2D_ARRAY, t); gl.texParameterf(gl.TEXTURE_2D_ARRAY, aniso.TEXTURE_MAX_ANISOTROPY_EXT, on ? n : 8); } },
    // Copies a drawn canvas to the headset's panel or label.
    setSheet(name, el) { const q = readyVR(); bind(15, gl.TEXTURE_2D, q[name]); gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, gl.RGBA, gl.UNSIGNED_BYTE, el); gl.generateMipmap(gl.TEXTURE_2D); },
    // Draws the room once per eye, straight to the headset. views: { vp, eye, tall, x, y, w, h }.
    drawEyes(fb, views, parts, time, ui, lite, hands, light, tone) {
      const q = readyVR(); gl.bindVertexArray(room); gl.disable(gl.BLEND); gl.enable(gl.DEPTH_TEST); gl.depthMask(true);
      refresh(parts, 1, 1, true); bind(12, gl.TEXTURE_2D, null); bind(13, gl.TEXTURE_2D, null); bind(14, gl.TEXTURE_2D, q.tip); bind(15, gl.TEXTURE_2D, q.board);
      gl.bindBuffer(gl.ARRAY_BUFFER, q.buf); gl.bufferData(gl.ARRAY_BUFFER, ui, gl.DYNAMIC_DRAW);
      gl.bindFramebuffer(gl.FRAMEBUFFER, fb); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      for (const v of views) {
        gl.viewport(v.x, v.y, v.w, v.h);
        const f = use(q.first); gl.uniformMatrix4fv(f.vp, false, v.vp); gl.colorMask(false, false, false, false); paint(f, parts, solid); gl.colorMask(true, true, true, true);
        const u = use(q.fast); lights(u, parts); gl.uniform1f(u.lite, lite ? 1 : 0); gl.uniformMatrix4fv(u.vp, false, v.vp); gl.uniform3fv(u.eye, v.eye); gl.uniform2f(u.size, v.w, v.h);
        gl.depthFunc(gl.LEQUAL); gl.depthMask(false); paint(u, parts, solid);
        gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); paint(u, parts, i => i === WATER); paint(u, parts, i => i === GLASS);
        const d = use(P.dust); gl.uniformMatrix4fv(d.vp, false, v.vp); gl.uniformMatrix4fv(d.sunM, false, mats.sunM); gl.uniform1f(d.tick, time); gl.uniform1f(d.tall, v.tall); gl.bindVertexArray(none); gl.drawArrays(gl.POINTS, 0, 500);
        if (fxVR) fxVR.draw(v.vp, time);
        gl.disable(gl.DEPTH_TEST); const k = use(q.ui); gl.uniformMatrix4fv(k.vp, false, v.vp); gl.bindVertexArray(q.vao); gl.drawArrays(gl.TRIANGLES, 0, ui.length / 10);
        gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.depthMask(true); gl.depthFunc(gl.LESS);
        // Hands come last, so they stay in front of the panel, but behind anything in the room that hides them.
        if (hands.length) { const h = use(q.hand); lights(h, parts); gl.uniform1f(h.lite, lite ? 1 : 0); gl.uniformMatrix4fv(h.vp, false, v.vp); gl.uniform3fv(h.eye, v.eye); gl.uniform3fv(h.tone, tone); gl.uniform1f(h.fade, light); gl.bindVertexArray(q.hands); gl.enable(gl.CULL_FACE); for (const b of hands) { gl.uniformMatrix4fv(h['bone[0]'], false, b); gl.frontFace(b.left ? gl.CW : gl.CCW);
            // First a slightly fatter dark copy, seen only from inside: that leaves a drawn outline.
            for (const line of [1, 0]) { gl.cullFace(line ? gl.FRONT : gl.BACK); gl.uniform1f(h.line, line); gl.drawElements(gl.TRIANGLES, q.corners, gl.UNSIGNED_SHORT, 0); } } gl.frontFace(gl.CCW); gl.disable(gl.CULL_FACE); }
        gl.bindVertexArray(room);
      }
    },
    gl,
    effects(V, light) { blaze = light; for (const f of [fx, fxVR]) f?.set(V); },
    get quality() { return quality; }, set quality(q) { quality = Math.max(0, Math.min(2, q)); },
    setPicture(layer, el) { bind(0, gl.TEXTURE_2D_ARRAY, pics); gl.texSubImage3D(gl.TEXTURE_2D_ARRAY, 0, 0, 0, layer, PICTURE_SIZE, PICTURE_SIZE, 1, gl.RGBA, gl.UNSIGNED_BYTE, el); },
    finishPictures() { bind(0, gl.TEXTURE_2D_ARRAY, pics); gl.generateMipmap(gl.TEXTURE_2D_ARRAY); },
    // Lights the room before it is first shown, pausing so the page stays responsive.
    async prepare(parts) { parts = parts.slice(); gl.bindVertexArray(room); castShadows(parts); rounds = 3; cursor = 0; while (rounds > 0) { bake(parts, 28); await new Promise(r => setTimeout(r)); } reflectRoom(parts); lit = moved = look(parts); },
    draw(cam, parts, w, h, time) {
      gl.bindVertexArray(room); gl.disable(gl.BLEND); resize(w, h);
      refresh(parts, quality > 1 ? 8 : 3, 2, false);
      const vp = cam.subarray(0, 16), eye = cam.subarray(16, 19), tan1 = 1 / Math.hypot(vp[1] - 0, vp[5], vp[9]);
      if (quality > 0) {
        mirrored.set(vp); for (let i = 4; i < 8; i++) mirrored[i] = -mirrored[i];
        const u = use(P.mirror); lights(u, parts); gl.bindFramebuffer(gl.FRAMEBUFFER, T.mirrorF); gl.viewport(0, 0, T.mw, T.mh); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.uniformMatrix4fv(u.vp, false, mirrored); gl.uniform3f(u.eye, eye[0], -eye[1], eye[2]); gl.uniform2f(u.size, T.mw, T.mh); paint(u, parts, solid); bind(12, gl.TEXTURE_2D, T.mirror); gl.generateMipmap(gl.TEXTURE_2D);
        const d = use(P.depth); gl.bindFramebuffer(gl.FRAMEBUFFER, T.halfF); gl.viewport(0, 0, T.hw, T.hh); gl.clear(gl.DEPTH_BUFFER_BIT); gl.uniformMatrix4fv(d.vp, false, vp); paint(d, parts, solid);
        const a = use(P.air); bind(15, gl.TEXTURE_2D, T.half); gl.uniformMatrix4fv(a.sunM, false, mats.sunM); gl.uniformMatrix4fv(a.inv, false, invert(vp)); gl.uniform3fv(a.eye, eye); gl.uniform2f(a.size, T.hw, T.hh); gl.uniform1f(a.steps, quality > 1 ? 24 : 10); gl.uniform1f(a.tan1, tan1); gl.bindFramebuffer(gl.FRAMEBUFFER, T.airF); full();
        const b = use(P.blur); for (const [from, to, x, y] of [[T.air, T.air2F, 1, 0], [T.air2, T.airF, 0, 1]]) { bind(14, gl.TEXTURE_2D, from); gl.uniform2f(b.dir, x / T.hw, y / T.hh); gl.bindFramebuffer(gl.FRAMEBUFFER, to); full(); }
      } else { gl.bindFramebuffer(gl.FRAMEBUFFER, T.airF); gl.clearColor(1, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT); }
      bind(12, gl.TEXTURE_2D, T.mirror); bind(13, gl.TEXTURE_2D, T.air); bind(14, gl.TEXTURE_2D, null);
      const u = use(P.main); lights(u, parts); gl.bindFramebuffer(gl.FRAMEBUFFER, T.big); gl.viewport(0, 0, w, h); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
      gl.uniformMatrix4fv(u.vp, false, vp); gl.uniform3fv(u.eye, eye); gl.uniform2f(u.size, w, h); gl.uniform1f(u.mirrorOn, quality > 0 ? 1 : 0); paint(u, parts, solid);
      const resolve = () => { gl.bindFramebuffer(gl.READ_FRAMEBUFFER, T.big); gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER, T.sceneF); gl.blitFramebuffer(0, 0, w, h, 0, 0, w, h, gl.COLOR_BUFFER_BIT, gl.NEAREST); };
      resolve(); bind(14, gl.TEXTURE_2D, T.scene); gl.bindFramebuffer(gl.FRAMEBUFFER, T.big);
      paint(u, parts, i => i === WATER); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA); gl.depthMask(false); paint(u, parts, i => i === GLASS);
      if (quality > 0) { const d = use(P.dust); gl.uniformMatrix4fv(d.vp, false, vp); gl.uniformMatrix4fv(d.sunM, false, mats.sunM); gl.uniform1f(d.tick, time); gl.uniform1f(d.tall, h / tan1); gl.bindVertexArray(none); gl.drawArrays(gl.POINTS, 0, 900); gl.bindVertexArray(room); }
      if (fx) { fx.draw(vp, time); gl.bindVertexArray(room); }
      gl.depthMask(true); gl.disable(gl.BLEND); bind(14, gl.TEXTURE_2D, null); resolve();
      const B = T.bloom; { const d = use(P.down); let from = T.scene, fw = w, fh = h; B.forEach((b, i) => { bind(15, gl.TEXTURE_2D, from); gl.uniform2f(d.px, 1 / fw, 1 / fh); gl.uniform1f(d.first, i ? 0 : 1); gl.bindFramebuffer(gl.FRAMEBUFFER, b.f); gl.viewport(0, 0, b.w, b.h); full(); from = b.t; fw = b.w; fh = b.h; }); }
      { const d = use(P.up); gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.SRC_ALPHA); for (let i = B.length - 1; i > 0; i--) { bind(15, gl.TEXTURE_2D, B[i].t); gl.uniform2f(d.px, 1 / B[i].w, 1 / B[i].h); gl.bindFramebuffer(gl.FRAMEBUFFER, B[i - 1].f); gl.viewport(0, 0, B[i - 1].w, B[i - 1].h); full(); } gl.disable(gl.BLEND); }
      const f = use(P.final); bind(14, gl.TEXTURE_2D, T.scene); bind(15, gl.TEXTURE_2D, B[0].t); gl.uniform1f(f.bloomOn, 1); gl.uniform1f(f.seed, time % 7); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, w, h); full();
    },
  };
}
