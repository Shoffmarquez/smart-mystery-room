// Runs the fire extinguisher training: the questions, the panels, aiming and squeezing, and the score.
const RULEBOOK = {}, RULES = r => Object.assign(RULEBOOK, r), NOBODY = 99, FIGHT_VIEW = 15, RACK_VIEW = 13;
const ANSWERS = 'fire-room-answers', SAVE = 'fire-room-1', STEPS = [['P', 'Pull', 'Pull the pin. It locks the lever so nobody sets it off by accident.'], ['A', 'Aim', 'Aim low, at the base of the fire. The flames are only the top of it, and spray goes straight through them.'], ['S', 'Squeeze', 'Squeeze the lever, slowly and evenly. Let go and the spray stops.'], ['S', 'Sweep', 'Sweep from side to side across the base until all of it is out. Then keep watching it.']];
const QUESTIONS = [
  { id: 'place', ask: 'Where do you work?', why: 'The six fires will happen somewhere you know.', options: [['office', 'Office, clinic or school', 'Printer rooms, server rooms, a canteen'], ['service', 'Restaurant, hotel or shop', 'Kitchens, storerooms, delivery areas'], ['site', 'Factory, warehouse or building site', 'Plant rooms, machine shops, a camp kitchen']] },
  { id: 'level', ask: 'Have you used a fire extinguisher before?', why: 'This sets how much help you get.', options: [['new', 'Never', 'You get examples for each class, and a tip at every step'], ['some', 'I had training once', 'Tips only when something goes wrong'], ['sure', 'I train other people', 'No examples, and almost no tips']] }];

