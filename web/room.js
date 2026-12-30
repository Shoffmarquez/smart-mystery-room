// Loads the Blood module and hides its memory handling behind plain functions.
async function openRoom(bytes, story) {
  const { instance } = await WebAssembly.instantiate(bytes, {});
  const x = instance.exports;
  x.__wasm_call_ctors?.();
  const need = n => { const p = x.blood_alloc(n, 16) >>> 0; if (!p) throw new Error('out of memory'); return p; };
  const size = x.sr_game_size(), g = need(size), TEXT = 4096, text = need(TEXT), typed = need(TEXT), len = need(16);
  const cam = need(80), PARTS = 27, parts = need(PARTS * 80), ranges = need(PARTS * 8), spot = need(16);
  const f32 = (p, n) => new Float32Array(x.memory.buffer, p, n);
  const u8 = (p, n) => new Uint8Array(x.memory.buffer, p, n);
  const read = n => new TextDecoder().decode(u8(text, n));
  // A Game is only plain numbers, so zeroed bytes are a valid starting point for sr_new.
  u8(g, size).fill(0);
  // The rules start from the scenario's answers.
  const setUp = () => {
    x.sr_new(g); x.sr_theme(g, story.c.look.theme);
    for (let s = 0; s < 5; s++) for (let i = 0; i < x.sr_groups(s); i++) if (!x.sr_key(g, s, i, story.right(s, i))) throw new Error(`scenario ${story.c.id}: puzzle ${s + 1} has no right answer for choice ${i + 1}`);
  };
  setUp();
  return {
    PARTS,
    story, reset: setUp,
    mesh() {
      const cap = 3000000, p = need(cap * 4), n = x.sr_build(p, cap, ranges, PARTS * 2, story.c.look.theme) >>> 0;
      if (n > cap) throw new Error('room too large');
      const out = { verts: f32(p, n).slice(), ranges: new Uint32Array(x.memory.buffer, ranges, PARTS * 2).slice() };
      x.blood_free(p, cap * 4);
      const v = out.verts, near = (a, b) => Math.abs(a - b) < .001, paints = story.colours();
      if (paints.length) for (let i = 6; i < v.length; i += 12) for (const [from, m, to] of paints) if (v[i + 5] === m && near(v[i], from[0]) && near(v[i + 1], from[1]) && near(v[i + 2], from[2])) { v[i] = to[0]; v[i + 1] = to[1]; v[i + 2] = to[2]; break; }
      return out;
    },
    frame(fwd, side, dt, aspect, sx, sy) {
      x.sr_frame(g, fwd, side, dt, aspect, sx, sy, cam, 20, parts, PARTS * 20);
      return { cam: f32(cam, 20), parts: f32(parts, PARTS * 20) };
    },
    look: (dx, dy) => x.sr_look(g, dx, dy),
    pick: (a, b) => x.sr_pick(g, a, b), tap: (a, b) => x.sr_tap(g, a, b),
    headset(px, pz, yaw, fwd, side, dt) { x.sr_headset(g, px, pz, yaw, fwd, side, dt, spot, 2, parts, PARTS * 20); const [ax, az] = f32(spot, 2); return { x: ax, z: az, parts: f32(parts, PARTS * 20) }; },
    aim: (o, d) => x.sr_aim(g, ...o, ...d), free: (px, pz) => x.sr_free(g, px, pz) === 1, stand(s) { x.sr_stand(s, spot, 3); return [...f32(spot, 3)]; },
    focus: s => x.sr_focus(g, s) === 1, leave: () => x.sr_leave(g),
    choose: (s, i, o) => x.sr_choose(g, s, i, o) === 1, submit: s => x.sr_submit(g, s),
    restore: s => x.sr_restore(g, s), escape: () => x.sr_escape(g) === 1,
    get stage() { return x.sr_get(g, 0); }, get focused() { return x.sr_get(g, 1); },
    get tries() { return x.sr_get(g, 3); }, get hints() { return x.sr_get(g, 4); },
    chosen: (s, i) => x.sr_get(g, 10 + s * 3 + i),
    groups: s => x.sr_groups(s), options: (s, i) => x.sr_options(s, i), reading: d => story.c.screen.figures[d],
    spotAt(s) { return x.sr_spot(g, s, spot, 3) ? f32(spot, 3) : null; },
    title: story.title, note: s => story.note(s, x.sr_get(g, 0)), groupLabel: story.groupLabel, option: story.option,
    feedback(s) { const i = x.sr_wrong(g, s); return i === 99 ? '' : story.whyNot(s, i, x.sr_get(g, 10 + s * 3 + i)); }, hint: s => story.hint(s, x.sr_hint(g, s)),
    lesson: story.lesson, atWork: story.atWork, letter: story.letter, next: story.next, locked: story.locked, objective: story.objective, field: story.field, example: story.example, trueStory: story.story, page: story.page,
    judge(f, value) {
      let b = new TextEncoder().encode(value.slice(0, 1000));
      u8(typed, TEXT).set(b.subarray(0, TEXT));
      const verdict = x.sr_judge(f, typed, Math.min(b.length, TEXT), text, TEXT, len);
      return { verdict, advice: read(new Uint32Array(x.memory.buffer, len, 1)[0]) };
    },
  };
}
