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

// w and h are the picture's own units, stretched to a square layer and unstretched again on the wall.
function drawPicture(layer, room) {
  const sizes = [[1960, 1140], [1560, 980], [1420, 840], [660, 860], [780, 860], [580, 860], [1720, 1120], [560, 420], [1000, 200], [1000, 1000], [1040, 680], [440, 600], [980, 290], [200, 300], [2980, 2180]];
  const [w, h] = sizes[layer], el = PHONE ? sketch ||= document.createElement('canvas') : document.createElement('canvas');
  el.width = el.height = PICTURE_SIZE;
  const c = el.getContext('2d');
  c.scale(PICTURE_SIZE / w, PICTURE_SIZE / h);
  const fill = (s, x = 0, y = 0, a = w, b = h) => { c.fillStyle = s; c.fillRect(x, y, a, b); };
  const font = (px, fam = SANS, wt = fam === SHOW ? 600 : fam === SANS ? 600 : 400) => { c.font = `${wt} ${px}px ${fam}`; };
  [() => { // Whiteboard
    fill('#e9ecea');
    c.fillStyle = '#3f6a78'; font(54, SANS, 600); c.fillText('Next year\u2019s objective', 90, 120);
    c.fillStyle = '#16343a';
    const s = room.objective(room.stage), px = s.length < 40 ? 150 : s.length < 90 ? 112 : s.length < 140 ? 98 : 80;
    font(px, HAND, 400); wrapText(c, s, 90, 170 + px, w - 180, px * 1.28);
    if (room.stage === 0) { c.strokeStyle = '#a8322a'; c.lineWidth = 9; c.beginPath(); c.moveTo(95, 520); c.bezierCurveTo(500, 480, 900, 560, 1380, 505); c.stroke(); c.fillStyle = '#a8322a'; font(74, HAND); c.fillText('How? By when? Says who?', 780, 680); }
  }, () => { // Corkboard
    fill('#d99a58');
    for (let i = 0; i < 5200; i++) { c.fillStyle = ['#bd7f42', '#eab477', '#c98b4c'][i % 3]; c.globalAlpha = .5; c.fillRect(i * 137.5 % w, i * 71.3 % h, 5, 4); }
    c.globalAlpha = 1;
    [['I emailed on Monday. Nobody replied until Tuesday.', 60, 90, -.05, '#f7f1dd'], ['Good answer, but it took most of a day to arrive.', 560, 210, .035, '#dfeceb'], ['The phone team picked up straight away. Email? Silence.', 1050, 80, -.02, '#f3dcd2']].forEach(([t, x, y, r, bg]) => {
      c.save(); c.translate(x + 220, y + 260); c.rotate(r); c.shadowColor = '#0008'; c.shadowBlur = 22; c.shadowOffsetY = 10;
      fill(bg, -225, -260, 450, 560); c.shadowColor = 'transparent'; c.fillStyle = '#2a2520'; font(62, HAND); wrapText(c, t, -185, -145, 380, 78);
      c.fillStyle = '#a8322a'; c.beginPath(); c.arc(0, -235, 17, 0, 7); c.fill(); c.restore();
    });
  }, () => { // Monitor
    fill('#1d2b5c'); c.fillStyle = '#d8f3ee'; font(62, SANS, 700); c.fillText('Hours to a first email reply', 70, 110);
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].forEach((d, i) => {
      const v = room.reading(i), x = 90 + i * 258, b = v * 13.5;
      fill(v > 25 ? '#ff8a5c' : '#5fd9c8', x, 640 - b, 180, b);
      c.fillStyle = '#f2fffc'; font(66, SANS, 700); c.textAlign = 'center'; c.fillText(v, x + 90, 622 - b); font(50, SANS, 500); c.fillStyle = '#9ccac3'; c.fillText(d, x + 90, 706); c.textAlign = 'left';
    });
    fill('#f3e7a6', 70, 738, 1280, 76); c.fillStyle = '#2a2520'; font(46, HAND); c.fillText('Typical means the middle value, not the average.', 110, 792);
  }, () => { // Trial report
    fill('#fffaf0'); fill('#1f9d92', 0, 0, w, 150); c.fillStyle = '#f1ecdf'; font(56, SHOW); c.fillText('Trial report', 50, 95);
    c.fillStyle = '#24302f'; font(42, SANS, 500); wrapText(c, 'Reply templates, tested for two weeks', 50, 220, 560, 52);
    font(150, SHOW); c.fillStyle = '#d93a2b'; c.fillText('8 hours', 45, 460);
    c.fillStyle = '#24302f'; font(38); wrapText(c, 'Typical first reply, same team.', 50, 520, 560, 48);
    fill('#c9bfa6', 50, 575, 560, 4); c.fillStyle = '#24302f'; font(38, SANS, 600); wrapText(c, 'To reach 1 hour: six more people. No budget for them.', 50, 645, 550, 52);
  }, () => { // Exit survey
    fill('#f1ecdf'); c.fillStyle = '#24302f'; font(66, SHOW); wrapText(c, 'Why did you leave us?', 50, 110, 700, 72);
    [['Slow replies', 41], ['Price', 22], ['Missing features', 19], ['Other reasons', 18]].forEach(([t, v], i) => {
      const y = 200 + i * 158; c.fillStyle = '#24302f'; font(44, SANS, 600); c.fillText(t, 50, y + 40); c.textAlign = 'right'; c.fillText(v + '%', 725, y + 40); c.textAlign = 'left';
      fill('#d8cfba', 50, y + 62, 675, 44); fill(i ? '#5cc4b8' : '#e8503e', 50, y + 62, 675 * v / 41, 44);
    });
  }, () => { // Calendar
    fill('#fffaf0'); fill('#e8503e', 0, 0, w, 150); c.fillStyle = '#fff'; font(70, SHOW); c.fillText('Next year', 45, 100);
    [['1 March', 'Reply templates go live'], ['1 July', 'Yearly renewals open. Customers decide whether to stay.']].forEach(([d, t], i) => {
      const y = 260 + i * 270; c.fillStyle = '#a8322a'; font(76, SHOW); c.fillText(d, 45, y); c.fillStyle = '#24302f'; font(42, SANS, 500); wrapText(c, t, 45, y + 62, 500, 50);
    });
    c.save(); c.translate(60, 800); c.rotate(-.05); c.fillStyle = '#1d4b4d'; font(46, HAND); c.fillText('1 January: gym (once)', 0, 0); c.restore();
  }, () => { // Three company goals
    fill('#2f7f9a');
    [['Open a second office', '#ffc93c'], ['Keep the customers we have', '#fff6e3'], ['Cut printing costs', '#8fe3d6']].forEach(([t, bg], i) => {
      const x = 60 + i * 550; fill(bg, x, 130, 500, 860); c.fillStyle = '#17302f'; font(44, SANS, 600); c.fillText('Company goal', x + 45, 215); font(88, SHOW); wrapText(c, t, x + 45, 330, 420, 100);
      c.strokeStyle = '#17302f'; c.lineWidth = 12; c.beginPath();
      if (i === 0) { c.rect(x + 60, 740, 150, 190); c.rect(x + 270, 680, 150, 250); } else if (i === 1) { for (let k = 0; k < 3; k++) { c.moveTo(x + 150 + k * 110, 770); c.arc(x + 110 + k * 110, 770, 40, 0, 7); c.moveTo(x + 60 + k * 110, 920); c.arc(x + 110 + k * 110, 920, 50, Math.PI, 0); } } else { c.rect(x + 90, 790, 300, 130); c.rect(x + 140, 700, 200, 90); }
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
        fill('#e6ddc8', 0, 330, w, 90); c.fillStyle = '#24302f'; font(34, HAND); c.fillText('Support team: every customer email', 24, 386);
  }, () => { // Lamp letters
    'SMART'.split('').forEach((t, i) => { const x = 100 + i * 200, r = c.createRadialGradient(x, 100, 5, x, 100, 100); r.addColorStop(0, '#ffd08a'); r.addColorStop(1, '#b8651c'); c.fillStyle = r; c.fillRect(i * 200, 0, 200, 200); c.fillStyle = '#2b1204'; font(150, SHOW); c.textAlign = 'center'; c.fillText(t, x, 154); });
  }, () => { // Clock face
    fill('#efe6d0'); c.translate(500, 500); c.fillStyle = '#241a12'; c.textAlign = 'center'; c.textBaseline = 'middle'; font(108, SHOW);
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { c.save(); c.rotate(i * Math.PI / 6); c.fillText(t, 0, -365); c.restore(); });
    for (let i = 0; i < 60; i++) { c.save(); c.rotate(i * Math.PI / 30); c.fillRect(-3, -470, i % 5 ? 5 : 11, 32); c.restore(); }
  }, () => { // Low sun over the city, soft with distance
    const s = c.createLinearGradient(0, 0, 0, h); [[0, '#2f8fd8'], [.35, '#74c3f0'], [.58, '#ffcf8f'], [.74, '#ffe08a'], [1, '#ffb173']].forEach(([t, v]) => s.addColorStop(t, v)); fill(s);
    const rnd = n => { const v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v); };
    for (let i = 0; i < 260; i++) { const band = i % 7, x = rnd(i) * w * 1.2 - 100, y = 60 + band * 48 + rnd(i + 500) * 34, r = 40 + rnd(i + 900) * 90, g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, band > 3 ? '#fff0d62e' : '#ffffff26'); g.addColorStop(1, '#ffffff00'); c.save(); c.translate(x, y); c.scale(2.6, .42); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); }
    const r = c.createRadialGradient(400, 430, 8, 400, 430, 420); r.addColorStop(0, '#fffdf2'); r.addColorStop(.09, '#fff3cff0'); r.addColorStop(.3, '#ffe2a066'); r.addColorStop(1, '#ffd59a00'); fill(r);
    [['#f2a58e', 40, 96, 70], ['#d07f9a', 52, 60, 100], ['#8a63a8', 66, 22, 130], ['#4a3f86', 88, -26, 150]].forEach(([col, bw, up, tall], k) => {
      for (let i = 0; i * bw < w + bw; i++) { const t = 30 + rnd(i + k * 60) * tall, x = i * bw - rnd(k) * bw, y = h - t - up - 60; fill(col, x, y, bw * (.72 + rnd(i * 3 + k) * .3), h); if (k > 1) { for (let q = 0; q < 14; q++) if (rnd(i * 31 + q + k * 7) > .72) fill('#ffd48a', x + 6 + q % 4 * bw * .17, y + 9 + (q / 4 | 0) * 15, bw * .08, 6); } if (rnd(i + k * 9) > .8) fill(col, x + bw * .35, y - 22, 3, 24); }
      const haze = c.createLinearGradient(0, h - 260, 0, h); haze.addColorStop(0, '#ffd9a800'); haze.addColorStop(1, '#ffd9a840'); fill(haze);
    });
  }, () => { // Panel beside the door
    fill('#2d2a4a'); c.strokeStyle = '#ffc93c'; c.lineWidth = 6; c.strokeRect(22, 22, w - 44, h - 44); c.fillStyle = '#ffdf8a'; font(58, SHOW); wrapText(c, 'Now write one of your own', 55, 120, 340, 68);
    for (let i = 0; i < 5; i++) { c.fillStyle = '#ffdf8a'; font(44, SHOW); c.fillText('SMART'[i], 55, 345 + i * 50); fill('#5b4526', 115, 338 + i * 50, 260, 5); }
  }, () => { // Dial plate
    fill('#2d2a4a'); c.textAlign = 'center';
    ['Who', 'What', 'Where'].forEach((t, i) => { const x = 160 + i * 330, y = 120; c.fillStyle = '#ffdf8a'; font(46, SHOW); c.fillText(t, x, 260); [-.75, 0, .75].forEach(a => { c.save(); c.translate(x, y); c.rotate(a); c.fillRect(-4, -92, 8, 26); c.restore(); }); });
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
