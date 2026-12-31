// Göndermeden önce: NODE_PATH=$(npm root -g) node tools/test/hepsi.mjs [parça...]   (yaklaşık bir dakika; parça verilirse yalnız adı onu içerenler)
// oyun mantığı, sıralama, gerçek sayfada on akış, kalite geçişi. Playwright ister.
import { spawn } from 'node:child_process'; import { fileURLToPath } from 'node:url'; import fs from 'node:fs'; import path from 'node:path';
const D = path.dirname(fileURLToPath(import.meta.url)), repo = path.join(D, '../..'), only = process.argv.slice(2); fs.mkdirSync('/tmp/pt', { recursive: true });
const flows = [...fs.readFileSync(D + '/playtest/flows.js', 'utf8').matchAll(/^  async (\w+)\(/gm)].map((m) => m[1]);
const jobs = [['mantik', ['--test', D + '/sim/game.test.js']], ['sonsuz', ['--test', D + '/sim/sonsuz.test.js']], ['siralama', ['--test', D + '/sim/rank.test.js']], ['basarim', ['--test', D + '/sim/ach.test.js']], ['derinlik', ['--test', D + '/sim/deep.test.js']], ['gecis', [D + '/perf/gecis.js']], ...flows.map((f) => ['akis-' + f, [D + '/playtest/flows.js', f]])].filter(([n]) => !only.length || only.some((o) => n.includes(o)));
const run = ([n, a]) => new Promise((done) => { const t = Date.now(), p = spawn('node', a, { cwd: repo }); let o = ''; p.stdout.on('data', (d) => { o += d; }); p.stderr.on('data', (d) => { o += d; }); const k = setTimeout(() => p.kill(), 150000);
  p.on('close', (c) => { clearTimeout(k); console.log(c ? 'HATA' : 'tamam', n, ((Date.now() - t) / 1000).toFixed(0) + ' sn'); if (c) console.log(o.split('\n').filter((l) => /FAIL|^not ok|✖|error:|PAGEERROR|^ERR/.test(l)).slice(0, 12).map((l) => '     ' + l.slice(0, 300)).join('\n') || o.slice(-600)); done(c ? 1 : 0); }); });
let bad = 0; const q = [...jobs]; await Promise.all(Array.from({ length: 4 }, async () => { while (q.length) { const r = await run(q.shift()); bad += r; } }));
console.log(bad ? bad + ' parça düştü' : 'hepsi geçti'); process.exit(bad ? 1 : 0);
