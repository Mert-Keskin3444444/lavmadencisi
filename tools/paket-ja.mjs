// Japon oyun siteleri için Japonca paket: hiçbir yere bağlanmaz (sıralama, sayaç, görüş, güncelleme, reklam ve dış bağlantı yok), kayıt yalnız localStorage'da.
// Kullanım: node tools/paket-ja.mjs <çıktı.zip> [klasör]     klasör verilirse paketin açık hâli orada kalır (boş ya da yeni olmalı)
// Gömme sayfası (https://lavaminer.com.tr/ja/oyun/) aynı paketin açık hâli: node tools/paket-ja.mjs <çıktı.zip> ja/oyun     oyun/ değişince yeniden çalıştır
// Çeviriler tools/ja/ içinde, biçimi tools/pt ile aynı. Klasör ja/oyun değilse siteye bir şey yazmaz.
// Yazı tipi: M PLUS Rounded 1c (OFL). tools/ja/font içinde yalnız oyunda geçen harfler durur; yeni harf gelince betik durur ve fonttools komutunu yazar.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const kok = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'); const zip = path.resolve(process.argv[2] ?? 'lava-miner-ja.zip');
const dir = path.resolve(process.argv[3] ?? fs.mkdtempSync(path.join(os.tmpdir(), 'ja-'))); process.chdir(kok);
if (dir === path.join(process.cwd(), 'ja/oyun')) fs.rmSync(dir, { recursive: true, force: true }); // sitedeki Japonca gömme sayfası: her seferinde baştan üretilir
if (fs.existsSync(dir) && fs.readdirSync(dir).length) throw new Error('klasör boş değil: ' + dir);
execFileSync('node', ['tools/en.mjs'], { env: { ...process.env, JA: dir }, stdio: 'inherit' });
const oku = f => fs.readFileSync(path.join(dir, f), 'utf8'), yaz = (f, s) => fs.writeFileSync(path.join(dir, f), s);
const degis = (f, ...ciftler) => { let s = oku(f); for (const [a, b] of ciftler) { if (s.split(a).length !== 2) throw new Error(`${f}: bir kez geçmeli: ${a}`); s = s.replace(a, () => b); } yaz(f, s); };

