// What every training's page needs: small helpers, the log window, words for when VR fails, and drawing fewer pixels on slow machines.
const $ = id => document.getElementById(id), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const kept = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, keep = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };
const el = (tag, props = {}, ...kids) => { const n = Object.assign(document.createElement(tag), props); n.append(...kids); return n; };

// Shown instead of the game when a phone closed it last time.
function afterCrash(...hide) {
  $('intro-text').textContent = 'The game closed unexpectedly on this phone. Try again opens a lighter version, and it helps to close other tabs first. If it keeps happening, the Log below shows where it stopped. The game also runs on a computer or a Meta Quest.'; $('enter').textContent = 'Try again'; $('enter').disabled = false; $('enter').onclick = () => phone.again(); for (const n of hide) n.hidden = true;
    const text = $('log-text'); $('log-save').hidden = $('log-clear').hidden = true; $('intro-log').onclick = () => { text.value = log.text(); $('log').showModal(); }; $('log-close').onclick = () => $('log').close(); $('log-copy').onclick = () => navigator.clipboard.writeText(text.value).then(() => { $('log-said').textContent = 'Copied.'; }, () => { text.focus(); text.select(); $('log-said').textContent = 'The text is selected, so you can copy it yourself.'; });
}

function wireLog(name) {
  const saver = window.claude?.use ? window.claude.use('downloads').catch(() => null) : null, box = $('log'), said = t => { $('log-said').textContent = t; };
  const openLog = () => { $('log-text').value = log.text(); said(''); if (!box.open) box.showModal(); $('log-text').scrollTop = 1e6; };
  for (const id of ['note-log', 'intro-log', 'hud-log']) $(id).onclick = openLog;
  $('log-close').onclick = () => box.close(); $('log-clear').onclick = () => { log.clear(); openLog(); said('Cleared.'); };
  $('log-copy').onclick = async () => { const t = $('log-text'); try { await navigator.clipboard.writeText(t.value); said('Copied.'); } catch { t.focus(); t.select(); let ok = false; try { ok = document.execCommand('copy'); } catch {} said(ok ? 'Copied.' : 'This browser blocked copying. The text is selected, so you can copy it yourself.'); } };
  $('log-save').onclick = async () => {
    const data = $('log-text').value || log.text(), filename = `${name}-log-${new Date().toISOString().slice(0, 16).replace(/\D/g, '-')}.txt`;
    try {
      if (saver) { const d = await Promise.race([saver, new Promise(r => setTimeout(r, 3000, null))]); if (!d) throw new Error('saving is not available here'); await d.save({ filename, data }); said(`Saved as ${filename}.`); return; }
      const a = el('a', { href: 'data:text/plain;charset=utf-8,' + encodeURIComponent(data), download: filename }); document.body.append(a); a.click(); a.remove(); said(`Sent to your downloads as ${filename}.`);
    } catch (e) { log('log not saved', e); said('The file wasn\u2019t saved. Use Copy it all instead.'); }
  };
  return openLog;
}
const logDevice = g => { const x = g.getExtension('WEBGL_debug_renderer_info'); log('device', { browser: navigator.userAgent, screen: `${screen.width}x${screen.height}`, sharp: devicePixelRatio, graphics: g.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER), version: g.getParameter(g.VERSION) }); };

// ── VR ──
const vrNote = (t, bad) => { $('vr-said').textContent = t; $('vr-note').hidden = !t; $('note-log').hidden = !bad; };
const vrFailed = e => { console.error(e); log('VR FAILED', e); const framed = window.top !== window, file = !/^https?:$/.test(location.protocol); vrNote(`VR didn\u2019t start. ${file ? 'You opened the game as a downloaded file, and the headset only seems to allow VR on pages with a web address (https).' : framed ? 'This page sits inside another site, which can stop a headset from opening it. The game needs its own web address.' : 'Check that the headset is awake and that this site is allowed to use VR, then try again.'} (Reason: ${e?.name || 'Error'}${e?.message ? ', ' + String(e.message).slice(0, 160) : ''})`, true); };
async function headsetReady() {
  // Pages shown inside another site need that site's permission to use a headset.
  const barred = document.featurePolicy?.allowsFeature && !document.featurePolicy.allowsFeature('xr-spatial-tracking'), quest = /OculusBrowser|Quest/i.test(navigator.userAgent); let can = false;
  log('page', { address: location.origin, kind: location.protocol, insideAnotherSite: window.top !== window, secure: isSecureContext, hasXR: !!navigator.xr, xrAllowedHere: document.featurePolicy?.allowsFeature ? !barred : 'unknown', fullscreenAllowed: document.fullscreenEnabled });
  try { can = !!(await navigator.xr?.isSessionSupported('immersive-vr')); log('headset available', can); } catch (e) { log('ERROR asking for a headset', e); }
  if (barred) can = false;
  if (!can && (barred || quest)) vrNote(barred ? 'On a Quest headset? This page can\u2019t start VR. Open the game at its own web address instead.' : 'VR isn\u2019t available in this browser right now.');
  return can;
}

// On machines that can't keep up, drop resolution first, then effects. Long gaps are a hidden tab, not a slow one.
function makePace(view) {
  let slow = 0, scale = Math.min(devicePixelRatio || 1, PHONE ? (phone.level ? 1 : 1.5) : 2);
  return gap => {
    if (gap < 250 && !document.hidden) slow = gap > 28 ? slow + 1 : Math.max(0, slow - 2);
    if (slow > 40) { slow = 0; if (scale > 1) scale = Math.max(1, scale * .8); else if (view.quality > 0) view.quality--; else scale = Math.max(.6, scale * .85); }
    return scale;
  };
}
