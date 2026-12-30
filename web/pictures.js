// Draws every picture that hangs in the room. Layer numbers match the PIC_ names in scene.blood.
const HAND = '"Kalam","Segoe Print","Bradley Hand",cursive', SANS = '"Figtree","Segoe UI",system-ui,sans-serif', SHOW = '"Gloock",Georgia,serif';
const PICTURE_SIZE = 1024;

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
  const [w, h] = sizes[layer], el = document.createElement('canvas');
  el.width = el.height = PICTURE_SIZE;
  const c = el.getContext('2d');
  c.scale(PICTURE_SIZE / w, PICTURE_SIZE / h);
  const fill = (s, x = 0, y = 0, a = w, b = h) => { c.fillStyle = s; c.fillRect(x, y, a, b); };
  const font = (px, fam = SANS, wt = 400) => { c.font = `${wt} ${px}px ${fam}`; };
  [() => { // Whiteboard
    fill('#e9ecea');
    c.fillStyle = '#8a9692'; font(46, SANS, 600); c.fillText('Next year\u2019s objective', 90, 120);
    c.fillStyle = '#16343a';
    const s = room.objective(room.stage), px = s.length < 40 ? 150 : s.length < 90 ? 112 : s.length < 140 ? 98 : 80;
    font(px, HAND, 400); wrapText(c, s, 90, 170 + px, w - 180, px * 1.28);
    if (room.stage === 0) { c.strokeStyle = '#a8322a'; c.lineWidth = 9; c.beginPath(); c.moveTo(95, 520); c.bezierCurveTo(500, 480, 900, 560, 1380, 505); c.stroke(); c.fillStyle = '#a8322a'; font(74, HAND); c.fillText('How? By when? Says who?', 780, 680); }
  }, () => { // Corkboard
    fill('#a9794a');
    for (let i = 0; i < 5200; i++) { c.fillStyle = ['#8d6238', '#c29463', '#74502c'][i % 3]; c.globalAlpha = .5; c.fillRect(i * 137.5 % w, i * 71.3 % h, 5, 4); }
    c.globalAlpha = 1;
    [['I emailed on Monday. Nobody replied until Tuesday.', 60, 90, -.05, '#f7f1dd'], ['Good answer, but it took most of a day to arrive.', 560, 210, .035, '#dfeceb'], ['The phone team picked up straight away. Email? Silence.', 1050, 80, -.02, '#f3dcd2']].forEach(([t, x, y, r, bg]) => {
      c.save(); c.translate(x + 220, y + 260); c.rotate(r); c.shadowColor = '#0008'; c.shadowBlur = 22; c.shadowOffsetY = 10;
      fill(bg, -225, -260, 450, 560); c.shadowColor = 'transparent'; c.fillStyle = '#2a2520'; font(62, HAND); wrapText(c, t, -185, -145, 380, 78);
      c.fillStyle = '#a8322a'; c.beginPath(); c.arc(0, -235, 17, 0, 7); c.fill(); c.restore();
    });
  }, () => { // Monitor
    fill('#04191d'); c.fillStyle = '#d8f3ee'; font(62, SANS, 700); c.fillText('Hours to a first email reply', 70, 110);
    ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'].forEach((d, i) => {
      const v = room.reading(i), x = 90 + i * 258, b = v * 13.5;
      fill(v > 25 ? '#e08a5b' : '#53b5a8', x, 640 - b, 180, b);
      c.fillStyle = '#f2fffc'; font(66, SANS, 700); c.textAlign = 'center'; c.fillText(v, x + 90, 622 - b); font(50, SANS, 500); c.fillStyle = '#9ccac3'; c.fillText(d, x + 90, 706); c.textAlign = 'left';
    });
    fill('#f3e7a6', 70, 738, 1280, 76); c.fillStyle = '#2a2520'; font(46, HAND); c.fillText('Typical means the middle value, not the average.', 110, 792);
  }, () => { // Trial report
    fill('#f1ecdf'); fill('#1d4b4d', 0, 0, w, 150); c.fillStyle = '#f1ecdf'; font(56, SHOW); c.fillText('Trial report', 50, 95);
    c.fillStyle = '#24302f'; font(42, SANS, 500); wrapText(c, 'Reply templates, tested for two weeks', 50, 220, 560, 52);
    font(150, SHOW); c.fillStyle = '#1d4b4d'; c.fillText('8 hours', 45, 460);
    c.fillStyle = '#24302f'; font(38); wrapText(c, 'Typical first reply, same team.', 50, 520, 560, 48);
    fill('#c9bfa6', 50, 575, 560, 4); c.fillStyle = '#24302f'; font(38, SANS, 600); wrapText(c, 'To reach 1 hour: six more people. No budget for them.', 50, 645, 550, 52);
  }, () => { // Exit survey
    fill('#f1ecdf'); c.fillStyle = '#24302f'; font(66, SHOW); wrapText(c, 'Why did you leave us?', 50, 110, 700, 72);
    [['Slow replies', 41], ['Price', 22], ['Missing features', 19], ['Other reasons', 18]].forEach(([t, v], i) => {
      const y = 200 + i * 158; c.fillStyle = '#24302f'; font(44, SANS, 600); c.fillText(t, 50, y + 40); c.textAlign = 'right'; c.fillText(v + '%', 725, y + 40); c.textAlign = 'left';
      fill('#d8cfba', 50, y + 62, 675, 44); fill(i ? '#7d9a96' : '#a8322a', 50, y + 62, 675 * v / 41, 44);
    });
  }, () => { // Calendar
    fill('#f1ecdf'); fill('#a8322a', 0, 0, w, 150); c.fillStyle = '#fff'; font(70, SHOW); c.fillText('Next year', 45, 100);
    [['1 March', 'Reply templates go live'], ['1 July', 'Yearly renewals open. Customers decide whether to stay.']].forEach(([d, t], i) => {
      const y = 260 + i * 270; c.fillStyle = '#a8322a'; font(76, SHOW); c.fillText(d, 45, y); c.fillStyle = '#24302f'; font(42, SANS, 500); wrapText(c, t, 45, y + 62, 500, 50);
    });
    c.save(); c.translate(60, 800); c.rotate(-.05); c.fillStyle = '#1d4b4d'; font(46, HAND); c.fillText('1 January: gym (once)', 0, 0); c.restore();
  }, () => { // Three company goals
    fill('#17393b');
    [['Open a second office', '#c9a25a'], ['Keep the customers we have', '#e9e2cf'], ['Cut printing costs', '#8fb3ad']].forEach(([t, bg], i) => {
      const x = 60 + i * 550; fill(bg, x, 130, 500, 860); c.fillStyle = '#17302f'; font(44, SANS, 600); c.fillText('Company goal', x + 45, 215); font(88, SHOW); wrapText(c, t, x + 45, 330, 420, 100);
      c.strokeStyle = '#17302f'; c.lineWidth = 12; c.beginPath();
      if (i === 0) { c.rect(x + 60, 740, 150, 190); c.rect(x + 270, 680, 150, 250); } else if (i === 1) { for (let k = 0; k < 3; k++) { c.moveTo(x + 150 + k * 110, 770); c.arc(x + 110 + k * 110, 770, 40, 0, 7); c.moveTo(x + 60 + k * 110, 920); c.arc(x + 110 + k * 110, 920, 50, Math.PI, 0); } } else { c.rect(x + 90, 790, 300, 130); c.rect(x + 140, 700, 200, 90); }
      c.stroke();
    });
  }, () => { // Team photo, faded with age
    const wall = c.createLinearGradient(0, 0, w, 300); wall.addColorStop(0, '#b9a07c'); wall.addColorStop(1, '#7f6a4d'); fill(wall);
    const shade = (x, y, r, a, b) => { const g = c.createRadialGradient(x - r * .35, y - r * .4, r * .1, x, y, r * 1.15); g.addColorStop(0, a); g.addColorStop(1, b); return g; };
    for (let i = 0; i < 6; i++) { const x = 75 + i * 82, y = i % 2 ? 138 : 172, skin = [['#a87a5c', '#4a2c1c'], ['#c99b7a', '#6e4630'], ['#dcb795', '#8a5f42'], ['#a47250', '#4c2d1d'], ['#cfa27f', '#70492f'], ['#7c5540', '#2c1a12']][i], cloth = [['#50686a', '#1c2a2b'], ['#8a4a3c', '#3a1a14'], ['#5d667c', '#22283a'], ['#857a58', '#38321f'], ['#5f7561', '#232e25'], ['#6e5a70', '#2a2030']][i];
      c.fillStyle = shade(x, y + 105, 60, ...cloth); c.beginPath(); c.moveTo(x - 50, 340); c.bezierCurveTo(x - 54, y + 62, x - 26, y + 48, x, y + 44); c.bezierCurveTo(x + 26, y + 48, x + 54, y + 62, x + 50, 340); c.fill();
      c.fillStyle = skin[1]; c.fillRect(x - 9, y + 20, 18, 30); c.fillStyle = shade(x, y, 30, ...skin); c.beginPath(); c.ellipse(x, y, 23, 30, 0, 0, 7); c.fill();
      c.fillStyle = ['#1d130d', '#3b2415', '#6b4a28', '#120c08', '#2a1a10', '#0d0907'][i]; c.beginPath(); c.ellipse(x, y - 9, 26, i % 2 ? 27 : 24, 0, Math.PI, 0); c.quadraticCurveTo(x + 14, y - 14, x, y - 16); c.quadraticCurveTo(x - 16, y - 12, x - 26, y - 6); c.fill();
      // Party hats, worn with varying enthusiasm.
      const hat = ['#c43d2f', '#e0a93e', '#2f7f83'][i % 3]; c.save(); c.translate(x, y - 26); c.rotate([-.16, .1, -.05, .22, -.1, .14][i]); c.fillStyle = hat; c.beginPath(); c.moveTo(-17, 0); c.lineTo(0, -50); c.lineTo(17, 0); c.fill(); c.fillStyle = '#f3e7c8'; c.fillRect(-12, -14, 24, 5); c.fillRect(-7, -29, 14, 5); c.beginPath(); c.arc(0, -51, 6, 0, 7); c.fill(); c.restore(); }
    c.globalAlpha = .22; fill('#c79a5a', 0, 0, w, 330); c.globalAlpha = 1;
    fill('#e6ddc8', 0, 330, w, 90); c.fillStyle = '#24302f'; font(34, HAND); c.fillText('Support team: every customer email', 24, 386);
  }, () => { // Lamp letters
    'SMART'.split('').forEach((t, i) => { const x = 100 + i * 200, r = c.createRadialGradient(x, 100, 5, x, 100, 100); r.addColorStop(0, '#ffd08a'); r.addColorStop(1, '#b8651c'); c.fillStyle = r; c.fillRect(i * 200, 0, 200, 200); c.fillStyle = '#2b1204'; font(150, SHOW); c.textAlign = 'center'; c.fillText(t, x, 154); });
  }, () => { // Clock face
    fill('#efe6d0'); c.translate(500, 500); c.fillStyle = '#241a12'; c.textAlign = 'center'; c.textBaseline = 'middle'; font(108, SHOW);
    ['XII', 'I', 'II', 'III', 'IIII', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => { c.save(); c.rotate(i * Math.PI / 6); c.fillText(t, 0, -365); c.restore(); });
    for (let i = 0; i < 60; i++) { c.save(); c.rotate(i * Math.PI / 30); c.fillRect(-3, -470, i % 5 ? 5 : 11, 32); c.restore(); }
  }, () => { // Low sun over the city, soft with distance
    const s = c.createLinearGradient(0, 0, 0, h); [[0, '#6f8fb0'], [.35, '#a9b6c0'], [.58, '#f0c49c'], [.74, '#ffe0a8'], [1, '#e8b98c']].forEach(([t, v]) => s.addColorStop(t, v)); fill(s);
    const rnd = n => { const v = Math.sin(n * 91.7) * 43758.5; return v - Math.floor(v); };
    for (let i = 0; i < 260; i++) { const band = i % 7, x = rnd(i) * w * 1.2 - 100, y = 60 + band * 48 + rnd(i + 500) * 34, r = 40 + rnd(i + 900) * 90, g = c.createRadialGradient(0, 0, 0, 0, 0, r); g.addColorStop(0, band > 3 ? '#fff0d62e' : '#ffffff26'); g.addColorStop(1, '#ffffff00'); c.save(); c.translate(x, y); c.scale(2.6, .42); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); c.restore(); }
    const r = c.createRadialGradient(400, 430, 8, 400, 430, 420); r.addColorStop(0, '#fffdf2'); r.addColorStop(.09, '#fff3cff0'); r.addColorStop(.3, '#ffe2a066'); r.addColorStop(1, '#ffd59a00'); fill(r);
    [['#cfa891', 40, 96, 70], ['#a88a86', 52, 60, 100], ['#6f6468', 66, 22, 130], ['#3d3a42', 88, -26, 150]].forEach(([col, bw, up, tall], k) => {
      for (let i = 0; i * bw < w + bw; i++) { const t = 30 + rnd(i + k * 60) * tall, x = i * bw - rnd(k) * bw, y = h - t - up - 60; fill(col, x, y, bw * (.72 + rnd(i * 3 + k) * .3), h); if (k > 1) { for (let q = 0; q < 14; q++) if (rnd(i * 31 + q + k * 7) > .72) fill('#ffd48a', x + 6 + q % 4 * bw * .17, y + 9 + (q / 4 | 0) * 15, bw * .08, 6); } if (rnd(i + k * 9) > .8) fill(col, x + bw * .35, y - 22, 3, 24); }
      const haze = c.createLinearGradient(0, h - 260, 0, h); haze.addColorStop(0, '#ffd9a800'); haze.addColorStop(1, '#ffd9a840'); fill(haze);
    });
  }, () => { // Panel beside the door
    fill('#1b1511'); c.strokeStyle = '#c99a4b'; c.lineWidth = 6; c.strokeRect(22, 22, w - 44, h - 44); c.fillStyle = '#e9c37e'; font(58, SHOW); wrapText(c, 'Now write one of your own', 55, 120, 340, 68);
    for (let i = 0; i < 5; i++) { c.fillStyle = '#e9c37e'; font(44, SHOW); c.fillText('SMART'[i], 55, 345 + i * 50); fill('#5b4526', 115, 338 + i * 50, 260, 5); }
  }, () => { // Dial plate
    fill('#1a1512'); c.textAlign = 'center';
    ['Who', 'What', 'Where'].forEach((t, i) => { const x = 160 + i * 330, y = 120; c.fillStyle = '#e9c37e'; font(46, SHOW); c.fillText(t, x, 260); [-.75, 0, .75].forEach(a => { c.save(); c.translate(x, y); c.rotate(a); c.fillRect(-4, -92, 8, 26); c.restore(); }); });
  }, () => { // Keypad
    fill('#20282a'); fill('#07130f', 24, 22, 152, 54); c.fillStyle = '#74e0a4'; font(44, 'Consolas,monospace', 700); c.textAlign = 'center'; c.fillText(room.stage > 1 ? 'OPEN' : '- -', 100, 65);
    for (let i = 0; i < 12; i++) { const x = 24 + i % 3 * 54, y = 92 + (i / 3 | 0) * 48; fill('#cfc6b2', x, y, 44, 38); c.fillStyle = '#20282a'; font(28, SANS, 700); c.fillText('123456789*0#'[i], x + 22, y + 29); }
  }, () => { // Rug: a woven medallion pattern
    const ink = { red: '#6b2a22', navy: '#222d3d', gold: '#94733f', cream: '#b59f78', rust: '#82432d', teal: '#3f6464' }, W = w / 2, H = h / 2;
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
    for (let i = 0; i < 700; i++) { c.fillStyle = i % 2 ? '#0000000b' : '#fff1d00b'; c.fillRect(0, i * h / 700, w, 1 + i * 7 % 5); } for (let i = 0; i < 40; i++) { const x = i * 733 % w, y = i * 417 % h, r = 180 + i * 37 % 240, g = c.createRadialGradient(x, y, 0, x, y, r); g.addColorStop(0, i % 2 ? '#e8d4a81c' : '#1a0c0820'); g.addColorStop(1, '#0000'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  }][layer]();
  return el;
}
