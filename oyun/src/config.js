import { ATLAS, COUNT } from './atlas.js';

export const POS = {
  lavaY: 0,
  field: { cx: -2.2, cz: 0.6, size: 14, n: 112 },
  mast: { x: 10.6, z: -3.2, top: 9.6 },
  hopper: { x: 8.6, y: 2.5, z: 3.4 },
  refinery: { x: 14.9, y: 2, z: -1.9 },
  beltEnd: { x: 13.6, y: 4.6, z: -0.2 },
  platform: { x: 8.3, y: 1.55, z: 5.2 },
  reach: { minX: -9.2, maxX: 9.4, minZ: -7.2, maxZ: 7.6 },
  camera: { pos: [7.5, 19, 31.5], look: [1.5, 1.2, 0.1], fov: 33 },
};

export const LAYERS = [
  { id: 'copper', name: 'Bakır Yatağı', depth: 100, mass: 1250, value: 1, heatRate: 0.55, geyser: 0, bombs: 5, armor: 0, colors: ['#ff9a5c', '#c65a2e', '#ffd0a0'], gem: '#53e6c8' },
  { id: 'gold', name: 'Altın Damarı', depth: 200, mass: 13500, value: 4, heatRate: 0.75, geyser: 0.06, bombs: 8, armor: 3, colors: ['#ffc83a', '#e8981a', '#dfe9f6'], gem: '#ff2f5f' },
  { id: 'diamond', name: 'Elmas Mağarası', depth: 300, mass: 86000, value: 16, heatRate: 0.95, geyser: 0.1, bombs: 11, armor: 7, colors: ['#7fe9ff', '#3fa8ff', '#f4fbff'], gem: '#ff5fd0' },
  { id: 'obsidian', name: 'Obsidyen Krateri', depth: 400, mass: 430000, value: 64, heatRate: 1.2, geyser: 0.15, bombs: 14, armor: 12, colors: ['#5a3a9a', '#2c1f4a', '#c08bff'], gem: '#9dff5a' },
  { id: 'heart', name: 'Volkanın Kalbi', depth: 500, mass: 1900000, value: 256, heatRate: 1.5, geyser: 0.22, bombs: 17, armor: 17, colors: ['#ff4fd8', '#a020f0', '#ffe27a'], gem: '#ffffff' },
  { id: 'ruby', name: 'Yakut Fırını', colors: ['#ff4a5e', '#b3122f', '#ffc2b0'], gem: '#ffd24a' },
  { id: 'emerald', name: 'Zümrüt Bahçesi', colors: ['#35e08a', '#0f8a55', '#d2ffd0'], gem: '#ff7ad8' },
  { id: 'storm', name: 'Fırtına Kuyusu', colors: ['#6a8cff', '#2f3fb8', '#e6efff'], gem: '#ffe94a' },
  { id: 'star', name: 'Yıldız Madeni', colors: ['#c9b6ff', '#5b3fc4', '#fff6cf'], gem: '#5cf2ff' },
  { id: 'core', name: 'Dünyanın Çekirdeği', colors: ['#fff0b8', '#ffb02e', '#ffffff'], gem: '#ff5a2a' },
];
export const HEART = 4; // clearing this layer is the "finish" that the speed ranking measures; the mine goes on below it
export const NAMED = LAYERS.length;

// Everything below the Heart follows one rule, so the mine never ends. Checked with tools/denge.mjs.
// Past the tenth layer it climbs faster (fast), so that lifetime earnings pass 1 followed by 100 zeros near layer 60; below that it calms down again.
export const DEEP = { first: 1.2, mass: 2.5, value: 3, armor: 3, fast: { from: 10, to: 62, mass: 6.6, value: 4, armor: 5 } };
for (let i = HEART + 1; i < NAMED; i++) Object.assign(LAYERS[i], deepNumbers(i));
function deepNumbers(i) {
  const n = i - HEART, H = LAYERS[HEART], F = DEEP.fast, f = Math.max(0, Math.min(i, F.to) - F.from + 1), c = n - f, armor = H.armor + DEEP.armor * c + F.armor * f;
  return { depth: (i + 1) * 100, mass: H.mass * DEEP.first * DEEP.mass ** c * F.mass ** f, value: H.value * DEEP.value ** c * F.value ** f, armor, heatRate: 0.55 * (1 + 0.1 * armor) * Math.min(1.25, 1 + 0.02 * n), geyser: Math.min(0.32, 0.22 + 0.01 * n), bombs: Math.min(26, 17 + n) };
}

