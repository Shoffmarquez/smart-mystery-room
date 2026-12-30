// Plays every fire with every extinguisher, without a screen, and stops the build when the rules or the wording have a mistake.
export async function checkFire(rulesText, engine, wasm) {
  const book = {}, openDrill = new Function(`${engine}\nreturn openDrill;`)(); new Function('RULES', rulesText)(r => Object.assign(book, r));
  const bad = [], need = (ok, what) => { if (!ok) bad.push(what); }, letters = book.classes.map(c => c.letter), n = book.fires.length; let played = 0;
  const texts = v => typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.values(v).flatMap(texts) : [];
  for (const t of texts(book)) need(t.trim() && t.length <= 330 && !/[{}\u2014]|undefined/.test(t), `check this text: ${t}`);
  need(n === 6 && book.tools.length === 6 && letters.length === 5, 'the hall has six fires, six extinguishers and room for five classes');
  for (const list of [book.clues, book.identify, book.after, ...Object.values(book.stories)]) need(list.length === n, 'every fire needs a clue, a hint, an ending and a story in each workplace');
  for (const [i, f] of book.fires.entries()) {
    need(letters.includes(f.cls), `fire ${i + 1} has no class`); need(f.grades.length === 6 && f.why.length === 6 && f.grades.filter(g => g === 3).length === 1, `fire ${i + 1} needs six grades with one best, and six reasons`);
    if (!f.leave) need(book.tools[f.grades.indexOf(3)].for.includes(f.cls), `fire ${i + 1}: the best extinguisher isn't labelled for Class ${f.cls}`);
    // Nothing may be dangerous on a fire that its own label promises to fight.
    if (!f.leave) book.tools.forEach((t, k) => need(!t.for.split(' ').includes(f.cls) || f.grades[k] > 1, `fire ${i + 1}: ${t.name} is labelled for it but doesn't work`));
  }
  const room = await openDrill(wasm, book); room.mesh();
  for (let f = 0; f < n; f++) for (let t = 0; t < 6; t++) {
    room.start(f); room.again(); need(room.take(t) && room.pull(), 'the steps must work in order'); let s = room.state(), time = 0; const o = [0, 1.4, -.3];
    while (s.phase === 3 && time < 30) { const x = Math.sin(time * 3) * s.base[0]; room.grip(o, [x - o[0], s.base[1] - o[1], s.base[2] - o[2]], true); room.headset(0, -.75, Math.PI, 0, 0, .02); s = room.state(); time += .02; }
    const g = book.fires[f].grades[t], want = g === 0 ? [5, 1] : g === 1 ? [5, 2] : book.fires[f].leave ? [5, 3] : [4, 0]; need(s.phase === want[0] && s.reason === want[1], `fire ${f + 1} with ${book.tools[t].name} ended wrongly (${s.phase}, ${s.reason})`); if (s.phase === 4) need(room.points(0) > 60, `fire ${f + 1} with ${book.tools[t].name} scores only ${room.points(0)}`); played++;
  }
  if (bad.length) { console.error(bad.join('\n')); throw new Error(`${bad.length} mistakes in the fire training`); }
  return played;
}
