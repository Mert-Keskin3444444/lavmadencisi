// The hundred layers: name, ore hue, the rules that make each one play differently, and the relic it hides.
// Below them the mine never ends: deep.js makes a name, a look and a law for every number.
// Both languages stay side by side, so this file is copied to en/ as it is. tools/katman.mjs checks that no two layers share the same rules.
import * as DEEP from './deep.js';
export const EN = typeof document !== 'undefined' && document.documentElement?.lang === 'en';
const t = (tr, en) => (EN ? en : tr);

// what a rule does (shown on arrival and in the atlas) and what its relic asks for; n is filled in per layer
export const RULES = {
  hour: [t('Altın Saat', 'Golden Hour'), t('Gök altın rengi olunca elle taşıdığın yük 4 kat para eder', 'When the sky turns gold, loads you carry pay 4x'), t('Altın saatte {n} yük boşalt', 'Unload {n} times in the golden hour'), 5],
  chain: [t('Zincir Damar', 'Vein Chain'), t('Bir damarı bitirince yenisi parlar. Zincir uzadıkça damar daha çok para eder', 'Finish a vein and the next one lights up. The longer the chain, the more it pays'), t('{n} halkalı zincir yap', 'Make a chain of {n}'), 4],
  dark: [t('Karanlık', 'Darkness'), t('Yalnızca kepçenin çevresini görürsün', 'You only see around the scoop'), t('Karanlıkta {n} damar bul', 'Find {n} veins in the dark'), 5],
  temper: [t('Sinirli Volkan', 'Short Temper'), t('Volkan çok çabuk kızar, her kusursuz kepçe onu yatıştırır', 'The volcano gets angry fast, but every perfect scoop calms it'), t('Volkanı {n} kez yatıştır', 'Calm the volcano {n} times'), 8],
  stuck: [t('Soğumayan Kepçe', 'No Cooling'), t('Kepçe havada soğumaz, yalnızca yük boşaltınca soğur', 'The scoop does not cool in the air, only when it unloads'), t('Eritmeden art arda {n} yük boşalt', 'Unload {n} times in a row without melting'), 8],
  runner: [t('Kaçak Sandık', 'Runaway Chest'), t('Sandıklar kaçar, kovala ve üstünü kaz', 'Chests run away, chase them and dig'), t('{n} kaçak sandık yakala', 'Catch {n} runaway chests'), 4],
  spark: [t('Yıldırım', 'Lightning'), t('Yerinde durursan yıldırım düşer, kazarken gezin', 'Stand still and lightning strikes, keep moving while you dig'), t('{n} yıldırımdan kaç', 'Dodge {n} lightning strikes'), 6],
  rain: [t('Cevher Yağmuru', 'Ore Rain'), t('Gökten cevher düşer, altına girip kepçeyle yakala', 'Ore falls from the sky. Get under it and catch it in the scoop'), t('Yağan cevheri {n} kez yakala', 'Catch falling ore {n} times'), 5],
  ice: [t('Buzlu Halat', 'Icy Cable'), t('Kepçe kayar ama çok yavaş ısınır', 'The scoop slides, but heats up very slowly'), t('Kayarken {n} kusursuz kepçe al', 'Get {n} perfect scoops while sliding'), 6],
  wind: [t('Rüzgâr', 'Wind'), t('Esinti kepçeyi yana iter, karşı koy', 'Gusts push the scoop aside, steer against them'), t('Rüzgâr eserken {n} yük boşalt', 'Unload {n} times during a gust'), 5],
  spring: [t('Serin Pınar', 'Cool Spring'), t('Pınarın içinde kepçe ısınmaz, dışında çok ısınır', 'The scoop stays cool inside the spring and heats fast outside'), t('Pınarda {n} kepçe doldur', 'Fill {n} scoops in the spring'), 7],
  volatile: [t('Kararsız Cevher', 'Unstable Ore'), t('Yük 2 kat para eder ama 7 saniyede patlar', 'Loads pay double but blow up after 7 seconds'), t('Patlatmadan art arda {n} yük boşalt', 'Unload {n} times in a row before it blows'), 9],
  hidden: [t('Gizli Sandık', 'Hidden Chest'), t('Sandıklar görünmez, sıcak soğuk oynayarak bul', 'Chests are invisible. Play hot and cold to find them'), t('{n} gizli sandık bul', 'Find {n} hidden chests'), 3],
  sleepy: [t('Uykucu Robotlar', 'Sleepy Robots'), t('Robotlar uyuyakalır, dolu yük boşaltınca uyanırlar', 'Robots doze off, a full load wakes them'), t('Robotları {n} kez uyandır', 'Wake the robots {n} times'), 4],
  light: [t('Gezen Işık', 'Wandering Light'), t('Parlayan damar durmaz, ışığı takip ederek kaz', 'The glowing vein never stops, follow the light as you dig'), t('Işığın altından {n} yük topla', 'Gather {n} loads under the light'), 6],
  crust: [t('Sert Kabuk', 'Hard Crust'), t('Toprak çok sert, kusursuz kepçe kabuğu 8 saniye kırar', 'The ground is hard, a perfect scoop cracks it for 8 seconds'), t('Kabuğu {n} kez kır', 'Crack the crust {n} times'), 7],
  solo: [t('Yalnız Usta', 'Lone Master'), t('Robotlar burada çalışmaz, onların payı da senin yüküne eklenir', 'Robots don’t work here, so their share is added to your loads'), t('Tek başına {n} dolu yük taşı', 'Carry {n} full loads alone'), 14],
  shift: [t('Robot Vardiyası', 'Robot Shift'), t('Robotlar 4 kat taşır ama bombalar peşlerinde. Devrileni kaldır', 'Robots carry 4x, but bombs hunt them. Pick up the fallen ones'), t('Devrilen {n} robotu kaldır', 'Pick up {n} fallen robots'), 6],
  row: [t('Gayzer Hattı', 'Geyser Line'), t('Gayzerler sırayla patlayıp üstüne gelir', 'Geysers burst one after another toward you'), t('{n} gayzer hattını vurulmadan atlat', 'Get past {n} geyser lines unhit'), 4],
  gate: [t('Kapaklı Huni', 'Snapping Hopper'), t('Huninin kapağı açılıp kapanır, açıkken boşalt', 'The hopper lid opens and shuts, unload while it is open'), t('Kapak açılınca hemen {n} yük boşalt', 'Unload {n} times right after it opens'), 5],
  pole: [t('Gezgin Mıknatıs', 'Roaming Magnet'), t('Bir mıknatıs gezer, kepçeyi de cevheri de çeker', 'A magnet roams and pulls both your scoop and the ore'), t('Mıknatısın yanında {n} kepçe doldur', 'Fill {n} scoops beside the magnet'), 6],
  heavy: [t('Kurşun Cevher', 'Leaden Ore'), t('Cevher ağır ama pahalı: kepçe doldukça vinç yavaşlar', 'Heavy ore that pays more: the fuller the scoop, the slower the crane'), t('Ağzına kadar dolu {n} yük taşı', 'Carry {n} loads filled to the brim'), 8],
  leak: [t('Delik Kepçe', 'Leaky Scoop'), t('Yük yolda dökülür. Huniye yakın kaz, elini çabuk tut', 'Your load leaks on the way. Dig near the hopper and be quick'), t('Yarıdan fazlası doluyken {n} kez boşalt', 'Unload {n} times with the scoop still over half full'), 8],
  order: [t('Acil Sipariş', 'Rush Order'), t('Süre dolmadan istenen yükü teslim et, büyük ödül al', 'Deliver the loads before time runs out for a big reward'), t('{n} siparişi yetiştir', 'Complete {n} orders'), 3],
  combo: [t('Kombo Ateşi', 'Combo Fever'), t('Kazanç komboyla büyür ama kombo çabuk söner', 'Income grows with your combo, but the combo fades fast'), t('Komboyu {n} yap', 'Reach a {n} combo'), 8],
  gas: [t('Zehirli Gaz', 'Toxic Gas'), t('Gaz bulutunun içinde kepçe çok hızlı ısınır', 'Inside the gas cloud the scoop heats up very fast'), t('Gaza hiç girmeden {n} yük boşalt', 'Unload {n} loads without touching the gas'), 6],
  tired: [t('Yorgun Toprak', 'Tired Ground'), t('Aynı yeri kazarsan az çıkar, her yükte yer değiştir', 'Digging the same spot yields little, move for every load'), t('Kepçeyi {n} kez taze topraktan doldur', 'Fill the scoop from fresh ground {n} times'), 9],
  ghost: [t('Lav Ruhu', 'Lava Spirit'), t('Bir ruh peşine düşer, dokunursa yükünü döker', 'A spirit hunts you and spills your load if it touches you'), t('Ruha yakalanmadan art arda {n} yük boşalt', 'Unload {n} times in a row without being caught'), 6],
  tide: [t('Lav Gelgiti', 'Lava Tide'), t('Lav yükselince kepçeyi kaldır, yoksa erir', 'Lift the scoop when the lava rises or it melts'), t('Kepçe havadayken {n} gelgit atlat', 'Wait out {n} tides with the scoop in the air'), 4],
  meteor: [t('Meteor Yağmuru', 'Meteor Shower'), t('Meteorlar durmadan düşer, vurdukları yerden cevher saçar', 'Meteors never stop falling and throw ore where they land'), t('Art arda {n} meteordan kaç', 'Dodge {n} meteors in a row'), 8],
  quake: [t('Deprem', 'Earthquake'), t('Uyarıyı görünce kepçeyi boşalt, yoksa deprem yükünü döker', 'Empty the scoop when you see the warning, or the quake spills your load'), t('Yük dökmeden {n} deprem atlat', 'Get through {n} quakes without spilling'), 4],
};
RULES.boss = [t('Bekçi', 'Guardian'), t('Yığın azalınca bekçi uyanır. Huniye boşalttığın her yük ona gülle gibi çarpar', 'The guardian wakes when the pile runs low. Every load you unload hits it like a cannonball'), t('Bekçiyi yen', 'Beat the guardian'), 1];

