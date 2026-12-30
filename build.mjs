// Compiles the Blood game to WebAssembly and packs each training into one page, plus the menu: node build.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { check } from './check.mjs';
import { checkFire } from './check-fire.mjs';
process.chdir(import.meta.dirname);
const tools = join(homedir(), '.blood-tools'), kit = existsSync(tools) && readdirSync(tools, { withFileTypes: true }).find(d => d.isDirectory() && d.name.startsWith('wasi-sdk'));
const env = { ...process.env };
if (kit) { env.BLOOD_CC ??= join(tools, kit.name, 'bin', 'clang.exe'); env.BLOOD_WASM_LD ??= join(tools, kit.name, 'bin', 'wasm-ld.exe'); }
const local = join(homedir(), '.blood', 'bin', 'blood.exe'), blood = existsSync(local) ? local : 'blood';
mkdirSync('out', { recursive: true });
execFileSync(blood, ['build', 'smart_room.root', '--emit', 'cdylib', '--target', 'wasm32-unknown-unknown', '-o', 'out/room.wasm'], { env, stdio: 'inherit' });
const read = f => readFileSync(join('web', f), 'utf8'), wasm = readFileSync('out/room.wasm');
const menu = JSON.parse(readFileSync('trainings/menu.json', 'utf8')), safe = s => String(s).replace(/[&<>"]/g, m => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[m]);
// GitHub Pages serves docs/. The menu is its front page, and each training is a folder.
const cards = [], card = (t, more = '') => `<article><h2>${safe(t.name)}</h2><p>${safe(t.about)}</p><ul class="facts">${t.facts.map(f => `<li>${safe(f)}</li>`).join('')}</ul><a class="play" href="${t.folder}/">Start this training</a>${more}</article>`;
const pack = (folder, frame, css, js, note) => {
  const page = read(frame).replace('/*CSS*/', () => css).replace('/*WASM*/', () => wasm.toString('base64')).replace('/*JS*/', () => js);
  mkdirSync(join('docs', folder), { recursive: true }); writeFileSync(join('docs', folder, 'index.html'), page); console.log(`docs/${folder}/index.html ${(page.length / 1024).toFixed(0)} KB, ${note}`);
};
// The fire training: its own game, and one file with a country's rules.
async function fireTraining(t) {
  const rules = readFileSync(join('trainings', t.folder, t.rules), 'utf8'), played = await checkFire(rules, read('fire/drill.js'), wasm);
  const js = [...['log.js', 'shell.js', 'device.js', 'shaders.js', 'hands.js', 'fire/fx.js', 'render.js', 'plain.js', 'sound.js', 'board.js', 'vr.js', 'fire/drill.js', 'fire/pictures.js'].map(read), read('fire/main.js').replace(/\nstart\(\);\s*$/, () => `\n${rules}\nstart();\n`)].join('\n');
  pack(t.folder, 'fire/index.html', read('style.css') + read('fire/style.css'), js, `${played} fights checked`); return card(t);
}
for (const t of menu.trainings) {
  if (t.engine === 'fire') { cards.push(await fireTraining(t)); continue; }
  const at = join('trainings', t.folder), content = ['lines.js', 'questions.js', ...readdirSync(join(at, 'cases')).filter(f => f.endsWith('.js')).map(f => join('cases', f))].map(f => readFileSync(join(at, f), 'utf8')).join('\n');
  const cases = await check(read('story.js') + content, read('room.js'), wasm);
  const js = [...['log.js', 'story.js'].map(read), content, ...['shell.js', 'device.js', 'ask.js', 'room.js', 'pictures.js', 'shaders.js', 'hands.js', 'render.js', 'plain.js', 'sound.js', 'board.js', 'vr.js', 'main.js'].map(read)].join('\n');
  pack(t.folder, 'index.html', read('style.css'), js, `${cases.length} scenarios checked`);
  const roles = [['exec', 'Executives'], ['ops', 'Operations'], ['service', 'Service teams']].map(([id, name]) => `<div><h3>${name}</h3><ul>${cases.filter(c => c.role === id).map(c => `<li><a href="${t.folder}/?case=${c.id}">${safe(c.name)}</a> ${safe(c.line)}</li>`).join('')}</ul></div>`).join('');
  cards.push(card(t, `<details><summary>Or go straight to a story</summary><div class="stories">${roles}</div></details>`));
}
writeFileSync('docs/index.html', read('menu.html').replaceAll('<!--TITLE-->', safe(menu.title)).replaceAll('<!--INTRO-->', safe(menu.intro)).replace('/*HALL*/', () => 'data:image/jpeg;base64,' + readFileSync('web/hall.jpg', 'base64')).replace('<!--CARDS-->', () => cards.join('\n'))); writeFileSync('docs/.nojekyll', '');
