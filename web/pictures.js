// Draws every picture that hangs in the room. Layer numbers match the PIC_ names in scene.blood.
const HAND = '"Patrick Hand","Segoe Print","Bradley Hand",cursive', SANS = '"Nunito","Segoe UI",system-ui,sans-serif', SHOW = '"Fredoka","Trebuchet MS",sans-serif';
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
// Small line drawings for the three goals, drawn in a box 300 wide and 240 high.
const ICONS = {
  building: c => { c.rect(0, 50, 130, 190); c.rect(170, 0, 130, 240); }, printer: c => { c.rect(0, 100, 300, 130); c.rect(50, 10, 200, 90); },
  people: c => { for (let k = 0; k < 3; k++) { c.moveTo(90 + k * 105, 70); c.arc(50 + k * 105, 70, 40, 0, 7); c.moveTo(k * 105, 230); c.arc(50 + k * 105, 230, 50, Math.PI, 0); } },
  star: c => { for (let i = 0; i <= 10; i++) { const r = i % 2 ? 52 : 125, a = i * Math.PI / 5 - Math.PI / 2; c.lineTo(150 + Math.cos(a) * r, 125 + Math.sin(a) * r); } },
  heart: c => { c.moveTo(150, 235); c.bezierCurveTo(-40, 120, 40, -40, 150, 65); c.bezierCurveTo(260, -40, 340, 120, 150, 235); },
  leaf: c => { c.moveTo(40, 235); c.bezierCurveTo(20, 60, 140, 10, 280, 10); c.bezierCurveTo(290, 160, 200, 230, 70, 195); c.moveTo(40, 235); c.quadraticCurveTo(110, 130, 200, 85); },
  cup: c => { c.moveTo(70, 10); c.lineTo(230, 10); c.bezierCurveTo(230, 120, 190, 150, 150, 155); c.bezierCurveTo(110, 150, 70, 120, 70, 10); c.moveTo(230, 35); c.bezierCurveTo(300, 35, 280, 110, 215, 110); c.moveTo(70, 35); c.bezierCurveTo(0, 35, 20, 110, 85, 110); c.moveTo(150, 155); c.lineTo(150, 205); c.moveTo(85, 230); c.lineTo(215, 230); },
  box: c => { c.rect(20, 70, 260, 165); c.moveTo(20, 70); c.lineTo(65, 10); c.lineTo(235, 10); c.lineTo(280, 70); c.moveTo(150, 10); c.lineTo(150, 125); },
  brush: c => { c.rect(20, 10, 230, 80); c.moveTo(250, 50); c.lineTo(285, 50); c.lineTo(285, 130); c.lineTo(145, 130); c.lineTo(145, 160); c.rect(120, 160, 50, 75); },
  pen: c => { c.moveTo(30, 230); c.lineTo(55, 150); c.lineTo(205, 5); c.lineTo(260, 60); c.lineTo(110, 205); c.closePath(); c.moveTo(165, 45); c.lineTo(220, 100); },
  phone: c => { c.roundRect(80, 0, 140, 238, 22); c.moveTo(130, 200); c.lineTo(170, 200); },
  bed: c => { c.moveTo(10, 40); c.lineTo(10, 230); c.moveTo(10, 180); c.lineTo(290, 180); c.lineTo(290, 230); c.moveTo(290, 180); c.lineTo(290, 125); c.lineTo(130, 125); c.lineTo(130, 180); c.moveTo(105, 140); c.arc(70, 140, 35, 0, 7); },
  basket: c => { c.moveTo(10, 100); c.lineTo(290, 100); c.lineTo(250, 235); c.lineTo(50, 235); c.closePath(); c.moveTo(70, 100); c.lineTo(125, 10); c.moveTo(230, 100); c.lineTo(175, 10); },
  map: c => { c.moveTo(150, 235); c.bezierCurveTo(60, 130, 60, 10, 150, 10); c.bezierCurveTo(240, 10, 240, 130, 150, 235); c.moveTo(185, 90); c.arc(150, 90, 35, 0, 7); },
};

