// Achievements that never end. Every lifetime counter is a family with a row of stars: first the goals that have always been achievements,
// then goals made from the star number (500, 1000, 2000, 5000, ...). Nothing is saved for them, the stars follow from the counters.
// Texts stay in both languages side by side, so this file is copied to en/ as it is.
import { EN } from './atlas.js';
import { MAX_LAYER } from './config.js';
import { fmt, fmtLg } from './numbers.js';

const t = (tr, en) => (EN ? en : tr);
const x5 = [1, 2, 5, 10], slow = [1, 1.5, 2, 3, 5, 7, 10]; // how the goals after the listed ones grow

// id, icon, what counts, the first goals ('name' = the achievement of that id is this goal), text of a goal, how it goes on, the highest goal there is today, a name for a family without achievements
const F = (id, ic, get, goals, text, steps = x5, top = () => 1e300, name = '') => ({ id, ic, get, text, steps, top, name, goals: goals.map(g => (Array.isArray(g) ? g[0] : g)), ids: goals.map(g => (Array.isArray(g) ? g[1] : null)) });
export const FAMILIES = [
  F('deliveries', 'scoop', g => g.L.deliveries, [[1, 'first'], 100, 250, 500], (n, s) => t(`${n} yük teslim et`, `Entregue ${n} carga${s}`)),
  F('perfects', 'gold', g => g.L.perfects, [[1, 'perfect1'], [50, 'perfect50'], 200, [500, 'perfect500']], (n, s) => t(`${n} kusursuz kepçe al`, `Faça ${n} carga${s} perfeita${s}`)),
  F('streak', 'chain', g => g.L.bestStreak, [[5, 'streak5'], [12, 'streak12'], 20], n => t(`Arka arkaya ${n} kusursuz kepçe al`, `Faça ${n} cargas perfeitas seguidas`), slow),
  F('veins', 'gem', g => g.L.veins, [[10, 'vein10'], 50, [150, 'vein150'], 400], n => t(`${n} parlayan damar kaz`, `Cave ${n} veios brilhantes`)),
  F('royals', 'trophy', g => g.L.royals, [[1, 'royal'], 5, 15, 40], (n, s) => t(`${n} kraliyet damarı kaz`, `Cave ${n} veio${s} ${s ? 'reais' : 'real'}`)),
  F('chests', 'daily', g => g.L.chests, [[1, 'chest1'], 15, [50, 'chest50'], 120], (n, s) => t(`${n} hazine sandığı aç`, `Abra ${n} baú${s} do tesouro`)),
  F('clean', 'storm', g => g.L.cleanEruptions, [[1, 'survive'], 7, [20, 'survive20'], 50], (n, s) => t(`${n} patlamayı hiç vurulmadan atlat`, `Passe por ${n} ${s ? 'erupções' : 'erupção'} sem levar pancada`)),
  F('ults', 'tornado', g => g.L.ults, [[1, 'ult1'], 10, [25, 'ult25'], 60], (n, s) => t(`Lav Hortumunu ${n} kez kullan`, `Use o Tornado de Lava ${n} ${s ? 'vezes' : 'vez'}`)),
  F('birds', 'phoenix', g => g.L.birds, [[1, 'bird1'], 8, [25, 'bird25'], 60], (n, s) => t(`${n} Anka yakala`, `Capture ${n} fênix`)),
  F('bosses', 'might', g => g.L.bosses, [[1, 'boss1'], 4, [10, 'boss10'], 25], (n, s) => t(`${n} bekçi yen`, `Derrote ${n} ${s ? 'guardiões' : 'guardião'}`)),
  F('deep', 'crane', g => g.bestLayer + 1, [[3, 'layer3'], [5, 'heart'], [6, 'deep6'], [10, 'deep10'], [15, 'deep15'], [25, 'deep25'], [50, 'deep50'], 75, [100, 'deep100']], n => t(`Katman ${n} derinliğine in`, `Chegue à Camada ${n}`), slow, () => MAX_LAYER + 1),
  F('zeros', 'refinery', g => g.zeros, [[20, 'zero20'], [50, 'zero50'], [100, 'zero100']], n => t(`Toplam ${n} sıfırlı para kazan`, `Ganhe um total de ${n} zeros`), slow),
  F('forms', 'evolve', g => g.form + 1, [[5, 'form5'], [10, 'form10']], n => t(`${n}. evrime ulaş`, `Chegue à evolução ${n}`), slow, g => g.formTop),
  F('relics', 'map', g => g.relics, [[1, 'relic1'], [10, 'relic10'], 25, [50, 'relic50'], [100, 'relic100']], (n, s) => t(`${n} hazine bul`, `Encontre ${n} relíquia${s}`), slow),
  F('runs', 'volcano', g => g.runs, [[1, 'prestige'], 4, [10, 'prestige10'], 25], (n, s) => t(`Volkanı ${n} kez patlat`, `Exploda o vulcão ${n} ${s ? 'vezes' : 'vez'}`)),
  F('novas', 'nova', g => g.novas, [1, 3, 10, 25], (n, s) => t(`${n} Süpernova yap`, `Cause ${n} Supernova${s}`), slow, undefined, t('Yıldız Tozu', 'Poeira Estelar')),
  F('wins', 'flame', g => g.L.wins, [[1, 'win'], 5, 15], (n, s) => t(`Volkanın Kalbini ${n} kez temizle`, `Limpe o Coração do Vulcão ${n} ${s ? 'vezes' : 'vez'}`)),
  F('fixes', 'robots', g => g.L.robotFixes, [[10, 'fix10'], 30], n => t(`${n} robot tamir et`, `Conserte ${n} robôs`)),
  F('dynamites', 'dynamite', g => g.L.dynamites, [[10, 'boom'], 40], n => t(`${n} dinamit patlat`, `Exploda ${n} dinamites`)),
  F('frosts', 'frost', g => g.L.frosts, [[10, 'ice'], 40], n => t(`Buz Dalgasını ${n} kez kullan`, `Use a Onda Gélida ${n} vezes`)),
  F('magnets', 'magnet', g => g.L.magnets, [10, 40], n => t(`Mıknatısı ${n} kez kullan`, `Use o Ímã ${n} vezes`), x5, undefined, t('Çekim Gücü', 'Irresistível')),
  F('days', 'check', g => g.L.dailies, [[1, 'daily1'], 5, 15, 30, 60], (n, s) => t(`${n} günün görevlerini bitir`, `Complete as missões de ${n} dia${s}`)),
  F('dayrow', 'breeze', g => g.L.dailyBest, [3, [7, 'daily7'], 14, 30, 60, 100, 200, 365], n => t(`Görevleri ${n} gün üst üste bitir`, `Complete as missões por ${n} dias seguidos`), slow),
  F('auto', 'turbo', g => g.L.autoTime / 3600, [[1, 'auto60'], 5, 12, 24], (n, s) => t(`Otopilot ${n} saat çalışsın`, `Use o piloto automático por ${n} hora${s}`)),
  F('buys', 'plus', g => g.L.purchases, [50, 200, 500], n => t(`${n} yükseltme al`, `Compre ${n} melhorias`), x5, undefined, t('Alışveriş Listesi', 'Lista de Compras')),
  F('time', 'arcane', g => g.L.playTime / 3600, [1, 3, 6, 12, 24], (n, s) => t(`${n} saat oyna`, `Jogue por ${n} hora${s}`), x5, undefined, t('Bir Kepçe Daha', 'Só Mais uma Carga')),
  { ...F('essence', 'essence', g => g.essence, [2, 3, 4, 6, 8], n => t(`Toplam ${n} Magma Özü topla`, `Junte ${n} de Essência de Magma no total`), slow, undefined, t('Özüne Dön', 'Pura Essência')), show: fmtLg }, // counts the zeros, shows the number
];

