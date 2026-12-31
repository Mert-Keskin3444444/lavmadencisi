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
  { id: 'diamond', name: 'Elmas Mağarası', depth: 300, mass: 270000, value: 16, heatRate: 0.95, geyser: 0.1, bombs: 11, armor: 7, colors: ['#7fe9ff', '#3fa8ff', '#f4fbff'], gem: '#ff5fd0' },
  { id: 'obsidian', name: 'Obsidyen Krateri', depth: 400, mass: 3400000, value: 64, heatRate: 1.2, geyser: 0.15, bombs: 14, armor: 12, colors: ['#5a3a9a', '#2c1f4a', '#c08bff'], gem: '#9dff5a' },
  { id: 'heart', name: 'Volkanın Kalbi', depth: 500, mass: 30000000, value: 256, heatRate: 1.5, geyser: 0.22, bombs: 17, armor: 17, colors: ['#ff4fd8', '#a020f0', '#ffe27a'], gem: '#ffffff' },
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
// mound: size as log10; five layers by hand, then so much more per layer. It outgrows a player who never lets the volcano erupt by about a sixth of a digit per layer, so the tree is what carries you deeper.
export const DEEP = { value: 3, armor: 3, fast: { from: 10, to: 62, value: 4, armor: 5 }, mound: { from: 10, near: [8.05, 8.6, 9.3, 10.2, 11.2], fast: 1.4, far: 0.97 } };
const lg10 = Math.log10;
// money per unit of ore and size of the mound of layer i, as log10
const split = i => { const F = DEEP.fast, f = Math.max(0, Math.min(i, F.to) - F.from + 1); return [i - HEART - f, f]; };
export const lgValue = i => { if (i <= HEART) return Math.log10(LAYERS[i].value); const [c, f] = split(i); return Math.log10(LAYERS[HEART].value) + c * Math.log10(DEEP.value) + f * Math.log10(DEEP.fast.value); };
export const lgMass = i => { if (i <= HEART) return Math.log10(LAYERS[i].mass); const P = DEEP.mound; return i < P.from ? P.near[i - HEART - 1] : P.near[P.near.length - 1] + (Math.min(i, DEEP.fast.to) - P.from + 1) * P.fast + Math.max(0, i - DEEP.fast.to) * P.far; };
// How long a layer lasts, in seconds of the full power of scoop and crew. need: log10 of the seconds its mound would take (mound / power).
// A layer never vanishes at once and never stalls: far too strong or far too weak, the time only creeps towards a floor or a ceiling. That is what keeps the mine playable at any depth.
// Past layer 9 the time of a new layer comes from the pressure: every layer deeper than the record of the last eruption is packed harder, an eruption lets the pressure out.
// Power helps or hurts within bounds, so the rhythm (3 to 15 minutes a layer, then an eruption pays again) is the same at layer 20 and at layer 20,000. Layers seen before pass quickly, several at once when the record is far.
export const PACE = { par: 480, back: 75, floor: 0.2, backFloor: 12, ease: 0.15, low: 0.55, high: 2.2, from: 9, press: 0.115, half: 10, help: 0.55, unit: 2 };
export const pressure = (i, vent) => Math.max(0, i - Math.max(vent, PACE.from));
// Süpernova, the second rebirth: a new universe. `n` universes left behind, `ever` the deepest layer of all of them.
// It opens at layer 50, later 50 further each time and always past the old record. What it leaves for ever: stardust, a multiplier on all income (log10, a fiftieth of the digits earned in that universe),
// and quicker new layers. The way down to the old record goes in about a hundred steps, however deep it was.
export const NOVA = { first: 50, step: 50, past: 25, dust: 0.02, quick: 0.22, echo: 60, steps: 100 };
export const novaNeed = (n, ever = 0) => (n < 1 ? NOVA.first : Math.max(NOVA.first + NOVA.step * n, ever + NOVA.past)); // layer counted from 1
export const novaDust = lgEarned => NOVA.dust * Math.max(0, lgEarned);
export const novaQuick = n => 1 / (1 + NOVA.quick * Math.sqrt(n));
// The laws of a universe, two for each; names and texts are in adlar.js. Every number is a factor, two laws multiply. time: how long a new layer takes, because deep down more money alone does not make it shorter
export const LAW = {
  slowmo: { time: 0.85, pay: 3, speed: 0.65 }, // pay: money for ore in the scoop
  republic: { time: 0.9, carry: 4, share: 1 / 3 }, // share: what the scoop moves next to the crew
  oneman: { time: 0.8, share: 3, work: 0.5 }, // work: speed of the robots
  windy: { charge: 2, calm: 0.75 }, // calm: income while no tornado is on
  season: { time: 0.92, birds: 2, taps: 5 },
  chill: { heat: 0.5, dig: 0.75 },
  powder: { time: 0.82, all: 3, bombs: 2 },
  grumpy: { time: 0.88, clean: 5, anger: 2 },
  web: { time: 0.9, gem: 5, ore: 0.7 },
  escape: { time: 0.95, rule: 'runner' }, // rule: a rule of events.js that holds on every layer
  beat: { time: 0.88, combo: 2, comboTime: 0.5 },
  heaps: { time: 1.2, all: 3, mass: 2, dust: 1.5 },
  lights: { time: 0.85, all: 2.5, rule: 'dark' },
  sleepwalk: { time: 1.1, all: 0.8, away: 3.75 }, // away: on top of `all`, so x3
};
const CLASH = ['oneman republic', 'powder grumpy', 'slowmo chill', 'oneman sleepwalk'].map(s => s.split(' ')); // together they cancel out or are no fun on a phone
export const lawsFit = (a, b) => a !== b && !CLASH.some(c => c.includes(a) && c.includes(b));
export function lawFx(ids = []) {
  const W = { time: 1, pay: 1, speed: 1, carry: 1, share: 1, work: 1, charge: 1, calm: 1, birds: 1, taps: 0, heat: 1, dig: 1, all: 1, bombs: 1, clean: 1, anger: 1, gem: 1, ore: 1, combo: 1, comboTime: 1, mass: 1, dust: 1, away: 1, rules: [] };
  for (const id of ids) for (const k in LAW[id]) if (k === 'rule') W.rules.push(LAW[id].rule); else if (k === 'taps') W.taps = LAW[id].taps; else W[k] *= LAW[id][k];
  return W;
}
// three universes to choose from: six different laws, none of them from the universe just left
export function drawLaws(rng, old = []) {
  const pool = Object.keys(LAW).filter(id => !old.includes(id)), take = i => pool.splice(i, 1)[0], out = [];
  while (out.length < 3) { const a = take(Math.floor(rng() * pool.length)), fit = pool.filter(b => lawsFit(a, b)); out.push([a, take(pool.indexOf(fit[Math.floor(rng() * fit.length)]))]); }
  return out;
}
export function pace(need, i, best, vent = 0, ever = 0, n = 0, law = 1) { // law: how much longer the laws of this universe make a new layer
  const P = PACE, wait = Math.min(P.par, 30 + 90 * Math.max(0, i - 3)), y = need - lg10(P.par); let full;
  if (i >= best && i < ever) { const h = Math.log1p(Math.abs(y) / P.unit) * P.help; return NOVA.echo * Math.exp(y < 0 ? -Math.min(1.4, h) : Math.min(1.4, h)); } // ground remembered from the last universe
  if (i < P.from) full = need > lg10(wait) ? (y <= 0 || i < 6 ? Math.min(10 ** need, 4 * P.par) : P.par * (1 + 0.7 * (1 - 10 ** (-y / 2)))) : wait * Math.max(P.floor, 1 / (1 + P.ease * (lg10(wait) - need)));
  else { const h = Math.log1p(Math.abs(y) / P.unit) * P.help, help = y < 0 ? -Math.min(1.4, h) : Math.min(0.5, h), z = (pressure(i, vent) - P.half) * P.press + help; full = P.par * novaQuick(n) * law * (P.low + (P.high - P.low) / (1 + Math.exp(-z))); }
  if (i >= best) return full; const far = best - i, at = P.backFloor + (P.back - P.backFloor) / (1 + far / 25), d = lg10(at) - need;
  return d > 0 ? Math.max(P.backFloor, at / (1 + P.ease * d)) : Math.min(full, at * (1 + 9 / (1 + (far / 12) ** 2)), 10 ** need); // near the record a weak crew still has the whole mound to live on
}
export const leap = (need, i, best, ever = 0) => (i >= best ? Math.max(1, Math.min(ever - i, Math.ceil(ever / NOVA.steps))) : Math.max(1, Math.ceil((best - i - 20) / 12), Math.min(Math.ceil((best - i) / 10), Math.floor((lg10(PACE.back) - need) / 1.6))));
for (let i = HEART + 1; i < NAMED; i++) Object.assign(LAYERS[i], deepNumbers(i));
function deepNumbers(i) {
  const n = i - HEART, H = LAYERS[HEART], F = DEEP.fast, f = Math.max(0, Math.min(i, F.to) - F.from + 1), c = n - f, armor = H.armor + DEEP.armor * c + F.armor * f;
  return { depth: (i + 1) * 100, mass: 10 ** lgMass(i), value: 10 ** lgValue(i), armor, heatRate: 0.55 * (1 + 0.1 * armor) * Math.min(1.25, 1 + 0.02 * n), geyser: Math.min(0.32, 0.22 + 0.01 * n), bombs: Math.min(26, 17 + n) };
}