async function start() {
  const rules = RULEBOOK, classOf = f => rules.classes.find(c => c.letter === rules.fires[f].cls), COUNT = rules.fires.length, rest = $('intro-text').nextElementSibling;
  if (phone.ask) { afterCrash(rest, $('change')); return; }
  const clean = a => a && QUESTIONS.every(q => q.options.some(o => o[0] === a[q.id])) ? a : null;
  const askPlayer = () => new Promise(done => {
    const box = $('ask'), a = {}; $('intro').hidden = true; box.hidden = false;
    const show = at => {
      const q = QUESTIONS[at], title = el('h1', { textContent: q.ask, tabIndex: -1 }), foot = el('div', { className: 'row' }); if (at) foot.append(el('button', { type: 'button', className: 'quiet', textContent: 'Back', onclick: () => show(at - 1) })); foot.append(el('a', { href: '../', textContent: 'All trainings' }));
      box.replaceChildren(el('p', { className: 'step', textContent: `Fire extinguishers: question ${at + 1} of ${QUESTIONS.length}` }), title, el('p', { textContent: q.why }), el('div', { className: 'answers' }, ...q.options.map(([v, label, more]) => el('button', { type: 'button', className: 'answer', onclick: () => { a[q.id] = v; if (at + 1 < QUESTIONS.length) return show(at + 1); keep(ANSWERS, a); box.hidden = true; $('intro').hidden = false; done(a); } }, el('b', { textContent: label }), el('span', { textContent: more })))), foot);
      box.scrollTop = 0; title.focus({ preventScroll: true });
    };
    show(0);
  });
  const answers = clean(kept(ANSWERS)) || await askPlayer(), story = f => rules.stories[answers.place][f];
  $('change').onclick = $('end-change').onclick = () => { keep(ANSWERS, null); keep(SAVE, null); location.reload(); };
  $('intro-text').textContent = 'Six fires, one rack of extinguishers and nobody watching. For each fire, work out what is burning, choose what to fight it with, and put it out by hand.';
  rest.textContent = 'One of the six is a fire you should walk away from. The game won\u2019t tell you which.'; $('enter').textContent = 'Start the practice';
  $('intro-place').textContent = `Rules and emergency number: ${rules.country}. Your fires: ${QUESTIONS[0].options.find(o => o[0] === answers.place)[1].toLowerCase()}.`;
  let room, view;
  try {
    log('step 1: page loaded', answers); room = await openDrill(Uint8Array.from(atob(window.ROOM_WASM), c => c.charCodeAt(0)), rules);
    log('step 2: game code ready'); const mesh = room.mesh(); log('step 3: hall built', { numbers: mesh.verts.length });
    view = (SIMPLE ? makePlainRenderer : makeRenderer)($('scene'), mesh, room.PARTS);
  } catch (e) { console.error(e); log('ERROR starting the game', e); }
  if (!room || !view) { $('intro-text').textContent = 'This game needs 3D graphics (WebGL 2), and this browser has them switched off or missing. Try a current version of Chrome, Edge, Firefox or Safari.'; $('enter').hidden = true; return; }
  log('step 4: graphics ready');
  await Promise.race([Promise.all(['400 60px Archivo', '600 60px Archivo', '700 60px Archivo', '800 60px Archivo', '900 60px Archivo'].map(f => document.fonts.load(f))).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);

  // ── Where the player is in the training ──
  let vr = null, playing = false, ended = false, panel = null, phase = 0, shown = false, tone = 0, aimed = false, wary = 0, quiet = 0, before = performance.now();
  const seen = new Set(), effects = makeEffects(SIMPLE || HEADSET), fresh = () => ({ fire: 0, known: false, misses: 0, cost: 0, results: [] });
  let run = fresh(), s = room.state(); try { tone = (localStorage.getItem('smart-room-gloves') ?? 0) % HANDS.TONES.length || 0; } catch {}
  const old = kept(SAVE), resumable = old?.place === answers.place && Array.isArray(old.results) && old.results.length > 0 && old.results.length < COUNT;
  if (resumable) { $('enter').textContent = `Carry on with fire ${old.results.length + 1}`; $('fresh').hidden = false; }
  const save = () => keep(SAVE, { place: answers.place, results: run.results }), working = () => playing && !ended && s.phase === PHASE.FIGHTING;
  const total = () => run.results.reduce((n, r) => n + r.points, 0), stars = n => '\u2605'.repeat(n >= 90 ? 3 : n >= 70 ? 2 : n >= 40 ? 1 : 0).padEnd(3, '\u2606');
  const say = t => el('p', { textContent: t }), button = (t, go, soft) => el('button', { type: 'button', textContent: t, className: soft ? 'quiet' : '', onclick: go }), row = (...b) => el('div', { className: 'row' }, ...b), box = (title, ...texts) => el('div', { className: 'work' }, el('b', { textContent: title }), ...texts.map(say));

  const lightFire = f => { run.fire = f; run.known = false; run.misses = run.cost = 0; effects.clear(); room.start(f); s = room.state(); phase = s.phase; shown = false; sound.play('bell'); setTimeout(() => sound.play('whoosh'), 1100); refresh(); };
  const nextFire = () => { closePanel(); if (run.fire + 1 >= COUNT) return finish(); lightFire(run.fire + 1); if (vr?.on) vr.go(...room.home); else room.focus(14); };
  const retry = () => { closePanel(); effects.clear(); room.again(); shown = false; aimed = false; if (vr?.on) vr.go(1.5, -.95, Math.PI / 2); else room.focus(RACK_VIEW); refresh(); };
  const putBack = () => { if (s.sprayed > 0) run.cost += 10; log('put it back', { tool: s.tool, sprayed: +s.sprayed.toFixed(1) }); retry(); };
  const take = t => { closePanel(); if (!room.take(t)) return; aimed = false; quiet = 0; log('took', rules.tools[t].name); sound.play('click'); if (vr?.on) vr.go(0, -.75, Math.PI); else room.focus(FIGHT_VIEW); refresh(); };
  const pull = () => { if (!room.pull()) return; sound.play('pin'); wary = 0; cursor[0] = 0; cursor[1] = .05; press = false; refresh(); };
  const leaveHall = () => { closePanel(); room.walkOut(); sound.play('creak'); if (!vr?.on) room.focus(14); };

  // ── The letters P, A, S, S along the top ──
  const lamps = STEPS.map(([t, name], i) => { const b = button(t, () => openPanel(-10 - i)); b.className = ''; b.setAttribute('aria-label', name); $('letters').append(b); return b; });
  const lit = () => [s.pin > 0, aimed, s.sprayed > .4, s.sweeps > 2];
  const refresh = () => {
    s = room.state(); const on = s.phase >= PHASE.PULLING && s.phase < PHASE.LEFT ? lit() : [false, false, false, false], now = s.phase === PHASE.PULLING || s.phase === PHASE.FIGHTING ? on.indexOf(false) : -1;
    lamps.forEach((b, i) => { const c = on[i] ? 'lit' : i === now ? 'now' : ''; if (b.className !== c) b.className = c; });
    const step = ['Look at the fire', 'Choose an extinguisher', '', '', 'It\u2019s out', '', ''][s.phase], t = playing ? `Fire ${run.fire + 1} of ${COUNT}${step ? ': ' + step.toLowerCase() : ''}` : ''; if ($('goal').textContent !== t) $('goal').textContent = t;
  };

  // ── Panels ──
  const body = $('panel-body'), heading = t => { $('panel-title').textContent = t; };
  const closePanel = () => { if (panel === null) return; panel = null; $('panel').hidden = true; document.body.classList.remove('paneled'); room.leave(); $('scene').focus({ preventScroll: true }); };
  const openPanel = spot => {
    if (spot === 8) return pull();
    if (working()) { if (spot < 0) putBack(); return; }
    panel = spot; $('help').classList.add('gone'); body.replaceChildren(); $('panel').hidden = false; document.body.classList.add('paneled'); if (spot >= 0) seen.add(spot);
    if (spot === -20) result(); else if (spot === -3) vrHelp(); else if (spot === -2) guide(); else if (spot <= -10) letter(-10 - spot);
    else if (spot < 6) toolCard(spot); else if (spot === 6) fireCard(); else if (spot === 7) exitCard(); else poster(spot);
    body.scrollTop = 0; if (vr?.on) vr.arrive(spot); else $('panel-title').focus({ preventScroll: true });
  };
  const letter = i => { heading(`${STEPS[i][0]} is for ${STEPS[i][1].toLowerCase()}`); body.append(say(STEPS[i][2]), row(button('Back', closePanel))); };

  const fireCard = () => {
    const f = run.fire, [name, text] = story(f); heading(name); body.append(say(text), el('p', { className: 'clue', textContent: rules.clues[f] }));
    if (run.known) return identified();
    const form = el('form'), feedback = el('p', { className: 'feedback', role: 'status' }), set = el('fieldset', {}, el('legend', { textContent: 'What class of fire is it?' })); let choice = null;
    for (const c of rules.classes) { const r = el('input', { type: 'radio', name: 'class', id: 'class-' + c.letter }); r.onchange = () => { choice = c.letter; feedback.textContent = ''; sound.play('click'); }; set.append(el('label', { htmlFor: r.id }, r, el('span', { textContent: `${c.letter}: ${c.name}` }))); }
    if (answers.level === 'new') body.append(el('div', { className: 'work' }, el('b', { textContent: 'The five classes' }), ...rules.classes.map(c => say(`${c.letter}: ${c.what}`))));
    form.append(set, feedback, row(el('button', { type: 'submit', textContent: 'That\u2019s my answer' })));
    form.onsubmit = e => {
      e.preventDefault(); feedback.className = 'feedback';
      if (choice === classOf(f).letter) { run.known = true; room.again(); sound.play('solve'); log('class found', { fire: f, misses: run.misses }); refresh(); body.replaceChildren(); identified(); body.scrollTop = 0; return; }
      if (choice) { run.misses++; const c = rules.classes.find(c => c.letter === choice); feedback.textContent = `Not Class ${choice}. That\u2019s for ${c.name[0].toLowerCase() + c.name.slice(1)}. ${rules.identify[f]}`; } else feedback.textContent = 'Choose a class first.';
      sound.play('wrong'); feedback.scrollIntoView({ block: 'nearest' });
    };
    body.append(form);
  };
  const identified = () => {
    const f = run.fire, c = classOf(f); body.append(el('p', { className: 'big', textContent: `Class ${c.letter}` }), say(`${c.name}. ${rules.identify[f]}`), box('Fight it only if all of this is true', ...rules.before), say('If anything on that list is missing, leave, close the door behind you and call ' + rules.number + '.'),
      row(button('Go to the extinguishers', () => { closePanel(); if (vr?.on) vr.go(1.5, -.95, Math.PI / 2); else room.focus(RACK_VIEW); }), button(`Leave and call ${rules.number}`, leaveHall, true)));
  };
  const toolCard = t => {
    const k = rules.tools[t]; heading(k.name); body.append(el('p', { className: 'big', textContent: `For Class ${k.for.split(' ').join(', ').replace(/, (\w)$/, ' and $1')}` }), say(k.good), el('p', { className: 'clue', textContent: k.never }), say(`Its band is ${k.bandName}. ${rules.colours}`));
    if (s.phase === PHASE.CHOOSING && run.known) body.append(row(button('Take this one', () => take(t)), button('Keep looking', () => { closePanel(); if (!vr?.on) room.focus(RACK_VIEW); }, true))); else body.append(el('p', { className: 'next', textContent: 'Look at the fire first. What\u2019s burning decides which one you need.' }));
  };
  const exitCard = () => { heading('The way out'); body.append(say(`Leaving is always allowed. Warn everyone, close the door behind you, and call ${rules.service} on ${rules.number} from outside. Tell them if there are gas cylinders inside.`), row(button(`Leave and call ${rules.number}`, leaveHall), button('Stay', closePanel, true))); };
  const classes = () => [...rules.classes.map(c => box(`${c.letter}: ${c.name}`, c.what)), el('p', { className: 'clue', textContent: rules.labels })];
  const kinds = () => rules.tools.map(t => box(`${t.name}: Class ${t.for.split(' ').join(', ')}`, t.good, t.never));
  const steps = () => STEPS.map(([t, name, text]) => box(`${t}: ${name}`, text));
  const poster = spot => { heading(room.title(spot)); body.append(...(spot === 9 ? steps() : spot === 10 ? classes() : spot === 11 ? kinds() : [box('Fight it only if all of this is true', ...rules.before), say(`If anything is missing, or the fire grows, or the extinguisher runs out: leave, close the door and call ${rules.number}.`)])); };
  const guide = () => { heading('Field guide'); body.append(el('h3', { textContent: 'PASS' }), ...steps(), el('h3', { textContent: 'Classes of fire' }), ...classes(), el('h3', { textContent: 'Extinguishers' }), ...kinds()); };

  // ── After each fire ──
  const record = points => { run.results[run.fire] = { points, tool: s.tool, left: s.phase === PHASE.LEFT }; save(); };
  const onward = () => button(run.fire + 1 < COUNT ? 'Next fire' : 'See how I did', nextFire);
  const result = () => {
    const f = run.fire, why = rules.fires[f].why, leave = rules.fires[f].leave, best = rules.fires[f].grades.indexOf(3), pts = Math.max(20, room.points(run.misses) - run.cost);
    if (s.phase === PHASE.OUT) {
      record(pts); heading('It\u2019s out'); const on = Math.round(100 * Math.min(1, s.onBase / Math.max(.1, s.sprayed)));
      body.append(el('p', { className: 'big', textContent: `${stars(pts)}  ${pts} points` }), say(why[s.tool])); if (s.grade < 3) body.append(box(`Better still: ${rules.tools[best].name.toLowerCase()}`, why[best]));
      body.append(el('blockquote', {}, el('b', { textContent: 'Your technique' }), say(`${on}% of your spray reached the base. ${on > 80 ? 'That\u2019s good aim.' : 'Aim lower next time: the rest went over the fire.'}`), say(`You used ${Math.round(100 - s.charge * 100)}% of the extinguisher. A real one also lasts only seconds, so make each sweep count.`)),
        box('Before you go', rules.after[f], 'Back away facing the fire. Never turn your back on it.', 'Tell the fire service, even if it looks finished, and have the extinguisher refilled after any use.'), row(onward()));
    } else if (s.phase === PHASE.LEFT) {
      if (leave) { record(pts); heading('Right decision'); body.append(el('p', { className: 'big', textContent: `${stars(pts)}  ${pts} points` }), say('You left this one, and that was the answer. If someone puts out a burning gas leak, the gas keeps coming, fills the room and finds a spark.'), say(rules.after[f]), box(`What to tell ${rules.service} on ${rules.number}`, 'Where you are, that a gas cylinder is burning, and whether anyone is still inside.', 'Keep everyone well away. A heated cylinder can burst.'), row(onward())); }
      else { heading('You left'); body.append(say(`In real life nobody can blame you for that. Leaving and calling ${rules.number} is always a safe choice.`), say('Here the fire was small, the alarm was on and the exit was behind you, so it\u2019s a good one to practise on.'), row(button('Go back in', retry), button('Skip this fire', () => { record(0); nextFire(); }, true))); }
    } else {
      const gas = s.reason === 3, flared = s.reason === 1; heading(gas ? 'The flame went out. The gas didn\u2019t.' : flared ? 'That made it worse' : 'Empty, and still burning');
      const clumsy = s.grade > 1 && !leave; body.append(say(clumsy ? `${rules.tools[s.tool].name} was a sensible choice. The aim let it down.` : why[s.tool]));
      if (clumsy) body.append(el('p', { className: 'clue', textContent: s.tooHigh > s.sprayed * .35 ? 'Most of your spray went over the base and through the flames. Aim lower, where the fire meets what\u2019s burning.' : s.sweeps < 4 ? 'You held it on one spot. The rest kept burning and lit that spot again. Sweep across the whole base, end to end.' : 'You stopped before all of it was out. Keep sweeping until there\u2019s no flame left.' }));
      if (leave) body.append(say('Gas fires are for the fire service. The only safe move here is to stop the gas, and the valve is inside the flame.'));
      body.append(box('In real life, this is when you leave', `Get out, close the door behind you and call ${rules.number}. Don\u2019t go back for a second extinguisher.`), row(button('Try again', retry)));
    }
  };
  const finish = () => {
    ended = true; panel = null; $('panel').hidden = true; document.body.classList.remove('paneled'); document.body.classList.add('leaving'); sound.play('party'); const n = total(), top = COUNT * 100;
    $('end-title').textContent = n >= top * .85 ? 'You\u2019d be good to have around' : n >= top * .6 ? 'Six fires, and you\u2019re still here' : 'Worth another round'; $('score').textContent = `${n} of ${top} points`;
    $('mine').replaceChildren(...run.results.map((r, f) => el('div', {}, el('dt', { textContent: rules.fires[f].cls }), el('dd', { textContent: `${story(f)[0]}: ${r.points} points\n${r.left ? r.points ? `Left it and called ${rules.number}` : 'Skipped' : rules.tools[r.tool].name}${!r.left && !rules.fires[f].leave && rules.fires[f].grades[r.tool] < 3 ? `. Best choice: ${rules.tools[rules.fires[f].grades.indexOf(3)].name.toLowerCase()}` : ''}` }))));
    $('end').hidden = false; $('end-title').focus(); keep(SAVE, null); log('finished', n);
  };
  $('again').onclick = () => { ended = false; $('end').hidden = true; $('copy').textContent = 'Copy my results'; document.body.classList.remove('leaving'); run = fresh(); room.reset(); lightFire(0); if (vr?.on) vr.go(...room.home); };
  $('copy').onclick = async () => { const text = `Fire extinguisher practice (${rules.country} rules): ${total()} of ${COUNT * 100} points\n\n${run.results.map((r, f) => `Class ${rules.fires[f].cls}, ${story(f)[0].toLowerCase()}: ${r.points}`).join('\n')}\n\nThis is a practice score, not a fire safety certificate.`; try { await navigator.clipboard.writeText(text); $('copy').textContent = 'Copied'; } catch { const r = document.createRange(); r.selectNodeContents($('mine')); getSelection().removeAllRanges(); getSelection().addRange(r); $('copy').textContent = 'Selected. Press Ctrl+C'; } };

  const vrHelp = () => {
    heading('In the headset'); const tunes = button(music.textContent, () => { music.click(); tunes.textContent = music.textContent; }, true);
    body.append(...['Point at a ring or dot and pull the trigger to look closer. Point at the floor and pull the trigger to go there.', 'To pull a pin, point at its ring and pull the trigger, or grab it.', 'Then the hose is in your hand. Aim at the base of the fire, hold the trigger to spray, and sweep your arm from side to side.', 'A or X opens the field guide. While you\u2019re spraying, it puts the extinguisher back. B or Y shows this again.', 'Or put the controllers down: your own hands work too. Point, and pinch to squeeze.'].map(say), row(button('Look around', closePanel), tunes, button('Glove colour', () => { tone = (tone + 1) % HANDS.TONES.length; try { localStorage.setItem('smart-room-gloves', tone); } catch {} }, true), button('Leave VR', () => vr.leave(), true)));
    if (vr?.on) body.append(el('p', { className: 'small', textContent: vr.picture() }));
  };

  // ── What to say while the player works ──
  const FIRE = [.98, .38, .12], TANK = [.12, .62, .56];
  const coach = () => {
    if (s.phase === PHASE.PULLING) return s.since < .8 ? '' : 'Pull the pin';
    const f = run.fire, high = s.hit[1] > s.base[1] + .3, wide = Math.abs(s.hit[0]) > s.base[0] + .35, wasted = s.on && (high || wide); wary = wasted ? wary + 1 : Math.max(0, wary - 2);
    if (s.grade === 0 && s.fury > .1) return 'It\u2019s getting worse. Let go!';
    if (s.grade < 2 && s.sprayed > 3.5 && s.burning > .3) return 'This isn\u2019t working';
    if (wary > 25) return high ? 'Too high. Aim at the base' : 'Aim at the fire';
    const slow = s.since - quiet > 5; if (answers.level === 'sure' || answers.level === 'some' && !slow) return '';
    if (!aimed) return 'Aim low, at the base'; if (s.sprayed < .4) return 'Hold to squeeze'; if (s.sweeps < 3) return 'Sweep from side to side'; return s.burning < .15 ? 'Nearly. Get the last bit' : 'Keep sweeping';
  };
  const tick = (eye, dt, time) => {
    s = room.state(); const fx = effects.update(s, eye, dt, time); view.effects(fx.V, fx.light); if (!playing || ended) return null;
    const near = s.rise * s.burning; sound.hum('fire', near * .34); sound.hum('crackle', near * (run.fire === 5 ? 0 : .5)); sound.hum('gush', run.fire === 5 && s.phase < PHASE.LEFT ? .05 * s.rise : 0); sound.hum('spray', s.on ? .17 : 0);
    if (s.phase !== phase) {
      const was = phase; phase = s.phase; if (phase === PHASE.OUT) { sound.play('out'); sound.play('solve'); } if (phase === PHASE.FAILED) { run.cost += 20; if (s.reason === 1) sound.play('whoosh'); else if (s.reason === 2) sound.play('wrong'); }
      if (phase >= PHASE.OUT) { shown = false; press = false; log('fire over', { fire: run.fire, tool: s.tool, phase, reason: s.reason, left: +s.charge.toFixed(2), sweeps: s.sweeps }); } if (was === PHASE.PULLING) quiet = 0; boomed = false;
    }
    if (phase === PHASE.FAILED && s.reason === 3 && s.since > 1.4 && !boomed) { boomed = true; sound.play('whoosh'); }
    if (phase >= PHASE.OUT && !shown && s.since > (phase === PHASE.FAILED ? s.reason === 3 ? 3 : 1.7 : phase === PHASE.LEFT ? 1.3 : 1.6)) { shown = true; openPanel(-20); }
    if (phase === PHASE.FIGHTING && Math.abs(s.hit[1] - s.base[1]) < .26 && Math.abs(s.hit[0]) < s.base[0] + .3) aimed = true;
    refresh(); if (phase !== PHASE.PULLING && phase !== PHASE.FIGHTING) return null;
    return { at: [0, 2.36, 1.7], text: coach(), bars: phase === PHASE.FIGHTING ? [[Math.min(1, s.burning * 1.3), FIRE], [s.charge, TANK]] : [] };
  };
  let boomed = false;
  const showCoach = c => { const box = $('coach'); if (box.hidden !== !c) box.hidden = !c; if (!c) { $('say').hidden = true; return; } if ($('say').textContent !== c.text) $('say').textContent = c.text; $('say').hidden = !c.text; const m = c.bars.length > 0; $('meters').hidden = !m; if (m) { $('left-fire').style.width = c.bars[0][0] * 100 + '%'; $('left-tank').style.width = c.bars[1][0] * 100 + '%'; } };

  // ── Markers ──
  const project = (cam, p, w, h) => { const q = cam[3] * p[0] + cam[7] * p[1] + cam[11] * p[2] + cam[15]; if (q < .3) return null; const X = (cam[0] * p[0] + cam[4] * p[1] + cam[8] * p[2] + cam[12]) / q, Y = (cam[1] * p[0] + cam[5] * p[1] + cam[9] * p[2] + cam[13]) / q; return Math.abs(X) < .97 && Math.abs(Y) < .9 ? [(X + 1) * w / 2, (1 - Y) * h / 2] : null; };
  const dots = Array.from({ length: room.spots }, (_, i) => { const b = el('button', { type: 'button', className: room.ring(i) ? 'dot lock' : 'dot' }, el('span', { textContent: i < 6 ? rules.tools[i].short : room.title(i) })); b.onclick = () => { if (i === 8) pull(); else if (room.focus(i)) openPanel(i); }; $('dots').append(b); return b; });
  const placeDots = (cam, w, h) => { const free = playing && !ended && panel === null; dots.forEach((b, i) => { const p = free && room.spotAt(i), at = p && project(cam, p, w, h); if (at) b.style.transform = `translate(${at[0].toFixed(1)}px,${at[1].toFixed(1)}px)`; if (b.hidden === !!at) b.hidden = !at; if (at) { b.classList.toggle('now', room.now(i)); b.classList.toggle('seen', seen.has(i)); } }); };

  // ── Input. While spraying, the pointer aims and holding it squeezes. ──
  const canvas = $('scene'), keys = new Set(), cursor = [0, 0]; let drag = null, press = false, touch = false;
  const at = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; };
  // A finger hides what it points at, so on a touch screen the nozzle aims a little above it.
  const steer = e => { [cursor[0], cursor[1]] = at(e); touch = e.pointerType === 'touch'; if (touch) cursor[1] = Math.min(1, cursor[1] + .2); };
  canvas.onpointerdown = e => { if (!playing || ended) return; canvas.setPointerCapture(e.pointerId); drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0, work: working() }; if (drag.work) { steer(e); press = true; } };
  canvas.onpointermove = e => {
    if (working()) { if (!drag || drag.id === e.pointerId) steer(e); return; }
    if (drag && drag.id === e.pointerId) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.hypot(dx, dy); drag.x = e.clientX; drag.y = e.clientY; if (panel === null && drag.far > 5 && s.phase !== PHASE.PULLING) room.look(-dx * .0042, dy * .0036); return; }
    if (playing && panel === null) canvas.style.cursor = room.pick(...at(e)) < room.spots ? 'pointer' : 'grab';
  };
  canvas.onpointerup = e => { const d = drag; drag = null; press = false; if (!d || d.work) return; if (s.phase === PHASE.PULLING && d.far > 9) { if (room.spotAt(8)) pull(); return; } if (d.far > 9) return; if (panel !== null) { if (panel !== -20) closePanel(); return; } const hit = room.tap(...at(e)); if (hit < room.spots) openPanel(hit); $('help').classList.add('gone'); };
  canvas.onpointercancel = () => { drag = null; press = false; };
  addEventListener('keydown', e => {
    if (e.key === 'Escape') { if (panel !== null && panel !== -20) closePanel(); return; } if (!playing || ended || panel !== null || e.ctrlKey || e.metaKey || e.altKey || e.target.tagName === 'BUTTON' && e.key === 'Enter') return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key; if (!/^([wasdqe ]|Arrow(Up|Down|Left|Right))$/.test(k)) return; e.preventDefault(); keys.add(k); $('help').classList.add('gone'); if (k === ' ' && s.phase === PHASE.PULLING && room.spotAt(8)) { pull(); keys.delete(' '); }
  });
  addEventListener('keyup', e => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)); addEventListener('blur', () => { keys.clear(); press = false; });
  $('close').onclick = () => { if (panel !== -20) return closePanel(); if (s.phase === PHASE.FAILED || s.phase === PHASE.LEFT && !run.results[run.fire]) retry(); else nextFire(); };
  $('notebook').onclick = () => { if (!working() && panel !== -20) openPanel(-2); }; $('swap').onclick = putBack;
  $('mute').onclick = () => { const on = sound.toggle(); $('mute').textContent = on ? 'Sound on' : 'Sound off'; $('mute').setAttribute('aria-pressed', String(on)); };
  const music = $('music'), showMusic = () => { music.textContent = sound.musicOn ? 'Music on' : 'Music off'; music.setAttribute('aria-pressed', String(sound.musicOn)); }; music.onclick = () => { sound.toggleMusic(); showMusic(); }; showMusic();
  wireLog('fire-training'); logDevice(view.gl); canvas.addEventListener('webglcontextlost', e => { log('ERROR the graphics chip dropped the game'); e.preventDefault(); setTimeout(() => PHONE ? phone.lighter() : location.reload(), 300); });

  // ── VR ──
  const vrButtons = [$('enter-vr'), $('hud-vr')];
  const setUpVR = async () => {
    if (!await headsetReady()) return;
    vr = makeVR({ view, room, game: { open: i => { if (!ended && (i < 0 || i === 8 || room.focus(i))) openPanel(i); }, close: () => { if (panel === -20) $('close').onclick(); else closePanel(); }, ended: () => ended, panel: () => panel, seen: i => seen.has(i), working, hold: (o, d, on) => room.grip(o, d, on), extra: tick,
      source: () => !$('end').hidden ? $('end') : $('panel').hidden ? null : $('panel'), tone: () => tone, failed: vrFailed, tick() {}, left: () => { before = performance.now(); if (s.phase === PHASE.PULLING || s.phase === PHASE.FIGHTING) room.focus(FIGHT_VIEW); vrButtons.forEach(b => { b.disabled = false; }); } } });
    try { await vr.prepare(); log('ready for VR'); } catch (e) { vrFailed(e); return; }
    vrButtons.forEach(b => { b.hidden = false; b.onclick = goVR; });
  };
  const goVR = async () => {
    log('Play in VR pressed', { recentPress: navigator.userActivation?.isActive }); vrButtons.forEach(b => { b.disabled = true; }); vrNote('Starting VR. If the headset asks for permission, choose Allow.'); sound.start();
    try { await vr.enter(); vrNote(''); $('coach').hidden = true; if (!playing) enter(resumable); if (panel === null && !ended && s.phase < PHASE.PULLING) openPanel(-3); else if (panel !== null) vr.arrive(panel); else vr.go(0, -.75, Math.PI); } catch (e) { vrFailed(e); vrButtons.forEach(b => { b.disabled = false; }); }
  };
  const enter = carryOn => { sound.start(); run = fresh(); if (carryOn) run.results = old.results; playing = true; document.body.classList.add('playing'); $('intro').hidden = true; lightFire(run.results.length); canvas.focus(); };
  $('enter').onclick = () => enter(resumable); $('fresh').onclick = () => enter(false);

  // ── Frames ──
  for (const l of FIRE_PICTURES) { if (PHONE) log('painting picture', l); view.setPicture(l, drawFirePicture(l, rules)); if (PHONE) await new Promise(r => setTimeout(r, 16)); } view.finishPictures(); log('step 5: wall pictures painted'); if (!SIMPLE) log('lighting the hall');
  await view.prepare(room.frame(0, 0, 0, innerWidth / innerHeight, 1, 1).parts); document.body.classList.add('lit');
  const pace = makePace(view);
  const frame = now => {
    if (vr?.on) { before = now; requestAnimationFrame(frame); return; }
    const gap = now - before, dt = Math.min(.1, gap / 1000), w = innerWidth, h = innerHeight; before = now;
    const scale = pace(gap), W = Math.round(w * scale), H = Math.round(h * scale); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    if (!playing && !calm) room.look(Math.cos(now / 4200) * .00055, 0); const has = (...k) => k.some(q => keys.has(q)) ? 1 : 0, across = has('ArrowRight') - has('ArrowLeft'), up = has('ArrowUp') - has('ArrowDown'), work = working();
    if (work) { cursor[0] = Math.max(-1, Math.min(1, cursor[0] + across * dt * 1.1)); cursor[1] = Math.max(-1, Math.min(1, cursor[1] + up * dt * .9)); room.point(cursor[0], cursor[1], press || keys.has(' ')); canvas.style.cursor = 'none'; }
    else { const turn = across + has('e') - has('q'); if (turn) room.look(turn * dt * 1.7, 0); }
    const wide = w > 820, open = panel !== null, r = open && $('panel').getBoundingClientRect(), { cam, parts } = room.frame(work ? 0 : has('w') + up, has('d') - has('a'), dt, w / h, open && wide ? r.left / w : 1, open && !wide ? r.top / h : 1);
    const c = tick([cam[16], cam[17], cam[18]], dt, now / 1000); view.draw(cam, parts, W, H, calm ? 0 : now / 1000); placeDots(cam, w, h); showCoach(c);
    const a = $('aim'); if (a.hidden === work) a.hidden = !work; if (work) a.style.transform = `translate(${((cursor[0] + 1) * w / 2).toFixed(1)}px,${((1 - cursor[1]) * h / 2).toFixed(1)}px)`;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame); $('enter').disabled = false;
  await setUpVR(); window.ROOM_TEST = { room, view, get vr() { return vr; }, get run() { return run; }, get s() { return s; } };
}
start();
