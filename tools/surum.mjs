// Sürüm listesi: oyun/, en/oyun/ ve pt/oyun/ içindeki her dosyanın özetini surum.json'a yazar.
// Açık oyunlar bu listeye bakıp yeni sürümü anlar (oyun/src/update.js). tools/en.mjs bunu kendisi çalıştırır.
// Kontrol: node tools/surum.mjs --kontrol (liste eskiyse hata verir)
import fs from 'node:fs';
import { createHash } from 'node:crypto';
const sha = b => createHash('sha256').update(b).digest('hex').slice(0, 16);
export function surum(kok) {
  const files = {};
  for (const f of fs.readdirSync(kok, { recursive: true }).map(f => f.replaceAll('\\', '/')).sort()) if (f !== 'surum.json' && !/(^|\/)\./.test(f) && fs.statSync(`${kok}/${f}`).isFile()) files[f] = sha(fs.readFileSync(`${kok}/${f}`));
  return JSON.stringify({ v: sha(JSON.stringify(files)), files }) + '\n';
}
export const yaz = () => { for (const k of ['oyun', 'en/oyun', 'pt/oyun']) fs.writeFileSync(`${k}/surum.json`, surum(k)); };
if (process.argv[1]?.endsWith('surum.mjs')) {
  if (process.argv.includes('--kontrol')) { for (const k of ['oyun', 'en/oyun', 'pt/oyun']) if (fs.readFileSync(`${k}/surum.json`, 'utf8') !== surum(k)) { console.error(`${k}/surum.json eski: node tools/en.mjs çalıştır`); process.exitCode = 1; } } else yaz();
}
