// Compiles the Blood game to WebAssembly and packs everything into one page: node build.mjs
import { execFileSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync, readdirSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
process.chdir(import.meta.dirname);
const tools = join(homedir(), '.blood-tools'), kit = existsSync(tools) && readdirSync(tools, { withFileTypes: true }).find(d => d.isDirectory() && d.name.startsWith('wasi-sdk'));
const env = { ...process.env };
if (kit) { env.BLOOD_CC ??= join(tools, kit.name, 'bin', 'clang.exe'); env.BLOOD_WASM_LD ??= join(tools, kit.name, 'bin', 'wasm-ld.exe'); }
const local = join(homedir(), '.blood', 'bin', 'blood.exe'), blood = existsSync(local) ? local : 'blood';
for (const d of ['out', 'dist']) mkdirSync(d, { recursive: true });
execFileSync(blood, ['build', 'smart_room.root', '--emit', 'cdylib', '--target', 'wasm32-unknown-unknown', '-o', 'out/room.wasm'], { env, stdio: 'inherit' });
const read = f => readFileSync(join('web', f), 'utf8');
const js = ['log.js', 'room.js', 'pictures.js', 'shaders.js', 'hands.js', 'render.js', 'plain.js', 'sound.js', 'board.js', 'vr.js', 'main.js'].map(read).join('\n');
const page = read('index.html').replace('/*CSS*/', () => read('style.css')).replace('/*WASM*/', () => readFileSync('out/room.wasm').toString('base64')).replace('/*JS*/', () => js);
writeFileSync('dist/index.html', page);
console.log(`dist/index.html ${(page.length / 1024).toFixed(0)} KB`);
// GitHub Pages serves this copy.
mkdirSync('docs', { recursive: true });
writeFileSync('docs/index.html', page); writeFileSync('docs/.nojekyll', '');
