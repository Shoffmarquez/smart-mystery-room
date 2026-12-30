// Draws the page's own panel onto a picture, so a headset can show it in the room.
// It follows the real panel's elements, and pressing something here presses the real button.
function makeBoard() {
  const W = 1024, H = 1200, PAD = 48, K = 1.5, INK = '#ffffff', LIFT = '#223134', RIM = '#64787a', GO = 'go', PICK = '#0d5a40', NOTE = '#3a3420', DIM = '#142022', el = document.createElement('canvas'); el.width = W * K; el.height = H * K;
  const c = el.getContext('2d'), SANS = 'Archivo,Arial,sans-serif', SHOWY = SANS; c.scale(K, K);
  const CARD = { back: '#0c181a', deep: '#10313a', ink: INK, soft: LIFT, accent: GO, letter: '#1fdc8c' };
  let hits = [], y = 0, dry = false, T = CARD, scroll = 0, room = 0, source = null, editing = null, shift = true, own = false, height = 600;
  const rect = (x, t, w, h, color, r = 20, line = 0) => { if (dry) return; if (color === GO) { const g = c.createLinearGradient(x, 0, x + w, 0); g.addColorStop(0, '#0089a0'); g.addColorStop(1, '#00871d'); c.fillStyle = g; line = 0; } else c.fillStyle = color; c.beginPath(); c.roundRect(x, t, w, h, r); c.fill(); if (line) { c.strokeStyle = color === PICK ? '#00d47a' : RIM; c.lineWidth = line; c.stroke(); } };
  const lines = (text, font, w) => { c.font = font; const out = []; for (const para of String(text).split('\n')) { let line = ''; for (const word of para.split(/\s+/)) { const next = line ? line + ' ' + word : word; if (line && c.measureText(next).width > w) { out.push(line); line = word; } else line = next; } out.push(line); } return out; };
  const write = (text, x, w, size, { font = SANS, weight = 500, color = T.ink, gap = 1.36 } = {}) => { const f = `${weight} ${size}px ${font}`; for (const l of lines(text, f, w)) { if (!dry) { c.font = f; c.fillStyle = color; c.textBaseline = 'alphabetic'; c.fillText(l, x, y + size * .98); } y += size * gap; } };
  const hit = (x, t, w, h, run, name) => { if (!dry) hits.push({ x, y: t, w, h, run, name }); };
  const measure = draw => { const y0 = y, d = dry; dry = true; draw(); const h = y - y0; y = y0; dry = d; return h; };
  // Text on its own coloured slip.
  const slip = (x, w, back, draw, pad = 22, line = 0) => { y += pad; const h = measure(draw); rect(x, y - pad, w, h + pad * 2 - 6, back, 24, line); draw(); y += pad - 6; };
  const button = (label, x, t, w, h, back, ink, run, size = 28) => { rect(x, t, w, h - 2, back, 20, 2); if (!dry) { c.font = `700 ${size}px ${SHOWY}`; c.fillStyle = ink; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(label, x + w / 2, t + h / 2); c.textAlign = 'left'; } hit(x, t, w, h, run, label); };
  const set = (t, value) => { t.value = value; t.dispatchEvent(new Event('input')); };
  const kids = (n, x, w, gap = 18) => { let first = true; for (const k of n.children) { if (k.hidden || (k.matches('.feedback,.advice') && !k.textContent)) continue; if (!first) y += gap; first = false; block(k, x, w); } };
  const block = (n, x, w) => {
    const k = n.classList, text = n.textContent;
    switch (n.tagName) {
      case 'H1': return write(text, x, w, 58, { font: SHOWY, weight: 900, gap: 1.1 });
      case 'H2': case 'H3': y += 6; return write(text, x, w, 38, { font: SHOWY, weight: 900, gap: 1.2 });
      case 'LEGEND': write(text, x, w, 31, { font: SHOWY, weight: 800 }); return;
      case 'B': return write(text, x, w, 30, { font: SHOWY, weight: 800 });
      case 'P':
        if (k.contains('big')) return write(text, x, w, 52, { font: SHOWY, weight: 900, color: T.letter, gap: 1.15 });
        if (k.contains('clue')) return slip(x, w, NOTE, () => write(text, x + 24, w - 48, 30));
        if (k.contains('feedback')) { const tip = k.contains('tip'); return slip(x, w, tip ? NOTE : '#4f2320', () => write(text, x + 24, w - 48, 29)); }
        if (k.contains('advice')) return write(text, x, w, 27, { weight: 700, color: k.contains('good') ? '#5fe8a6' : '#ff9d8f' });
        return write(text, x, w, k.contains('small') ? 25 : 30, { weight: k.contains('next') ? 700 : 500, color: k.contains('small') ? '#c9d3d2' : T.ink });
      case 'BLOCKQUOTE': return slip(x, w, LIFT, () => kids(n, x + 24, w - 48, 4), 22, 2);
      case 'DL': return kids(n, x, w, 14);
      case 'DD': return write(text, x, w, 30);
      case 'LABEL': {
        const r = n.querySelector('input');
        if (r) { const h = 64; rect(x, y, w, h, r.checked ? PICK : LIFT, 20, 3); if (!dry) { c.strokeStyle = INK; c.lineWidth = 4; c.beginPath(); c.arc(x + 36, y + h / 2, 12, 0, 7); c.stroke(); if (r.checked) { c.fillStyle = INK; c.beginPath(); c.arc(x + 36, y + h / 2, 6, 0, 7); c.fill(); } c.font = `${r.checked ? 800 : 600} 30px ${SANS}`; c.fillStyle = INK; c.textBaseline = 'middle'; c.fillText(text, x + 66, y + h / 2 + 2, w - 84); } hit(x, y, w, h, () => r.click(), text); y += h; return; }
        const y0 = y; write(n.firstChild.textContent, x, 60, 42, { font: SHOWY, weight: 900, color: T.letter, gap: 1 }); const low = y; y = y0 + 6; write(n.lastChild.textContent, x + 56, w - 56, 30, { weight: 700 }); y = Math.max(y, low); return;
      }
      case 'INPUT': { // The safe's code, with keys to press
        rect(x, y, 200, 110, '#04231a', 20, 2); if (!dry) { c.font = '700 66px Consolas,monospace'; c.fillStyle = n.value ? '#8dffc0' : '#3f7a60'; c.textBaseline = 'middle'; c.fillText((n.value || '--').padEnd(2, '-').split('').join(' '), x + 40, y + 58); }
        '1234567890'.split('').forEach((d, i) => button(d, x + 224 + (i % 5) * 112, y + (i / 5 | 0) * 72, 102, 62, T.soft, T.ink, () => set(n, n.value.length > 1 ? d : n.value + d), 32)); y += 134; return;
      }
      case 'TEXTAREA': {
        const on = editing === n, words = n.value || (on ? '' : n.placeholder), t0 = y;
        slip(x, w, on ? '#1d3d40' : '#050c0d', () => write(words + (on ? '|' : ''), x + 22, w - 44, 28, { color: n.value || on ? INK : '#a9b6b5' }), 18, 2); hit(x, t0, w, y - t0, () => api.edit(n), n.id);
        if (on && !dry) api.focusAt = [t0 + scroll, y + scroll]; return;
      }
      case 'BUTTON': return row([n], x, w);
      case 'DIV': if (k.contains('row')) return row([...n.children].filter(b => !b.hidden && b.id !== 'copy' && b.id !== 'end-change'), x, w); if (k.contains('work')) return slip(x, w, k.contains('fun') ? '#3a2230' : T.deep, () => kids(n, x + 24, w - 48, 4)); if (n.firstElementChild?.tagName === 'DT') { const y0 = y; write(n.children[0].textContent, x, 60, 46, { font: SHOWY, weight: 900, color: T.letter, gap: 1 }); y = y0 + 6; write(n.children[1].textContent, x + 68, w - 68, 30); y = Math.max(y, y0 + 48); return; }
      default: return n.children.length ? kids(n, x, w) : write(text, x, w, 30);
    }
  };
  const row = (list, x, w) => { let at = x; for (const b of list) { const quiet = b.classList.contains('quiet'), label = b.textContent + (quiet ? '' : ' \u2192'); c.font = `700 29px ${SHOWY}`; const bw = c.measureText(label).width + 60; if (at > x && at + bw > x + w) { at = x; y += 80; } button(label, at, y, bw, 68, quiet ? T.soft : T.accent, INK, () => b.click(), 29); at += bw + 16; } y += 68; };
  const ROWS = ['1234567890', 'qwertyuiop', "asdfghjkl'", 'zxcvbnm,.-'], KEYS = 460;
  const keyboard = top => {
    rect(3, top, W - 6, H - top - 6, DIM, [0, 0, 34, 34]); const kw = (W - 60) / 10, kh = 78, put = ch => { set(editing, (editing.value + (shift ? ch.toUpperCase() : ch)).slice(0, 300)); shift = false; };
    ROWS.forEach((r, i) => [...r].forEach((ch, j) => button(shift ? ch.toUpperCase() : ch, 30 + j * kw + 4, top + 18 + i * (kh + 8), kw - 8, kh, LIFT, INK, () => put(ch), 34)));
    const t = top + 18 + 4 * (kh + 8); [['Shift', 150, () => { shift = !shift; }], ['Space', 420, () => put(' ')], ['Delete', 180, () => set(editing, editing.value.slice(0, -1))], ['Done', 190, () => { editing = null; }]].reduce((x, [n, w, run]) => { button(n, x, t, w, 76, n === 'Done' ? GO : n === 'Shift' && shift ? PICK : LIFT, INK, run, 30); return x + w + 8; }, 34);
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
      const end = from.id === 'end', content = end ? from.firstElementChild : from.querySelector('#panel-body'), top = end ? 30 : 116; hits = [];
      const body = () => { y = 0; kids(content, PAD, W - PAD * 2); if (api.asked && api.asked.isConnected && !own) { y += 20; row([{ textContent: 'No keyboard? Type here instead', classList: { contains: () => true }, click: () => { own = true; api.edit(api.asked); } }], PAD, W - PAD * 2); } };
      dry = true; body(); const full = y + 40; dry = false;
      const floor = editing ? H - KEYS : H, view = Math.min(full, floor - top); const more = full > view + 4, seen = view - (more ? 84 : 0); room = Math.max(0, full - seen); scroll = Math.min(scroll, room); height = editing ? H : Math.round(top + view);
      c.clearRect(0, 0, W, H); rect(0, 0, W, height, RIM, 40); rect(3, 3, W - 6, height - 6, T.back, 37);
      c.save(); c.beginPath(); c.rect(0, top, W, seen); c.clip(); c.translate(0, top - scroll); api.focusAt = null; const all = hits; hits = []; body(); c.restore();
      if (api.reveal && api.focusAt) { api.reveal = false; const [a, b] = api.focusAt, s = Math.max(0, Math.min(room, (a - scroll) - 70)); if (Math.abs(s - scroll) > 4) { scroll = s; return api.draw(from); } }
      hits = all.concat(hits.map(h => { const a = Math.max(top, h.y + top - scroll), b = Math.min(top + seen, h.y + top - scroll + h.h); return { ...h, y: a, h: b - a }; }).filter(h => h.h > 14));
      if (!end) { y = 34; write(document.getElementById('panel-title').textContent, PAD, W - 300, 50, { font: SHOWY, weight: 900 }); button('Step back', W - 230, 28, 190, 62, T.soft, T.ink, () => document.getElementById('close').click()); }
      if (more) { const t = top + seen + 10; rect(3, top + seen, W - 6, height - top - seen - 3, DIM, editing ? 0 : [0, 0, 34, 34]); button('Up', PAD, t, 200, 62, scroll > 1 ? LIFT : DIM, INK, () => api.scroll(-seen * .7)); button('More below', W - PAD - 260, t, 260, 62, scroll < room - 1 ? T.accent : DIM, INK, () => api.scroll(seen * .7)); }
      if (editing) keyboard(H - KEYS);
    },
    at(px, py) { return hits.find(h => px >= h.x && px <= h.x + h.w && py >= h.y && py <= h.y + h.h) || null; },
    keys: () => hits,
    get canScroll() { return room > 1; },
  };
  return api;
}
