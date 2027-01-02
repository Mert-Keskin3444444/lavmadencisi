// Portekizce (Brezilya) sürüm: pt/oyun/ bu betikle üretilir, elle düzenlenmez. tools/en.mjs sonunda kendisi çağırır.
// Çeviriler tools/pt/*.txt içinde. Eksik olan hata verir ve hangi dosyaya ne ekleneceğini söyler.
// Ana sayfa (pt/index.html) en/index.html'den çıkar, yazıları tools/pt/site.sayfa içinde.
//   İngilizcesi ⇒ Portekizcesi     (tırnaksız; "=" aynı kalsın demek)
//   = a|b ⇒ x|y                    'TR|EN' biçiminde yazılmış adların İngilizce yanı, sırayla
//   ! kod ⇒ kod                    metin değil, kodda değişecek yer
//   @ biçim başlangıç              ardından listedeki adların Portekizcesi, İngilizceyle aynı sırada ve sayıda
// Sıfatlar: "Louco/a" erkek/dişi, ada göre seçilir. Dişi adlar yıldızla biter: "Pá*" (pt/oyun/src/ad.js)
import fs from 'node:fs';
const PT = 'tools/pt'; // ana sayfanın yazıları da burada
const AD = `// Joins a noun and what describes it: the noun comes first in Portuguese, and the word after it follows its gender. "Pá*" is feminine, "Louco/a" has two endings.
export const ad = (n, a) => { const f = n.endsWith('*'); return (f ? n.slice(0, -1) : n) + ' ' + a.replace(/([^\\s/]+)\\/([^\\s/]+)/g, (_, m, w) => (!f ? m : w.length > 1 ? w : m.endsWith('o') ? m.slice(0, -1) + w : m + w)); };
`;
// her biçimde bir adın İngilizcesi nerede durur
const YER = { nokta: /(\|)([^|;\n]+)/g, virgul: /(\|)([^|,;\n]+)/g, renk: /(\|)(.+?)(?= \.\d)/g, cizgi: /(\|)(.+)/g, form: /(\|)([^|;']+)/g, satir: /(\|)([^|\n]+)(?=\|\.\d)|(\|)([^|\n]+)(?=\n|$)/g };
const BOL = { nokta: /\s*[;\n]\s*/, virgul: /\s*[,\n]\s*/, renk: /\s*[;\n]\s*/, cizgi: /\n/, form: /\s*;\s*/, satir: /[|\n]/ };

// Başka bir dil aynı biçimle: pt(D, bilingual, { DIR: 'tools/ja', out: <klasör>, ad: false, site: false }), bkz. tools/paket-ja.mjs
export function pt(D, bilingual, { DIR = PT, out = 'pt/oyun', ad = true, site = true } = {}) {
  let bad = 0; const fail = m => { console.error(DIR + ': ' + m); bad++; };
  const S = {}; let f, list;
  for (const t of fs.readdirSync(DIR).filter(x => x.endsWith('.txt')).sort()) for (const l of fs.readFileSync(`${DIR}/${t}`, 'utf8').split(/\r?\n/)) {
    if (!l) continue;
    if (l.startsWith('## ')) { f = S[l.slice(3)] ??= { txt: new Map(), code: [], lists: [], t }; list = null; continue; }
    if (l.startsWith('@ ')) { const [, how, at] = /^@ (\S+) (.+)$/.exec(l); f.lists.push(list = { how, at, rows: [] }); continue; }
    const k = l.indexOf(' ⇒ '); if (k < 0) { if (list) list.rows.push(l); else fail(`${t}: anlaşılmayan satır: ${l}`); continue; }
    list = null; const a = l.slice(0, k), b = l.slice(k + 3);
    if (a.startsWith('! ')) f.code.push([a.slice(2), b.replaceAll('\\n', '\n')]);
    else if (a.startsWith('= ')) { const x = a.slice(2).split('|'), y = b.split('|'); if (x.length !== y.length) fail(`${t}: iki yan aynı sayıda değil: ${a}`); x.forEach((e, i) => f.txt.set('|' + e, '|' + y[i])); } else f.txt.set(a, b === '=' ? a : b);
  }
  fs.rmSync(out, { recursive: true, force: true }); fs.cpSync('oyun', out, { recursive: true }); if (ad) fs.writeFileSync(`${out}/src/ad.js`, AD);
  const bare = s => /^(['`])[^]*\1$/.test(s) && !s.slice(1, -1).includes(s[0]) ? s.slice(1, -1) : null;
  for (const name of new Set([...Object.keys(D), ...Object.keys(S)])) {
    let s = fs.readFileSync(`${out}/${name}`, 'utf8').replaceAll('\r\n', '\n'); const P = S[name] ?? { txt: new Map(), code: [], lists: [], t: '1-oyun.txt' }, used = new Set(), T = P.txt;
    // tek dilli dosyalar: en.mjs'in Türkçe metni bulduğu yere Portekizcesi yazılır
    for (const [a, b] of [...(D[name] ?? [])].sort((x, y) => y[0].length - x[0].length)) {
      const q = bare(b), v = T.has(b) ? (used.add(b), T.get(b)) : q !== null && T.has(q) ? (used.add(q), b[0] + T.get(q) + b[0]) : T.has('*') ? (used.add('*'), b) : null;
      if (v === null) { fail(`${DIR}/${P.t}, ${name}: çevirisi yok: ${b}`); continue; } s = s.replaceAll(a, () => v);
    }
    for (const [a, b] of P.code) { if (!s.includes(a)) fail(`${name}: kod bulunamadı: ${a}`); s = s.replaceAll(a, () => b); }
    for (const { how, at, rows } of P.lists) {
      const i = s.indexOf(at); if (i < 0) { fail(`${name}: liste bulunamadı: ${at}`); continue; }
      const from = i + at.length, last = at.at(-1), to = s.indexOf(last === '[' ? '].map' : last, from), w = rows.join('\n').split(BOL[how]).map(x => x.trim()); let n = 0;
      const body = s.slice(from, to).replace(YER[how], (_, p, x, p2) => (p ?? p2) + (w[n++] ?? '')); if (n !== w.length) fail(`${name}: "${at}" listesinde ${n} ad var, çevirisi ${w.length}`);
      s = s.slice(0, from) + body + s.slice(to);
    }
    // iki dilin yan yana durduğu dosyalar: İngilizce yanın yerine yazılır, t(...) onu seçer
    for (const [a, b] of T) {
      if (used.has(a)) continue; const before = s;
      if (a[0] === '|') s = s.replace(new RegExp(a.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + "(?=['|])", 'g'), () => b);
      else for (const q of ["'", '`']) { const only = /^[a-z]+$/.test(a) ? ', ' : ''; s = s.replaceAll(only + q + a + q, () => only + q + b + q); }
      if (s === before && a !== b) fail(`${DIR}/${P.t}, ${name}: oyunda artık yok, sil ya da düzelt: ${a}`);
    }
    fs.writeFileSync(`${out}/${name}`, s);
  }
  // İngilizce kalmış metin: t('..', '..') çiftleri ve yenilikler
  const pairs = /\bt\((?:'(?:[^'\\]|\\.)*', '((?:[^'\\]|\\.)*)'|`[^`]*`, `([^`]*)`)\)/g;
  for (const x of fs.readdirSync(`${out}/src`, { recursive: true }).map(x => 'src/' + x.replaceAll('\\', '/')).filter(bilingual)) {
    const en = fs.readFileSync(`en/oyun/${x}`, 'utf8'), br = fs.readFileSync(`${out}/${x}`, 'utf8'), T = S[x]?.txt ?? new Map();
    const left = [...en.matchAll(pairs)].map(m => m[1] ?? m[2]); if (x === 'src/news.js') for (const m of en.matchAll(/^ +en: \[(.*)\] \},?$/gm)) left.push(...[...m[1].matchAll(/'((?:[^'\\]|\\.)*)'/g)].map(y => y[1]));
    for (const e of new Set(left)) if (/[A-Za-z]{2}/.test(e) && !T.has(e) && br.includes(e)) fail(`${DIR}/${S[x]?.t ?? '2-iki-dilli.txt'}, ${x}: çevirisi yok: ${e}`);
  }
  if (site) bad += sayfa();
  if (bad) process.exit(1);
  console.log(site ? 'pt/oyun ve pt/index.html hazır' : out + ' hazır');
}

// pt/index.html: İngilizce ana sayfanın yazıları değişir, düzeni aynı kalır. Portekizcesi olmayan sayfalara giden bağlantılar İngilizceye gider.
function sayfa() {
  let bad = 0; const T = new Map(fs.readFileSync(`${PT}/site.sayfa`, 'utf8').split(/\r?\n/).filter(Boolean).map(l => { const [a, b] = l.split(' ⇒ '); return [a, b === '=' ? a : b]; })), used = new Set();
  const KURAL = [[/^Layer (\d+)$/, 'Camada $1'], [/^Layers ([\d-]+)$/, 'Camadas $1'], [/^Lv\. (\d+)$/, 'Nv. $1'], [/^Star (\d+)$/, 'Estrela $1'], [/^(\d+) phoenixes$/, '$1 fênix'], [/^(\d+) chests$/, '$1 baús']];
  const AYNI = /^(#[0-9a-f]+|https:.*|[a-z]+=.*|max-.*|ca-pub-.*|adg_.*|website|summary_large_image|Lava Miner 3D|Türkçe|Português|[\w&#;]+gmail\.com|[A-Z]|[^A-Za-z]*(m|PT31S)?)$/;
  const cevir = x => { const k = x.trim(); if (T.has(k)) { used.add(k); return x.replace(k, () => T.get(k)); } for (const [r, y] of KURAL) if (r.test(k)) return x.replace(k, k.replace(r, y)); if (!AYNI.test(k)) { console.error(`Portekizce: ${PT}/site.sayfa, en/index.html: çevirisi yok: ${k}`); bad++; } return x; };
  const duz = o => (Array.isArray(o) ? o.map(duz) : o && typeof o === 'object' ? Object.fromEntries(Object.entries(o).map(([k, v]) => [k, k === 'inLanguage' && v === 'en' ? 'pt-BR' : ['text', 'url', '@id'].includes(k) || (k === 'name' && v !== 'Lava Miner 3D') ? (k === '@id' || k === 'url' ? v.replace('/en/', '/pt/') : LD[v] ?? cevir(v)) : k === 'description' ? LD[v] : typeof v === 'object' ? duz(v) : v])) : o);
  const LD = { 'A free 3D mining game played in the browser. Dig treasure out of a live volcano with a crane, upgrade your gear and build a robot crew.': 'Um jogo grátis de mineração em 3D para jogar no navegador. Cave tesouros em um vulcão ativo com um guindaste, melhore o equipamento e monte uma equipe de robôs.', 'Lava Miner 3D gameplay video': 'Vídeo de Lava Miner 3D', 'Perfect scoops, an evolving crane, the Lava Tornado, the phoenix and one of the giant guardians.': 'Cargas perfeitas, um guindaste que evolui, o Tornado de Lava, a fênix e um dos guardiões gigantes.' };
  const s = fs.readFileSync('en/index.html', 'utf8').split(/(<script\b[^]*?<\/script>)/).map(p => {
    if (p.startsWith('<script type="application/ld+json">')) return p.replace(/>([^]*)</, (_, j) => '>' + JSON.stringify(duz(JSON.parse(j))) + '<');
    if (p.startsWith('<script')) return p;
    return p.replace(/>([^<>]+)</g, (_, x) => `>${cevir(x)}<`).replace(/\b(alt|aria-label|content)="([^"]+)"/g, (_, a, x) => `${a}="${cevir(x)}"`);
  }).join('')
    .replace('<html lang="en">', '<html lang="pt-BR">').replace('rel="canonical" href="https://lavaminer.com.tr/en/"', 'rel="canonical" href="https://lavaminer.com.tr/pt/"')
    .replace('content="https://lavaminer.com.tr/en/"', 'content="https://lavaminer.com.tr/pt/"').replace(/<meta name="aidirectory-verify"[^>]*>\n/, '')
    .replace(/href="((?:guide|layers|press|privacy)\.html[^"]*)"/g, 'href="../en/$1" hreflang="en"').replace('subject=Partnership%20for%20', 'subject=Parceria%20com%20')
    .replaceAll('<a class="dil" href="../" hreflang="tr" lang="tr">Türkçe</a>', '<a class="dil" href="../en/" hreflang="en" lang="en">English</a>').replace(/<a class="dil genisDil"[^]*?<\/a>/, '<a class="dil genisDil" href="../" hreflang="tr" lang="tr">Türkçe</a>')
    .replaceAll('<a href="../pt/" hreflang="pt-BR" lang="pt-BR">Português</a>', '<a href="../en/" hreflang="en" lang="en">English</a>').replace('9100-10,000 m', '9100-10.000 m')
    .replaceAll('img/basin/oynanis-720p.mp4', 'img/site/oynanis-pt.mp4')
    .replace('<body>', '<body>\n<!-- tools/pt.mjs üretir, elle düzenleme: en/index.html ve tools/pt/site.sayfa -->');
  for (const k of T.keys()) if (!used.has(k)) { console.error(`Portekizce: ${PT}/site.sayfa: sayfada artık yok: ${k}`); bad++; }
  fs.writeFileSync('pt/index.html', s);
  fs.writeFileSync('pt/site.webmanifest', fs.readFileSync('en/site.webmanifest', 'utf8').replace('"lang":"en"', '"lang":"pt-BR"'));
  return bad;
}