// The first hundred layers are written down one by one in atlas.js. Below them: the name, the colours and the landmark come from the number, the same for every player.
const FIRST = ['Kayıp', 'Kadim', 'Fısıldayan', 'Unutulmuş', 'Derin', 'Sessiz', 'Gizli', 'Parlak', 'Titreyen', 'Sonsuz'];
const SECOND = ['Uçurum', 'Geçit', 'Sarnıç', 'Labirent', 'Yarık', 'Saray', 'Girdap', 'Orman', 'Taht'];
const hsl = (h, s, l) => { h = ((h % 1) + 1) % 1; const f = n => { const k = (n + h * 12) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
export const MAX_LAYER = 249; // far beyond what can be reached; keeps every number finite
const made = new Map();
export function layerAt(i) {
  i = Math.max(0, Math.min(MAX_LAYER, i | 0)); if (i < NAMED) return LAYERS[i];
  let L = made.get(i); if (L) return L;
  const k = i - NAMED, A = ATLAS[i], hue = A ? A.hue : (0.03 + k * 0.381966) % 1;
  L = { id: 'deep', name: A ? A.name : FIRST[k % 10] + ' ' + SECOND[(k + Math.floor(k / 10)) % 9], ...deepNumbers(i), hue, colors: [hsl(hue, 0.85, 0.62), hsl(hue + 0.04, 0.7, 0.4), hsl(hue - 0.05, 0.9, 0.86)], gem: hsl(hue + 0.45, 0.95, 0.64) };
  made.set(i, L); return L;
}
// which of the ten landmarks, the sixteen hill shapes and the five musical styles a layer uses; no two of the hundred layers share both landmark and hill
export const HILLS = 16;
export const lookOf = i => (i < NAMED ? i : (i * 3 + Math.floor(i / 10)) % NAMED);
const hills = [];
for (let i = 0; i < COUNT; i++) hills.push(i < NAMED ? i : [...Array(HILLS).keys()].map(k => (k * 5 + i * 3) % HILLS).find(h => !hills.slice(-4).includes(h) && !hills.some((q, j) => q === h && lookOf(j) === lookOf(i))));
export const hillOf = i => hills[i] ?? (i * 7) % HILLS;
export const styleOf = i => (i < NAMED ? i % 5 : (i * 2 + 1) % 5);

export const UPGRADES = [
  { id: 'scoop', name: 'Kepçe', cost: 20, growth: 1.6, max: 999 },
  { id: 'crane', name: 'Vinç', cost: 45, growth: 1.95, max: 999 },
  { id: 'armor', name: 'Isı Zırhı', cost: 70, growth: 2.0, max: 1600 },
  { id: 'robots', name: 'Robotlar', cost: 220, growth: 3, max: 300, from: 12, late: 10 },
  { id: 'belt', name: 'Robot Motoru', cost: 300, growth: 1.8, max: 999 },
  { id: 'refinery', name: 'Rafineri', cost: 130, growth: 1.75, max: 999 },
];
// price of the next level; robots cost ten times more each once the crew is full and an extra one means a better model
export const priceOf = (u, l) => Math.ceil(u.late && l > u.from ? u.cost * u.growth ** u.from * u.late ** (l - u.from) : u.cost * u.growth ** l);

export const SKILLS = [
  { id: 'frost', name: 'Buz Dalgası', key: 'Q', cooldown: 45, duration: 7, layer: 0, desc: 'Lavı dondurur: ısınmazsın, vurulmazsın' },
  { id: 'magnet', name: 'Mıknatıs', key: 'W', cooldown: 40, duration: 6, layer: 1, desc: 'Maden kepçeye kendiliğinden uçar' },
  { id: 'dynamite', name: 'Dinamit', key: 'E', cooldown: 60, duration: 0, layer: 2, desc: 'Yığını patlatır, parçalar doğrudan rafineriye uçar' },
];

export const TREE = [
  { id: 'might', name: 'Magma Gücü', desc: 'Her seviyede bütün kazanç +%40', max: 200, cost: 1, growth: 1.35 },
  { id: 'swift', name: 'Çelik Halat', desc: 'Her seviyede vinç hızı +%8', max: 8, cost: 2, growth: 1.5 },
  { id: 'cool', name: 'Soğuk Kan', desc: 'Her seviyede ısınma -%7', max: 6, cost: 2, growth: 1.6 },
  { id: 'crew', name: 'Sadık Ekip', desc: 'Her yeni volkana +1 robotla başla', max: 5, cost: 3, growth: 1.8 },
  { id: 'eye', name: 'Damar Gözü', desc: 'Parlayan damar kazancı +%50', max: 6, cost: 2, growth: 1.6 },
  { id: 'chain', name: 'Uzun Kombo', desc: 'Kombo süresi +1 sn, üst sınır +2', max: 5, cost: 3, growth: 1.7 },
  { id: 'arcane', name: 'Eli Çabuk', desc: 'Yetenek bekleme süresi -%8', max: 6, cost: 3, growth: 1.7 },
  { id: 'dream', name: 'Uykuda Kazanç', desc: 'Sen yokken kazanç +%25', max: 4, cost: 2, growth: 1.8 },
];

export const MUTATORS = [
  { id: 'rush', name: 'Altına Hücum', good: 'Kazanç x1,8', bad: 'Volkan iki kat çabuk kızar' },
  { id: 'giant', name: 'Dev Kepçe', good: 'Kapasite x1,7', bad: 'Vinç %30 yavaş' },
  { id: 'ember', name: 'Kor Gibi', good: 'Damar kazancı x4', bad: 'Kepçe %40 hızlı ısınır' },
  { id: 'swarm', name: 'Robot Bayramı', good: 'Robotlar x2,5 taşır', bad: 'Elle taşıdığın yük -%35' },
  { id: 'glass', name: 'Cam Kepçe', good: 'Kusursuz ödülü x7', bad: 'Vurulursan kombo da gider, yük de' },
  { id: 'storm', name: 'Fırtına Avcısı', good: 'Vurulmadan atlatma ödülü x4', bad: 'Lav bombaları %60 fazla' },
];

// what a treasure chest can hold; seconds
export const BOOSTS = [
  { id: 'gold', name: 'Altın Dokunuş', desc: 'Elle taşıdığın her yük 2 kat para eder', time: 25 },
  { id: 'breeze', name: 'Serin Rüzgâr', desc: 'Kepçe neredeyse hiç ısınmaz', time: 25 },
  { id: 'turbo', name: 'Turbo Ekip', desc: 'Robotlar 3 kat hızlı', time: 30 },
  { id: 'fire', name: 'Anka Ateşi', desc: 'Bütün kazancın 3 kat', time: 20, bird: true }, // only from the phoenix, never from a chest
];

export const SFX = ['dig', 'clink', 'full', 'perfect', 'unload', 'coin', 'buy', 'deny', 'click', 'hot', 'overheat', 'warn', 'bomb', 'hit', 'geyser', 'frost', 'magnet', 'dynamite', 'vein', 'combo', 'comboLost', 'angry', 'survive', 'layerDone', 'prestige', 'robotDown', 'robotFix', 'achievement', 'ultReady', 'ult', 'nova', 'evolve', 'evolveDone', 'phoenix', 'phoenixHit', 'treasure', 'bossIn', 'bossHurt', 'bossDown', 'arrive', 'slam', 'roar', 'rage', 'step', 'ignite', 'wing'];
