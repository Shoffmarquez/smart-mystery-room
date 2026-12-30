// Keeps a diary of what the game and the headset did, on this device only, so a failure can be sent in and read.
// What players write about their own job never goes in here.
const log = (() => {
  const KEY = 'smart-room-log', RUNS = 6, LINES = 350, started = performance.now(); let kept = true, runs = [];
  try { runs = JSON.parse(localStorage.getItem(KEY)) || []; if (!Array.isArray(runs)) runs = []; } catch { runs = []; }
  const run = { at: new Date().toISOString(), lines: [] }; runs = [...runs, run].slice(-RUNS);
  // Written straight away, so the last line survives even if the page or the headset dies.
  const keep = () => { while (runs.length) { try { localStorage.setItem(KEY, JSON.stringify(runs)); kept = true; return; } catch { kept = false; if (runs.length < 2) return; runs = runs.slice(1); } } };
  const show = v => v === undefined ? '' : v instanceof Error || v?.name && v?.message !== undefined ? `${v.name}: ${v.message}${v.stack ? ' @ ' + String(v.stack).split('\n').filter(l => /:\d+/.test(l)).slice(0, 3).map(l => l.trim().replace(/https?:\/\/\S*\//, '')).join(' < ') : ''}` : typeof v === 'object' ? JSON.stringify(v) : String(v);
  const add = (what, more) => {
    if (run.lines.length >= LINES) run.lines.splice(40, 1);
    run.lines.push(`${((performance.now() - started) / 1000).toFixed(2).padStart(8)}s  ${what}${more === undefined ? '' : '  ' + show(more).slice(0, 700)}`); keep();
  };
  addEventListener('error', e => add('ERROR on the page', e.error || e.message)); addEventListener('unhandledrejection', e => add('ERROR not handled', e.reason));
  document.addEventListener('visibilitychange', () => add('page is ' + document.visibilityState)); addEventListener('pagehide', () => add('page closed'));
  return Object.assign(add, {
    text: () => `The Last Objective of the Year, log\n${kept ? '' : 'This browser did not let the log be stored, so only this visit is here.\n'}` + runs.map((r, i) => `\n=== Visit ${i + 1} of ${runs.length}, ${r.at}${r === run ? ' (this one)' : ''} ===\n${(r.lines || []).join('\n')}\n`).join(''),
    clear() { runs = [run]; run.lines.length = 0; add('log cleared'); },
  });
})();