// The first hundred layers are written down one by one in atlas.js. Below them: the name, the colours and the landmark come from the number, the same for every player.
const FIRST = ['Kayıp', 'Kadim', 'Fısıldayan', 'Unutulmuş', 'Derin', 'Sessiz', 'Gizli', 'Parlak', 'Titreyen', 'Sonsuz'];
const SECOND = ['Uçurum', 'Geçit', 'Sarnıç', 'Labirent', 'Yarık', 'Saray', 'Girdap', 'Orman', 'Taht'];
const hsl = (h, s, l) => { h = ((h % 1) + 1) % 1; const f = n => { const k = (n + h * 12) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); };
export const MAX_LAYER = 1e6; // the mine has no last layer; this only keeps a broken save from asking for a layer that cannot be counted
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

// No card has a last level. Up to level `from` the price grows by `growth`, after it by `late`, which leaves room for the milestones: every STAR levels the effect doubles.
// `opens`: the layer (from 0) that brings the card for good. Order here is the order on screen.
export const STAR = 25;
export const UPGRADES = [
  { id: 'scoop', name: 'Kepçe', cost: 20, growth: 1.6, from: 50, late: 1.74 },
  { id: 'crane', name: 'Vinç', cost: 45, growth: 1.95, from: 50, late: 2.3 },
  { id: 'armor', name: 'Isı Zırhı', cost: 70, growth: 2.0 },
  { id: 'robots', name: 'Robotlar', cost: 220, growth: 3, from: 12, late: 10 },
  { id: 'belt', name: 'Robot Motoru', cost: 300, growth: 1.8, from: 50, late: 1.94 },
  { id: 'refinery', name: 'Rafineri', cost: 130, growth: 1.75, from: 50, late: 1.94 },
  { id: 'storm', name: 'Hortum Gücü', cost: 4e8, growth: 5, opens: 5 },
  { id: 'vein', name: 'Damar Gücü', cost: 2e13, growth: 5, opens: 9 },
  { id: 'focus', name: 'Kusursuz Yük', cost: 1e22, growth: 5.5, opens: 14 },
  { id: 'luck', name: 'Sandık Şansı', cost: 1e31, growth: 6, opens: 19 },
];
// ---------- prices without a ceiling: everything is a log10, so a level of a million still has a price ----------
const lg = lg10, rate = u => (u.lg ??= { c: lg(u.cost), g: lg(u.growth), l: lg(u.late || u.growth), f: u.late ? u.from : Infinity });
export const lgPrice = (u, l) => { const q = rate(u); return q.c + Math.min(l, q.f) * q.g + Math.max(0, l - q.f) * q.l; };
// price of the next level in units of 10^U
export const priceOf = (u, l, U = 0) => { const p = lgPrice(u, l) - U; return p < 15 && !U ? Math.ceil(!u.cost ? 10 ** p - 1e-9 : u.late && l > u.from ? u.cost * u.growth ** u.from * u.late ** (l - u.from) : u.cost * u.growth ** l) : 10 ** Math.min(300, p); };
// n levels at once cost the closed sum of the row, so ten thousand levels are priced as fast as one
const row = (p, g, n) => p + (n * g > 15 ? n * g : lg(Math.max(1e-300, 10 ** (n * g) - 1))) - lg(10 ** g - 1);
export function lgSum(u, l, n) {
  const q = rate(u); if (n <= 0) return -Infinity; if (n === 1) return lgPrice(u, l);
  const a = Math.min(n, Math.max(0, q.f - l)), b = n - a; if (!b) return row(lgPrice(u, l), q.g, a); const y = row(lgPrice(u, l + a), q.l, b); if (!a) return y;
  const x = row(lgPrice(u, l), q.g, a); return y + lg(1 + 10 ** (x - y));
}
// how many levels a purse of 10^m buys
const many = (m, p, g) => { const d = m - p + lg(10 ** g - 1); return Math.max(0, Math.floor((d > 15 ? d : lg(1 + 10 ** d)) / g + 1e-9)); };
export function levelsFor(u, l, m) {
  const q = rate(u); if (!(m >= lgPrice(u, l) - 1e-12)) return 0; const a = Math.max(0, q.f - l); let n = a ? many(m, lgPrice(u, l), q.g) : 0;
  if (n >= a) { const spent = a ? lgSum(u, l, a) : -Infinity, left = spent < m ? m + lg(Math.max(1e-300, 1 - 10 ** (spent - m))) : -Infinity; n = a + many(left, lgPrice(u, l + a), q.l); }
  while (n > 1 && lgSum(u, l, n) > m + 1e-12) n--; return Math.max(1, n);
}
export const starOf = l => Math.floor(l / STAR);

