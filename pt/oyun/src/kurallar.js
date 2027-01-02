// The rule of a volcano: three to choose from after every eruption, and they never run out.
// Every rule is one good side and one bad side. The first six are the ones the game has always had. All the others are put together from GOOD and BAD, a few more after every eruption.
// A rule grows with every time it is picked (rank 0 = the first time): what it pays gets x1.2 per rank without an end, everything that changes the digging itself levels off, and so does the bad side.
// Money is nearly free of the pace of a deep layer (config.js, pace), so the ranks may grow for ever.
// Texts stay in both languages side by side, so this file is copied to en/ as it is.
import { EN } from './atlas.js';
import { ad } from './ad.js';
import { LG, level, times, pct } from './ustalik.js';

const t = (tr, en) => (EN ? en : tr), lg = Math.log10, up = (a, b, r) => a + (b - a) * level(r), num = v => times(lg(v)).slice(1), off = v => pct(Math.round((1 - v) * 100)), more = v => pct(Math.round((v - 1) * 100));
const hand = r => (r ? t(`, elle yükün ${times(r * LG)} para eder`, `, suas cargas pagam ${times(r * LG)}`) : '');

// ic: the picture, who: what the rule is called after, fx(rank): fields of ruleFx, tell(rank): the text. Names of fields that begin with lg are powers of ten and add up, the others are factors
export const GOOD = {
  all: { ic: 'rush', who: ['Servet', 'Fortuna*'], fx: r => ({ lgAll: lg(1.8) + r * LG }), tell: r => t(`Kazanç ${times(lg(1.8) + r * LG)}`, `Ganhos ${times(lg(1.8) + r * LG)}`) },
  cap: { ic: 'giant', who: ['Dev', 'Gigante'], fx: r => ({ cap: up(1.7, 2.6, r), lgPay: r * LG }), tell: r => t(`Kapasite x${num(up(1.7, 2.6, r))}`, `Capacidade x${num(up(1.7, 2.6, r))}`) + hand(r) },
  gem: { ic: 'ember', who: ['Mücevher', 'Joia*'], fx: r => ({ gem: 4, lgVein: r * LG }), tell: r => t(`Damar kazancı ${times(lg(4) + r * LG)}`, `Ganhos dos veios ${times(lg(4) + r * LG)}`) },
  carry: { ic: 'swarm', who: ['Ordu', 'Exército'], fx: r => ({ lgCarry: lg(2.5) + r * LG }), tell: r => t(`Robotlar ${times(lg(2.5) + r * LG)} taşır`, `Robôs levam ${times(lg(2.5) + r * LG)}`) },
  perfect: { ic: 'gold', who: ['Usta', 'Mestre'], fx: r => ({ lgPerfect: lg(7) + r * LG }), tell: r => t(`Kusursuz ödülü ${times(lg(7) + r * LG)}`, `Bônus de carga perfeita ${times(lg(7) + r * LG)}`) },
  clean: { ic: 'flame', who: ['Kahraman', 'Herói'], fx: r => ({ lgClean: lg(4) + r * LG }), tell: r => t(`Vurulmadan atlatma ödülü ${times(lg(4) + r * LG)}`, `Bônus por sair ileso da erupção ${times(lg(4) + r * LG)}`) },
  charge: { ic: 'tornado', who: ['Kasırga', 'Ciclone'], fx: r => ({ charge: up(1.4, 1.8, r), lgStorm: r * LG }), tell: r => t(`Hortum ${more(up(1.4, 1.8, r))} çabuk dolar`, `Tornado carrega ${more(up(1.4, 1.8, r))} mais rápido`) + (r ? t(`, ${times(r * LG)} para eder`, ` e paga ${times(r * LG)}`) : '') },
  chest: { ic: 'daily', who: ['Korsan', 'Pirata'], fx: r => ({ lgChest: lg(2) + r * LG }), tell: r => t(`Sandıklar ${times(lg(2) + r * LG)} para verir`, `Baús pagam ${times(lg(2) + r * LG)}`) },
  birds: { ic: 'phoenix', who: ['Anka', 'Fênix*'], fx: r => ({ birds: up(1.6, 2.4, r), lgBird: r * LG }), tell: r => t(`Anka ${more(up(1.6, 2.4, r))} daha sık gelir`, `A fênix vem ${more(up(1.6, 2.4, r))} mais vezes`) + (r ? t(`, ${times(r * LG)} para verir`, ` e paga ${times(r * LG)}`) : '') },
  skill: { ic: 'arcane', who: ['Büyücü', 'Mago'], fx: r => ({ cd: up(0.7, 0.5, r), lgSkill: r * LG }), tell: r => t(`Yeteneklerin bekleme süresi -${off(up(0.7, 0.5, r))}`, `Recarga das habilidades -${off(up(0.7, 0.5, r))}`) + (r ? t(`, kazandırdıkları ${times(r * LG)}`, `, e elas pagam ${times(r * LG)}`) : '') },
  cool: { ic: 'breeze', who: ['Buzul', 'Geleira*'], fx: r => ({ heat: up(0.6, 0.45, r), lgPay: lg(1.3) + r * LG }), tell: r => t(`Kepçe ${off(up(0.6, 0.45, r))} az ısınır, elle yükün ${times(lg(1.3) + r * LG)} para eder`, `Caçamba esquenta ${off(up(0.6, 0.45, r))} menos, suas cargas pagam ${times(lg(1.3) + r * LG)}`) },
  dig: { ic: 'scoop', who: ['Köstebek', 'Toupeira*'], fx: r => ({ dig: up(1.3, 1.5, r), lgPay: lg(1.3) + r * LG }), tell: r => t(`Kepçe ${more(up(1.3, 1.5, r))} çabuk dolar, elle yükün ${times(lg(1.3) + r * LG)} para eder`, `Caçamba enche ${more(up(1.3, 1.5, r))} mais rápido, suas cargas pagam ${times(lg(1.3) + r * LG)}`) },
};
export const BAD = {
  anger: { how: ['Öfkeli', 'Furioso/a'], fx: r => ({ anger: up(2, 2.6, r) }), tell: r => (r ? t(`Volkan ${num(up(2, 2.6, r))} kat çabuk kızar`, `O vulcão se irrita ${num(up(2, 2.6, r))} vezes mais rápido`) : t('Volkan iki kat çabuk kızar', 'O vulcão se irrita duas vezes mais rápido')) },
  slow: { how: ['Ağırkanlı', 'Lerdo/a'], fx: r => ({ speed: up(0.7, 0.6, r) }), tell: r => t(`Vinç ${off(up(0.7, 0.6, r))} yavaş`, `Guindaste ${off(up(0.7, 0.6, r))} mais lento`) },
  heat: { how: ['Ateşli', 'Febril'], fx: r => ({ heat: up(1.4, 1.7, r) }), tell: r => t(`Kepçe ${more(up(1.4, 1.7, r))} hızlı ısınır`, `Caçamba esquenta ${more(up(1.4, 1.7, r))} mais rápido`) },
  weak: { how: ['Sıska', 'Magrelo/a'], fx: r => ({ hand: up(0.65, 0.5, r) }), tell: r => t(`Elle taşıdığın yük -${off(up(0.65, 0.5, r))}`, `Suas cargas -${off(up(0.65, 0.5, r))}`) },
  glass: { how: ['Kırılgan', 'Frágil'], fx: () => ({ glass: 1 }), tell: () => t('Vurulursan kombo da gider, yük de', 'Uma pancada leva o combo e a carga') },
  bombs: { how: ['Fırtınalı', 'Tempestuoso/a'], fx: r => ({ bombs: up(1.6, 2, r) }), tell: r => t(`Lav bombaları ${more(up(1.6, 2, r))} fazla`, `${more(up(1.6, 2, r))} mais bombas de lava`) },
  sleepy: { how: ['Uykucu', 'Sonolento/a'], fx: r => ({ work: up(0.6, 0.45, r) }), tell: r => t(`Robotlar ${off(up(0.6, 0.45, r))} yavaş`, `Robôs ${off(up(0.6, 0.45, r))} mais lentos`) },
  poor: { how: ['Cimri', 'Pão-Duro'], fx: r => ({ lgChest: lg(up(0.5, 0.35, r)) }), tell: r => t(`Sandıklar ${off(up(0.5, 0.35, r))} az para verir`, `Baús pagam ${off(up(0.5, 0.35, r))} menos`) },
  hasty: { how: ['Aceleci', 'Apressado/a'], fx: r => ({ comboTime: up(0.6, 0.45, r) }), tell: r => t(`Kombo süresi -${off(up(0.6, 0.45, r))}`, `Tempo do combo -${off(up(0.6, 0.45, r))}`) },
  shy: { how: ['Nazlı', 'Tímido/a'], fx: r => ({ charge: up(0.65, 0.5, r) }), tell: r => t(`Hortum ${off(up(0.65, 0.5, r))} yavaş dolar`, `Tornado carrega ${off(up(0.65, 0.5, r))} mais devagar`) },
  dizzy: { how: ['Sersem', 'Tonto/a'], fx: r => ({ stun: up(1.7, 2.4, r) }), tell: r => t(`Aşırı ısınan kepçe ${more(up(1.7, 2.4, r))} uzun donar`, `Caçamba superaquecida para por ${more(up(1.7, 2.4, r))} mais tempo`) },
  vague: { how: ['Unutkan', 'Esquecido/a'], fx: r => ({ cd: up(1.4, 1.7, r) }), tell: r => t(`Yeteneklerin bekleme süresi +${more(up(1.4, 1.7, r))}`, `Recarga das habilidades +${more(up(1.4, 1.7, r))}`) },
};
// the six from the first version of the game, with their names and pictures
const SIX = { rush: ['all', 'anger', 'Altına Hücum', 'Corrida do Ouro'], giant: ['cap', 'slow', 'Dev Kepçe', 'Caçamba Gigante'], ember: ['gem', 'heat', 'Kor Gibi', 'Em Brasa'], swarm: ['carry', 'weak', 'Robot Bayramı', 'Festa dos Robôs'], glass: ['perfect', 'glass', 'Cam Kepçe', 'Caçamba de Vidro'], storm: ['clean', 'bombs', 'Fırtına Avcısı', 'Caça à Tempestade'] };
export const FIRST = Object.keys(SIX);
// pairs that would only cancel each other out, or where the bad side would never be felt
const NO = ['charge_shy', 'chest_poor', 'skill_vague', 'cool_heat', 'cool_dizzy', 'carry_sleepy', ...Object.values(SIX).map(([a, b]) => `${a}_${b}`)];
// all the others, in the order in which they turn up: neighbours never share a side
export const MADE = []; { const G = Object.keys(GOOD), B = Object.keys(BAD); for (let q = 0; q < B.length; q++) G.forEach((g, i) => { const id = `${g}_${B[(i * 5 + q * 7 + 3) % B.length]}`; if (!NO.includes(id)) MADE.push(id); }); }
const KNOWN = new Set([...FIRST, ...MADE]);
export const isRule = id => KNOWN.has(id);
const sides = id => (SIX[id] || id.split('_')).slice(0, 2);