// the first "round" number clearly above the last goal
function after(f, last) {
  const k = 10 ** Math.floor(Math.log10(last) + 1e-9), far = f.steps === slow ? 1.25 : 1.6;
  for (const m of f.steps) if (m * k > last * far) return m * k;
  return f.steps[0] * 10 * k;
}
export function goalOf(f, i) { while (f.goals.length <= i) f.goals.push(after(f, f.goals[f.goals.length - 1])); return f.goals[i]; }
// a star that has always been an achievement keeps its 1%. The others give 1% up to the fifth star, 2% up to the tenth, and so on without an end
export const gainOf = (f, i) => (f.ids[i] ? 1 : 1 + Math.floor(i / 5));

// five stars of one metal, then the next metal
const METALS = [['Bronz', 'Bronze', '#e0955a'], ['Gümüş', 'Prata', '#d9e4f2'], ['Altın', 'Ouro', '#ffd23f'], ['Zümrüt', 'Esmeralda', '#4fe39a'], ['Elmas', 'Diamante', '#7fe6ff'], ['Yakut', 'Rubi', '#ff6b8b'], ['Magma', 'Magma', '#ff8a2a']];
export function metal(star) {
  const n = Math.max(0, Math.ceil(star / 5) - 1), m = METALS[Math.min(n, METALS.length - 1)], over = n - METALS.length + 1;
  return { n, lit: star - n * 5, color: m[2], name: t(m[0], m[1]) + (over > 0 ? ' ' + (over + 1) : '') };
}
export const metalUp = w => [`${w.title}: ${metal(w.star).name}!`, t(`Sıradaki yıldızlar ${metal(w.star + 1).name}, her biri +%${1 + w.star / 5} kazanç`, `As próximas estrelas são de ${metal(w.star + 1).name}, cada uma +${1 + w.star / 5}% nos ganhos`)];
export const starText = (title, star, gain) => t(`${title}: ${star}. yıldız (+%${gain} kazanç)`, `${title}: estrela ${star} (+${gain}% nos ganhos)`);
export const show = (f, n) => (f.show || fmt)(n), goalText = (f, goal) => f.text(show(f, goal), goal === 1 ? '' : 's'); // the s is for the English texts

