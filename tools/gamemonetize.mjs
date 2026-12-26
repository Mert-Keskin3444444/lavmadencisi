// GameMonetize paketi: en/oyun klasörünü kopyalar, reklam kodunu index.html'e ekler ve zip yapar.
// Kullanım: node tools/gamemonetize.mjs <çıktı.zip>
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const GAME_ID = 'ojlwo3k1xarhnx8osl9efk2zpbnbutqy';
const kok = join(dirname(fileURLToPath(import.meta.url)), '..');
const cikti = resolve(process.argv[2] ?? 'gamemonetize.zip');

const kod = `<script>
{
  let game = null, paused = false;
  window.PORTAL = {
    bind(g) { game = g; if (paused) g.pause(); },
    adBreak() { try { if (typeof sdk !== 'undefined' && typeof sdk.showBanner === 'function') sdk.showBanner(); } catch { /* no ad, keep playing */ } },
  };
  window.SDK_OPTIONS = {
    gameId: '${GAME_ID}',
    onEvent(e) {
      if (e.name === 'SDK_GAME_PAUSE') { paused = true; game?.pause(); }
      else if (e.name === 'SDK_GAME_START') { paused = false; game?.resume(); }
    },
  };
  const s = document.createElement('script');
  s.id = 'gamemonetize-sdk'; s.async = true; s.src = 'https://api.gamemonetize.com/sdk.js';
  document.head.append(s);
}
</script>
`;

const gecici = mkdtempSync(join(tmpdir(), 'gm-'));
cpSync(join(kok, 'en/oyun'), gecici, { recursive: true });
const sayfa = join(gecici, 'index.html'), html = readFileSync(sayfa, 'utf8'), yer = '<script type="module" src="src/main.js">';
if (html.split(yer).length !== 2) throw new Error('index.html içinde main.js satırı bulunamadı');
writeFileSync(sayfa, html.replace(yer, kod + yer));
rmSync(cikti, { force: true });
execFileSync('zip', ['-qr', cikti, '.'], { cwd: gecici });
rmSync(gecici, { recursive: true });
console.log(cikti);
