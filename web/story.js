// Holds a training's wording and turns one scenario plus the player's answers into the lines the game shows.
// The files in trainings/ call TRAINING, QUESTIONS and CASE to fill this book.
const BOOK = { training: null, questions: null, cases: [] };
const TRAINING = t => { BOOK.training = t; }, QUESTIONS = q => { BOOK.questions = q; }, CASE = c => { BOOK.cases.push(c); };
const findCase = id => BOOK.cases.find(c => c.id === id);

// Answers may come from a saved game or a link, so anything unknown falls back to something that works.
function cleanAnswers(a) {
  const q = BOOK.questions, c = a && findCase(a.place); if (!c) return null;
  const known = (list, v, other) => list.some(o => o[0] === v) ? v : other;
  return { role: known(q.role.options, a.role, c.role), place: c.id, aim: known(q.aim.options, a.aim, 'speed'), level: known(q.level.options, a.level, 'some'), team: String(a.team ?? '').trim().slice(0, 60) };
}

function makeStory(answers) {
  const t = BOOK.training, c = findCase(answers.place), sorted = [...c.screen.figures].sort((a, b) => a - b), n = sorted[2];
  const worst = c.screen.days[c.screen.figures.indexOf(sorted[4])], missed = new Set();
  const fill = s => String(s ?? '').replace(/\{(\w+)\}/g, (m, k) => ({ n, verb: c.verb, worst, sorted: sorted.slice(0, 4).join(', ') + ' and ' + sorted[4], report: c.report.name, survey: c.survey.name, reportname: c.report.name.toLowerCase(), surveyname: c.survey.name.toLowerCase() })[k] ?? m);
  // Every choice as [label, options]. The safe's second and third choices are the digits of its code.
  const choices = [c.S, [[c.M[0], c.M[1]], [c.M[2]], ['Second digit']], c.A, c.R, c.T];
  const right = (s, i) => s === 1 && i ? (i === 1 ? n / 10 | 0 : n % 10) : choices[s][i][1].findIndex(o => o.length === 1);
  const clue = {
    6: () => `${c.cards.who}\n${c.cards.say.map(v => `"${v}"`).join('\n')}`,
    7: stage => stage ? c.board.after : c.board.before,
    8: stage => stage ? `${c.screen.title}: ${c.screen.days.map((d, i) => `${d} ${c.screen.figures[i]}`).join(', ')}.\nA note is taped underneath: "${t.median}"\n${c.screen.joke}` : t.dark,
    9: () => `${c.report.test}.\nResult: ${c.report.big}. ${c.report.sub}\n${c.report.limit}\n${c.report.joke}`,
    10: () => `${c.survey.title}\n${c.survey.rows.map(r => `${r[0]} ${r[1]}%`).join('\n')}\n${c.survey.joke}`,
    11: () => `${c.plan.dates.map(d => `${d[0]}: ${d[1].replace(/\.$/, '')}.`).join('\n')}\n${c.plan.joke}`,
    12: () => t.bookcase, 13: () => c.photo.text,
  };
  const extra = { 1: c.hints[1], 0: c.hints[0], 3: c.hints[2], 4: c.hints[3] };
  return {
    c, answers, median: n, choices, right,
    title: s => fill(t.spots[s]), note: (s, stage) => s < 6 ? t.ask[s] : fill(clue[s](stage)), groupLabel: (s, i) => choices[s][i][0], option: (s, i, o) => choices[s][i][1][o][0],
    whyNot(s, i, o) {
      // Players who know SMART already get one try without an explanation.
      if (answers.level === 'sure' && !missed.has(s)) { missed.add(s); return `Not yet. Look again at "${choices[s][i][0]}" The next try comes with an explanation.`; }
      return s === 1 && i ? fill(t.codeWrong) : choices[s][i][1][o][1];
    },
    hint: (s, level) => fill(t.hints[s][level - 1] ?? extra[s]), firstHint: s => fill(t.hints[s][0] ?? extra[s]),
    plain: s => answers.level === 'new' ? t.plain[s] : '', lesson: s => fill(t.lessons[s]), atWork: s => t.atWork[answers.role][s], letter: s => t.letters[s], next: s => t.next[s], locked: s => t.locked[s],
    objective: s => fill(c.steps[s]), field: f => t.fields[f], example: f => c.example[f], idea: f => BOOK.questions.examples[answers.role][answers.aim][f], story: s => t.stories[s], page: s => t.pages[s], doorText: t.door,
    team: answers.team || 'the team',
    // Paints the room's shapes in the scenario's colours. Each entry is a colour from scene.blood, its material, and the new colour.
    colours: () => { const l = c.look; return [[[.17, .50, .47], 3, l.wall], [[.85, .27, .18], 36, l.cloth], [[.80, .22, .08], 9, l.chair], [[.09, .27, .55], 33, l.safe], [[.95, .56, .12], 33, l.drawer], [[.80, .42, .06], 33, l.drawer?.map(v => v * .8)]].filter(e => e[2]); },
  };
}