export const SKILLS = [
  { id: 'frost', name: 'Buz Dalgası', key: 'Q', cooldown: 45, duration: 7, layer: 0, desc: 'Lavı dondurur: ısınmazsın, vurulmazsın' },
  { id: 'magnet', name: 'Mıknatıs', key: 'W', cooldown: 40, duration: 6, layer: 1, desc: 'Maden kepçeye kendiliğinden uçar' },
  { id: 'dynamite', name: 'Dinamit', key: 'E', cooldown: 60, duration: 0, layer: 2, desc: 'Yığını patlatır, parçalar doğrudan rafineriye uçar' },
];

// Ring 0 of the tree. The other rings, the effects and the endless part are in magma.js.
export const TREE = [
  { id: 'might', name: 'Magma Gücü', desc: 'Her seviyede bütün kazanç +%40', cost: 1, growth: 1.35, from: 100, late: 1.6 },
  { id: 'swift', name: 'Çelik Halat', desc: 'Her seviyede vinç hızı +%8', cost: 2, growth: 1.5, from: 8, late: 2.6 },
  { id: 'cool', name: 'Soğuk Kan', desc: 'Her seviyede ısınma -%7', cost: 2, growth: 1.6, from: 6, late: 2.8 },
  { id: 'crew', name: 'Sadık Ekip', desc: 'Her yeni volkana +1 robotla başla', cost: 3, growth: 1.8, from: 5, late: 3 },
  { id: 'eye', name: 'Damar Gözü', desc: 'Parlayan damar kazancı +%50', cost: 2, growth: 1.6, from: 6, late: 2.4 },
  { id: 'chain', name: 'Uzun Kombo', desc: 'Kombo süresi +1 sn, üst sınır +2', cost: 3, growth: 1.7, from: 5, late: 3 },
  { id: 'arcane', name: 'Eli Çabuk', desc: 'Yetenek bekleme süresi -%8', cost: 3, growth: 1.7, from: 6, late: 3 },
  { id: 'dream', name: 'Uykuda Kazanç', desc: 'Sen yokken kazanç +%25', cost: 2, growth: 1.8, from: 4, late: 2.4 },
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

export const SFX = ['dig', 'clink', 'full', 'perfect', 'unload', 'coin', 'buy', 'deny', 'click', 'hot', 'overheat', 'warn', 'bomb', 'hit', 'geyser', 'frost', 'magnet', 'dynamite', 'vein', 'combo', 'comboLost', 'angry', 'survive', 'layerDone', 'prestige', 'robotDown', 'robotFix', 'achievement', 'ultReady', 'milestone', 'ult', 'nova', 'evolve', 'evolveDone', 'phoenix', 'phoenixHit', 'treasure', 'bossIn', 'bossHurt', 'bossDown', 'arrive', 'slam', 'roar', 'rage', 'step', 'ignite', 'wing'];
