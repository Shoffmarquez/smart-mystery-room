// The questions before the game. Their answers pick a scenario and tailor it. They stay on this device.
const ANSWERS = 'smart-room-answers', SAVE = 'smart-room-1';
const kept = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

// What to play without asking: a link such as ?case=factory, then earlier answers, then a game saved before there were questions.
function knownAnswers() {
  let again = false; try { again = sessionStorage.getItem('smart-room-ask') === '1'; sessionStorage.removeItem('smart-room-ask'); } catch {}
  if (again) return null;
  const last = cleanAnswers(kept(ANSWERS)), linked = cleanAnswers({ place: new URLSearchParams(location.search).get('case') }), old = kept(SAVE);
  if (linked) return last?.place === linked.place ? last : linked;
  return last || (old && !old.place && (old.stage > 0 || old.fields?.some?.(Boolean)) ? cleanAnswers({ place: 'support' }) : null);
}
// Asks again from the start. The page reloads, because each scenario builds its own room.
const askAgain = () => { try { sessionStorage.setItem('smart-room-ask', '1'); } catch {} location.href = location.pathname + location.hash; };

function askPlayer() {
  const Q = BOOK.questions, box = document.getElementById('ask'), had = cleanAnswers(kept(ANSWERS)), a = { ...had }, order = ['role', 'place', 'aim', 'level', 'team'];
  const make = (tag, props, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };
  document.getElementById('intro').hidden = true; box.hidden = false; document.body.classList.add('asking');
  return new Promise(done => {
    const finish = () => { const clean = cleanAnswers(a); keep(ANSWERS, clean); box.hidden = true; document.getElementById('intro').hidden = false; document.body.classList.remove('asking'); done(clean); };
    const show = at => {
      const id = order[at], q = Q[id], title = make('h1', { textContent: q.ask, tabIndex: -1 });
      const parts = [make('p', { className: 'step', textContent: `${BOOK.training.name}: question ${at + 1} of ${order.length}` }), title, make('p', { textContent: q.why })];
      const next = v => { a[id] = v; at + 1 < order.length ? show(at + 1) : finish(); };
      if (id === 'team') {
        const name = make('input', { type: 'text', id: 'team', maxLength: 60, value: a.team || '', placeholder: q.hint, autocomplete: 'off' }); name.setAttribute('aria-label', q.ask);
        parts.push(make('form', { onsubmit: e => { e.preventDefault(); next(name.value); } }, name, make('div', { className: 'row' }, make('button', { type: 'submit', textContent: 'Build my room' }))));
      } else {
        const list = id === 'place' ? q.options[a.role] : q.options;
        parts.push(make('div', { className: 'answers' }, ...list.map(([v, label, more]) => { const b = make('button', { type: 'button', className: 'answer' }, make('b', { textContent: label })); if (more) b.append(make('span', { textContent: more })); b.onclick = () => next(v); return b; })));
      }
      const foot = make('div', { className: 'row' }); if (at) foot.append(make('button', { type: 'button', className: 'quiet', textContent: 'Back', onclick: () => show(at - 1) })); foot.append(make('a', { href: '../', textContent: 'All trainings' }));
      box.replaceChildren(...parts, foot); box.scrollTop = 0; title.focus({ preventScroll: true });
    };
    show(0);
  });
}