export const REGIONS = ['Volkanın Kapısı|Gate of the Volcano', 'Donmuş Ateş|Frozen Fire', 'Makine Şehri|Machine City', 'Zehir Ormanı|Poison Forest', 'Kum Diyarı|Land of Sand', 'Lav Okyanusu|Lava Ocean', 'Kristal Saraylar|Crystal Palaces', 'Kızıl Savaş|Crimson War', 'Yıldızların Altı|Under the Stars', 'Her Şeyin Sonu|The End of Everything'].map(s => t(...s.split('|')));

// name TR | name EN | hue of the ore | rules | relic TR | relic EN
const ROWS = `
Bakır Yatağı|Copper Bed|.06||Paslı Kazma|Rusty Pickaxe
Altın Damarı|Golden Vein|.12|hour|Cep Saati|Pocket Watch
Elmas Mağarası|Diamond Cave|.54|chain|Elmas Halka|Diamond Link
Obsidyen Krateri|Obsidian Crater|.73|dark|Gece Lambası|Night Lamp
Volkanın Kalbi|Heart of the Volcano|.87|temper|Taş Kalp|Stone Heart
Yakut Fırını|Ruby Furnace|.98|stuck|Yakut Maşa|Ruby Tongs
Zümrüt Bahçesi|Emerald Garden|.41|runner|Altın Ayakkabı|Golden Shoe
Fırtına Kuyusu|Storm Well|.63|spark|Paratoner|Lightning Rod
Yıldız Madeni|Star Mine|.7|rain|Kayan Yıldız|Fallen Star
Dünyanın Çekirdeği|Core of the Earth|.1|boss|Çekirdek Anahtarı|Core Key
Buzlu Kubbe|Icy Dome|.52|ice|Buz Pateni|Ice Skate
Rüzgâr Boğazı|Windy Strait|.48|wind|Rüzgâr Gülü|Weathervane
Serin Pınar|Cool Spring|.5|spring|Kristal Bardak|Crystal Cup
Cam Köprüler|Glass Bridges|.57|volatile|Cam Kum Saati|Glass Hourglass
Kar Mağarası|Snow Cave|.6|hidden|Eski Harita|Old Map
Donmuş Dişliler|Frozen Gears|.55|sleepy|Çalar Saat|Alarm Clock
Kutup Işığı|Northern Light|.38|light|Işık Kavanozu|Jar of Light
Buzul Çatlağı|Glacier Crack|.58|crust|Buz Kıracağı|Ice Pick
Aytaşı Ocağı|Moonstone Quarry|.66|solo|Aytaşı|Moonstone
Buz Kralının Tahtı|Throne of the Ice King|.53|ice boss|Buz Tacı|Ice Crown
Paslı Fabrika|Rusty Factory|.04|shift|İlk Robotun Eli|Hand of the First Robot
Buhar Hattı|Steam Line|.02|row|Tren Düdüğü|Train Whistle
Bakır Ciğer|Copper Lung|.07|gate|Körük|Bellows
Mıknatıs Kulesi|Magnet Tower|.95|pole|Pusula|Compass
Kurşun Deposu|Lead Vault|.68|heavy|Kurşun Külçe|Lead Ingot
Delik Kazan|Leaky Boiler|.09|leak|Yamalı Kova|Patched Bucket
Sipariş Hangarı|Order Hangar|.14|order|Mühürlü Kutu|Sealed Box
Çekiç Tezgâhı|Hammer Bench|.99|combo|Ritim Çekici|Rhythm Hammer
Saat Kulesi|Clock Tower|.11|hour gate|Kule Zili|Tower Bell
Demir Devin Garajı|Garage of the Iron Giant|.03|heavy boss|Demir Yumruk|Iron Fist
Mantar Ormanı|Mushroom Forest|.32|gas|Gaz Maskesi|Gas Mask
Yorgun Tarla|Tired Field|.18|tired|Gümüş Tohum|Silver Seed
Hayalet Bataklığı|Ghost Swamp|.44|ghost|Ruh Feneri|Spirit Lantern
Sarmaşık Tüneli|Vine Tunnel|.35|wind gas|Sarmaşık Halat|Vine Rope
Ateşböceği Vadisi|Firefly Valley|.2|dark light|Ateşböceği|Firefly
Zehirli Göl|Poison Lake|.28|tide|Kurbağa Heykeli|Frog Statue
Kök Labirenti|Root Labyrinth|.08|hidden tired|Kök Anahtar|Root Key
Bal Peteği|Honeycomb|.13|chain stuck|Bal Kavanozu|Honey Jar
Fısıltı Korusu|Whispering Grove|.4|runner ghost|Orman Flütü|Forest Flute
Zehir Kraliçesinin Yuvası|Nest of the Poison Queen|.3|gas boss|Zehirli İğne|Poison Needle
Meteor Çölü|Meteor Desert|.05|meteor|Meteor Parçası|Meteor Shard
Deprem Yaylası|Quake Plateau|.1|quake|Eski Terazi|Old Balance
Kum Fırtınası|Sandstorm|.12|wind tired|Çöl Gözlüğü|Desert Goggles
Serap Vahası|Mirage Oasis|.46|spring hidden|Serap Aynası|Mirage Mirror
Akrep Geçidi|Scorpion Pass|.0|spark leak|Altın Akrep|Golden Scorpion
Firavunun Kasası|Vault of the Pharaoh|.14|runner volatile|Firavun Maskesi|Mask of the Pharaoh
Güneş Saati|Sundial|.11|hour stuck|Güneş Diski|Sun Disc
Kervan Yolu|Caravan Road|.07|order heavy|Deve Çanı|Camel Bell
Yıldız Yağmuru|Starfall|.69|rain meteor|Yıldız Tozu|Star Dust
Kum Titanının Çukuru|Pit of the Sand Titan|.09|quake boss|Titanın Dişi|Tooth of the Titan
Mercan Kayalığı|Coral Reef|.97|tide chain|Mercan Kolye|Coral Necklace
İnci Yatağı|Pearl Bed|.85|rain gate|Kara İnci|Black Pearl
Batık Gemi|Sunken Ship|.51|hidden tide|Kaptan Dürbünü|Spyglass of the Captain
Girdap Çukuru|Whirlpool Pit|.56|pole ice|Girdap Şişesi|Whirlpool Bottle
Derin Karanlık|Deep Dark|.65|dark ghost|Fener Balığı|Anglerfish
Medcezir Kapısı|Tidal Gate|.49|tide gate|Ay Takvimi|Moon Calendar
Denizanası Bahçesi|Jellyfish Garden|.8|spark light|Cam Denizanası|Glass Jellyfish
Balina Mezarlığı|Whale Graveyard|.61|heavy combo|Balina Kemiği|Whale Bone
Tuz Kristali|Salt Crystal|.92|crust volatile|Tuz Küresi|Salt Globe
Derinlerin Ağzı|Maw of the Deep|.53|tide boss|Dev Ahtapot Kolu|Giant Tentacle
Ametist Salonu|Amethyst Hall|.77|chain combo|Ametist Piyano|Amethyst Piano
Ayna Sarayı|Mirror Palace|.55|light pole|Kırık Ayna|Broken Mirror
Prizma Kuyusu|Prism Well|.9|hour chain|Prizma|Prism
Cam Fırtınası|Glass Storm|.47|wind volatile|Cam Kuş|Glass Bird
Opal Merdiven|Opal Stairs|.82|ice order|Opal Basamak|Opal Step
Yankı Odası|Echo Chamber|.71|quake temper|Diyapazon|Tuning Fork
Neon Damarlar|Neon Veins|.88|light hour|Neon Tüp|Neon Tube
Kırılgan Köprü|Fragile Bridge|.59|leak wind|Cam Civata|Glass Bolt
Safir Kubbe|Sapphire Dome|.62|solo spark|Safir Göz|Sapphire Eye
Kristal Muhafızın Salonu|Hall of the Crystal Warden|.75|spark boss|Kristal Kalkan|Crystal Shield
Kül Ovası|Ash Plain|.03|meteor gas|Kül Vazosu|Ash Vase
Demirci Ocağı|Forge of the Smith|.06|crust stuck|Usta Örsü|Anvil of the Master
Barut Deposu|Powder Store|.01|meteor volatile|Fitilli Fıçı|Fused Barrel
Zincir Zindanı|Chain Dungeon|.7|sleepy gate|Pranga|Shackle
Kızıl Arena|Crimson Arena|.98|temper combo|Arena Miğferi|Arena Helmet
Lav Şelalesi|Lava Falls|.04|tide row|Taş Kayık|Stone Boat
İsyan Tüneli|Tunnel of Revolt|.94|sleepy quake|Yırtık Sancak|Torn Banner
Kantaşı|Bloodstone|.0|heavy ghost|Kantaşı Yüzük|Bloodstone Ring
Ejder Yuvası|Lair of the Dragon|.05|row ghost|Ejder Yumurtası|Dragon Egg
Kızıl Ejder|The Crimson Dragon|.99|row boss|Ejder Pulu|Dragon Scale
Yerçekimsiz Boşluk|Weightless Void|.67|ice rain pole|Uzay Botu|Space Boot
Kara Delik|Black Hole|.76|pole heavy dark|Olay Ufku|Event Horizon
Kuyruklu Yıldız|Comet|.5|meteor light spark|Kuyruklu Yıldız Buzu|Comet Ice
Uydu Fabrikası|Satellite Works|.57|shift order quake|Uydu Çanağı|Satellite Dish
Nebula Bahçesi|Nebula Garden|.86|gas rain chain|Nebula Çiçeği|Nebula Flower
Pulsar|Pulsar|.6|hour spark tide|Pulsar Kalbi|Pulsar Core
Asteroit Kuşağı|Asteroid Belt|.08|meteor wind crust|Asteroit Kemeri|Asteroid Buckle
Solucan Deliği|Wormhole|.79|hidden runner pole|Portal Taşı|Portal Stone
Süpernova|Supernova|.12|temper stuck hour|Süpernova Külü|Supernova Ash
Yıldız Yutan|The Star Eater|.73|pole boss|Yutulan Güneş|Swallowed Sun
Zamanın Başı|Dawn of Time|.15|gate volatile chain|İlk Saniye|The First Second
Unutulmuş Tanrılar|Forgotten Gods|.81|dark hidden ghost|Tanrı Maskesi|Mask of a God
Kader Çarkı|Wheel of Fate|.93|order combo hour|Kader Zarı|Die of Fate
Bitmeyen Merdiven|Unending Stairs|.45|tired heavy wind|Son Basamak|Last Step
Gölge Krallığı|Kingdom of Shadow|.72|dark spark tide|Gölge Pelerin|Shadow Cloak
Ruhlar Ocağı|Hearth of Spirits|.42|ghost leak crust|Ruh Ateşi|Spirit Fire
Altın Cehennem|Golden Hell|.13|solo meteor stuck|Altın Boynuz|Golden Horn
Kaos Fırtınası|Storm of Chaos|.91|wind quake row|Kaos Küresi|Chaos Orb
Son Kapı|The Last Door|.64|spring tired runner|Son Anahtar|The Last Key
Volkanın Ruhu|Soul of the Volcano|.02|temper boss|Volkanın Ruhu|Soul of the Volcano`.trim().split('\n').map(r => r.split('|'));
export const ATLAS = ROWS.map(r => ({ name: t(r[0], r[1]), hue: +r[2], rules: r[3] ? r[3].split(' ') : [], relic: t(r[4], r[5]) }));
export const COUNT = ATLAS.length;