// w and h are the picture's own units, stretched to a square layer and unstretched again on the wall.
function drawPicture(layer, room) {
  const sizes = [[1960, 1140], [1560, 980], [1420, 840], [660, 860], [780, 860], [580, 860], [1720, 1120], [560, 420], [1000, 200], [1000, 1000], [1040, 680], [440, 600], [980, 290], [200, 300], [2980, 2180]];
  const [w, h] = sizes[layer], el = PHONE ? sketch ||= document.createElement('canvas') : document.createElement('canvas');
  el.width = el.height = PICTURE_SIZE;
  const c = el.getContext('2d');
  c.scale(PICTURE_SIZE / w, PICTURE_SIZE / h);
  const K = room.story.c, [INK, HOT] = K.look.ink || ['#1f9d92', '#e8503e'];
  const fill = (s, x = 0, y = 0, a = w, b = h) => { c.fillStyle = s; c.fillRect(x, y, a, b); };
  const font = (px, fam = SANS, wt = fam === SHOW ? 600 : fam === SANS ? 600 : 400) => { c.font = `${wt} ${px}px ${fam}`; };
  [() => { // Whiteboard
    fill('#e9ecea');
    c.fillStyle = '#3f6a78'; font(54, SANS, 600); c.fillText(K.board.label, 90, 120);
    c.fillStyle = '#16343a';
    const s = room.objective(room.stage); fitText(c, s, 90, 185, w - 180, room.stage ? 890 : 260, room.stage ? 116 : 150, HAND, 400, 1.24);
    if (room.stage === 0) { c.strokeStyle = '#a8322a'; c.lineWidth = 9; c.beginPath(); c.moveTo(95, 520); c.bezierCurveTo(500, 480, 900, 560, 1380, 505); c.stroke(); c.fillStyle = '#a8322a'; font(74, HAND); c.textAlign = 'right'; c.fillText(K.board.scribble, w - 130, 700); c.textAlign = 'left'; }
  }, () => { // Corkboard
    fill('#d99a58');
    for (let i = 0; i < 5200; i++) { c.fillStyle = ['#bd7f42', '#eab477', '#c98b4c'][i % 3]; c.globalAlpha = .5; c.fillRect(i * 137.5 % w, i * 71.3 % h, 5, 4); }
    c.globalAlpha = 1;
    [[60, 90, -.05, '#f7f1dd'], [560, 210, .035, '#dfeceb'], [1050, 80, -.02, '#f3dcd2']].forEach(([x, y, r, bg], i) => { const t = K.cards.say[i];
      c.save(); c.translate(x + 220, y + 260); c.rotate(r); c.shadowColor = '#0008'; c.shadowBlur = 22; c.shadowOffsetY = 10;
      fill(bg, -225, -260, 450, 560); c.shadowColor = 'transparent'; c.fillStyle = '#2a2520'; fitText(c, t, -185, -205, 380, 480, 62, HAND, 400, 1.24);
      c.fillStyle = '#a8322a'; c.beginPath(); c.arc(0, -235, 17, 0, 7); c.fill(); c.restore();
    });
  }, () => { // Monitor
    fill('#1d2b5c'); c.fillStyle = '#d8f3ee'; fitText(c, K.screen.title, 70, 54, 1280, 80, 62, SANS, 700); const top = Math.max(...K.screen.figures);
    K.screen.days.forEach((d, i) => {
      const v = room.reading(i), x = 90 + i * 258, b = v / top * 418;
      fill(v === top ? '#ff8a5c' : '#5fd9c8', x, 640 - b, 180, b);
      c.fillStyle = '#f2fffc'; font(66, SANS, 700); c.textAlign = 'center'; c.fillText(v, x + 90, 622 - b); font(50, SANS, 500); c.fillStyle = '#9ccac3'; c.fillText(d, x + 90, 706); c.textAlign = 'left';
    });
    fill('#f3e7a6', 70, 738, 1280, 76); c.fillStyle = '#2a2520'; font(46, HAND); c.fillText(BOOK.training.median, 110, 792);
  }, () => { // Trial report
    fill('#fffaf0'); fill(INK, 0, 0, w, 150); c.fillStyle = '#fffaf0'; font(56, SHOW); c.fillText(K.report.name, 50, 95);
    c.fillStyle = '#24302f'; fitText(c, K.report.test, 50, 178, 560, 150, 42, SANS, 500, 1.2);
    c.fillStyle = '#d93a2b'; fitText(c, K.report.big, 45, 328, 570, 170, 150, SHOW, 600, 1);
    c.fillStyle = '#24302f'; fitText(c, K.report.sub, 50, 492, 560, 90, 38, SANS, 600, 1.2);
    fill('#c9bfa6', 50, 596, 560, 4); c.fillStyle = '#24302f'; fitText(c, K.report.limit, 50, 622, 560, 200, 42, SANS, 600, 1.25);
  }, () => { // Exit survey
    fill('#f1ecdf'); c.fillStyle = '#24302f'; fitText(c, K.survey.title, 50, 36, 680, 145, 66, SHOW, 600, 1.08);
    K.survey.rows.forEach(([t, v], i, all) => {
      const y = 200 + i * 158; c.fillStyle = '#24302f'; font(44, SANS, 600); c.fillText(t, 50, y + 40); c.textAlign = 'right'; c.fillText(v + '%', 725, y + 40); c.textAlign = 'left';
      fill('#d8cfba', 50, y + 62, 675, 44); fill(i ? INK : HOT, 50, y + 62, 675 * v / all[0][1], 44);
    });
  }, () => { // Calendar
    fill('#fffaf0'); fill(HOT, 0, 0, w, 150); c.fillStyle = '#fff'; font(70, SHOW); c.fillText(K.plan.title, 45, 100);
    K.plan.dates.forEach(([d, t], i) => {
      const y = 260 + i * 270; c.fillStyle = '#a8322a'; fitText(c, d, 45, y - 68, 490, 84, 76, SHOW, 600, 1); c.fillStyle = '#24302f'; fitText(c, t, 45, y + 24, 495, 160, 42, SANS, 500, 1.2);
    });
    c.save(); c.translate(60, 800); c.rotate(-.05); c.fillStyle = '#1d4b4d'; fitText(c, K.plan.scribble, 0, -40, 470, 60, 46, HAND, 400); c.restore();
  }, () => { // Three company goals
    fill(INK);
    ['#ffc93c', '#fff6e3', '#8fe3d6'].forEach((bg, i) => { const t = room.option(3, 0, i);
      const x = 60 + i * 550; fill(bg, x, 130, 500, 860); c.fillStyle = '#17302f'; font(44, SANS, 600); c.fillText(K.goals, x + 45, 215); fitText(c, t, x + 45, 250, 415, 400, 88, SHOW, 600, 1.12);
      c.strokeStyle = '#17302f'; c.lineWidth = 12; c.beginPath();
      c.lineJoin = c.lineCap = 'round'; c.save(); c.translate(x + 100, 695); ICONS[K.icons[i]](c); c.restore();
      c.stroke();
    });
  }, () => { // Team photo, faded with age
    const wall = c.createLinearGradient(0, 0, w, 300); wall.addColorStop(0, '#ffe08a'); wall.addColorStop(1, '#ffb45e'); fill(wall);
    const shade = (x, y, r, a, b) => { const g = c.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r * 1.15); g.addColorStop(0, a); g.addColorStop(.75, a); g.addColorStop(1, b); return g; };
    for (let i = 0; i < 6; i++) { const x = 75 + i * 82, y = i % 2 ? 138 : 172, skin = [['#b98560', '#96653f'], ['#e2b08a', '#c28c64'], ['#f5cfa8', '#d9a678'], ['#a8704a', '#85532f'], ['#e8b98f', '#c79166'], ['#8a5a3e', '#6b4028']][i], cloth = [['#1f9d92', '#157a71'], ['#e8503e', '#bd3a2a'], ['#4a78d0', '#3459a5'], ['#ffc93c', '#dba21c'], ['#5fbf6a', '#3f9a4b'], ['#a070d8', '#7a4cb0']][i];
      c.fillStyle = shade(x, y + 105, 60, ...cloth); c.beginPath(); c.moveTo(x - 50, 340); c.bezierCurveTo(x - 54, y + 62, x - 26, y + 48, x, y + 44); c.bezierCurveTo(x + 26, y + 48, x + 54, y + 62, x + 50, 340); c.fill();
      c.fillStyle = skin[1]; c.fillRect(x - 9, y + 20, 18, 30); c.fillStyle = shade(x, y, 30, ...skin); c.beginPath(); c.ellipse(x, y, 23, 30, 0, 0, 7); c.fill();
      c.fillStyle = ['#1d130d', '#3b2415', '#6b4a28', '#120c08', '#2a1a10', '#0d0907'][i]; c.beginPath(); c.ellipse(x, y - 9, 26, i % 2 ? 27 : 24, 0, Math.PI, 0); c.quadraticCurveTo(x + 14, y - 14, x, y - 16); c.quadraticCurveTo(x - 16, y - 12, x - 26, y - 6); c.fill();
      c.fillStyle = '#2d2a4a'; for (const e of [-8, 8]) { c.beginPath(); c.arc(x + e, y + 1, 3.2, 0, 7); c.fill(); } c.strokeStyle = '#2d2a4a'; c.lineWidth = 2.6; c.lineCap = 'round'; c.beginPath(); c.arc(x, y + 8, 8, .25, Math.PI - .25); c.stroke();
      // Party hats, worn with varying enthusiasm.
      const hat = ['#c43d2f', '#e0a93e', '#2f7f83'][i % 3]; c.save(); c.translate(x, y - 26); c.rotate([-.16, .1, -.05, .22, -.1, .14][i]); c.fillStyle = hat; c.beginPath(); c.moveTo(-17, 0); c.lineTo(0, -50); c.lineTo(17, 0); c.fill(); c.fillStyle = '#f3e7c8'; c.fillRect(-12, -14, 24, 5); c.fillRect(-7, -29, 14, 5); c.beginPath(); c.arc(0, -51, 6, 0, 7); c.fill(); c.restore(); }
        fill('#e6ddc8', 0, 330, w, 90); c.fillStyle = '#24302f'; fitText(c, K.photo.caption, 24, 352, w - 48, 60, 36, HAND, 400);
  }, () => { // Lamp letters
    BOOK.training.word.split('').forEach((t, i) => { const x = 100 + i * 200, r = c.createRadialGradient(x, 100, 5, x, 100, 100); r.addColorStop(0, '#ffd08a'); r.addColorStop(1, '#b8651c'); c.fillStyle = r; c.fillRect(i * 200, 0, 200, 200); c.fillStyle = '#2b1204'; font(150, SHOW); c.textAlign = 'center'; c.fillText(t, x, 154); });
  }, () => { // Clock face
    fill('#efe6d0'); c.translate(500, 500); c.fillStyle = '#241a12'; c.textAlign = 'center'; c.textBaseline = 'middle'; font(108, SHOW);
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { c.save(); c.rotate(i * Math.PI / 6); c.fillText(t, 0, -365); c.restore(); });
    for (let i = 0; i < 60; i++) { c.save(); c.rotate(i * Math.PI / 30); c.fillRect(-3, -470, i % 5 ? 5 : 11, 32); c.restore(); }
  }, () => { // Low sun over the city, soft with distance
    const s = c.createLinearGradient(0, 0, 0, h); [[0, '#2f8fd8'], [.35, '#74c3f0'], [.58, '#ffcf8f'], [.74, '#ffe08a'], [1, '#ffb173']].forEach(([t, v]) => s.addColorStop(t, v)); fill(s);
    const rnd = n => { const v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v); };
    for (let i = 0; i < 260; i++) { const band = i % 7, x = rnd(i) * w * 1.2 - 100, y = 60 + band * 48 + rnd(i + 500) * 34, r = 40 + rnd(i + 900) * 90, g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, band > 3 ? '#fff0d62e' : '#ffffff26'); g.addColorStop(1, '#ffffff00'); c.save(); c.translate(x, y); c.scale(2.6, .42); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); }
    const r = c.createRadialGradient(400, 430, 8, 400, 430, 420); r.addColorStop(0, '#fffdf2'); r.addColorStop(.09, '#fff3cff0'); r.addColorStop(.3, '#ffe2a066'); r.addColorStop(1, '#ffd59a00'); fill(r);
    const view = K.look.view, low = (col, y) => { fill(col, 0, h - y, w, y); }, hill = (col, y, tall, wide, at) => { c.fillStyle = col; c.beginPath(); c.moveTo(0, h); for (let x = 0; x <= w; x += 20) c.lineTo(x, h - y - tall * (.5 + .5 * Math.sin(x / wide + at))); c.lineTo(w, h); c.fill(); };
    if (view === 'sea') {
      const sea = c.createLinearGradient(0, h - 235, 0, h); [[0, '#ffc98a'], [.25, '#4fa9bd'], [1, '#1c6f93']].forEach(([t, v]) => sea.addColorStop(t, v)); hill('#b98fb0', 225, 55, 150, 2.2); c.fillStyle = sea; c.fillRect(0, h - 235, w, 235);
      for (let i = 0; i < 90; i++) { const y = h - 228 + rnd(i) * 180, near = (y - h + 235) / 235; fill('#fff0c8' + (i % 3 ? '40' : '80'), 400 + (rnd(i + 40) - .5) * (120 + near * 420), y, 14 + near * 46, 2 + near * 3); }
      for (const [x, y, k] of [[690, 262, 1], [860, 246, .6]]) { c.fillStyle = '#fff6e3'; c.beginPath(); c.moveTo(x, h - y - 70 * k); c.lineTo(x + 38 * k, h - y); c.lineTo(x, h - y); c.moveTo(x - 5 * k, h - y - 56 * k); c.lineTo(x - 30 * k, h - y); c.lineTo(x - 5 * k, h - y); c.fill(); fill('#8d3b2f', x - 34 * k, h - y + 3, 74 * k, 9 * k); }
      c.fillStyle = '#2f6b4a'; for (const [x, t] of [[70, 0], [955, 1]]) { fill('#5b3a26', x - 5, h - 330, 10, 330); c.fillStyle = '#2f6b4a'; for (let i = 0; i < 7; i++) { c.save(); c.translate(x, h - 330); c.rotate(i * .9 + t); c.beginPath(); c.ellipse(52, 0, 56, 11, .25, 0, 7); c.fill(); c.restore(); } }
      low('#e8cf9a', 34); return;
    }
    if (view === 'park') { hill('#9cc7a4', 190, 60, 170, .5); hill('#6cae7c', 130, 50, 110, 2); hill('#3f8f5c', 60, 46, 140, 4); for (let i = 0; i < 22; i++) { const x = rnd(i) * w, y = h - 60 - rnd(i + 9) * 100, r = 26 + rnd(i + 70) * 30; fill('#5b3a26', x - 4, y - 10, 8, 50); c.fillStyle = i % 5 ? '#2f7d4f' : '#e59a4a'; c.beginPath(); c.arc(x, y - 30, r, 0, 7); c.arc(x + r * .7, y - 12, r * .7, 0, 7); c.fill(); } return; }
    if (view === 'yard') {
      hill('#d59aa0', 200, 30, 190, 1); [[40, 250, 190, '#9a7aa8'], [330, 200, 260, '#7f6a9e'], [700, 270, 230, '#8c72a4']].forEach(([x, y, a, col]) => { fill(col, x, h - y, a, y); c.beginPath(); for (let k = 0; k < 4; k++) { c.moveTo(x + k * a / 4, h - y); c.lineTo(x + (k + 1) * a / 4, h - y - 34); c.lineTo(x + (k + 1) * a / 4, h - y); } c.fill(); for (let k = 0; k < 6; k++) fill('#ffd48a', x + 18 + k * a / 6.4, h - y + 34, a / 13, 18); });
      for (const x of [270, 655]) { fill('#6a5a90', x, h - 400, 26, 400); for (let k = 0; k < 5; k++) { c.fillStyle = '#fff6e855'; c.beginPath(); c.arc(x + 20 + k * 26, h - 420 - k * 24, 20 + k * 9, 0, 7); c.fill(); } }
      low('#5c5f78', 90); for (let i = 0; i < 7; i++) { const x = 20 + i * 150, col = ['#d9563f', '#33708a', '#f0b94a', '#43b3a6'][i % 4]; fill(col, x, h - 140, 128, 74); for (let k = 1; k < 7; k++) fill('#0000001c', x + k * 18, h - 140, 5, 74); if (i % 3 === 0) fill('#ee8a4e', x + 14, h - 212, 118, 70); } return;
    }
    if (view === 'street') {
      for (let i = 0; i < 7; i++) { const x = i * 152 - 12, y = 300 + rnd(i + 3) * 110, col = ['#e9a06c', '#d97f78', '#f0c27a', '#b98ab0', '#8fb7a8'][i % 5]; fill(col, x, h - y, 146, y); c.fillStyle = '#8a4b4a'; c.beginPath(); c.moveTo(x - 6, h - y); c.lineTo(x + 73, h - y - 58); c.lineTo(x + 152, h - y); c.fill(); for (let r = 0; r < 3; r++) for (let k = 0; k < 2; k++) { fill('#fff3d8', x + 24 + k * 62, h - y + 30 + r * 74, 36, 48); fill((r * 2 + k + i) % 3 ? '#5a6f94' : '#ffd977', x + 28 + k * 62, h - y + 34 + r * 74, 28, 40); }
        fill('#5b3a3a', x + 8, h - 96, 130, 96); fill('#ffe2a0', x + 18, h - 74, 110, 60); for (let k = 0; k < 6; k++) fill(k % 2 ? '#fff6e3' : ['#d9563f', '#2f8f7d', '#33508a'][i % 3], x + 4 + k * 23, h - 108, 23, 26); }
      low('#6d6a80', 16); return;
    }
    if (view === 'site') { hill('#e0a88f', 170, 36, 160, 0); for (const [x, y, k] of [[240, 560, 1], [760, 470, .8]]) { c.strokeStyle = '#d9761c'; c.lineWidth = 7 * k; c.beginPath(); c.moveTo(x, h); c.lineTo(x, h - y); c.moveTo(x - 90 * k, h - y + 40); c.lineTo(x + 290 * k, h - y + 40); c.moveTo(x, h - y); c.lineTo(x + 280 * k, h - y + 38); c.moveTo(x, h - y); c.lineTo(x - 85 * k, h - y + 38); c.stroke(); c.lineWidth = 2; c.beginPath(); c.moveTo(x + 210 * k, h - y + 40); c.lineTo(x + 210 * k, h - y + 170); c.stroke(); fill('#7a5f52', x + 185 * k, h - y + 170, 50 * k, 24 * k); fill('#5d6b80', x - 88 * k, h - y + 40, 34 * k, 34 * k); }
      for (const [x, y, a] of [[330, 330, 250], [40, 230, 170], [820, 280, 190]]) { for (let f = 0; f * 52 < y; f++) { fill('#8a7f92', x, h - f * 52 - 12, a, 12); for (let k = 0; k <= 5; k++) fill('#6f6580', x + k * (a - 10) / 5, h - f * 52 - 52, 10, 44); } } low('#a07a58', 40); return; }
    [['#f2a58e', 40, 96, 70], ['#d07f9a', 52, 60, 100], ['#8a63a8', 66, 22, 130], ['#4a3f86', 88, -26, 150]].forEach(([col, bw, up, tall], k) => {
      for (let i = 0; i * bw < w + bw; i++) { const t = 30 + rnd(i + k * 60) * tall, x = i * bw - rnd(k) * bw, y = h - t - up - 60; fill(col, x, y, bw * (.72 + rnd(i * 3 + k) * .3), h); if (k > 1) { for (let q = 0; q < 14; q++) if (rnd(i * 31 + q + k * 7) > .72) fill('#ffd48a', x + 6 + q % 4 * bw * .17, y + 9 + (q / 4 | 0) * 15, bw * .08, 6); } if (rnd(i + k * 9) > .8) fill(col, x + bw * .35, y - 22, 3, 24); }
      const haze = c.createLinearGradient(0, h - 260, 0, h); haze.addColorStop(0, '#ffd9a800'); haze.addColorStop(1, '#ffd9a840'); fill(haze);
    });
  }, () => { // Panel beside the door
    fill('#2d2a4a'); c.strokeStyle = '#ffc93c'; c.lineWidth = 6; c.strokeRect(22, 22, w - 44, h - 44); c.fillStyle = '#ffdf8a'; font(58, SHOW); wrapText(c, 'Now write one of your own', 55, 120, 340, 68);
    for (let i = 0; i < 5; i++) { c.fillStyle = '#ffdf8a'; font(44, SHOW); c.fillText(BOOK.training.word[i], 55, 345 + i * 50); fill('#5b4526', 115, 338 + i * 50, 260, 5); }
  }, () => { // Dial plate
    fill('#2d2a4a'); c.textAlign = 'center';
    [0, 1, 2].forEach(i => { const t = room.groupLabel(0, i).split(' ')[0].replace(/\W/g, ''), x = 160 + i * 330, y = 120; c.fillStyle = '#ffdf8a'; font(46, SHOW); c.fillText(t, x, 260); [-.75, 0, .75].forEach(a => { c.save(); c.translate(x, y); c.rotate(a); c.fillRect(-4, -92, 8, 26); c.restore(); }); });
  }, () => { // Keypad
    fill('#20282a'); fill('#07130f', 24, 22, 152, 54); c.fillStyle = '#74e0a4'; font(44, 'Consolas,monospace', 700); c.textAlign = 'center'; c.fillText(room.stage > 1 ? 'OPEN' : '- -', 100, 65);
    for (let i = 0; i < 12; i++) { const x = 24 + i % 3 * 54, y = 92 + (i / 3 | 0) * 48; fill('#cfc6b2', x, y, 44, 38); c.fillStyle = '#20282a'; font(28, SANS, 700); c.fillText('123456789*0#'[i], x + 22, y + 29); }
  }, () => { // Rug: a woven medallion pattern
    const ink = { red: '#d9563f', navy: '#33508a', gold: '#f0b94a', cream: '#fbeac6', rust: '#ee8a4e', teal: '#43b3a6' }, W = w / 2, H = h / 2;
    fill(ink.red); fill(ink.gold, 40, 40, w - 80, h - 80); fill(ink.navy, 58, 58, w - 116, h - 116); fill(ink.gold, 318, 318, w - 636, h - 636); fill(ink.red, 336, 336, w - 672, h - 672);
    const bloom = (x, y, r, k, a, b, d) => { for (let i = 0; i < k; i++) { c.save(); c.translate(x, y); c.rotate(i * 2 * Math.PI / k); c.fillStyle = a; c.beginPath(); c.ellipse(0, -r * .62, r * .2, r * .38, 0, 0, 7); c.fill(); c.fillStyle = b; c.beginPath(); c.ellipse(0, -r * .62, r * .09, r * .22, 0, 0, 7); c.fill(); c.restore(); } c.fillStyle = d; c.beginPath(); c.arc(x, y, r * .26, 0, 7); c.fill(); c.fillStyle = a; c.beginPath(); c.arc(x, y, r * .12, 0, 7); c.fill(); };
    const across = 29, down = 21; for (let i = 0; i < across; i++) for (const y of [188, h - 188]) bloom(188 + i * (w - 376) / (across - 1), y, i % 2 ? 40 : 50, 8, i % 2 ? ink.cream : ink.rust, i % 2 ? ink.teal : ink.gold, i % 2 ? ink.red : ink.cream);
    for (let i = 1; i < down - 1; i++) for (const x of [188, w - 188]) bloom(x, 188 + i * (h - 376) / (down - 1), i % 2 ? 40 : 50, 8, i % 2 ? ink.cream : ink.rust, i % 2 ? ink.teal : ink.gold, i % 2 ? ink.red : ink.cream);
    for (let i = 0; i < 120; i++) for (const y of [80, 292, h - 104, h - 316]) fill(i % 2 ? ink.cream : ink.rust, 74 + i * (w - 148) / 120, y, 14, 14);
    for (let y = 0; y < 19; y++) for (let x = 0; x < 27; x++) { const X = 430 + x * (w - 860) / 26, Y = 420 + y * (h - 840) / 18; if (Math.hypot((X - W) / 860, (Y - H) / 560) > 1.02) bloom(X, Y, (x + y) % 2 ? 24 : 33, 6, (x + y) % 2 ? ink.gold : ink.cream, ink.teal, ink.navy); }
    const star = (rx, ry, col) => { c.fillStyle = col; c.beginPath(); for (let i = 0; i <= 160; i++) { const t = i / 160 * Math.PI * 2, k = 1 + .075 * Math.cos(t * 16); c.lineTo(W + Math.cos(t) * rx * k, H + Math.sin(t) * ry * k); } c.fill(); };
    star(830, 530, ink.gold); star(808, 510, ink.navy); star(640, 400, ink.gold); star(622, 384, ink.rust); star(400, 262, ink.cream); star(384, 248, ink.teal);
    for (let i = 0; i < 44; i++) { const t = i / 44 * Math.PI * 2; bloom(W + Math.cos(t) * 722, H + Math.sin(t) * 452, 30, 6, ink.cream, ink.red, ink.gold); } for (let i = 0; i < 28; i++) { const t = i / 28 * Math.PI * 2; bloom(W + Math.cos(t) * 505, H + Math.sin(t) * 318, 32, 8, ink.navy, ink.gold, ink.cream); }
    for (const [q, k, a, b] of [[210, 24, ink.gold, ink.navy], [160, 18, ink.cream, ink.red], [95, 12, ink.rust, ink.gold]]) bloom(W, H, q, k, a, b, ink.navy);
    // Age: uneven dye and worn patches.
    for (let i = 0; i < 40; i++) { const x = i * 733 % w, y = i * 417 % h, r = 180 + i * 37 % 240, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, i % 2 ? '#e8d4a81c' : '#1a0c0820'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  }][layer]();
  return el;
}