// everything the screen needs. rank: how many times it was picked before
export function ruleOf(id, rank = 0) {
  if (!isRule(id)) return null; const [g, b] = sides(id), G = GOOD[g], B = BAD[b], S = SIX[id];
  return { id, ic: S ? id : G.ic, name: S ? t(S[2], S[3]) : t(`${B.how[0]} ${G.who[0]}`, ad(G.who[1], B.how[1])), good: G.tell(rank), bad: B.tell(rank), rank };
}
// what it does; without a rule nothing changes
export function ruleFx(id, rank = 0) {
  const R = { id: id || null, rank, lgAll: 0, lgPay: 0, lgVein: 0, lgCarry: 0, lgPerfect: 0, lgClean: 0, lgStorm: 0, lgChest: 0, lgBird: 0, lgSkill: 0, cap: 1, gem: 1, charge: 1, birds: 1, cd: 1, heat: 1, dig: 1, anger: 1, speed: 1, hand: 1, glass: 0, bombs: 1, work: 1, comboTime: 1, stun: 1 };
  if (isRule(id)) for (const [set, k] of [[GOOD, 0], [BAD, 1]]) { const f = set[sides(id)[k]].fx(rank); for (const q in f) if (q.startsWith('lg') || q === 'glass') R[q] += f[q]; else R[q] *= f[q]; }
  return R;
}
// Three to choose from. had: how often each was picked, runs: eruptions so far. One is new as long as there are new ones, one is an old friend that has grown (the more often picked, the more often it comes back), one is a surprise.
export function drawRules(rng, had = {}, runs = 1) {
  const open = [...FIRST, ...MADE.slice(0, Math.max(0, runs - 1) * 3)], out = [], good = id => sides(id)[0];
  const take = (list, w = () => 1) => { const free = list.filter(id => !out.includes(id)), odd = free.filter(id => !out.some(o => good(o) === good(id))), pool = odd.length ? odd : free; if (!pool.length) return; let x = rng() * pool.reduce((s, id) => s + w(id), 0); out.push(pool.find(id => (x -= w(id)) < 0) || pool[pool.length - 1]); };
  take(open.filter(id => !had[id]), id => (FIRST.includes(id) ? 1 : 3)); take(open.filter(id => had[id]), id => 1 + had[id]); while (out.length < 3) take(open);
  for (let i = 2; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

// ---------- what a treasure chest can hold ----------
// They grow like the abilities (ustalik.js): the first three with the stars for opened chests, the fire of the phoenix with the stars for caught birds. The time levels off, the pay does not.
const BOOST = {
  gold: { fam: 'chests', time: 25, name: ['Altın Dokunuş', 'Toque de Ouro'], tell: p => t(`Elle taşıdığın her yük ${times(lg(2) + p)} para eder`, `Cada carga que você leva paga ${times(lg(2) + p)}`) },
  breeze: { fam: 'chests', time: 25, name: ['Serin Rüzgâr', 'Brisa Fresca'], tell: p => t('Kepçe neredeyse hiç ısınmaz', 'A caçamba quase não esquenta') + (p ? hand(p / LG) : '') },
  turbo: { fam: 'chests', time: 30, name: ['Turbo Ekip', 'Equipe Turbo'], tell: p => t('Robotlar 3 kat hızlı', 'Robôs 3 vezes mais rápidos') + (p ? t(`, yükleri ${times(p)} para eder`, `, as cargas deles pagam ${times(p)}`) : '') },
  fire: { fam: 'birds', time: 20, bird: true, name: ['Anka Ateşi', 'Fogo da Fênix'], pay: lg(1.1), tell: p => t(`Bütün kazancın ${times(lg(3) + p)}`, `Todos os seus ganhos ${times(lg(3) + p)}`) }, // only from the phoenix, never from a chest
};
export const BOOST_IDS = Object.keys(BOOST), CHEST_BOOSTS = BOOST_IDS.filter(id => !BOOST[id].bird), famOf = id => BOOST[id].fam;
export function boostOf(id, star = 0) { const b = BOOST[id], pay = (b.pay || LG) * star, time = b.time * up(1, 1.5, star); return { id, star, time, pay, name: t(...b.name), desc: b.tell(pay) }; }
