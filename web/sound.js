// Every sound and note is made on the spot, so there are no audio files.
// The music is slow and quiet, one beat a second to sit with the clock. Each solved letter adds a little warmth to it.
function makeMusic(ac, dest) {
  const hz = n => 440 * 2 ** ((n - 69) / 12), rate = ac.sampleRate, notes = new Map();
  const bus = ac.createGain(), wet = ac.createGain(), room = ac.createConvolver(), soft = ac.createDynamicsCompressor();
  bus.gain.value = 0; wet.gain.value = .42; soft.threshold.value = -20; soft.ratio.value = 3;
  { const n = rate * 3.2 | 0, b = ac.createBuffer(2, n, rate); for (let ch = 0; ch < 2; ch++) { const d = b.getChannelData(ch); let low = 0; for (let i = 0; i < n; i++) { const t = i / n; low += (Math.random() * 2 - 1 - low) * (.5 - .42 * t); d[i] = low * (1 - t) ** 3.2 * Math.min(1, i / 300); } } room.buffer = b; }
  const dry = ac.createGain(); dry.gain.value = .8; bus.connect(soft).connect(dest); dry.connect(bus); room.connect(wet).connect(bus);
  // A felt piano: slightly sharp overtones, two strings a hair apart, a muffled hammer.
  const string = n => {
    if (notes.has(n)) return notes.get(n);
    const f = hz(n), len = rate * Math.min(6, 2.6 + 260 / f) | 0, b = ac.createBuffer(1, len, rate), d = b.getChannelData(0);
    for (let k = 1; k <= 9; k++) for (const off of [-.35, .4]) {
      const w = f * k * Math.sqrt(1 + .00035 * k * k) * 2 ** (off / 1200); if (w > 7000) continue;
      const c = 2 * Math.cos(2 * Math.PI * w / rate), decay = Math.exp(-(.55 + f / 700 + k * .42) / rate); let a = 0, y = Math.sin(2 * Math.PI * w / rate), e = .5 / k ** 1.75 * (k === 2 ? .7 : 1);
      for (let i = 0; i < len; i++) { d[i] += y * e; const x = c * y - a; a = y; y = x; e *= decay; }
    }
    let h = 0; for (let i = 0; i < rate * .03; i++) { h += (Math.random() * 2 - 1 - h) * .08; d[i] += h * .5 * (1 - i / (rate * .03)); }
    for (let i = 0; i < 260; i++) d[i] *= i / 260; for (let i = 0; i < 4000; i++) d[len - 1 - i] *= i / 4000;
    notes.set(n, b); return b;
  };
  const piano = (n, at, vol, pan = 0) => { const s = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner(), lp = ac.createBiquadFilter(); s.buffer = string(n); g.gain.value = vol; p.pan.value = pan; lp.type = 'lowpass'; lp.frequency.value = 900 + vol * 5200; s.connect(lp).connect(g).connect(p); p.connect(dry); p.connect(room); s.start(at); };
  const pad = (chord, at, len, vol) => chord.forEach((n, i) => [-6, 5].forEach(cents => { const o = ac.createOscillator(), g = ac.createGain(), lp = ac.createBiquadFilter(), p = ac.createStereoPanner(); o.type = 'sawtooth'; o.frequency.value = hz(n); o.detune.value = cents + i; lp.type = 'lowpass'; lp.Q.value = .3; lp.frequency.setValueAtTime(260, at); lp.frequency.linearRampToValueAtTime(620, at + len * .5); lp.frequency.linearRampToValueAtTime(280, at + len + 2); p.pan.value = cents / 9; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + len * .4); g.gain.setValueAtTime(vol, at + len * .7); g.gain.linearRampToValueAtTime(0, at + len + 2); o.connect(lp).connect(g).connect(p); p.connect(dry); p.connect(room); o.start(at); o.stop(at + len + 2.1); }));
  const bass = (n, at, vol) => { const o = ac.createOscillator(), q = ac.createOscillator(), g = ac.createGain(), h = ac.createGain(), lp = ac.createBiquadFilter(); o.type = 'triangle'; q.type = 'sine'; o.frequency.value = q.frequency.value = hz(n); h.gain.value = .8; lp.type = 'lowpass'; lp.frequency.setValueAtTime(700, at); lp.frequency.exponentialRampToValueAtTime(170, at + .5); g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol, at + .018); g.gain.exponentialRampToValueAtTime(.0008, at + 3.2); o.connect(lp).connect(g); q.connect(h).connect(g); g.connect(dry); [o, q].forEach(x => { x.start(at); x.stop(at + 3.3); }); };
  const bell = (n, at, vol, pan) => { const p = ac.createStereoPanner(); p.pan.value = pan; p.connect(room); [[1, 1, 2.8], [3.01, .22, 1.1], [5.4, .07, .5]].forEach(([k, a, len]) => { const o = ac.createOscillator(), g = ac.createGain(); o.frequency.value = hz(n) * k; g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(vol * a, at + .006); g.gain.exponentialRampToValueAtTime(.00005, at + len); o.connect(g).connect(p); o.start(at); o.stop(at + len); }); };
  // Chords last four beats: bass note, pad voices, then the notes the piano may choose from.
  const DARK = [[38, [53, 57, 64], [62, 65, 69, 72, 76]], [34, [53, 57, 62], [58, 62, 65, 69, 74]], [43, [53, 58, 62], [62, 65, 67, 70, 74]], [33, [55, 61, 64], [61, 64, 67, 70, 73]],
    [38, [53, 57, 60], [62, 65, 69, 72, 77]], [41, [57, 60, 64], [60, 64, 65, 69, 72]], [40, [55, 58, 62], [62, 64, 67, 70, 74]], [33, [55, 57, 62], [62, 64, 67, 69, 73]]];
  const HOME = [[38, [54, 57, 64], [62, 66, 69, 73, 76]], [43, [54, 59, 62], [62, 66, 67, 71, 74]], [35, [54, 57, 62], [59, 62, 66, 69, 74]], [45, [55, 57, 64], [61, 64, 67, 69, 74]]];
  const SHAPES = [[0, -1, 2, -1, 3, -1, 1, -1], [-1, 2, -1, 4, 3, -1, -1, 1], [0, 1, 2, -1, 4, -1, -1, -1], [-1, -1, 3, -1, 2, -1, 0, -1], [2, -1, -1, 4, -1, 3, 1, -1], [0, -1, -1, -1, 2, 3, -1, -1]];
  let bar = 0, next = 0, mood = 0, seed = 11, shape = 0;
  const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  return {
    set mood(m) { mood = m; }, level(v, t = 2) { bus.gain.cancelScheduledValues(ac.currentTime); bus.gain.setTargetAtTime(v, ac.currentTime, t / 3); },
    // Writes any bars that start before `until`.
    fill(until) {
      if (next < ac.currentTime) next = ac.currentTime + .15;
      while (next < until) {
        const song = mood > 5 ? HOME : DARK, [low, voices, tune] = song[bar % song.length], phrase = bar % 8, warm = Math.min(5, mood);
        pad(voices, next, 4, .011 + warm * .0012); bass(low, next, .15); if (phrase % 2 && rnd() > .35) bass(low + (rnd() > .5 ? 7 : 12), next + 2.5, .07);
        if (phrase !== 7 || mood > 5) { if (rnd() > .4) shape = rnd() * SHAPES.length | 0; SHAPES[shape].forEach((k, i) => { if (k >= 0 && rnd() > .12) piano(tune[k], next + i * .5 + rnd() * .022, .13 + rnd() * .07 + (i ? 0 : .03), -.25 + k * .1); }); if (rnd() > .6) piano(tune[0] - 12, next + .02, .1, -.3); }
        else { piano(tune[0], next + 1, .13); piano(tune[2], next + 1.03, .1, .15); }
        if (warm > 1 && rnd() > .62 - warm * .05) { const t = next + 1.5 + (rnd() * 4 | 0) * .5; bell(tune[3 + (rnd() * 2 | 0)] + 12, t, .022, .4 - rnd() * .8); if (rnd() > .5) bell(tune[2] + 12, t + .5, .016, .3); }
        bar++; next += 4;
      }
    },
  };
}