// g: getters for everything that counts; achs: the list of achievements with their done flags (names come from there, in the language of the page)
export function createStars(g, achs) {
  const by = Object.fromEntries(achs.map(a => [a.id, a])), single = achs.filter(a => !FAMILIES.some(f => f.ids.includes(a.id)));
  const rows = FAMILIES.map(f => ({ id: f.id, star: 0, have: 0, goal: goalOf(f, 0), full: false, gain: 0 })), said = rows.map(() => 0);
  const out = { rows, single, percent: 0, total: 0, reset, sync, news, quiet, title };
  function sync() {
    let pct = 0, total = 0;
    for (let i = 0; i < FAMILIES.length; i++) {
      const f = FAMILIES[i], r = rows[i], v = r.have = Math.max(0, +f.get(g) || 0);
      while (v >= goalOf(f, r.star)) r.star++;
      for (let j = f.ids.length - 1; j >= r.star; j--) if (f.ids[j] && by[f.ids[j]].done) { r.star = j + 1; break; }
      r.goal = goalOf(f, r.star); r.full = r.goal > f.top(g); total += r.star;
      let p = 0; for (let j = 0; j < r.star; j++) p += f.ids[j] ? 0 : gainOf(f, j); // achievements count below, by their flag
      r.gain = p + f.ids.reduce((s, id) => s + (id && by[id].done ? 1 : 0), 0); pct += p;
    }
    for (const a of achs) if (a.done) pct++;
    for (const a of single) if (a.done) total++;
    out.percent = pct; out.total = total;
  }
  // stars won since the last call; the ones that are achievements have their own message
  function news() {
    const list = []; sync();
    rows.forEach((r, i) => { if (r.star > said[i]) { const f = FAMILIES[i]; if (!f.ids[r.star - 1]) list.push({ i, star: r.star, gain: gainOf(f, r.star - 1), title: title(i) }); else if (r.star % 5 === 0) list.push({ i, star: r.star, gain: 0, title: title(i) }); said[i] = r.star; } });
    return list;
  }
  function quiet() { sync(); rows.forEach((r, i) => { said[i] = r.star; }); }
  function reset() { for (const r of rows) r.star = 0; }
  // the name of a family grows with it: the last achievement that was won, or the first one there is
  function title(i) { const f = FAMILIES[i]; if (f.name) return f.name; let id = f.ids.find(Boolean); for (let j = 0; j < rows[i].star; j++) if (f.ids[j]) id = f.ids[j]; return by[id].name; }
  return out;
}
