// The evolution of the machine, without an end. Ten forms were drawn by hand. From layer 110 on every ten layers bring a new one, made from its number:
// a body, a pair of colours, a skin and what it wears. Between two forms the machine keeps getting something new to wear, a rank every five layers.
// Only numbers and words in here, no picture, so the game, the screens and the 3D side can all read it. Texts stay in both languages side by side, so this file is copied to en/ as it is.
import { EN } from './atlas.js';
import { formName, formLine, roman } from './adlar.js';

const t = (tr, en) => (EN ? en : tr), floor = Math.floor;

// at: the layer (counted from 1) that brings the form. colours: old shell and new light of the transformation
export const FORMS = [
  { at: 1, name: t('Çelik Kepçe', 'Caçamba de Aço'), desc: t('Her büyük madenci bununla başladı.', 'Toda grande carreira na mineração começou com esta.'), c: '#ff9a2e' },
  { at: 2, name: t('Kor Kepçe', 'Caçamba de Brasa'), desc: t('Çatlaklarının içinde lav parlıyor.', 'A lava brilha em cada rachadura.'), c: '#ff5a1a' },
  { at: 3, name: t('Altın Kepçe', 'Caçamba de Ouro'), desc: t('Saf altın, üstü mücevher. Biraz hava atmak hakkın.', 'Ouro maciço e joias. Pode se exibir, você merece.'), c: '#ffd23a' },
  { at: 5, name: t('Volkan Pençesi', 'Garra do Vulcão'), desc: t('Artık kepçe değil, pençe.', 'Não é mais caçamba. É garra.'), c: '#ff4a16' },
  { at: 7, name: t('Zümrüt Ejder', 'Dragão de Esmeralda'), desc: t('Madeni kazmıyor, ısırıyor.', 'Ele não cava o minério. Ele morde.'), c: '#3fe08e' },
  { at: 10, name: t('Çekirdek Motoru', 'Motor do Núcleo'), desc: t('Dünyanın çekirdeğiyle aynı ateşte çalışıyor.', 'Funciona com o mesmo fogo do núcleo da Terra.'), c: '#5cc8ff' },
  { at: 20, name: t('Buz Kraliçesi', 'Rainha do Gelo'), desc: t('Lavın ortasında buz gibi.', 'Fria como gelo no meio da lava.'), c: '#a8ecff' },
  { at: 40, name: t('Fırtına Tacı', 'Coroa da Tempestade'), desc: t('Şimşekler artık senden yana.', 'Agora os raios estão do seu lado.'), c: '#8f9bff' },
  { at: 70, name: t('Kara Delik Kepçesi', 'Caçamba Buraco Negro'), desc: t('Işık bile kaçamıyor, maden nasıl kaçsın?', 'Nem a luz escapa. Imagine o minério.'), c: '#c06bff' },
  { at: 100, name: t('Güneş Kalbi', 'Coração do Sol'), desc: t('Volkana kendi güneşini getirdin.', 'Você trouxe seu próprio sol para o vulcão.'), c: '#ffd84a' },
];
export const DRAWN = FORMS.length;
export const atOf = n => (n < DRAWN ? FORMS[n].at : 10 * n + 10);

// ---------- where the machine stands: n = form, rank = what it got on top since ----------
const STEP = 5, RANKS = FORMS.map((_, n) => Math.max(0, floor((atOf(n + 1) - atOf(n)) / STEP) - 1)), BEFORE = RANKS.map((_, n) => RANKS.slice(0, n).reduce((a, b) => a + b, 0)), SUM = RANKS.reduce((a, b) => a + b, 0);
export const ranksOf = n => (n < DRAWN ? RANKS[n] : 1);
export function stageAt(layer) { // layer counted from 1
  let n = 0; if (layer >= atOf(DRAWN)) n = floor((layer - 10) / 10); else while (n < DRAWN - 1 && layer >= FORMS[n + 1].at) n++;
  return { n, rank: Math.max(0, Math.min(ranksOf(n), floor((layer - atOf(n)) / STEP))) };
}
export const nextOf = (n, rank) => (rank < ranksOf(n) ? { n, rank: rank + 1, at: atOf(n) + STEP * (rank + 1) } : { n: n + 1, rank: 0, at: atOf(n + 1) });
export const stepsOf = (n, rank) => n + rank + (n < DRAWN ? BEFORE[n] : SUM + n - DRAWN); // how many evolutions it took to get here