// ---------- ağ yok ----------
for (const f of ['surum.json', 'kopru.html', 'src/tasi.js', 'src/live.worker.js', 'src/live.common.js', 'vendor/noble']) fs.rmSync(path.join(dir, f), { recursive: true });
yaz('src/stats.js', 'export const ours = () => false;\nexport const count = () => {};\n');
yaz('src/live.js', 'export const startLive = () => {};\n');
yaz('src/gorus.js', 'export const NOTE_MAX = 500, NOTE_MIN = 4;\nexport const canWrite = () => false;\nexport const sendNote = async () => false;\n');
yaz('src/update.js', 'export const resumed = () => null;\nexport const startUpdates = () => {};\n');
fs.rmSync(path.join(dir, 'src/rank.js')); fs.rmSync(path.join(dir, 'src/ui/rankpanel.js')); fs.rmSync(path.join(dir, 'src/playtime.js'));
let m = oku('src/main.js'); const r = /const rank = createRank\(.*\);\n/; if (!r.test(m)) throw new Error('main.js: createRank bulunamadı');
m = m.replace(r, "const rank = { state: { name: '-' }, submit() {}, tick() {} };\n"); yaz('src/main.js', m);
degis('src/main.js', ["import { createRank } from './rank.js';\n", ''], ['getState: () => state, rank }', 'getState: () => state }']);
degis('src/ui.js', ["import { createRankPanel } from './ui/rankpanel.js';\n", ''], ['rank: () => createRankPanel(ctx, modals)', 'rank: () => {}']);
let h = oku('index.html'); h = h.replace(/<script src="src\/tasi\.js"><\/script>\n/, '').replace(/<meta name="claude:search"[^>]*>\n/, '').replace(/<link rel="canonical"[^>]*>\n/, '');
h = h.replace(/<link rel="modulepreload" href="([^"]+)">\n?/g, (x, f) => (fs.existsSync(path.join(dir, f)) ? x : '')).replace("'src/live.worker.js', ", '');
const yer = '<script type="module" src="src/main.js">'; if (h.split(yer).length !== 2) throw new Error('index.html: main.js satırı yok');
h = h.replace("return Promise.all(urls.map(function (u) { return fetch(u, { cache: 'reload' }); })).then(function () { location.reload(); });", 'location.reload(); return Promise.resolve();');
h = h.replace(/"Baloo 2"/g, '$&,"Yuvarlak"');
yaz('index.html', h.replace(yer, '<script>window.PORTAL = { bind() {}, adBreak() {} };</script>\n' + yer)); // paylaşma düğmesi ve görüş kutusu çıkmaz
let p = oku('src/ui/panels.js'); p = p.replace(/https:\/\/lavaminer\.com\.tr\/[a-z/]*/g, ''); yaz('src/ui/panels.js', p);
// yenilikler listesinde pakette olmayanlar anlatılmaz
yaz('src/news.js', oku('src/news.js').replace(/^( +en: \[)(.*)(\] \},?)$/gm, (_, a, b, c) => a + [...b.matchAll(/'(?:[^'\\]|\\.)*'/g)].map(x => x[0]).filter(x => !/ランキング|感想|サイト|自動で更新/.test(x)).join(', ') + c));

// ---------- yazı tipi ----------
const dosya = fs.readdirSync(dir, { recursive: true }).filter(f => /\.(js|html|css)$/.test(f) && !f.startsWith('vendor')), metin = dosya.map(oku).join('');
const harf = [...new Set(metin.match(/[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]/gu))].sort().join(''), var_ = fs.existsSync('tools/ja/font/harfler.txt') ? fs.readFileSync('tools/ja/font/harfler.txt', 'utf8') : '', yok = [...harf].filter(c => !var_.includes(c));
if (yok.length) { fs.writeFileSync('tools/ja/font/harfler.txt', harf); throw new Error(`yazı tipinde olmayan harf: ${yok.join('')}\nharfler.txt yenilendi. @fontsource/m-plus-rounded-1c paketindeki 700 ve 800 dosyaları için:\n  pyftsubset m-plus-rounded-1c-japanese-700-normal.woff2 --text-file=tools/ja/font/harfler.txt --flavor=woff2 --output-file=tools/ja/font/rounded-700.woff2`); }
for (const f of ['rounded-700.woff2', 'rounded-800.woff2', 'OFL.txt']) fs.copyFileSync('tools/ja/font/' + f, path.join(dir, 'fonts', f));
const face = (w, f) => `@font-face { font-family: 'Yuvarlak'; src: url('fonts/${f}') format('woff2'); font-weight: ${w}; font-display: block; unicode-range: U+3000-30FF, U+3400-9FFF, U+FF00-FFEF; }\n`;
yaz('style.css', face('400 700', 'rounded-700.woff2') + face('800', 'rounded-800.woff2') + oku('style.css').replace(/^(?!@font-face)(.*)$/gm, l => l.replace(/(['"])Baloo 2\1/g, `$&, 'Yuvarlak'`)) + fs.readFileSync('tools/ja/ek.css', 'utf8'));

// ---------- son denetim ----------
for (const f of fs.readdirSync(dir, { recursive: true }).filter(f => /\.(js|html|css|json)$/.test(f))) {
  const s = oku(f).replace(/^\s*(\/\/|\*|\/\*).*$/gm, ''), u = f.startsWith('vendor') ? [] : s.match(/(https?|wss?):\/\/(?!www\.w3\.org)[^\s'"`)]+|new (WebSocket|XMLHttpRequest|EventSource)|sendBeacon|\bfetch\(/g); if (u?.length) throw new Error(`${f}: dışarı bağlantı: ${u[0]}`);
  for (const i of s.matchAll(/(?:from|import) ?\(?'(\.[^']+)'/g)) if (!fs.existsSync(path.join(dir, path.dirname(f), i[1]))) throw new Error(`${f}: olmayan dosya: ${i[1]}`);
}
const boy = fs.readdirSync(dir, { recursive: true }).map(f => fs.statSync(path.join(dir, f))).filter(s => s.isFile()).map(s => s.size);
if (Math.max(...boy) > 20e6 || boy.reduce((a, b) => a + b, 0) > 100e6) throw new Error('paket çok büyük');
fs.rmSync(zip, { force: true }); execFileSync('zip', ['-qr', '-X', zip, '.'], { cwd: dir });
console.log(`${zip}  ${boy.length} dosya, ${(boy.reduce((a, b) => a + b, 0) / 1e6).toFixed(1)} MB, en büyüğü ${(Math.max(...boy) / 1e6).toFixed(1)} MB`);
if (!process.argv[3]) fs.rmSync(dir, { recursive: true });
