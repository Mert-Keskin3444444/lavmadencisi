// The one list of released updates, newest first. The game's "Yenilikler" window reads it, and the website may import it too:
//   import { NEWS } from './oyun/src/news.js'
// Add an entry only for what is really live. Both languages stay side by side here, so this file is copied to en/ as it is.
export const NEWS = [
  { v: '1.2', d: '2026-12-31',
    tr: ['Sayılar 100 sıfıra kadar çıkıyor: trilyon, katrilyon, kentilyon ve ötesi. Para kutusuna dokun, yolunu gör', 'Toplam kazancın 10 sıfıra ulaşınca, sonra her 5 sıfırda bir, bütün kazancın kalıcı olarak 2 katına çıkar', 'Otopilot: ilk robotundan sonra açılır. Elini çekince vinç kendi kazar, yükseltme alır, sonraki katmana iner', 'Robotlar model atlıyor: platform dolunca her alım bütün ekibi güçlendirir', 'Vinç yükseltmesi artık bitmiyor', 'Derin katmanlar çok daha fazla kazandırıyor', 'Sıralamada ülken: istersen seç, istersen boş bırak. Yalnızca kendi ülkeni de listeleyebilirsin'],
    en: ['Numbers now climb to 100 zeros: trillion, quadrillion, quintillion and beyond. Tap the money box to see your road', 'When your total earnings reach 10 zeros, and every 5 zeros after that, all your income doubles for good', 'Autopilot: unlocks after your first robot. Take your hands off and the crane digs, buys upgrades and goes down by itself', 'Robots move up a model: once the platform is full, every purchase makes the whole crew stronger', 'The crane upgrade no longer ends', 'Deep layers pay far more', 'Your country on the leaderboard: pick one or leave it empty. You can also list only your own country'] },
  { v: '1.1', d: '2026-12-31',
    tr: ['Oyun artık bitmiyor: Volkanın Kalbi’nin altında 5 yeni katman, onların altında da sonsuz derinlik var', 'Hazine sandıkları: her yığından 4 sandık çıkar, içinden para ve kısa süreli bir güç gelir', 'Günün görevleri: her gün 3 yeni görev, bitirene Magma Özü', 'Sıralamada yeni liste: En derin', 'Kayıt kodu: ilerlemeni başka bir tarayıcıya ya da siteye taşı', 'Görüş bildir: Mola menüsünden bize yazabilirsin', 'Kısayollar her klavye düzeninde çalışıyor, hata ekranları daha açıklayıcı'],
    en: ['The game no longer ends: 5 new layers under the Heart of the Volcano, and endless depths below them', 'Treasure chests: 4 in every pile, each with money and a short power-up', 'Daily tasks: 3 new ones every day, with Magma Essence for finishing them', 'A new leaderboard: Deepest', 'Save code: move your progress to another browser or site', 'Send feedback: write to us from the pause menu', 'Shortcuts work on every keyboard layout, and error screens explain more'] },
  { v: '1.0', d: '2026-12-26', tr: ['İlk sürüm: beş katman, robotlar, üç yetenek ve Magma Özü ağacı'], en: ['First release: five layers, robots, three skills and the Magma Essence tree'] },
];
export const VERSION = NEWS[0].v;
export const newsLang = () => (document.documentElement.lang === 'en' ? 'en' : 'tr');
const KEY = 'lm-surum';
export const newsUnseen = () => { try { return localStorage.getItem(KEY) !== VERSION; } catch { return false; } };
export const newsSeen = () => { try { localStorage.setItem(KEY, VERSION); } catch { /* storage blocked */ } };