// ---------- how it looks ----------
const SHAPES = [4, 8, 6, 3, 9, 5, 7, 2], frac = x => x - floor(x);
export const shapeOf = n => (n < DRAWN ? n : SHAPES[(n - DRAWN) % SHAPES.length]);
export function dice(seed) { let a = (seed * 2654435761 + 1013904223) >>> 0; return () => { a = (a + 0x6D2B79F5) >>> 0; let q = Math.imul(a ^ (a >>> 15), 1 | a); q = (q + Math.imul(q ^ (q >>> 7), 61 | q)) ^ q; return ((q ^ (q >>> 14)) >>> 0) / 4294967296; }; }
export function hex(h, s, l) { const f = n => { const k = (n + frac(h) * 12) % 12, v = l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)); return Math.round(v * 255).toString(16).padStart(2, '0'); }; return '#' + f(0) + f(8) + f(4); }
const hueOf = c => { const v = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255), m = Math.max(...v), d = m - Math.min(...v); return d ? frac((m === v[0] ? (v[1] - v[2]) / d : m === v[1] ? 2 + (v[2] - v[0]) / d : 4 + (v[0] - v[1]) / d) / 6) : 0; };
// what a machine can wear, and the line that tells about it. `not`: bodies that already have such a thing
export const WEAR = [
  { id: 'moons', not: [8], say: t('Artık kendi ayları var, bir tanesine isim bile koydu.', 'Agora tem luas próprias. Até deu nome a uma.') },
  { id: 'rings', not: [5, 9], say: t('Çevresinde dönen halkaları var. Satürn kıskandı.', 'Tem anéis girando em volta. Saturno ficou com inveja.') },
  { id: 'crown', not: [6, 7, 2], say: t('Taç taktı. Emirlerini bekliyoruz.', 'Colocou uma coroa. Aguardamos as ordens.') },
  { id: 'blades', not: [3], say: t('Altına dönen bıçaklar geldi. Salata yapmıyor.', 'Lâminas giratórias embaixo. Não são para salada.') },
  { id: 'wings', not: [4, 9], say: t('Kristal kanatları çıktı. Uçmuyor, hava atıyor.', 'Ganhou asas de cristal. Não voa, só se exibe.') },
  { id: 'petals', not: [9], say: t('Dev bir çiçek gibi açıldı. Koklamayın.', 'Abriu como uma flor gigante. Não cheire.') },
  { id: 'shards', not: [6], say: t('Çevresinde kristaller süzülüyor, elini uzatma.', 'Há cristais flutuando em volta. Não ponha a mão.') },
  { id: 'horns', not: [3, 4], say: t('Boynuz çıkardı. Kapılardan artık yan geçiyor.', 'Ganhou chifres. Agora portas são um problema.') },
  { id: 'gear', not: [5], say: t('Beline dev bir dişli taktı. Çok da yakıştı.', 'Usa uma engrenagem gigante na cintura. E caiu bem.') },
  { id: 'bolts', not: [7], say: t('Üstünde şimşekler geziyor. Çorapla dokunma.', 'Raios correm por todo lado. Não toque de meia.') },
  { id: 'nebula', not: [8], say: t('Çevresine bir bulutsu toplandı. Toz almak zor.', 'Uma nebulosa se juntou em volta. Impossível tirar o pó.') },
  { id: 'flames', not: [1], say: t('Kenarları alev aldı. Merak etme, bilerek.', 'A borda pegou fogo. Calma, é de propósito.') },
];
const looks = new Map();
// everything about the look of form n: colours a (bright) and b (deep), h and h2 (hues), skin, metal, the order in which it puts things on, how it turns into this form
export function lookOf(n) {
  let L = looks.get(n); if (L) return L;
  const d = dice(n * 7 + 3), shape = shapeOf(n), m = n - DRAWN, own = n < DRAWN, h = own ? hueOf(FORMS[n].c) : frac(0.04 + m * 0.381966), h2 = frac(h + (own ? 0.5 : [0.5, 0.36, 0.14, 0.62, 0.86][m % 5]));
  const wear = WEAR.map((w, i) => i).filter(i => !WEAR[i].not.includes(shape)); for (let i = wear.length - 1; i > 0; i--) { const j = floor(d() * (i + 1)); [wear[i], wear[j]] = [wear[j], wear[i]]; }
  L = { n, shape, own, lap: own ? 0 : 1 + floor(m / SHAPES.length), h, h2, wear, skin: own ? -1 : (m + floor(m / SHAPES.length)) % 6, metal: floor(d() * 3), paint: 1 + floor(d() * 9), dance: n < 2 ? 0 : (n * 5 + 1) % 6, gather: n < 2 ? -1 : (n * 3) % 7, seed: n * 101 + 17,
    a: own ? FORMS[n].c : hex(h, 1, 0.62), b: own ? '' : hex(h2, 0.62, 0.3), a2: hex(h2, 1, 0.66) };
  looks.set(n, L); if (looks.size > 64) looks.delete(looks.keys().next().value); return L;
}
// how many things it wears. The drawn forms start with nothing, the later ones with two, and one more after every eight forms
export const wornBy = (n, rank) => { const L = lookOf(n); return L.wear.slice(0, Math.min(5, (L.own ? 0 : 1 + L.lap) + rank)); };

// ---------- words ----------
export const formOf = n => { const F = FORMS[n], L = lookOf(n); return { n, at: atOf(n), name: F ? F.name : formName(n, L.shape), desc: F ? F.desc : formLine(n), c: L.a }; };
// name and line of a rank: the thing it has just put on
export function tellOf(n, rank) { const F = formOf(n); if (!rank) return F; const w = wornBy(n, rank); return { ...F, at: F.at + STEP * rank, name: F.name + ' ' + roman(rank + 1), desc: WEAR[w[w.length - 1]].say }; }