// guardians: name, attack patterns in the order they join in, colours (rock, dark rock, glow), horns: 0 none, 1 horns, 2 crown, 3 fins
export const BOSSES = [
  ['Çekirdek Golemi|Core Golem', 'aim ring line', '#8a5a3c', '#3a1c14', '#ffb02e', 0],
  ['Buz Kralı|Ice King', 'line freeze', '#8fc4e8', '#2c5a8c', '#5cf2ff', 2],
  ['Demir Dev|Iron Giant', 'quake line', '#7d86a6', '#30344c', '#ff7a2a', 1],
  ['Zehir Kraliçesi|Poison Queen', 'gas spiral', '#5c8a3a', '#22381c', '#c8ff3a', 2],
  ['Kum Titanı|Sand Titan', 'grid wind', '#d9a860', '#7c4c22', '#ffe08a', 1],
  ['Derinlerin Efendisi|Lord of the Deep', 'ghosts tide', '#2f6a8c', '#10283e', '#3affd8', 3],
  ['Kristal Muhafız|Crystal Warden', 'spark ring spiral', '#9a70e0', '#3c2270', '#ff9cf4', 2],
  ['Kızıl Ejder|Crimson Dragon', 'aim line grid', '#b8322c', '#4c1018', '#ffc23a', 1],
  ['Yıldız Yutan|Star Eater', 'ring grid ghosts', '#3a2c6c', '#120c2c', '#b88aff', 3],
  ['Volkanın Ruhu|Soul of the Volcano', 'aim ring line spiral grid ghosts', '#4a2020', '#1a0808', '#ff5a1e', 2],
].map(b => ({ name: t(...b[0].split('|')), moves: b[1].split(' '), rock: b[2], dark: b[3], glow: b[4], horns: b[5] }));