const sound = (() => {
  let ac, out, on = true, tunes = null, playing = true, stage = 0;
  try { playing = localStorage.getItem('smart-room-music') !== 'off'; } catch {}
  const tone = (f, at, len, vol, type = 'sine') => { const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime + at; o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + .008); g.gain.exponentialRampToValueAtTime(.0001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len); };
  const rumble = (at, len, vol, freq) => { const n = ac.sampleRate * len | 0, b = ac.createBuffer(1, n, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(out); s.start(ac.currentTime + at); };
  const play = {
    // A party popper, then a small fanfare.
    party() { rumble(0, .16, 1, 5200); [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .18 + i * .09, i > 3 ? 1.4 : .5, .1, 'triangle')); rumble(.35, 1.1, .16, 7000); },
    click() { tone(1500, 0, .04, .08, 'square'); tone(320, 0, .06, .12); },
    wrong() { tone(150, 0, .22, .18, 'triangle'); tone(112, .11, .3, .18, 'triangle'); },
    solve() { [523, 659, 784, 1047].forEach((f, i) => tone(f, i * .1, 1.1, .11)); },
    slide() { rumble(.2, 1.9, .9, 220); tone(70, 2, .3, .3); },
    creak() { rumble(0, 1.2, .5, 480); },
    tick() { tone(2100, 0, .025, .025, 'square'); },
    // For fires: a pin sliding out, a flame catching, and an alarm bell heard through a wall.
    pin() { [2900, 3700, 5200].forEach((f, i) => tone(f, i * .035, .22, .05, 'triangle')); rumble(0, .09, .5, 6000); },
    whoosh() { rumble(0, 1.5, 1.6, 420); rumble(.05, .8, .5, 2400); tone(58, 0, 1.1, .4); },
    out() { rumble(0, 1.6, .5, 5200); },
    bell() { for (let i = 0; i < 9; i++) { tone(1180, i * .11, .16, .035, 'triangle'); tone(2360, i * .11, .1, .012); } },
    strike() { for (let i = 0; i < 5; i++) { tone(196, i * .9, 2.4, .2); tone(394, i * .9, 1.6, .08); tone(531, i * .9, 1, .05); } },
  };
  // Steady sounds, such as burning and spraying, made from one looped second of noise.
  const steady = {}, KINDS = { fire: ['lowpass', 520, .7], crackle: ['bandpass', 1900, .8], spray: ['highpass', 2600, .5], gush: ['bandpass', 900, .5] };
  const hum = (n, v) => { if (!ac || ac.state !== 'running') return; if (!on) v = 0; let s = steady[n]; if (!s) { if (!v) return; const [type, f, q] = KINDS[n], len = ac.sampleRate * 2, b = ac.createBuffer(1, len, ac.sampleRate), d = b.getChannelData(0); for (let i = 0; i < len; i++) { const r = Math.random() * 2 - 1; d[i] = n === 'crackle' ? (Math.random() < .0009 ? 1 : 0) + (i ? d[i - 1] * .86 : 0) * Math.sign(r) : r; } const src = ac.createBufferSource(), k = ac.createBiquadFilter(), g = ac.createGain(); src.buffer = b; src.loop = true; k.type = type; k.frequency.value = f; k.Q.value = q; g.gain.value = 0; src.connect(k).connect(g).connect(out); src.start(); s = steady[n] = { g, v: 0 }; } if (Math.abs(s.v - v) > .004) { s.v = v; s.g.gain.setTargetAtTime(v, ac.currentTime, .06); } };
  const LEVEL = .9, keep = () => { if (tunes && playing && ac.state === 'running') tunes.fill(ac.currentTime + 1.6); };
  return {
    get musicOn() { return playing; },
    start() {
      try {
        ac ??= new (window.AudioContext || window.webkitAudioContext)(); out ??= (() => { const g = ac.createGain(); g.gain.value = .7; g.connect(ac.destination); return g; })(); ac.resume();
        if (!tunes) { tunes = makeMusic(ac, ac.destination); tunes.mood = stage; if (playing) tunes.level(LEVEL, 4); setInterval(keep, 300); document.addEventListener('visibilitychange', () => { if (!document.body.classList.contains('vr')) document.hidden ? ac.suspend() : ac.resume(); }); }
      } catch (e) { console.error(e); }
    },
    pause(off) { if (ac) off ? ac.suspend() : ac.resume(); },
    mood(n) { stage = n; if (tunes) tunes.mood = n; },
    toggle() { on = !on; return on; }, hum,
    toggleMusic() { playing = !playing; try { localStorage.setItem('smart-room-music', playing ? 'on' : 'off'); } catch {} tunes?.level(playing ? LEVEL : 0, 1.2); keep(); return playing; },
    play(n) { if (on && ac && ac.state === 'running') try { play[n](); } catch {} },
  };
})();
