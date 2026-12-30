// Draws the page's own panel onto a picture, so a headset can show it in the room.
// It follows the real panel's elements, and pressing something here presses the real button.
function makeBoard() {
  const W = 1024, H = 1200, PAD = 44, el = document.createElement('canvas'); el.width = W; el.height = H;
  const c = el.getContext('2d'), SANS = 'Figtree,"Segoe UI",sans-serif', SERIF = 'Gloock,Georgia,serif';
  const DARK = { back: '#17393b', deep: '#0d2425', ink: '#f3ecdc', soft: '#2f4d4e', accent: '#e3b266', letter: '#e3b266' }, LIGHT = { back: '#f6dfb4', deep: '#ead09f', ink: '#2a1a0c', soft: '#dcc391', accent: '#17393b', letter: '#b5402f' };
  let hits = [], y = 0, dry = false, T = DARK, scroll = 0, room = 0, source = null, editing = null, shift = true, own = false, height = 600;
  const rect = (x, t, w, h, color, r = 8) => { if (dry) return; c.fillStyle = color; c.beginPath(); c.roundRect(x, t, w, h, r); c.fill(); };
  const lines = (text, font, w) => { c.font = font; const out = []; for (const para of String(text).split('\n')) { let line = ''; for (const word of para.split(/\s+/)) { const next = line ? line + ' ' + word : word; if (line && c.measureText(next).width > w) { out.push(line); line = word; } else line = next; } out.push(line); } return out; };
  const write = (text, x, w, size, { font = SANS, weight = 400, color = T.ink, gap = 1.36 } = {}) => { const f = `${weight} ${size}px ${font}`; for (const l of lines(text, f, w)) { if (!dry) { c.font = f; c.fillStyle = color; c.textBaseline = 'alphabetic'; c.fillText(l, x, y + size * .98); } y += size * gap; } };
  const hit = (x, t, w, h, run, name) => { if (!dry) hits.push({ x, y: t, w, h, run, name }); };
  const measure = draw => { const y0 = y, d = dry; dry = true; draw(); const h = y - y0; y = y0; dry = d; return h; };
  // Text on its own coloured slip.
  const slip = (x, w, back, draw, pad = 22) => { y += pad; const h = measure(draw); rect(x, y - pad, w, h + pad * 2 - 6, back); draw(); y += pad - 6; };
  const button = (label, x, t, w, h, back, ink, run, size = 28) => { rect(x, t, w, h, back); if (!dry) { c.font = `600 ${size}px ${SANS}`; c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, x + w / 2, t + h / 2 + 2); c.textAlign = 'left'; } hit(x, t, w, h, run, label); };
  const set = (t, value) => { t.value = value; t.dispatchEvent(new Event('input')); };
  const kids = (n, x, w, gap = 18) => { let first = true; for (const k of n.children) { if (k.hidden || (k.matches('.feedback,.advice') && !k.textContent)) continue; if (!first) y += gap; first = false; block(k, x, w); } };
  const block = (n, x, w) => {
    const k = n.classList, text = n.textContent;
    switch (n.tagName) {
      case 'H1': return write(text, x, w, 58, { font: SERIF, gap: 1.1 });
      case 'H2': case 'H3': y += 6; return write(text, x, w, 38, { font: SERIF, gap: 1.2 });
      case 'LEGEND': write(text, x, w, 30, { weight: 700 }); return;
      case 'B': return write(text, x, w, 28, { weight: 700 });
      case 'P':
        if (k.contains('big')) return write(text, x, w, 52, { font: SERIF, color: T.accent, gap: 1.15 });
        if (k.contains('clue')) return slip(x, w, '#f3ecdc', () => write(text, x + 24, w - 48, 30, { color: '#1c2a29' }));
        if (k.contains('feedback')) { const tip = k.contains('tip'); return slip(x, w, tip ? '#f3ecdc' : '#b5402f', () => write(text, x + 24, w - 48, 29, { color: tip ? '#1c2a29' : '#fff' })); }
        if (k.contains('advice')) return write(text, x, w, 27, { color: k.contains('good') ? '#a5e3c9' : '#ffd1a8' });
        return write(text, x, w, k.contains('small') ? 25 : 30, { weight: k.contains('next') ? 600 : 400 });
      case 'BLOCKQUOTE': { const old = T; T = { ...T, ink: '#1c2a29' }; slip(x, w, '#f3ecdc', () => kids(n, x + 24, w - 48, 4)); T = old; return; }
      case 'DL': return kids(n, x, w, 14);
      case 'DD': return write(text, x, w, 30);
      case 'LABEL': {
        const r = n.querySelector('input');
        if (r) { const h = 64; rect(x, y, w, h, r.checked ? T.accent : T.deep); if (!dry) { c.strokeStyle = r.checked ? '#24160a' : '#f3ecdc'; c.lineWidth = 4; c.beginPath(); c.arc(x + 36, y + h / 2, 12, 0, 7); c.stroke(); if (r.checked) { c.fillStyle = '#24160a'; c.beginPath(); c.arc(x + 36, y + h / 2, 6, 0, 7); c.fill(); } c.font = `${r.checked ? 600 : 400} 30px ${SANS}`; c.fillStyle = r.checked ? '#24160a' : T.ink; c.textBaseline = 'middle'; c.fillText(text, x + 66, y + h / 2 + 2, w - 84); } hit(x, y, w, h, () => r.click(), text); y += h; return; }
        const y0 = y; write(n.firstChild.textContent, x, 60, 42, { font: SERIF, color: T.letter, gap: 1 }); const low = y; y = y0 + 6; write(n.lastChild.textContent, x + 56, w - 56, 30, { weight: 600 }); y = Math.max(y, low); return;
      }
      case 'INPUT': { // The safe's code, with keys to press
        rect(x, y, 200, 110, '#07130f'); if (!dry) { c.font = '700 66px Consolas,monospace'; c.fillStyle = n.value ? '#74e0a4' : '#2c5a43'; c.textBaseline = 'middle'; c.fillText((n.value || '--').padEnd(2, '-').split('').join(' '), x + 40, y + 58); }
        '1234567890'.split('').forEach((d, i) => button(d, x + 224 + (i % 5) * 112, y + (i / 5 | 0) * 72, 102, 62, T.soft, T.ink, () => set(n, n.value.length > 1 ? d : n.value + d), 32)); y += 134; return;
      }
      case 'TEXTAREA': {
        const on = editing === n, words = n.value || (on ? '' : n.placeholder), t0 = y;
        slip(x, w, on ? '#ffffff' : '#f3ecdc', () => write(words + (on ? '|' : ''), x + 22, w - 44, 28, { color: n.value || on ? '#1c2a29' : '#5f6b67' }), 18); hit(x, t0, w, y - t0, () => api.edit(n), n.id);
        if (on && !dry) api.focusAt = [t0 + scroll, y + scroll]; return;
      }
      case 'BUTTON': return row([n], x, w);
      case 'DIV': if (k.contains('row')) return row([...n.children].filter(b => !b.hidden && b.id !== 'copy'), x, w); if (k.contains('work')) return slip(x, w, T.deep, () => kids(n, x + 24, w - 48, 4)); if (n.firstElementChild?.tagName === 'DT') { const y0 = y; write(n.children[0].textContent, x, 60, 46, { font: SERIF, color: T.letter, gap: 1 }); y = y0 + 6; write(n.children[1].textContent, x + 68, w - 68, 30); y = Math.max(y, y0 + 48); return; }
      default: return n.children.length ? kids(n, x, w) : write(text, x, w, 30);
    }
  };
  const row = (list, x, w) => { let at = x; for (const b of list) { c.font = `600 29px ${SANS}`; const bw = c.measureText(b.textContent).width + 60; if (at > x && at + bw > x + w) { at = x; y += 80; } const quiet = b.classList.contains('quiet'); button(b.textContent, at, y, bw, 68, quiet ? T.soft : T.accent, quiet || T === LIGHT ? (quiet ? T.ink : '#fff') : '#24160a', () => b.click(), 29); at += bw + 16; } y += 68; };
  const ROWS = ['1234567890', 'qwertyuiop', "asdfghjkl'", 'zxcvbnm,.-'], KEYS = 460;
  const keyboard = top => {
    rect(0, top, W, H - top, '#0a1d1e', 0); const kw = (W - 60) / 10, kh = 78, put = ch => { set(editing, (editing.value + (shift ? ch.toUpperCase() : ch)).slice(0, 300)); shift = false; };
    ROWS.forEach((r, i) => [...r].forEach((ch, j) => button(shift ? ch.toUpperCase() : ch, 30 + j * kw + 4, top + 18 + i * (kh + 8), kw - 8, kh, '#2f4d4e', '#f3ecdc', () => put(ch), 34)));
    const t = top + 18 + 4 * (kh + 8); [['Shift', 150, () => { shift = !shift; }], ['Space', 420, () => put(' ')], ['Delete', 180, () => set(editing, editing.value.slice(0, -1))], ['Done', 190, () => { editing = null; }]].reduce((x, [n, w, run]) => { button(n, x, t, w, 76, n === 'Done' ? '#e3b266' : n === 'Shift' && shift ? '#5d8081' : '#2f4d4e', n === 'Done' ? '#24160a' : '#f3ecdc', run, 30); return x + w + 8; }, 34);
  };
  const api = {
    el, W, H, get height() { return height; }, get open() { return !!source; }, focusAt: null,
    // How to reach the headset's own keyboard, set when VR starts.
    systemKeyboard: () => false,
    edit(n) { if (!own && api.systemKeyboard()) { editing = null; n.focus(); api.asked = n; return; } editing = n; shift = !n.value; scroll = Math.max(0, scroll); api.reveal = true; },
    scroll(d) { const s = Math.max(0, Math.min(room, scroll + d)), moved = Math.abs(s - scroll) > .5; scroll = s; return moved; },
    draw(from) {
      if (from !== source) { source = from; scroll = 0; editing = null; } if (!from) { height = 0; hits = []; return; }
      if (editing && !editing.isConnected) editing = null;
      const end = from.id === 'end', content = end ? from.firstElementChild : from.querySelector('#panel-body'), top = end ? 30 : 116; T = end ? LIGHT : DARK; hits = [];
      const body = () => { y = 0; kids(content, PAD, W - PAD * 2); if (api.asked && api.asked.isConnected && !own) { y += 20; row([{ textContent: 'No keyboard? Type here instead', classList: { contains: () => true }, click: () => { own = true; api.edit(api.asked); } }], PAD, W - PAD * 2); } };
      dry = true; body(); const full = y + 40; dry = false;
      const floor = editing ? H - KEYS : H, view = Math.min(full, floor - top); const more = full > view + 4, seen = view - (more ? 84 : 0); room = Math.max(0, full - seen); scroll = Math.min(scroll, room); height = editing ? H : Math.round(top + view);
      c.clearRect(0, 0, W, H); rect(0, 0, W, H, T.back, 0);
      c.save(); c.beginPath(); c.rect(0, top, W, seen); c.clip(); c.translate(0, top - scroll); api.focusAt = null; const all = hits; hits = []; body(); c.restore();
      if (api.reveal && api.focusAt) { api.reveal = false; const [a, b] = api.focusAt, s = Math.max(0, Math.min(room, (a - scroll) - 70)); if (Math.abs(s - scroll) > 4) { scroll = s; return api.draw(from); } }
      hits = all.concat(hits.map(h => { const a = Math.max(top, h.y + top - scroll), b = Math.min(top + seen, h.y + top - scroll + h.h); return { ...h, y: a, h: b - a }; }).filter(h => h.h > 14));
      if (!end) { y = 34; write(document.getElementById('panel-title').textContent, PAD, W - 300, 50, { font: SERIF }); button('Step back', W - 230, 28, 190, 62, T.soft, T.ink, () => document.getElementById('close').click()); }
      if (more) { const t = top + seen + 10; rect(0, top + seen, W, 84, T.deep, 0); button('Up', PAD, t, 200, 62, scroll > 1 ? T.soft : T.deep, T.ink, () => api.scroll(-seen * .7)); button('More below', W - PAD - 260, t, 260, 62, scroll < room - 1 ? T.accent : T.deep, scroll < room - 1 ? (end ? '#fff' : '#24160a') : T.ink, () => api.scroll(seen * .7)); }
      if (editing) keyboard(H - KEYS);
    },
    at(px, py) { return hits.find(h => px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h) || null; },
    keys: () => hits,
    get canScroll() { return room > 1; },
  };
  return api;
}
