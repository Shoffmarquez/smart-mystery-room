// Loads the Blood module for the fire training and hides its memory handling behind plain functions.
const PHASE = { LOOKING: 0, CHOOSING: 1, PULLING: 2, FIGHTING: 3, OUT: 4, FAILED: 5, LEFT: 6 };
async function openDrill(bytes, rules) {
  const { instance } = await WebAssembly.instantiate(bytes, {}), x = instance.exports; x.__wasm_call_ctors?.();
  const need = n => { const p = x.blood_alloc(n, 16) >>> 0; if (!p) throw new Error('out of memory'); return p; };
  const size = x.sr_d_size(), g = need(size), PARTS = 51, cam = need(80), parts = need(PARTS * 80), ranges = need(PARTS * 8), out = need(200), spot = need(16);
  const f32 = (p, n) => new Float32Array(x.memory.buffer, p, n);
  new Uint8Array(x.memory.buffer, g, size).fill(0);
  // The country's rules decide what each extinguisher does to each fire: 0 dangerous, 1 useless, 2 works, 3 best.
  const setUp = () => { x.sr_d_new(g); rules.fires.forEach((f, i) => f.grades.forEach((v, t) => { if (!x.sr_d_rule(g, i, t, v)) throw new Error(`fire ${i + 1} has a bad grade for extinguisher ${t + 1}`); })); };
  setUp();
  const POSTERS = { 9: 'How to use one: PASS', 10: 'Classes of fire', 11: 'What goes on what', 12: 'Fight it or leave?' };
  const room = {
    PARTS, reset: setUp, spots: 13, home: [0, -1.3, Math.PI],
    mesh() {
      const cap = 3000000, p = need(cap * 4), n = x.sr_d_build(p, cap, ranges, PARTS * 2) >>> 0; if (n > cap) throw new Error('hall too large');
      const verts = f32(p, n).slice(), out = { verts, ranges: new Uint32Array(x.memory.buffer, ranges, PARTS * 2).slice() }; x.blood_free(p, cap * 4);
      // The hall is the same building as the first training's office, painted for its own job.
      const near = (a, b) => Math.abs(a - b) < .001, paints = [[[.17, .50, .47], 3, [.20, .33, .44]]];
      for (let i = 6; i < verts.length; i += 12) for (const [a, m, b] of paints) if (verts[i + 5] === m && near(verts[i], a[0]) && near(verts[i + 1], a[1]) && near(verts[i + 2], a[2])) { verts[i] = b[0]; verts[i + 1] = b[1]; verts[i + 2] = b[2]; }
      return out;
    },
    frame(fwd, side, dt, aspect, sx, sy) { x.sr_d_frame(g, fwd, side, dt, aspect, sx, sy, cam, 20, parts, PARTS * 20); return { cam: f32(cam, 20), parts: f32(parts, PARTS * 20) }; },
    headset(px, pz, yaw, fwd, side, dt) { x.sr_d_headset(g, px, pz, yaw, fwd, side, dt, spot, 2, parts, PARTS * 20); const [ax, az] = f32(spot, 2); return { x: ax, z: az, parts: f32(parts, PARTS * 20) }; },
    look: (dx, dy) => x.sr_d_look(g, dx, dy), pick: (a, b) => x.sr_d_pick(g, a, b), tap: (a, b) => x.sr_d_tap(g, a, b),
    aim: (o, d) => x.sr_d_aim(g, ...o, ...d), free: (px, pz) => x.sr_d_free(g, px, pz) === 1, stand(s) { x.sr_d_stand(s, spot, 3); return [...f32(spot, 3)]; },
    focus: s => x.sr_d_focus(g, s) === 1, leave: () => x.sr_d_leave(g), spotAt(s) { return x.sr_d_spot(g, s, spot, 3) ? [...f32(spot, 3)] : null; },
    start: f => x.sr_d_start(g, f) === 1, take: t => x.sr_d_take(g, t) === 1, again: () => x.sr_d_do(g, 1), pull: () => x.sr_d_do(g, 2) === 1, walkOut: () => x.sr_d_do(g, 3),
    // Where the player aims, from a point on the screen or from a hand, and whether the lever is squeezed.
    point: (a, b, on) => x.sr_d_point(g, a, b, on ? 1 : 0), grip(o, d, on) { x.sr_d_grip(g, ...o, ...d, on ? 1 : 0, parts, PARTS * 20); return f32(parts, PARTS * 20); },
    points: misses => x.sr_d_points(g, misses),
    state() {
      x.sr_d_state(g, out, 48); const s = Array.from(f32(out, 48)), v = i => s.slice(i, i + 3);
      return { phase: s[0], fire: s[1], tool: s[2], reason: s[3], charge: s[4], burning: s[5], since: s[6], on: s[7] > 0, sweeps: s[8], sprayed: s[9], onBase: s[10], tooHigh: s[11], grade: s[12], fury: s[13], rise: s[14], reach: s[15], nozzle: v(16), hit: v(19), hold: v(22), base: v(25), heat: s.slice(28, 35), steam: s.slice(35, 42), turn: s[42], pin: s[43] };
    },
    title(s) { return s < 6 ? rules.tools[s].name : s === 6 ? 'The fire' : s === 7 ? 'The way out' : s === 8 ? 'Pull the pin' : POSTERS[s]; },
    // Whether a hand is close enough to grab the pin.
    reach(o) { const p = room.spotAt(8); return p && Math.hypot(p[0] - o[0], p[1] - o[1], p[2] - o[2]) < .17 ? 8 : -1; },
    ring: s => s === 6 || s === 8,
    now(s) { const p = room.state().phase; return p === 0 ? s === 6 : p === 1 ? s < 6 : p === 2 && s === 8; },
  };
  return room;
}
