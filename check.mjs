// Plays every scenario from start to finish without a screen, and stops the build when one has a mistake.
export async function check(content, engine, wasm) {
  const { BOOK, makeStory, openRoom } = new Function(`${content}\n${engine}\nreturn { BOOK, makeStory, openRoom };`)();
  const bad = [], need = (ok, where, what) => { if (!ok) bad.push(`${where}: ${what}`); }, say = (t, where, max = 900) => need(typeof t === 'string' && t.trim() && t.length <= max && !/[{}\u2014]|undefined/.test(t), where, `check this text: ${t}`);
  const Q = BOOK.questions, ids = BOOK.cases.map(c => c.id), roles = Q.role.options.map(o => o[0]), aims = Q.aim.options.map(o => o[0]);
  for (const r of roles) for (const [id] of Q.place.options[r]) need(ids.includes(id), 'questions', `no scenario called ${id}`);
  need(new Set(ids).size === ids.length, 'questions', 'two scenarios share a name');
  for (const c of BOOK.cases) {
    need(Q.place.options[c.role]?.some(o => o[0] === c.id), c.id, 'no answer opens it');
    const story = makeStory({ role: c.role, place: c.id, aim: 'speed', level: 'new', team: '' }), room = await openRoom(wasm, story), at = (s, i) => `${c.id}, puzzle ${s + 1}, choice ${i + 1}`;
    need(story.median > 9 && story.median < 100, c.id, 'the middle figure must have two digits'); need(new Set(c.screen.figures).size === 5, c.id, 'the five figures must differ');
    need(c.survey.rows.reduce((n, r) => n + r[1], 0) === 100, c.id, 'the survey must add up to 100'); need(c.survey.rows.every((r, i, all) => !i || r[1] <= all[i - 1][1]), c.id, 'the survey must start with the biggest'); need(c.icons.length === 3, c.id, 'three icons');
    [c.title, c.enter, c.short, c.when, c.ending, c.line, c.name, ...c.intro].forEach(t => say(t, c.id));
    for (let s = 0; s < 14; s++) { say(room.title(s), c.id, 60); say(room.note(s), c.id); }
    for (let s = 0; s < 5; s++) {
      for (let i = 0; i < room.groups(s); i++) {
        if (s === 1 && i) continue;
        const list = story.choices[s][i][1]; say(room.groupLabel(s, i), at(s, i), 80); need(list.length === room.options(s, i), at(s, i), `needs ${room.options(s, i)} options`); need(list.filter(o => o.length === 1).length === 1, at(s, i), 'needs exactly one right answer');
        list.forEach(o => { say(o[0], at(s, i), 70); if (o.length > 1) say(o[1], at(s, i), 330); });
      }
      need(room.submit(s) === 2, at(s, 0), 'should ask for every choice first');
      // Each wrong choice must be refused with its own reason.
      for (let i = 0; i < room.groups(s); i++) for (let o = 0; o < room.options(s, i); o++) {
        for (let k = 0; k < room.groups(s); k++) room.choose(s, k, story.right(s, k));
        if (o === story.right(s, i)) continue;
        room.choose(s, i, o); need(room.submit(s) === 0, at(s, i), `option ${o + 1} should be wrong`); say(room.feedback(s), at(s, i), 330);
      }
      say(room.hint(s), at(s, 0)); say(room.hint(s), at(s, 0)); say(story.plain(s), at(s, 0));
      for (let k = 0; k < room.groups(s); k++) room.choose(s, k, story.right(s, k));
      need(room.submit(s) === 1 && room.stage === s + 1, at(s, 0), 'the right answers must open it');
      [room.lesson(s), room.atWork(s), room.next(s), room.locked(s + 1), room.trueStory(s), room.page(s), room.objective(s)].forEach(t => say(t, at(s, 0)));
      say(room.note(8), c.id);
    }
    say(room.objective(5), c.id, 300); need(room.escape(), c.id, 'the door must open');
    c.example.forEach((t, f) => { say(t, c.id, 120); const v = room.judge(f, t); need(v.verdict === 6, c.id, `the door doubts its own example "${t}": ${v.advice}`); });
    if (c === BOOK.cases[0]) for (const r of roles) for (const a of aims) Q.examples[r][a].forEach((t, f) => { const v = room.judge(f, t); need(v.verdict === 6, `${r}, ${a}`, `the door doubts "${t}": ${v.advice}`); });
    room.mesh();
  }
  if (bad.length) { console.error(bad.join('\n')); throw new Error(`${bad.length} mistakes in the scenarios`); }
  return BOOK.cases;
}