// Below the hundredth layer the mine goes on (deep.js): zones with a law of their own, three mixed rules on every layer, and every tenth layer a guardian that comes back stronger.
const IDS = Object.keys(RULES).filter(k => k !== 'boss');
export function rulesAt(i) {
  if (i < COUNT) return ATLAS[i].rules; if (i % 10 === 9) return [IDS[(i * 7) % IDS.length], 'boss'];
  const a = (i * 11 + 3) % IDS.length, b = (a + 1 + (i * 5) % 13) % IDS.length, c = (b + 1 + (i * 3) % 11) % IDS.length;
  return [...new Set([IDS[a], IDS[b], IDS[c]])].filter((r, k, l) => !(r === 'shift' && l.includes('solo')) && !(r === 'sleepy' && l.includes('solo')));
}
export const nameAt = i => (i < COUNT ? ATLAS[i].name : t(...DEEP.nameAt(i)));
export const hueAt = i => (i < COUNT ? ATLAS[i].hue : DEEP.hueAt(i));
export const regionOf = i => (i < COUNT ? REGIONS[Math.floor(i / 10)] : t(...DEEP.zoneOf(i).name));
// what a zone below layer 100 changes for all of its ten layers: { name, text, m: multipliers } or null
export const lawAt = i => { if (i < COUNT) return null; const [n, d, m] = DEEP.zoneOf(i).law; return { name: t(...n.split('|')), text: t(...d.split('|')), m }; };
// a guardian: { id body 0..9, name, moves, colours, star 0 in the first hundred, then one more every hundred layers }
export function bossAt(i) {
  if (i < COUNT) { const id = (i - 9) / 10; return { ...BOSSES[id], id, star: 0 }; }
  const r = DEEP.returning(i), B = BOSSES[r.body]; return { ...B, id: r.body, star: r.star, look: r.look, skin: r.skin, rock: r.coat[0], dark: r.coat[1], glow: r.glow, name: `${t(...r.title)} ${B.name}${r.turn}`, moves: movesOf(B.moves, r.star, i) };
}
// one attack more with every star: first the four that only the deep knows, then the ones it never had, in the end two at once
const NEW = ['cross', 'sweep', 'hail', 'vortex'], ALL = ['aim', 'ring', 'line', 'spiral', 'grid', 'freeze', 'quake', 'wind', 'tide', 'gas', 'ghosts', 'spark'];
function movesOf(own, star, i) {
  const more = [], turn = (l, k) => l.map((_, j) => l[(j + k) % l.length]), k = Math.floor(i / 10); more.push(...turn(NEW, k).slice(0, 2), ...turn(ALL.filter(m => !own.includes(m)), k * 5 % 11), ...turn(NEW, k).slice(2));
  const add = more.slice(0, star), list = []; for (let j = 0; j < Math.max(own.length, add.length); j++) { if (own[j]) list.push(own[j]); if (add[j]) list.push(add[j]); } // mixed, so the new ones come early in the fight
   for (let n = star - more.length, j = 0; n > 0 && j < 8; n--, j++) list.push(`${NEW[(k + j) % 4]}+${ALL[(k * 7 + j * 5) % 12]}`); return list;
}
export const relicAt = i => (i < COUNT ? ATLAS[i].relic : i % 10 === 9 ? t(`${bossAt(i).name} Mührü`, `Seal of the ${bossAt(i).name}`) : t(...DEEP.relicAt(i)));
const STREAK = new Set(['chain', 'stuck', 'volatile', 'ghost', 'meteor']); // done in one go, so they grow more slowly
export const goalOf = i => {
  const r = rulesAt(i), id = r.includes('boss') ? 'boss' : i < COUNT ? r[0] : r[Math.floor(DEEP.dice(i, 5) * r.length)]; if (!id) return { id: '', n: 5, text: t('5 kusursuz kepçe al', 'Get 5 perfect scoops') };
  const [, , text, n] = RULES[id], far = i < COUNT ? i / 100 : 0.7 + 0.6 * DEEP.dice(i, 6), k = Math.round(n * (id === 'combo' || id === 'boss' ? 1 : 1 + far * (STREAK.has(id) ? 0.4 : 0.8))); return { id, n: k, text: text.replace('{n}', k) };
};
