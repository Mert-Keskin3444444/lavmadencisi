// Kaydın eski adresten yeni adrese taşınması (oyun/src/tasi.js). İki adres de bu bilgisayarda taklit edilir, ağa çıkmaz.
// Kullanım: node tools/test/tasi.mjs   (openssl ve playwright gerekir)
import fs from 'node:fs'; import https from 'node:https'; import http from 'node:http'; import os from 'node:os'; import path from 'node:path'; import net from 'node:net';
import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const KOK = path.resolve(import.meta.dirname, '../..'), ESKI = 'mert-keskin3444444.github.io', YENI = 'yeni-adres.example', EL = 'baska-site.example';
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'tasi-'));
execFileSync('openssl', ['req', '-x509', '-newkey', 'rsa:2048', '-nodes', '-days', '2', '-subj', '/CN=deneme', '-keyout', `${tmp}/k`, '-out', `${tmp}/c`], { stdio: 'ignore' });
let acik = true, gecikme = 0, kopruKapali = false; // yeni adres yanıt veriyor mu, kaç ms sonra
const TUR = { html: 'text/html; charset=utf-8', js: 'text/javascript', css: 'text/css', json: 'application/json', svg: 'image/svg+xml', woff2: 'font/woff2', webp: 'image/webp', jpg: 'image/jpeg', png: 'image/png' };
const cevap = async (q, r) => {
  const host = q.headers.host.split(':')[0]; let p = decodeURIComponent(new URL(q.url, 'http://x').pathname);
  if (host === EL) { r.setHeader('content-type', 'text/html'); if (p === '/gizli') r.setHeader('referrer-policy', 'no-referrer'); const ic = { '/gom': `${ESKI}/lavmadencisi/oyun/index.html`, '/kur': `${ESKI}/lavmadencisi/bos`, '/kurY': `${YENI}/bos`, '/yeni': `${YENI}/en/oyun/?basla`, '/yeniEv': `${YENI}/en/`, '/calan': `${ESKI}/lavmadencisi/oyun/kopru.html` }[p];
    return r.end(`<script>window.gelen = []; addEventListener('message', e => gelen.push(e.data))</script>` + (ic ? `<iframe src="https://${ic}" width=900 height=600 allow="autoplay"></iframe>` : '<p>x</p>')); }
  if (host === YENI) { if (gecikme) await new Promise(t => setTimeout(t, gecikme)); if (!acik) { r.statusCode = 503; return r.end(); } }
  else if (p.startsWith('/lavmadencisi/')) p = p.slice(13); else { r.statusCode = 404; return r.end(); }
  if (kopruKapali && p.endsWith('/kopru.html')) return; // hiç yanıt yok
  if (p.endsWith('/')) p += 'index.html';
  r.setHeader('access-control-allow-origin', '*');
  let f = path.join(KOK, p); if (!fs.existsSync(f)) { r.statusCode = 404; f = path.join(KOK, '404.html'); }
  let b = fs.readFileSync(f); r.setHeader('content-type', TUR[f.split('.').pop()] ?? 'application/octet-stream');
  if (/src\/tasi\.js$/.test(f)) b = String(b).replace(/NEW = '[^']*'/, `NEW = '${YENI}'`);
  r.end(b);
};
const s = https.createServer({ key: fs.readFileSync(`${tmp}/k`), cert: fs.readFileSync(`${tmp}/c`) }, cevap).listen(0), h = http.createServer(cevap).listen(0);
// tarayıcının bütün istekleri bu vekilden geçer, o da her adresi buradaki sunucuya bağlar
h.on('connect', (q, k) => { const t = net.connect(s.address().port, '127.0.0.1', () => { k.write('HTTP/1.1 200 OK\r\n\r\n'); t.pipe(k).pipe(t); }); t.on('error', () => k.destroy()); k.on('error', () => t.destroy()); });
const b = await chromium.launch({ proxy: { server: `http://127.0.0.1:${h.address().port}` }, args: ['--enable-unsafe-swiftshader'] });
const E = `https://${ESKI}/lavmadencisi/`, Y = `https://${YENI}/`;
const kayit = (lg, layer, t = Date.now()) => JSON.stringify({ v: 1, t, money: 4321, layer, bestLayer: layer, runs: 2, life: { earned: 10 ** lg, lgEarned: lg }, up: { crane: 3 } });
let kotu = 0; const bak = (ad, ok, ek = '') => { console.log(`${ok ? '✓' : '✗ HATA'} ${ad}${ok ? '' : ' ' + ek}`); if (!ok) kotu++; };
// eski ve yeni adrese kayıt koyulmuş temiz bir tarayıcı
async function yeniTarayici(eski, yeni) {
  const c = await b.newContext({ ignoreHTTPSErrors: true, viewport: { width: 1000, height: 640 } }), p = await c.newPage();
  await p.route('**/bos', r => r.fulfill({ contentType: 'text/html', body: '<p>bos</p>' }));
  const koy = async (u, d) => { await p.goto(u + 'bos'); await p.evaluate(d => { for (const k in d) localStorage.setItem(k, d[k]); }, d); };
  if (yeni) await koy(Y, yeni); if (eski) await koy(E, eski); await p.goto('about:blank');
  return p;
}
const oku = (p, k) => p.evaluate(k => localStorage.getItem(k), k), K = 'lav-madencisi-3d';
const vardi = (p, u) => p.waitForURL(u, { timeout: 8000, waitUntil: 'load' }).then(() => true, () => false);
const git = (p, u) => p.goto(u, { waitUntil: 'commit' }).catch(() => {});
{
  const a = kayit(9, 7), p = await yeniTarayici({ [K]: a, 'lav-madencisi-rank': '{"k":"x"}', 'lm-surum': '2.6' });
  await git(p, E); bak('ana sayfa yeni adrese geçer, adres temiz kalır', await vardi(p, Y), p.url());
  bak('kayıt, sıralama kimliği ve görülen sürüm gelir', await oku(p, K) === a && await oku(p, 'lav-madencisi-rank') === '{"k":"x"}' && await oku(p, 'lm-surum') === '2.6');
  await p.goto(E + 'bos'); bak('eski kopya yerinde durur', await oku(p, K) === a);
  // yeni adreste oyunu sıfırlayan oyuncu eski bağlantıdan yine gelirse sıfırdan başladığı oyun bozulmaz
  await p.goto(Y + 'bos'); const z = kayit(1, 0); await p.evaluate(([k, v]) => localStorage.setItem(k, v), [K, z]);
  await git(p, E); await vardi(p, Y); bak('aynı kayıt ikinci kez gelmez', await oku(p, K) === z); await p.context().close();
}
{
  const p = await yeniTarayici({ [K]: kayit(9, 7) });
  await git(p, E + 'oyun/index.html?basla'); bak('oyunun kendi sayfası da geçer', await vardi(p, Y + 'oyun/index.html?basla'), p.url());
  const l = await p.waitForFunction(() => JSON.parse(localStorage.getItem('lav-madencisi-3d')).nova && JSON.parse(localStorage.getItem('lav-madencisi-3d')), null, { timeout: 60000 }).then(j => j.jsonValue(), () => null);
  bak('oyun taşınan kayıtla açılır', l?.layer === 7 && l.life.lgEarned >= 9, JSON.stringify(l)?.slice(0, 200)); await p.context().close();
}
{
  const e = kayit(9, 7), y = kayit(3, 1); let p = await yeniTarayici({ [K]: e }, { [K]: y });
  await git(p, E + 'en/'); await vardi(p, Y + 'en/'); bak('eski kayıt daha ilerideyse o kalır, öteki yedeklenir', await oku(p, K) === e && await oku(p, 'lm-yedek') === y); await p.context().close();
  p = await yeniTarayici({ [K]: y }, { [K]: e }); await git(p, E); await vardi(p, Y); bak('yeni kayıt daha ilerideyse dokunulmaz', await oku(p, K) === e); await p.context().close();
}
{
  let p = await yeniTarayici(); await git(p, E + 'rehber.html#supernova'); bak('kaydı olmayan aynı sayfanın aynı yerine gider', await vardi(p, Y + 'rehber.html#supernova'), p.url()); await p.context().close();
  p = await yeniTarayici({ [K]: kayit(9, 7) }); await git(p, E + 'rehber.html#supernova'); await vardi(p, Y + 'rehber.html#supernova'); await p.waitForTimeout(500);
  bak('kayıt taşınırken de sayfadaki yer korunur', p.url().endsWith('#supernova') && await p.evaluate(() => scrollY > 500), p.url()); await p.context().close();
  p = await yeniTarayici({ [K]: kayit(9, 7) }); await git(p, E + '#oyna'); await vardi(p, Y); bak('#oyna yeni adreste oyunu açar', await p.waitForSelector('#sahne iframe', { timeout: 8000 }).then(() => true, () => false)); await p.context().close();
}
{
  acik = false; let p = await yeniTarayici({ [K]: kayit(9, 7) }); await git(p, E); bak('yeni adres kapalıysa eski adreste oynanır', !await p.waitForURL(Y, { timeout: 4000 }).then(() => true, () => false)); await p.context().close();
  acik = true; gecikme = 4000; p = await yeniTarayici({ [K]: kayit(9, 7) }); await git(p, E); bak('yeni adres geç yanıt verirse sayfa sonradan kaçmaz', !await p.waitForURL(Y, { timeout: 6000 }).then(() => true, () => false)); await p.context().close(); gecikme = 0;
}
{
  let p = await yeniTarayici(); await git(p, `https://${EL}/gom`); await p.waitForTimeout(4000); bak('başka siteye gömülü oyun olduğu yerde kalır', p.frames().some(f => f.url().startsWith(E))); await p.context().close();
  p = await yeniTarayici({ [K]: kayit(9, 7) }); await p.goto(E + 'bos'); await p.evaluate(() => sessionStorage.setItem('lm-guncel', JSON.stringify({ v: 'x', play: true, at: Date.now() })));
  await git(p, E + 'oyun/index.html'); bak('oyunun ortasında gelen güncelleme oyuncuyu taşımaz', !await p.waitForURL(Y + '**', { timeout: 4000 }).then(() => true, () => false)); await p.context().close();
  p = await yeniTarayici({ [K]: kayit(9, 7) }); await git(p, E + 'panel.html'); bak('panel yerinde kalır', !await p.waitForURL(Y + '**', { timeout: 3500 }).then(() => true, () => false)); await p.context().close();
}
{
  const kotuBag = Y + '#tasi=' + Buffer.from(JSON.stringify({ h: '', d: { [K]: kayit(99, 50) } })).toString('base64url'), y = kayit(3, 1);
  for (const [ad, yol] of [['başka sitenin bağlantısı kayda dokunamaz', '/'], ['nereden geldiği belli olmayan bağlantı var olan kayda dokunamaz', '/gizli']]) {
    const p = await yeniTarayici(null, { [K]: y }); await p.goto(`https://${EL}${yol}`); await p.evaluate(u => { location.href = u; }, kotuBag); await vardi(p, Y);
    bak(ad, await oku(p, K) === y && p.url() === Y, p.url()); await p.context().close();
  }
  const p = await yeniTarayici(null, { [K]: y }); await p.goto(Y + '#tasi=bozuk!!'); bak('bozuk veri sayfayı bozmaz', p.url() === Y && await oku(p, K) === y, p.url());
  await git(p, `http://${YENI}/en/`); bak('http ile gelen https adresine geçer', await vardi(p, Y + 'en/'), p.url());
  await p.goto(Y + 'yok/boyle'); bak('404 sayfası kökte de düzgün', await p.evaluate(() => document.styleSheets.length === 1 && [...document.images].every(i => i.naturalWidth) && document.querySelector('.tr a').href) === Y);
  await p.goto(E + 'en/yok'); bak('404 sayfası eski adreste de düzgün', await p.evaluate(() => document.documentElement.lang === 'en' && [...document.images].every(i => i.naturalWidth) && document.querySelector('.en a').href) === E + 'en/'); await p.context().close();
}
{
  // oyunu kendi sayfasında oynatan site eski adresten yeni adrese geçerse oradaki oyuncunun kaydı gelir
  const G = `https://${EL}/`, cer = (p, ad) => p.frames().find(f => f.url().startsWith(ad)), bekle = async (p, ad) => { for (let i = 0; i < 80 && !cer(p, ad); i++) await p.waitForTimeout(100); return cer(p, ad); };
  const koyIc = async (p, yol, ad, d) => { await p.goto(G + yol, { waitUntil: 'load' }); await (await bekle(p, ad)).evaluate(d => { for (const k in d) localStorage.setItem(k, d[k]); }, d); };
  const okuIc = async (p, ad, k) => (await bekle(p, ad)).evaluate(k => localStorage.getItem(k), k);
  const oynar = async (p, ad) => { const f = await bekle(p, ad); return f.waitForFunction(() => { const v = JSON.parse(localStorage.getItem('lav-madencisi-3d')); return v?.nova && v; }, null, { timeout: 60000 }).then(j => j.jsonValue(), () => null); };
  const e = kayit(9, 7), ust = kayit(3, 1); let p = await yeniTarayici({ [K]: ust });
  await koyIc(p, 'kur', E, { [K]: e, 'lav-madencisi-rank': '{"k":"x"}' });
  await p.goto(G + 'yeni', { waitUntil: 'load' }); const l = await oynar(p, Y);
  bak('gömülü oyun yeni adreste eski kaydıyla açılır', l?.layer === 7 && l.life.lgEarned >= 9 && await okuIc(p, Y, 'lav-madencisi-rank') === '{"k":"x"}', JSON.stringify(l)?.slice(0, 200));
  bak('köprü bir kez sorulur ve çerçevesi kaldırılır', await okuIc(p, Y, 'lm-kopru') === 'ok' && !cer(p, E));
  const z = kayit(1, 0); await koyIc(p, 'kurY', Y, { [K]: z }); await p.goto(G + 'yeni', { waitUntil: 'load' }); await p.waitForTimeout(1500);
  bak('gömülü oyunda sıfırdan başlayan yine sıfırdan oynar', JSON.parse(await okuIc(p, Y, K)).layer === 0);
  await koyIc(p, 'kur', E, {}); bak('eski kopya gömülü yerde de durur', await okuIc(p, E, K) === e); await p.context().close();

  p = await yeniTarayici(); await koyIc(p, 'kur', E, { [K]: ust }); await koyIc(p, 'kurY', Y, { [K]: e }); await p.goto(G + 'yeni', { waitUntil: 'load' }); await p.waitForTimeout(2500);
  bak('gömülü yerde daha ilerideki yeni kayda dokunulmaz', JSON.parse(await okuIc(p, Y, K)).layer === 7); await p.context().close();

  p = await yeniTarayici(); await koyIc(p, 'kur', E, { [K]: e }); await p.goto(G + 'yeniEv', { waitUntil: 'load' });
  await (await bekle(p, Y)).evaluate(() => { location.hash = '#oyna'; location.reload(); }).catch(() => {}); const l2 = await bekle(p, Y + 'en/oyun/').then(f => f && oynar(p, Y + 'en/oyun/'));
  bak('ana sayfası gömülü sitede de oyun eski kaydıyla açılır', l2?.layer === 7, JSON.stringify(l2)?.slice(0, 200)); await p.context().close();

  p = await yeniTarayici(); await koyIc(p, 'kur', E, { [K]: e }); await p.goto(G + 'calan', { waitUntil: 'load' }); await p.waitForTimeout(800);
  bak('köprü kaydı başka siteye vermez', (await p.evaluate(() => gelen.length)) === 0); await p.context().close();

  kopruKapali = true; p = await yeniTarayici(); await p.goto(G + 'yeni', { waitUntil: 'load' }); const l3 = await oynar(p, Y);
  bak('eski adres yanıt vermezse gömülü oyun yine açılır', !!l3 && await okuIc(p, Y, 'lm-kopru') === '1'); await p.context().close(); kopruKapali = false;
  p = await yeniTarayici(); await p.goto(Y + 'en/oyun/', { waitUntil: 'load' }); bak('kendi adresinde açılan oyun köprüyü sormaz', await p.evaluate(() => !('lmKopru' in window) && localStorage.getItem('lm-kopru') === null)); await p.context().close();
}
await b.close(); fs.rmSync(tmp, { recursive: true });
console.log(kotu ? `${kotu} hata` : 'hepsi tamam'); process.exit(kotu ? 1 : 0);
