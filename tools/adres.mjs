// Sitenin adresini her yerde değiştirir: sayfalar, site haritası, paylaşım bağlantısı, kaydı taşıyan kod (oyun/src/tasi.js), ziyaret sayacı.
// Kullanım: node tools/adres.mjs lavaminer3d.com   (alan adı satın alınmadan çalıştırıp yayınlama)
// Sonrasında yayın tools/yayinla.sh ile yapılır.
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const ESKI = 'mert-keskin3444444.github.io', yeni = (process.argv[2] ?? '').toLowerCase();
if (!/^([a-z0-9]([a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,}$/.test(yeni) || yeni.startsWith('www.') || yeni.endsWith('github.io')) { console.error('Alan adını yaz, örnek: node tools/adres.mjs lavaminer3d.com'); process.exit(1); }
const oku = f => fs.readFileSync(f, 'utf8'), once = /<link rel="canonical" href="(https:\/\/[^"]+\/)">/.exec(oku('index.html'))[1], sonra = `https://${yeni}/`, yalin = u => u.slice(8); // sayfalarda https'siz yazıldığı yerler de var
const dosyalar = execFileSync('git', ['ls-files'], { encoding: 'utf8' }).split('\n').filter(f => /\.(html|js|mjs|xml|txt|md|webmanifest)$/.test(f) && !/^(en\/oyun|tools\/test)\/|\/vendor\/|tools\/adres\.mjs$/.test(f));
let n = 0;
for (const f of dosyalar) { const s = oku(f), y = s.replaceAll(yalin(once), yalin(sonra)); if (y !== s) { n += s.split(yalin(once)).length - 1; fs.writeFileSync(f, y); } }
const degis = (f, ara, koy) => { const s = oku(f), y = s.replace(ara, () => koy); if (!ara.test(s)) throw Error(`${f}: satır bulunamadı`); fs.writeFileSync(f, y); };
degis('oyun/src/tasi.js', /NEW = '[^']*'/, `NEW = '${yeni}'`);
degis('oyun/src/stats.js', /const HOSTS = \[[^\]]*\]/, `const HOSTS = ['${ESKI}', '${yeni}']`);
execFileSync('node', ['tools/en.mjs'], { stdio: 'inherit' });
const kalan = dosyalar.filter(f => oku(f).includes(`${ESKI}/`) || (once !== sonra && oku(f).includes(yalin(once))));
if (kalan.length) { console.error('Eski adres hâlâ duruyor:', kalan.join(', ')); process.exit(1); }
console.log(`${n} yerde ${once} yerine ${sonra} yazıldı`);
