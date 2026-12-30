// Runs the game in a headset such as Meta Quest: where the player stands, what the controllers point at, and what floats in the room.
function makeVR({ view, room, game }) {
  const board = makeBoard(), tip = document.createElement('canvas'), WIDE = 1.04; tip.width = 1024; tip.height = 192;
  // How much of the full picture to draw at each step. Never below 85%: far-off edges and lettering turn blocky long before a missed frame bothers anyone here.
  const FINE = [1, .95, .9, .85, .85];
  let frames = 0, blind = 0, drawn = 0, watch = null, level = true, session = null, space = null, layer = null, before = 0, clock = 0, dirty = true, label = '', watcher = null;
  // The rig turns and shifts the player's real floor to fit the room: turn (clockwise), then move.
  const rig = { a: 0, x: 0, y: 0, z: 0 }, head = { x: 0, y: 1.6, z: 0, yaw: 0, rx: 0, rz: 0, ryaw: 0, ry: 1.6 };
  const SPOTS = room.spots || 14, isNow = s => room.now ? room.now(s) : s === room.stage, isRing = s => room.ring ? room.ring(s) : s < 6, home = room.home || [0, 2.1, 0];
  let squeezed = new Set(), holder = null, sign = null;
  let fade = null, slab = null, snap = false, pressed = {}, hot = {}, fresh = true, slow = 0, step = 0, age = 0, steady = 0, pace_ = 0, climbed = false, wall = 0, active = null;
  const turned = (x, z, a) => [Math.cos(a) * x - Math.sin(a) * z, Math.sin(a) * x + Math.cos(a) * z];
  const rigMatrix = () => { const c = Math.cos(rig.a), s = Math.sin(rig.a); return [c, 0, s, 0, 0, 1, 0, 0, -s, 0, c, 0, rig.x, rig.y, rig.z, 1]; };
  const rigInverse = () => { const c = Math.cos(rig.a), s = Math.sin(rig.a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, -(c * rig.x + s * rig.z), -rig.y, -(-s * rig.x + c * rig.z), 1]; };
  // Puts the player's head over a place, facing a direction if one is given.
  const stand = (x, z, yaw) => { if (yaw !== undefined) rig.a = yaw - head.ryaw; const [dx, dz] = turned(head.rx, head.rz, rig.a); rig.x = x - dx; rig.z = z - dz; head.x = x; head.z = z; head.yaw = head.ryaw + rig.a; };
  const jump = go => { if (!fade) fade = { t: 0, go }; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = a => { const l = Math.hypot(...a) || 1; return a.map(v => v / l); }, along = (o, d, t) => [o[0] + d[0] * t, o[1] + d[1] * t, o[2] + d[2] * t];

  const place = (yaw, far = 1.02) => { slab = { x: head.x + Math.sin(yaw) * far, z: head.z - Math.cos(yaw) * far, y: Math.max(1.12, Math.min(1.6, head.y - .12)), right: [Math.cos(yaw), 0, Math.sin(yaw)], face: [-Math.sin(yaw), 0, Math.cos(yaw)] }; };
  // Called when the page opens its panel: step up to a far-off spot, then hang the panel beside it.
  const arrive = spot => {
    const c = spot >= 0 && room.spotAt(spot);
    if (!c) { place(head.yaw + (spot === -3 ? .22 : .1)); return; }
    const aside = () => place(Math.atan2(c[0] - head.x, head.z - c[2]) + .8, 1.02), p = [c[0], c[1], c[2]];
    if (Math.hypot(p[0] - head.x, p[2] - head.z) > 2.1) { slab = null; const [x, z] = room.stand(spot); jump(() => { stand(x, z, Math.atan2(p[0] - x, z - p[2])); aside(); }); } else aside();
  };

  // ── Pointing ──
  const slabHit = (o, d) => {
    if (!slab || !board.height) return null; const c = [slab.x, slab.y, slab.z], k = dot(d, slab.face); if (k > -.05) return null; const t = dot(sub(c, o), slab.face) / k; if (t < 0) return null;
    const q = sub(along(o, d, t), c), s = board.W / WIDE, px = dot(q, slab.right) * s + board.W / 2, py = board.height / 2 - q[1] * s; return px < 0 || px > board.W || py < 0 || py > board.height ? null : { t, px, py, key: board.at(px, py) };
  };
  const aim = ray => {
    const b = slabHit(ray.o, ray.d); if (b) return { ...b, kind: 'board' };
    if (slab && game.ended()) return { t: 1.5, kind: 'none' };
    const spot = room.aim(ray.o, ray.d); if (spot < SPOTS) { const c = room.spotAt(spot); return { kind: 'spot', spot, t: c ? Math.max(.2, dot(sub(c, ray.o), ray.d)) : 2 }; }
    if (spot === 100) { const t = -ray.o[1] / ray.d[1], p = along(ray.o, ray.d, t); return { kind: 'floor', t, p, ok: room.free(p[0], p[2]) }; }
    return { t: 1.5, kind: 'none' };
  };
  const rayOf = (frame, src) => { const p = src.targetRaySpace && frame.getPose(src.targetRaySpace, space); if (!p) return null; const m = view.mul(rigMatrix(), p.transform.matrix); return { o: [m[12], m[13], m[14]], d: unit([-m[8], -m[9], -m[10]]), m }; };
  const select = e => {
    active = e.inputSource; const ray = rayOf(e.frame, e.inputSource); if (!ray || fade || game.working?.()) return; const close = room.reach?.(ray.o); if (close >= 0 && !slab) { game.open(close); return; } const h = aim(ray);
    if (h.kind === 'board') { if (h.key) { sound.play('click'); h.key.run(); dirty = true; } }
    else if (h.kind === 'spot') game.open(h.spot);
    else if (h.kind === 'floor' && h.ok) { game.close(); jump(() => stand(h.p[0], h.p[2])); }
  };
  const buttons = () => {
    let fwd = 0, side = 0, turn = 0, roll = 0; const now = {}, held = [...session.inputSources].filter(s => s.gamepad && s.targetRayMode === 'tracked-pointer');
    for (const s of held) {
      const g = s.gamepad, ax = g.axes.length > 3 ? g.axes[2] : g.axes[0] || 0, ay = g.axes.length > 3 ? g.axes[3] : g.axes[1] || 0, dead = v => Math.abs(v) < .18 ? 0 : v;
      if (s.handedness === 'right') { turn += ax; roll += dead(ay); if (held.length === 1) fwd -= dead(ay); } else { fwd -= dead(ay); side += dead(ax); if (held.length === 1) { turn += ax; side = 0; } }
      now[s.handedness + 4] = g.buttons[4]?.pressed; now[s.handedness + 5] = g.buttons[5]?.pressed;
    }
    for (const k in now) if (now[k] && !pressed[k] && !game.ended()) { active = null; if (slab) game.close(); else game.open(k.endsWith('4') ? -2 : -3); } pressed = now;
    if (Math.abs(turn) > .65) { if (!snap) { snap = true; const x = head.x, z = head.z; stand(x, z, head.yaw + Math.sign(turn) * Math.PI / 6); } } else if (Math.abs(turn) < .35) snap = false;
    return { fwd, side, roll };
  };

  // ── Things floating in the room ──
  let V = [];
  const vert = (p, u, v, c, k) => V.push(p[0], p[1], p[2], u, v, c[0], c[1], c[2], c[3], k), quad = (a, b, c, d, col, k = 0, u1 = 1, v1 = 1) => { vert(a, 0, v1, col, k); vert(b, u1, v1, col, k); vert(c, u1, 0, col, k); vert(a, 0, v1, col, k); vert(c, u1, 0, col, k); vert(d, 0, 0, col, k); };
  const card = (p, r, u, w, h, col, k, v1) => { const e = (a, b) => [p[0] + r[0] * a + u[0] * b, p[1] + r[1] * a + u[1] * b, p[2] + r[2] * a + u[2] * b]; quad(e(-w, -h), e(w, -h), e(w, h), e(-w, h), col, k, 1, v1); };
  const BRASS = [1, .79, .24], WHITE = [1, 1, 1], UP = [0, 1, 0];
  const setLabel = t => { if (t === label) return; label = t; const c = tip.getContext('2d'); c.setTransform(2, 0, 0, 2, 0, 0); c.clearRect(0, 0, 512, 96); c.fillStyle = '#fff6e3'; c.strokeStyle = '#2d2a4a'; c.lineWidth = 6; c.beginPath(); c.roundRect(4, 4, 504, 88, 44); c.fill(); c.stroke(); c.fillStyle = '#2d2a4a'; c.font = '600 44px Fredoka,"Trebuchet MS",sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, 256, 50, 480); view.setSheet('tip', tip); };
  // ── Hands ──
  // Real fingers when the headset tracks them. With controllers: relaxed, pointing at something useful, pressing with the trigger, or a fist with the grip.
  const held = {}, fingers = new Float32Array(400), blend = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);
  const handOf = (frame, src, ray, dt) => {
    const left = src.handedness === 'left', G = rigMatrix();
    if (src.hand) {
      let ok = false; const names = [...src.hand.values()];
      if (frame.fillPoses) { try { ok = frame.fillPoses(names, space, fingers); } catch { ok = false; } } if (!ok) return null;
      const J = names.map((_, i) => HANDS.mulM(G, fingers.subarray(i * 16, i * 16 + 16))); return { bones: Object.assign(HANDS.bones(J, left), { left }), tip: [J[9][12], J[9][13], J[9][14]] };
    }
    if (!src.gamepad || src.targetRayMode !== 'tracked-pointer' || !ray) return null;
    const g = src.gripSpace && frame.getPose(src.gripSpace, space), m = g ? HANDS.mulM(G, g.transform.matrix) : ray.m, side = left ? -1 : 1, back = g ? [m[0] * side, m[1] * side, m[2] * side] : [ray.m[4], ray.m[5], ray.m[6]];
    const W = HANDS.frame(ray.d, [0, 1, 2].map(i => back[i] * .75 + ray.m[4 + i] * .65), [0, 0, 0]), k = [-.004 * side, .026, .078], b = src.gamepad.buttons, H = HANDS.POSES;
    for (let i = 0; i < 3; i++) W[12 + i] = m[12 + i] + W[i] * k[0] + W[4 + i] * k[1] + W[8 + i] * k[2];
    const busy = ['board', 'spot'].includes(ray.hit.kind) || ray.hit.kind === 'floor' && ray.hit.ok, want = ray.hit.kind === 'hose' ? H.fist : blend(blend(busy ? H.point : H.open, H.press, b[0]?.value || 0), H.fist, b[1]?.value || 0);
    const q = held[src.handedness] = held[src.handedness] ? blend(held[src.handedness], want, 1 - Math.exp(-16 * dt)) : want, J = HANDS.pose(q, W, left); return { bones: Object.assign(HANDS.bones(J, left), { left }), tip: [J[9][12], J[9][13], J[9][14]] };
  };
  const build = (rays, dark) => {
    V = []; const eye = [head.x, head.y, head.z], face = p => { const f = unit(sub(eye, p)), r = unit(cross(UP, f)); return [r, cross(f, r)]; };
    let hover = null; for (const r of rays) if (r.hit.kind === 'spot') hover = r.hit.spot;
    if (!slab && !game.ended()) for (let s = 0; s < SPOTS; s++) { const p = room.spotAt(s); if (!p) continue; const far = Math.hypot(...sub(p, eye)); if (far < .35) continue; const [r, u] = face(p), now = isNow(s), size = far * (hover === s ? .021 : now ? .018 : .012) * (now ? 1 + .12 * Math.sin(clock * 3.5) : 1); card(p, r, u, size, size, [...(now ? BRASS : WHITE), game.seen(s) ? .5 : .95], isRing(s) ? 3 : 4); if (hover === s) { setLabel(room.title(s)); const h = far * .022; card(along(p, u, -size - h * 1.6), r, u, h * 5.33, h, [1, 1, 1, 1], 2); } }
    // What to do right now, and how much is left, over the work itself.
    if (sign && !slab) { const p = sign.at, [r, u] = face(p); if (sign.text) { setLabel(sign.text); card(p, r, u, .42, .079, [1, 1, 1, 1], 2); }
      (sign.bars || []).forEach(([v, col], i) => { const m = along(p, u, -.125 - i * .055), w = .34; card(m, r, u, w + .012, .022, [.176, .165, .29, 1], 0); card(m, r, u, w, .013, [1, .965, .89, 1], 0); if (v > .004) card(along(m, r, -w * (1 - v)), r, u, w * v, .013, [...col, 1], 0); }); }
    if (slab && board.height) { const h = WIDE * board.height / board.W / 2, p = [slab.x, slab.y, slab.z]; card(p, slab.right, UP, WIDE / 2, h, [1, 1, 1, 1], 1, board.height / board.H);
      for (const r of rays) if (r.hit.kind === 'board' && r.hit.key) { const b = r.hit.key, s = WIDE / board.W, q = along(along(p, slab.right, (b.x + b.w / 2 - board.W / 2) * s), UP, (board.height / 2 - b.y - b.h / 2) * s); card(q, slab.right, UP, b.w * s / 2, b.h * s / 2, [1, 1, 1, .35], 0); } }
    for (const r of rays) {
      const { hit: h } = r, end = along(r.o, r.d, Math.min(h.t, 6)), w = unit(cross(r.d, sub(eye, r.o))).map(v => v * .0016), on = h.kind === 'spot' || h.kind === 'board' || h.kind === 'floor' && h.ok, a = [1, .92, .78, on ? .75 : .3], b = [1, .92, .78, on ? .35 : 0], s = r.tip ? along(r.tip, r.d, .012) : along(r.o, r.d, .06);
      if (h.kind === 'hose') continue;
      if (r.src.targetRayMode !== 'gaze') { const k = [sub(s, w), s.map((v, i) => v + w[i]), end.map((v, i) => v + w[i]), sub(end, w)]; for (const [i, c] of [[0, a], [1, a], [2, b], [0, a], [2, b], [3, b]]) vert(k[i], 0, 0, c, 0); }
      if (h.kind === 'board') card(end, slab.right, UP, .007, .007, [1, 1, 1, 1], 4);
      if (h.kind === 'floor') card([h.p[0], .012, h.p[2]], [1, 0, 0], [0, 0, -1], .2, .2, h.ok ? [...BRASS, .95] : [.7, .25, .2, .6], 3);
    }
    if (fade) { const a = dark; quad([-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0], [0, 0, 0, a], 5); }
    return new Float32Array(V);
  };

  // ── Every frame ──
  const tick = (time, frame) => {
    if (!session) return; session.requestAnimationFrame(tick);
    try { draw(time, frame); } catch (e) { console.error(e); if (session) game.failed(e); session?.end().catch(() => {}); }
  };
  const draw = (time, frame) => {
    frames++; const pose = frame.getViewerPose(space); if (!pose) { blind++; return; }
    const gap = before ? time - before : 14, dt = Math.min(.1, gap / 1000); before = time; clock += dt;
    const m = pose.transform.matrix, p = pose.transform.position; let f = [-m[8], -m[10]]; if (Math.abs(m[9]) > .92) { const s = Math.sign(m[9]); f = [m[4] * s, m[6] * s]; }
    head.rx = p.x; head.rz = p.z; head.ry = p.y; head.ryaw = Math.atan2(f[0], -f[1]);
    // Seated players get a little height, so the desk and posters sit where they should.
    if (fresh) { fresh = false; rig.y = !level ? 1.6 - p.y : p.y < 1.35 ? 1.5 - p.y : 0; stand(...home); if (game.panel() !== null) arrive(game.panel()); }
    const [hx, hz] = turned(p.x, p.z, rig.a); head.x = hx + rig.x; head.z = hz + rig.z; head.y = p.y + rig.y; head.yaw = head.ryaw + rig.a;
    if (fade) { fade.t += dt; if (fade.go && fade.t >= .14) { const go = fade.go; fade.go = null; go(); } if (fade.t > .34) fade = null; }
    const b = buttons(), moved = room.headset(head.x, head.z, head.yaw, b.fwd, b.side, dt), dx = moved.x - head.x, dz = moved.z - head.z; rig.x += dx; rig.z += dz; head.x += dx; head.z += dz; let parts = moved.parts;
    // Walking off leaves the panel behind.
    if (slab && !fade && !game.ended() && Math.hypot(slab.x - head.x, slab.z - head.z) > 2.2) game.close();
    const from = game.source(); if (!from) slab = null; else if (game.ended() && !slab) place(head.yaw, 1.15); if (from !== shown) { shown = from; dirty = true; }
    if (b.roll && board.canScroll && slab && board.scroll(b.roll * dt * 1100)) dirty = true;
    if (dirty) { dirty = false; board.draw(from); if (from) view.setSheet('board', board.el); }
    const rays = []; for (const src of session.inputSources) { const r = rayOf(frame, src); if (!r) continue; r.src = src; r.hit = aim(r); const k = src.handedness, touch = r.hit.key || (r.hit.kind === 'spot' ? r.hit.spot : null); const id = touch && touch.x !== undefined ? `${touch.x},${touch.y}` : touch; if (id !== hot[k]) { hot[k] = id; if (id !== null) try { src.gamepad?.hapticActuators?.[0]?.pulse?.(.25, 12); } catch {} } rays.push(r); }
    // A hose follows the hand that squeezed last, or the right one.
    if (game.working?.()) { const r = rays.find(r => r.src === holder) || rays.find(r => r.src.handedness === 'right') || rays[0], on = !!r && squeezed.has(r.src); for (const q of rays) q.hit = { t: 1.5, kind: q === r ? 'hose' : 'none' }; if (r) { parts = game.hold(r.o, r.d, on); if (on && frames % 6 === 0) try { r.src.gamepad?.hapticActuators?.[0]?.pulse?.(.35, 80); } catch {} } }
    sign = game.extra?.([head.x, head.y, head.z], dt, clock) || null;
    const hands = []; for (const src of session.inputSources) { const ray = rays.find(r => r.src === src), h = handOf(frame, src, ray, dt); if (h) { hands.push(h.bones); if (ray) ray.tip = h.tip; } }
    const dark = fade ? fade.t < .14 ? fade.t / .14 : Math.max(0, 1 - (fade.t - .14) / .2) : 0;
    const back = rigInverse(), G = rigMatrix(), eyes = [];
    for (const v of pose.views) { const a = layer.getViewport(v); if (!a || !a.width) continue; const e = view.mul(G, v.transform.matrix); eyes.push({ vp: view.mul(v.projectionMatrix, view.mul(v.transform.inverse.matrix, back)), eye: [e[12], e[13], e[14]], tall: a.height * v.projectionMatrix[5], x: a.x, y: a.y, w: a.width, h: a.height }); v.requestViewportScale?.(FINE[step]); }
    view.drawEyes(layer.framebuffer, eyes, parts, clock, build(rays, dark), step > 3, hands, 1 - dark, HANDS.TONES[game.tone()]);
    if (!drawn++) log('first picture drawn', { eyes: eyes.length, size: eyes[0] && `${eyes[0].w}x${eyes[0].h}`, height: +p.y.toFixed(2), graphicsError: view.gl.getError() });
    game.tick(time);
    // A line every ten seconds, and one for each long freeze.
    watch.n++; watch.t += gap; if (gap < 200) pace_ = pace_ ? pace_ * .97 + gap * .03 : gap; watch.worst = Math.max(watch.worst, gap); if (gap > 400) log('freeze', `${Math.round(gap)} ms`); if (watch.t > 10000) { log('running', { fps: Math.round(watch.n / watch.t * 1000), slowestMs: Math.round(watch.worst), detailStep: step }); watch = { t: 0, n: 0, worst: 0 }; }
    // If the headset can't keep its pace, draw slightly fewer pixels, then simpler shadows. The first seconds are busy with setting up, so they don't count.
    const pace = 1000 / (session.frameRate || 72); age += gap; if (gap < 200 && age > 6000) slow = gap > pace * 1.45 ? slow + 1 : Math.max(0, slow - .25); if (slow > 60 && step < 4) { slow = 0; steady = 0; step++; if (climbed) wall = step; climbed = false; log('drawing less to keep pace', { detailStep: step }); }
    // One busy moment should not cost quality for the whole visit: after ten calm seconds, try the finer level again, but not one that already failed twice.
    steady = gap < pace * 1.2 ? steady + gap : 0; if (steady > 10000) { steady = 0; if (climbed) climbed = false; else if (step > wall) { step--; slow = 0; climbed = true; } }
  };
  let shown = null;

  return {
    get on() { return !!session; }, arrive,
    // Takes the player somewhere, behind a short fade.
    go(x, z, yaw) { slab = null; jump(() => stand(x, z, yaw)); }, dirty() { dirty = true; }, get step() { return step; },
    // One line the player can read out if something looks wrong.
    picture: () => `Picture check: ${layer?.framebufferWidth}x${layer?.framebufferHeight}, ${Math.round(FINE[step] * 100)}% sharpness, ${pace_ ? Math.round(1000 / pace_) + ' frames a second' : 'measuring'}`, rig, head, board, get slab() { return slab; },
    // Everything slow happens here, before the button is offered. Once a session opens, the headset waits for our first picture.
    async prepare() { view.readyVR(); await view.gl.makeXRCompatible(); },
    async enter() {
      log('asking the browser for VR'); const asked = navigator.xr.requestSession('immersive-vr', { optionalFeatures: ['local-floor', 'hand-tracking'] }).catch(e => { if (e?.name !== 'NotSupportedError') throw e; log('refused, trying the plainest kind of VR', e); return navigator.xr.requestSession('immersive-vr'); });
      // Some pages never get an answer, so stop waiting rather than look frozen. A late session is closed again.
      let late = false; const s = await Promise.race([asked, new Promise((_, no) => setTimeout(() => { late = true; no(Object.assign(new Error('the browser gave no answer'), { name: 'NoAnswer' })); }, 20000))]).catch(e => { if (late) asked.then(x => x.end()).catch(() => {}); throw e; });
      log('VR session opened', { visible: s.visibilityState, rate: s.frameRate, mode: s.environmentBlendMode });
      let floor = true;
      try {
        // Browsers draw below the headset's real resolution unless asked. Go up to it, but only where the picture can shrink again if the pace drops.
        const full = XRWebGLLayer.getNativeFramebufferScaleFactor?.(s) || 1, scale = Math.max(1, Math.min(full, globalThis.XRView?.prototype?.requestViewportScale ? 1.4 : 1.1));
        layer = new XRWebGLLayer(s, view.gl, { antialias: true, alpha: false, depth: true, framebufferScaleFactor: scale }); // Foveation draws the top, bottom and sides of the view coarsely, and the edge of that shows as a line. Keep it off.
        if ('fixedFoveation' in layer) layer.fixedFoveation = 0;
        log('picture for the headset made', `${layer.framebufferWidth}x${layer.framebufferHeight}, smooth edges ${layer.antialias}, scale ${scale.toFixed(2)} of ${full.toFixed(2)}`); s.updateRenderState({ baseLayer: layer, depthNear: .05, depthFar: 30 }); space = await s.requestReferenceSpace('local-floor').catch(() => { floor = false; return s.requestReferenceSpace('local'); });
      log('floor found', floor ? 'local-floor' : 'local only'); } catch (e) { s.end().catch(() => {}); throw e; }
      frames = 0; blind = 0; drawn = 0; watch = { t: 0, n: 0, worst: 0 }; setTimeout(() => { if (session === s && !drawn) log('PROBLEM nothing drawn after 5 seconds', { frames, withoutHeadPosition: blind, visible: s.visibilityState }); }, 5000);
      session = s; level = floor; view.thrifty(true); before = 0; age = 0; fresh = true; slab = null; fade = null; shown = null; dirty = true; slow = 0; board.systemKeyboard = () => !!s.isSystemKeyboardSupported;
      watcher = new MutationObserver(() => { dirty = true; }); for (const id of ['panel', 'end']) watcher.observe(document.getElementById(id), { subtree: true, childList: true, attributes: true, characterData: true });
      document.addEventListener('input', mark, true); document.addEventListener('change', mark, true);
      document.body.classList.add('vr'); s.addEventListener('select', select); squeezed.clear(); holder = null; s.addEventListener('selectstart', e => { squeezed.add(e.inputSource); if (game.working?.()) holder = e.inputSource; }); s.addEventListener('selectend', e => squeezed.delete(e.inputSource)); s.addEventListener('inputsourceschange', () => log('controllers', [...s.inputSources].map(i => `${i.handedness} ${i.hand ? 'hand' : i.targetRayMode}`))); s.addEventListener('visibilitychange', () => { log('headset view is ' + s.visibilityState); }); s.addEventListener('visibilitychange', () => sound.pause(s.visibilityState === 'hidden'));
      s.addEventListener('end', () => { log('VR ended', { frames, drawn }); session = null; view.thrifty(false); watcher.disconnect(); document.removeEventListener('input', mark, true); document.removeEventListener('change', mark, true); document.body.classList.remove('vr'); sound.pause(false); game.left(); });
      s.requestAnimationFrame(tick); try { if (s.supportedFrameRates?.includes(72)) s.updateTargetFrameRate(72).catch(() => {}); } catch {}
    },
    leave() { return session?.end(); },
  };
  function mark() { dirty = true; }
}
