// What the player is holding, how large pictures may be on it, and lettering that fits. Shared by every training.
const HAND = '"Patrick Hand","Segoe Print","Bradley Hand",cursive', SANS = '"Nunito","Segoe UI",system-ui,sans-serif', SHOW = '"Fredoka","Trebuchet MS",sans-serif', BOLD = '"Archivo",Arial,sans-serif';
// Sharper pictures and surfaces where there is memory for them: a computer, then a headset, then a phone.
const HEADSET = /OculusBrowser|Quest/.test(navigator.userAgent), APPLE = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Macintosh/.test(navigator.userAgent) && navigator.maxTouchPoints > 1 || location.hash === '#simple', PHONE = !HEADSET && (APPLE || matchMedia('(pointer:coarse)').matches);
// Phones close a page that uses too much memory, without warning. So a phone starts light, and if its last visit
// ended in a crash it asks before trying again, lighter (1). Safari gives up on a page that crashes twice in a row, so never retry unasked.
const phone = (() => {
  const KEY = 'smart-room-phone-2', put = v => { try { localStorage.setItem(KEY, JSON.stringify(v)); } catch {} };
  let was = {}; try { was = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const level = PHONE ? Math.min(2, (was.level | 0) + (was.open ? 1 : 0)) : 0, ask = PHONE && (level > 1 || !!was.open), mark = open => put({ level: next, open }); let next = level;
  if (PHONE) {
    // A page that closes normally says so. A page that crashes can't, and leaves the mark behind.
    if (ask) put({ level, open: false }); else { mark(document.visibilityState === 'visible'); document.addEventListener('visibilitychange', () => mark(document.visibilityState === 'visible')); addEventListener('pagehide', () => mark(false)); }
    log('phone picture', { simple: APPLE || level > 0, level, lastVisitCrashed: !!was.open });
  }
  return { level, ask, again() { put({ level: 1, open: false }); location.reload(); }, lighter() { next = Math.min(2, level + 1); mark(false); location.reload(); } };
})();
// iPhones always get the simple room. Other phones get it after a crash.
const SIMPLE = PHONE && (APPLE || phone.level > 0);
const PICTURE_SIZE = SIMPLE ? (phone.level ? 256 : 512) : PHONE ? 768 : HEADSET ? 1536 : 2048, SURFACE_SIZE = PHONE ? (phone.level ? 256 : 512) : HEADSET ? 1024 : 1536;
let sketch = null; // Phones reuse one canvas for every picture, because they are slow to give the memory back.

function wrapText(c, text, x, y, width, line) {
  for (const para of text.split('\n')) {
    let row = '';
    for (const word of para.split(' ')) {
      const t = row ? row + ' ' + word : word;
      if (c.measureText(t).width > width && row) { c.fillText(row, x, y); y += line; row = word; } else row = t;
    }
    c.fillText(row, x, y); y += line;
  }
  return y;
}

// The largest lettering, from `px` down, that keeps a text inside w by h. `y` is the top of the box. Returns where it ended.
function fitText(c, text, x, y, w, h, px, fam, wt = 600, gap = 1.2) {
  for (; ; px = Math.floor(px * .94)) {
    c.font = `${wt} ${px}px ${fam}`; let rows = 0, wide = false;
    for (const para of text.split('\n')) { let row = ''; for (const word of para.split(' ')) { if (c.measureText(word).width > w) wide = true; const t = row ? row + ' ' + word : word; if (row && c.measureText(t).width > w) { rows++; row = word; } else row = t; } rows++; }
    if (px < 22 || !wide && rows * px * gap <= h) return wrapText(c, text, x, y + px * .9, w, px * gap) - px * .9;
  }
}
