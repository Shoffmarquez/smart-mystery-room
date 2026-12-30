// Turns taps, keys and form choices into calls to Blood, and shows what Blood answers.
const $ = id => document.getElementById(id);
const NONE = 99, LETTERS = BOOK.training.word, CLUES = [6, 13, 7, 8, 9, 10, 11], calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

async function start(saved) {
  const introRest = $('intro-text').nextElementSibling;
  if (phone.ask) { $('intro-text').textContent = 'The game closed unexpectedly on this phone. Try again opens a lighter version, and it helps to close other tabs first. If it keeps happening, the Log below shows where it stopped. The game also runs on a computer or a Meta Quest.'; $('enter').textContent = 'Try again'; $('enter').disabled = false; $('enter').onclick = () => phone.again(); introRest.hidden = $('change').hidden = true;
    const text = $('log-text'); $('log-save').hidden = $('log-clear').hidden = true; $('intro-log').onclick = () => { text.value = log.text(); $('log').showModal(); }; $('log-close').onclick = () => $('log').close(); $('log-copy').onclick = () => navigator.clipboard.writeText(text.value).then(() => { $('log-said').textContent = 'Copied.'; }, () => { text.focus(); text.select(); $('log-said').textContent = 'The text is selected, so you can copy it yourself.'; }); return; }
  // No 3D until the questions are answered, because the answers decide which room to build.
  const story = makeStory(knownAnswers() || await askPlayer()), scene = story.c;
  document.title = $('intro-title').textContent = scene.title; [$('intro-text').textContent, introRest.textContent] = scene.intro; $('enter').textContent = scene.enter;
  $('intro-place').textContent = `Your scenario: ${scene.name}. ${scene.line}.`; $('change').onclick = $('end-change').onclick = askAgain;
  let room, view;
  try {
    log('step 1: page loaded', { scenario: scene.id }); room = await openRoom(Uint8Array.from(atob(window.ROOM_WASM), c => c.charCodeAt(0)), story);
    log('step 2: game code ready'); const mesh = room.mesh(); log('step 3: room built', { numbers: mesh.verts.length });
    view = (SIMPLE ? makePlainRenderer : makeRenderer)($('scene'), mesh, room.PARTS);
  } catch (e) { console.error(e); log('ERROR starting the game', e); }
  if (!room || !view) { $('intro-text').textContent = 'This game needs 3D graphics (WebGL 2), and this browser has them switched off or missing. Try a current version of Chrome, Edge, Firefox or Safari.'; $('enter').hidden = true; return; }
  log('step 4: graphics ready');
  // Lettering on the walls needs its fonts first, but a slow network must not hold up the game.
  await Promise.race([Promise.all(['60px "Patrick Hand"', '600 60px Fredoka', '500 60px Nunito', '600 60px Nunito', '700 60px Nunito'].map(f => document.fonts.load(f))).catch(() => {}), new Promise(r => setTimeout(r, 2500))]);
  let vr = null;
  // In a headset the pictures are redrawn one per frame, so the view never stalls.
  const waiting = [], paintNext = () => { if (!waiting.length) return; const l = waiting.shift(); if (l < 0) view.finishPictures(); else view.setPicture(l, drawPicture(l, room)); };
  const paint = layers => { if (vr?.on) { waiting.push(...layers, -1); return; } for (const l of layers) view.setPicture(l, drawPicture(l, room)); view.finishPictures(); };

  let playing = false, panel = null, ended = false, fields = ['', '', '', '', ''], seen = new Set(), began = 0, spent = 0, oldTries = 0, oldHints = 0;
  if (!saved || typeof saved.stage !== 'number') saved = kept(SAVE);
  // Progress belongs to one scenario. Games saved before there were scenarios are the support desk.
  if (saved && (saved.place || 'support') !== scene.id) saved = null;
  const minutes = () => spent + (began ? (Date.now() - began) / 60000 : 0);
  const state = () => ({ place: scene.id, stage: room.stage, fields, seen: [...seen], spent: minutes(), tries: oldTries + room.tries, hints: oldHints + room.hints });
  const save = () => { keep(ANSWERS, story.answers); keep(SAVE, state()); window.claude?.hot?.snapshot(state); };
  const load = s => { if (!s) return; room.restore(Math.min(5, Math.max(0, s.stage | 0))); if (Array.isArray(s.fields)) fields = fields.map((_, i) => String(s.fields[i] ?? '')); if (Array.isArray(s.seen)) seen = new Set(s.seen.filter(n => CLUES.includes(n))); spent = +s.spent || 0; oldTries = s.tries | 0; oldHints = s.hints | 0; };
  const resumable = saved && (saved.stage > 0 || saved.fields?.some?.(Boolean));
  if (resumable) { $('enter').textContent = 'Carry on where you left off'; $('fresh').hidden = false; }

  // ── Letters along the top ──
  const lamps = LETTERS.split('').map((t, i) => { const b = el('button', { type: 'button', textContent: t }); b.onclick = () => goLetter(i); $('letters').append(b); return b; });
  const refresh = () => {
    sound.mood(room.stage);
    lamps.forEach((b, i) => { b.className = i < room.stage ? 'lit' : i === room.stage ? 'now' : ''; b.setAttribute('aria-label', `${room.letter(i)}: ${i < room.stage ? 'solved' : i === room.stage ? 'current puzzle' : 'locked'}`); });
    $('goal').textContent = room.stage < 5 ? `Next: make it ${room.letter(room.stage).toLowerCase()}` : 'Next: open the door';
  };
  const goLetter = i => { if (!room.focus(i)) { openPanel(-1, i); return; } openPanel(i); };

  // ── Panel ──
  const body = $('panel-body');
  const closePanel = () => { if (panel === null) return; panel = null; $('panel').hidden = true; document.body.classList.remove('paneled'); room.leave(); $('scene').focus({ preventScroll: true }); };
  const openPanel = (spot, lockedLetter) => {
    panel = spot; body.replaceChildren(); body.scrollTop = 0; $('panel').hidden = false; document.body.classList.add('paneled');
    if (CLUES.includes(spot) && !(spot === 8 && room.stage === 0)) { seen.add(spot); save(); }
    if (spot === -1) { heading(room.letter(lockedLetter)); body.append(el('p', { textContent: room.locked(lockedLetter) })); }
    else if (spot === -2) notebook();
    else if (spot === -3) vrHelp();
    else if (spot < 5) station(spot);
    else if (spot === 5) door();
    else { heading(room.title(spot)); body.append(...clue(spot)); }
    if (vr?.on) vr.arrive(spot); else $('panel-title').focus({ preventScroll: true });
  };
  const heading = t => { $('panel-title').textContent = t; };
  const clue = spot => room.note(spot).split('\n').map(t => el('p', { textContent: t, className: 'clue' }));

  const station = s => {
    heading(room.title(s));
    if (s > room.stage) { body.append(el('p', { textContent: room.locked(s) })); return; }
    if (s < room.stage) { body.append(...learned(s)); return; }
    body.append(el('p', { textContent: room.note(s) }));
    if (story.plain(s)) body.append(el('div', { className: 'work' }, el('b', { textContent: `${LETTERS[s]} is for ${room.letter(s).toLowerCase()}` }), el('p', { textContent: story.plain(s) }), el('p', { textContent: `Start here: ${story.firstHint(s)}` })));
    const form = el('form'), n = room.groups(s), feedback = el('p', { className: 'feedback', role: 'status' });
    for (let i = 0; i < n; i++) {
      if (s === 1 && i === 2) continue;
      const set = el('fieldset', {}, el('legend', { textContent: room.groupLabel(s, i) }));
      if (s === 1 && i === 1) {
        const code = el('input', { type: 'text', inputMode: 'numeric', maxLength: 2, id: 'safe-code', autocomplete: 'off', placeholder: '00' });
        code.setAttribute('aria-label', room.groupLabel(s, i));
        const old = [1, 2].map(k => room.chosen(1, k)); if (old.every(v => v < 10)) code.value = old.join('');
        code.oninput = () => { code.value = code.value.replace(/\D/g, ''); if (code.value.length === 2) { room.choose(1, 1, +code.value[0]); room.choose(1, 2, +code.value[1]); sound.play('click'); } };
        set.append(code);
      } else for (let o = 0; o < room.options(s, i); o++) {
        const r = el('input', { type: 'radio', name: `g${i}`, id: `g${i}o${o}`, checked: room.chosen(s, i) === o });
        r.onchange = () => { room.choose(s, i, o); feedback.textContent = ''; sound.play('click'); };
        set.append(el('label', { htmlFor: r.id }, r, el('span', { textContent: room.option(s, i, o) })));
      }
      form.append(set);
    }
    const hint = el('button', { type: 'button', className: 'quiet', textContent: 'Hint' });
    hint.onclick = () => { feedback.className = 'feedback tip'; feedback.textContent = room.hint(s); save(); feedback.scrollIntoView({ block: 'nearest' }); };
    form.append(feedback, el('div', { className: 'row' }, el('button', { type: 'submit', textContent: 'Try the lock' }), hint));
    form.onsubmit = e => {
      e.preventDefault();
      const code = $('safe-code');
      const result = code && code.value.length < 2 ? 2 : room.submit(s);
      feedback.className = 'feedback';
      if (result === 1) return solved(s);
      feedback.textContent = result === 2 ? 'Something is still unset. Fill in every part first.' : room.feedback(s);
      sound.play('wrong'); save(); feedback.scrollIntoView({ block: 'nearest' });
    };
    body.append(form);
  };

  const learned = s => [
    el('p', { className: 'big' , textContent: `${LETTERS[s]} is for ${room.letter(s).toLowerCase()}` }),
    el('p', { textContent: room.lesson(s) }),
    el('blockquote', {}, el('b', { textContent: 'The objective now' }), el('p', { textContent: room.objective(s + 1) })),
    el('div', { className: 'work' }, el('b', { textContent: `Page ${s + 1} of your guide` }), el('p', { textContent: room.page(s) }), el('p', { textContent: room.atWork(s) })),
    el('div', { className: 'work fun' }, el('b', { textContent: 'True story' }), el('p', { textContent: room.trueStory(s) })),
  ];
  const solved = s => {
    sound.play('solve'); if (s === 1) sound.play('creak'); if (s === 2) sound.play('slide'); if (s === 4) sound.play('strike');
    log('lock opened', s + 1); paint([0, 13]); refresh(); save();
    body.replaceChildren(...learned(s), el('p', { className: 'next', textContent: room.next(s) }));
    const on = el('button', { type: 'button', textContent: s < 4 ? 'Back to the room' : 'Go to the door' });
    on.onclick = () => { if (s < 4) closePanel(); else goLetter(5); };
    body.append(el('div', { className: 'row' }, on)); body.scrollTop = 0; heading('Unlocked'); $('panel-title').focus({ preventScroll: true });
  };

  const notebook = () => {
    heading('Notebook');
    const list = CLUES.filter(c => seen.has(c));
    if (!list.length) body.append(el('p', { textContent: 'Empty so far, like most notebooks given out at conferences. Anything you look at closely gets written down here.' }));
    for (const c of list) body.append(el('h3', { textContent: room.title(c) }), ...clue(c));
  };

  let tone = 0; try { tone = (localStorage.getItem('smart-room-gloves') ?? 0) % HANDS.TONES.length || 0; } catch {}
  const vrHelp = () => {
    heading('In the headset'); const leave = el('button', { type: 'button', className: 'quiet', textContent: 'Leave VR' }), tunes = el('button', { type: 'button', className: 'quiet', textContent: music.textContent }), on = el('button', { type: 'button', textContent: 'Look around' });
    const skin = el('button', { type: 'button', className: 'quiet', textContent: 'Glove colour' }); skin.onclick = () => { tone = (tone + 1) % HANDS.TONES.length; try { localStorage.setItem('smart-room-gloves', tone); } catch {} };
    leave.onclick = () => vr.leave(); on.onclick = closePanel; tunes.onclick = () => { music.click(); tunes.textContent = music.textContent; };
    if (room.stage === 0 && !seen.size) body.append(el('p', { textContent: scene.short }));
    if ($('goal').textContent) body.append(el('p', { className: 'next', textContent: $('goal').textContent }));
    body.append(...['Point at a ring or dot and pull the trigger to look closer. The pulsing ring is your next puzzle.', 'Point at the floor and pull the trigger to go there. The left stick walks. The right stick turns.', 'A or X opens your notebook. B or Y shows this again.', 'Or put the controllers down: your own hands work too. Point and pinch.'].map(t => el('p', { textContent: t })), el('div', { className: 'row' }, on, tunes, skin, leave)); if (vr?.on) body.append(el('p', { className: 'small', textContent: vr.picture() }));
  };

  const door = () => {
    heading('The door');
    if (room.stage < 5) { body.append(el('p', { textContent: room.locked(5) })); return; }
    body.append(el('p', { textContent: story.doorText }));
    const form = el('form'), notes = []; let checked = false;
    const go = el('button', { type: 'submit', textContent: 'Check my objective' });
    fields.forEach((v, i) => {
      const t = el('textarea', { id: `own-${i}`, rows: 2, maxLength: 300, value: v, placeholder: story.idea(i) }), n = el('p', { className: 'advice', id: `note-${i}` });
      t.setAttribute('aria-describedby', n.id);
      t.oninput = () => { fields[i] = t.value; if (checked) show(i); save(); };
      notes.push(n); form.append(el('label', { className: 'own', htmlFor: t.id }, el('b', { textContent: LETTERS[i] }), room.field(i)), t, n);
    });
    const show = i => { const { verdict, advice } = room.judge(i, fields[i]); notes[i].textContent = advice; notes[i].className = 'advice ' + (verdict === 6 ? 'good' : 'look'); return verdict; };
    const status = el('p', { className: 'feedback', role: 'status' });
    const borrow = el('button', { type: 'button', className: 'quiet', textContent: 'Use the example from this room' });
    borrow.onclick = () => { fields = fields.map((_, i) => room.example(i)); save(); body.replaceChildren(); door(); };
    form.append(status, el('div', { className: 'row' }, go, borrow), el('p', { className: 'small', textContent: 'The door checks your wording, not whether the goal is a wise one. It\u2019s a door. Ask a colleague or your manager about that.' }));
    form.onsubmit = e => {
      e.preventDefault();
      status.className = 'feedback'; const was = checked, verdicts = fields.map((_, i) => show(i)); checked = true;
      if (verdicts.includes(0)) { status.textContent = 'The door needs an answer for all five letters.'; $(`own-${verdicts.indexOf(0)}`).focus(); sound.play('wrong'); return; }
      if (was || verdicts.every(v => v === 6)) return finish();
      go.textContent = 'Open the door'; status.className = 'feedback tip'; status.textContent = 'Worth another look at the notes above. You can change your answers or open the door as they are.'; status.scrollIntoView({ block: 'nearest' });
    };
    body.append(form);
  };

  const finish = () => {
    if (!room.escape()) return;
    spent = minutes(); began = 0; ended = true; panel = null; $('panel').hidden = true; document.body.classList.remove('paneled'); document.body.classList.add('leaving'); sound.play('creak'); sound.play('party'); sound.mood(6);
    setTimeout(() => {
      $('mine').replaceChildren(...fields.map((f, i) => el('div', {}, el('dt', { textContent: LETTERS[i] }), el('dd', { textContent: `${room.page(i)}\nMine: ${f.trim()}` }))));
      const m = Math.max(1, Math.round(spent)), h = oldHints + room.hints, n = oldTries + room.tries;
      $('score').textContent = `Time spent earning your party snacks: about ${m} minute${m > 1 ? 's' : ''}, ${n} tries at five locks and ${h || 'no'} hint${h === 1 ? '' : 's'}.`;
      $('end-for').textContent = `A guide for ${story.team}`; $('end-next').textContent = scene.ending;
      $('end').hidden = false; $('end-title').focus();
    }, calm ? 200 : 2600);
  };
  $('copy').onclick = async () => {
    const text = `How to Be SMART\nA guide for ${story.team}, finished ${scene.when}\n\n${fields.map((f, i) => `${room.letter(i)}: ${room.page(i)}\nMy example: ${f.trim()}`).join('\n\n')}`;
    try { await navigator.clipboard.writeText(text); $('copy').textContent = 'Copied'; } catch { const r = document.createRange(); r.selectNodeContents($('mine')); getSelection().removeAllRanges(); getSelection().addRange(r); $('copy').textContent = 'Selected. Press Ctrl+C'; }
  };
  const restart = () => { room.reset(); fields = ['', '', '', '', '']; seen.clear(); spent = oldTries = oldHints = 0; began = Date.now(); ended = false; $('end').hidden = true; $('copy').textContent = 'Copy the guide'; document.body.classList.remove('leaving'); paint([0, 13]); refresh(); save(); };
  $('again').onclick = restart;

  // ── Markers over things worth a look ──
  const dots = Array.from({ length: 14 }, (_, s) => { const b = el('button', { type: 'button', className: s < 6 ? 'dot lock' : 'dot' }, el('span', { textContent: room.title(s) })); b.onclick = () => { if (room.focus(s)) openPanel(s); }; $('dots').append(b); return b; });
  const placeDots = (cam, w, h) => {
    const free = playing && !ended && panel === null;
    dots.forEach((b, s) => {
      const p = free && room.spotAt(s); let ok = false;
      if (p) { const q = cam[3] * p[0] + cam[7] * p[1] + cam[11] * p[2] + cam[15]; if (q > .3) { const X = (cam[0] * p[0] + cam[4] * p[1] + cam[8] * p[2] + cam[12]) / q, Y = (cam[1] * p[0] + cam[5] * p[1] + cam[9] * p[2] + cam[13]) / q; if (Math.abs(X) < .97 && Math.abs(Y) < .9) { ok = true; b.style.transform = `translate(${((X + 1) * w / 2).toFixed(1)}px,${((1 - Y) * h / 2).toFixed(1)}px)`; } } }
      if (b.hidden === ok) b.hidden = !ok;
      b.classList.toggle('now', s === room.stage); b.classList.toggle('seen', seen.has(s) || s < room.stage && s < 5);
    });
  };

  // ── Input ──
  const canvas = $('scene'), keys = new Set(); let drag = null;
  const at = e => { const r = canvas.getBoundingClientRect(); return [(e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2]; };
  canvas.onpointerdown = e => { if (!playing || ended) return; drag = { id: e.pointerId, x: e.clientX, y: e.clientY, far: 0 }; canvas.setPointerCapture(e.pointerId); };
  canvas.onpointermove = e => {
    if (drag && drag.id === e.pointerId) { const dx = e.clientX - drag.x, dy = e.clientY - drag.y; drag.far += Math.hypot(dx, dy); drag.x = e.clientX; drag.y = e.clientY; if (panel === null && drag.far > 5) room.look(-dx * .0042, dy * .0036); return; }
    if (playing && panel === null) canvas.style.cursor = room.pick(...at(e)) < 14 ? 'pointer' : 'grab';
  };
  canvas.onpointerup = e => { const d = drag; drag = null; if (!d || d.far > 9) return; if (panel !== null) return closePanel(); const hit = room.tap(...at(e)); if (hit < 14) openPanel(hit); $('help').classList.add('gone'); };
  canvas.onpointercancel = () => { drag = null; };
  const typing = t => t && /INPUT|TEXTAREA/.test(t.tagName);
  addEventListener('keydown', e => {
    if (e.key === 'Escape') return closePanel();
    if (!playing || ended || panel !== null || typing(e.target) || e.ctrlKey || e.metaKey || e.altKey) return;
    const k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
    if (/^([wasdqe]|Arrow(Up|Down|Left|Right))$/.test(k)) { keys.add(k); e.preventDefault(); $('help').classList.add('gone'); }
  });
  addEventListener('keyup', e => keys.delete(e.key.length === 1 ? e.key.toLowerCase() : e.key)); addEventListener('blur', () => keys.clear());
  $('close').onclick = closePanel; $('notebook').onclick = () => openPanel(-2);
  $('mute').onclick = () => { const on = sound.toggle(); $('mute').textContent = on ? 'Sound on' : 'Sound off'; $('mute').setAttribute('aria-pressed', String(on)); };
  const music = $('music'), showMusic = () => { music.textContent = sound.musicOn ? 'Music on' : 'Music off'; music.setAttribute('aria-pressed', String(sound.musicOn)); };
  music.onclick = () => { sound.toggleMusic(); showMusic(); }; showMusic();
  // ── Log ──
  const saver = window.claude?.use ? window.claude.use('downloads').catch(() => null) : null, box = $('log'), said = t => { $('log-said').textContent = t; };
  const openLog = () => { $('log-text').value = log.text(); said(''); if (!box.open) box.showModal(); $('log-text').scrollTop = 1e6; };
  for (const id of ['note-log', 'intro-log', 'hud-log']) $(id).onclick = openLog;
  $('log-close').onclick = () => box.close(); $('log-clear').onclick = () => { log.clear(); openLog(); said('Cleared.'); };
  $('log-copy').onclick = async () => { const t = $('log-text'); try { await navigator.clipboard.writeText(t.value); said('Copied.'); } catch { t.focus(); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} said(ok ? 'Copied.' : 'This browser blocked copying. The text is selected, so you can copy it yourself.'); } };
  $('log-save').onclick = async () => {
    const data = $('log-text').value || log.text(), filename = `mystery-room-log-${new Date().toISOString().slice(0, 16).replace(/\D/g, '-')}.txt`;
    try {
      if (saver) { const d = await Promise.race([saver, new Promise(r => setTimeout(r, 3000, null))]); if (!d) throw new Error('saving is not available here'); await d.save({ filename, data }); said(`Saved as ${filename}.`); return; }
      const a = el('a', { href: 'data:text/plain;charset=utf-8,' + encodeURIComponent(data), download: filename }); document.body.append(a); a.click(); a.remove(); said(`Sent to your downloads as ${filename}.`);
    } catch (e) { log('log not saved', e); said('The file wasn\u2019t saved. Use Copy it all instead.'); }
  };
  { const g = view.gl, x = g.getExtension('WEBGL_debug_renderer_info'); log('device', { browser: navigator.userAgent, screen: `${screen.width}x${screen.height}`, sharp: devicePixelRatio, graphics: g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER), version: g.getParameter(g.VERSION) }); }
  canvas.addEventListener('webglcontextlost', () => log('ERROR the graphics chip dropped the game'));
  // ── VR ──
  const vrButtons = [$('enter-vr'), $('hud-vr')];
  const setUpVR = async () => {
    // Pages shown inside another site need that site's permission to use a headset.
    const barred = document.featurePolicy?.allowsFeature && !document.featurePolicy.allowsFeature('xr-spatial-tracking'), quest = /OculusBrowser|Quest/i.test(navigator.userAgent); let can = false;
    log('page', { address: location.origin, kind: location.protocol, insideAnotherSite: window.top !== window, secure: isSecureContext, hasXR: !!navigator.xr, xrAllowedHere: document.featurePolicy?.allowsFeature ? !barred : 'unknown', fullscreenAllowed: document.fullscreenEnabled });
    try { can = !!(await navigator.xr?.isSessionSupported('immersive-vr')); log('headset available', can); } catch (e) { log('ERROR asking for a headset', e); }
    if (barred) can = false;
    if (!can) { if (barred || quest) { vrNote(barred ? 'On a Quest headset? This page can\u2019t start VR. Open the game at its own web address instead.' : 'VR isn\u2019t available in this browser right now.'); } return; }
    vr = makeVR({ view, room, game: {
      open: s => { if (ended) return; if (s < 0 || room.focus(s)) openPanel(s); }, close: closePanel, ended: () => ended, panel: () => panel, seen: s => seen.has(s) || s < room.stage && s < 5,
      source: () => !$('end').hidden ? $('end') : $('panel').hidden ? null : $('panel'),
      tone: () => tone, failed: vrFailed, tick: now => { ticking(now); paintNext(); }, left: () => { while (waiting.length) paintNext(); before = performance.now(); slow = 0; if (panel !== null && panel >= 0) room.focus(panel); vrButtons.forEach(b => { b.disabled = false; }); },
    } });
    try { await vr.prepare(); log('ready for VR'); } catch (e) { vrFailed(e); return; }
    vrButtons.forEach(b => { b.hidden = false; b.onclick = goVR; });
  };
  const vrNote = (t, bad) => { $('vr-said').textContent = t; $('vr-note').hidden = !t; $('note-log').hidden = !bad; };
  const vrFailed = e => { console.error(e); log('VR FAILED', e); const framed = window.top !== window, file = !/^https?:$/.test(location.protocol); vrNote(`VR didn\u2019t start. ${file ? 'You opened the game as a downloaded file, and the headset only seems to allow VR on pages with a web address (https).' : framed ? 'This page sits inside another site, which can stop a headset from opening it. The game needs its own web address.' : 'Check that the headset is awake and that this site is allowed to use VR, then try again.'} (Reason: ${e?.name || 'Error'}${e?.message ? ', ' + String(e.message).slice(0, 160) : ''})`, true); };
  // The room only opens once the headset has said yes, so a failure is never mistaken for the flat game.
  const goVR = async () => {
    log('Play in VR pressed', { recentPress: navigator.userActivation?.isActive }); vrButtons.forEach(b => { b.disabled = true; }); vrNote('Starting VR. If the headset asks for permission, choose Allow.'); sound.start();
    try { await vr.enter(); vrNote(''); if (!playing) enter(resumable); if (panel === null && !ended) openPanel(-3); else if (panel !== null) vr.arrive(panel); }
    catch (e) { vrFailed(e); vrButtons.forEach(b => { b.disabled = false; }); }
  };
  const enter = keep => { sound.start(); if (keep) load(saved); playing = true; began = Date.now(); document.body.classList.add('playing'); $('intro').hidden = true; paint([0, 13]); refresh(); save(); canvas.focus(); };
  $('enter').onclick = () => enter(resumable); $('fresh').onclick = () => enter(false);

  // ── Frames ──
  const pics = Array.from({ length: 15 }, (_, i) => i); refresh();
  // Phones paint one picture at a time and note each, so if the phone closes the page the log shows how far it got.
  if (PHONE) { for (const l of pics) { log('painting picture', l); view.setPicture(l, drawPicture(l, room)); await new Promise(r => setTimeout(r, 16)); } log('finishing pictures'); view.finishPictures(); } else paint(pics);
  log('step 5: wall pictures painted');
  if (!SIMPLE) log('lighting the room');
  await view.prepare(room.frame(0, 0, 0, innerWidth / innerHeight, 1, 1).parts); document.body.classList.add('lit');
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); save(); setTimeout(() => PHONE ? phone.lighter() : location.reload(), 300); });
  let before = performance.now(), lastTick = 0, scale = Math.min(devicePixelRatio || 1, PHONE ? (phone.level ? 1 : 1.5) : 2), slow = 0;
  const ticking = now => { if (room.stage > 3 && playing && !ended && now - lastTick > 1000) { lastTick = now; sound.play('tick'); } };
  const frame = now => {
    if (vr?.on) { before = now; requestAnimationFrame(frame); return; }
    const gap = now - before, dt = Math.min(.1, gap / 1000), w = innerWidth, h = innerHeight; before = now;
    // On machines that can't keep up, drop resolution first, then effects. Long gaps are a hidden tab, not a slow one.
    if (gap < 250 && !document.hidden) slow = gap > 28 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 40) { slow = 0; if (scale > 1) scale = Math.max(1, scale * .8); else if (view.quality > 0) view.quality--; else scale = Math.max(.6, scale * .85); }
    const W = Math.round(w * scale), H = Math.round(h * scale); if (canvas.width !== W || canvas.height !== H) { canvas.width = W; canvas.height = H; }
    if (!playing && !calm) room.look(Math.cos(now / 4200) * .00055, 0);
    const turn = (keys.has('ArrowRight') || keys.has('e') ? 1 : 0) - (keys.has('ArrowLeft') || keys.has('q') ? 1 : 0); if (turn) room.look(turn * dt * 1.7, 0);
    const f = (keys.has('w') || keys.has('ArrowUp') ? 1 : 0) - (keys.has('s') || keys.has('ArrowDown') ? 1 : 0), s = (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);
    const wide = w > 820, open = panel !== null, r = open && $('panel').getBoundingClientRect();
    const { cam, parts } = room.frame(f, s, dt, w / h, open && wide ? r.left / w : 1, open && !wide ? r.top / h : 1);
    view.draw(cam, parts, W, H, calm ? 0 : now / 1000); placeDots(cam, w, h);
    ticking(now);
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
  $('enter').disabled = false;
  await setUpVR();
  window.ROOM_TEST = { room, view, get vr() { return vr; } };
}
window.claude?.hot?.ready ? window.claude.hot.ready(start) : start(window.claude?.hot?.data ?? null);

