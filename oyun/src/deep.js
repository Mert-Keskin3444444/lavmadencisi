// Everything below layer 100, made from the number alone: no table ends here, and every player sees the same mine.
// Ten layers form a zone (k = 0 for layers 101-110). A zone has a name, two families of scenery that get mixed, a colour, a material, a sky, a lake, weather and a law.
// Pure numbers and words, no drawing: atlas.js turns it into texts and rules, world/themes.js and world/regions/deep.js into pictures.
// Both languages stand side by side as 'TR|EN', so this file is copied to en/ as it is.
import { skyOf } from './evren.js';
export const FROM = 100;
// a random number in 0..1 that always comes out the same for the same number; s picks another series
export const dice = (n, s = 0) => { let a = Math.imul((n % 4294967296) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.floor(n / 4294967296) + s * 7919 + 1, 0xc2b2ae35); a ^= a >>> 15; a = Math.imul(a, 0x2c1b3c6d); a ^= a >>> 12; a = Math.imul(a, 0x297a2d39); a ^= a >>> 15; return (a >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n;
const ROMAN = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
export const roman = n => { if (n > 3999) return String(n); let s = ''; for (const [v, r] of ROMAN) while (n >= v) { s += r; n -= v; } return s; };
const L = s => s.trim().split(/\s*,\s*|\n/).map(x => x.trim()).filter(Boolean);
const join = (a, b, turn) => { const [x, y] = a.split('|'), [p, q] = b.split('|'), n = turn > 0 ? ' ' + roman(turn + 1) : ''; return [`${x} ${p}${n}`, `${y} ${q}${n}`]; };

// What colours a zone: name, hue of its air and light, what its things are made of (world/regions/skin.js), how strong the colours are.
// own = as built, only turned to another hue | gem = cut stone | metal | pale = marble and ivory | neon = black with burning seams | ember = glows from below | cover = something lies on top | ghost = see-through pale light | duo = two colours only | rain = all colours at once
const COLOURS = `
Elektrik|Electric .56 neon 1
Bal Sızan|Honeyed .11 cover 1
Lavanta|Lavender .73 pale .8
Sisli|Misty .38 ghost .55
Mavi Alevli|Blue Flame .58 ember 1
Gümüş|Silver .57 metal .3
Fildişi|Ivory .1 pale .7
Mor|Violet .8 duo 1
Akuamarin|Aquamarine .52 gem .9
Pırıltılı|Sparkling .7 cover 1
Kor|Ember .03 ember 1
Şeker|Candy .9 pale 1
Neon|Neon .5 neon 1
Topaz|Topaz .135 gem 1
Gökkuşağı|Rainbow .7 rain 1
Çiçekli|Blooming .93 cover 1
Tropik|Tropical .46 own 1.1
Safir|Sapphire .61 gem 1
Alevli|Blazing .07 ember 1
Lazer|Laser .92 neon 1
Yeşim|Jade .43 metal .9
Ametist|Amethyst .77 gem 1
Lacivert|Navy .64 duo 1
Karlı|Snowy .55 cover .8
Pembe Altın|Rose Gold .98 metal .8
Kehribar|Amber .1 gem 1
Obsidyen|Obsidian .75 neon 1
Yosunlu|Mossy .3 cover .9
Mehtaplı|Moonlit .63 ghost .8
Günbatımı|Sunset .04 own 1
Mermer|Marble .58 pale .4
Zehirli|Venomous .27 neon 1
Sonbahar|Autumn .08 own 1
Mor Alevli|Violet Flame .79 ember 1
Hayalet|Phantom .46 ghost .7
Porselen|Porcelain .62 pale .7
Bronz|Bronze .07 metal .85
Kızıl|Crimson .99 duo 1
Turkuaz|Turquoise .48 gem 1
Çelik|Steel .6 metal .45
Küllü|Ashen .05 cover .35
Yakut|Ruby .97 gem 1
Nane|Mint .44 pale .8
Gece Yarısı|Midnight .65 neon 1
Altın|Golden .125 metal 1
Şafak|Dawn .95 own 1
Zümrüt|Emerald .4 gem 1`.trim().split('\n').map(s => { const m = /^(.+?) (\.\d+) (\w+) ([\d.]+)$/.exec(s); return { name: m[1], hue: +m[2], skin: m[3], sat: +m[4] }; });

// The nineteen families of scenery (order of world/regions/scenes.js): three names for a zone, then nine places in it and the arena of its guardian.
const PLACES = `
Devler Geçidi|Giants’ Pass, Dev Ocağı|Titan Works, Uyuyan Dev Yurdu|Sleeping Giant Home; Dev Yumruğu|Giant Fist, Raylı Geçit|Railway Pass, Maden Köprüsü|Mine Bridge, Boru Hattı|Pipeline, Dev Omzu|Giant Shoulder, Vagon Durağı|Wagon Stop, Perçin Duvarı|Rivet Wall, Uyku Odası|Sleeping Hall, Dişli Çukuru|Cog Pit, Dev Arenası|Giant Arena
Ejder İni|Dragon Lair, Ejder Hazinesi|Dragon Hoard, Ejder Sarayı|Dragon Palace; Sikke Tepesi|Coin Hill, Ejder Yuvası|Dragon Nest, Pul Yolu|Scale Road, Hazine Odası|Treasure Room, Taç Kasası|Crown Vault, Sikke Nehri|Coin River, Ejder Boynuzu|Dragon Horn, Mücevher Kuyusu|Jewel Well, Kasa Kapısı|Vault Door, Ejder Arenası|Dragon Arena
Prizma Mağarası|Prism Cavern, Işık Vadisi|Valley of Light, Kristal Gölü|Crystal Lake; Prizma Köprüsü|Prism Bridge, Işık Şelalesi|Light Falls, Elmas Kovan|Diamond Hive, Işık Kapısı|Gate of Light, Kristal Ormanı|Crystal Woods, Ayna Gölü|Mirror Lake, Cam Dikitler|Glass Spires, Parıltı Kuyusu|Glitter Well, Işın Bahçesi|Beam Garden, Prizma Arenası|Prism Arena
Ruhlar Bataklığı|Spirit Marsh, Kuru Kafa Vadisi|Skull Valley, Cadı Diyarı|Witch Country; Fener Yolu|Lantern Road, Kafatası Kayası|Skull Rock, Bataklık Köprüsü|Marsh Bridge, Fısıltı Kapısı|Whisper Gate, Kemik Merdiven|Bone Stairs, Dikenli Çalılık|Thorn Thicket, Cadı Kazanı|Witch Cauldron, Yarasa Kovuğu|Bat Hollow, Mum Tepesi|Candle Hill, Ruh Arenası|Spirit Arena
Kalp Odası|Heart Chamber, Kök Labirenti|Root Labyrinth, Nabız Kuyusu|Pulse Well; Atan Duvar|Beating Wall, Kök Köprüsü|Root Bridge, Damar Geçidi|Vein Passage, Nabız Odası|Pulse Room, Gül Kovuğu|Rose Hollow, Sarmaşık Perdesi|Vine Curtain, Can Pınarı|Life Spring, Taç Yaprağı|Petal Hall, Kalp Kapısı|Heart Gate, Kalp Arenası|Heart Arena
Demirci Ocağı|Smith’s Forge, Örs Tapınağı|Anvil Temple, Fırın Kenti|Furnace Town; Örs Tepesi|Anvil Hill, Çekiç Meydanı|Hammer Square, Körük Odası|Bellows Room, Kıvılcım Yolu|Spark Road, Döküm Havuzu|Casting Pool, Zincir Kuyusu|Chain Well, Kılıç Duvarı|Sword Wall, Baca Tepesi|Chimney Hill, Maşa Geçidi|Tongs Pass, Örs Arenası|Anvil Arena
Değirmen Vadisi|Windmill Valley, Bahar Köyü|Spring Village, Masal Bahçesi|Fairy Tale Garden; Yel Değirmeni|Windmill, Arı Kovanı|Beehive, Çiçek Yamacı|Flower Slope, Ahşap Köprü|Wooden Bridge, Elma Bahçesi|Apple Orchard, Kelebek Çayırı|Butterfly Meadow, Pınar Başı|Springhead, Korkuluk Tarlası|Scarecrow Field, Köy Meydanı|Village Square, Bahar Arenası|Spring Arena
Fırtına Limanı|Storm Harbor, Batık Gemi Koyu|Shipwreck Bay, Korsan Adası|Pirate Island; Fener Burnu|Lighthouse Point, Gemi Direği|Ship Mast, Dalgakıran|Breakwater, Şimşek Kulesi|Lightning Tower, Halat Köprüsü|Rope Bridge, Girdap Ağzı|Whirlpool Mouth, Çapa Mezarlığı|Anchor Graveyard, Yağmur Kapısı|Rain Gate, Martı Kayası|Gull Rock, Fırtına Arenası|Storm Arena
Rüya Gökleri|Dream Skies, Ay Bahçesi|Moon Garden, Yıldız Beşiği|Star Cradle; Ay Salıncağı|Moon Swing, Yıldız Merdiveni|Star Stairs, Bulut Köprüsü|Cloud Bridge, Uyku Tepesi|Slumber Hill, Rüya Balonu|Dream Balloon, Kuyruklu Yol|Comet Road, Gece Bahçesi|Night Garden, Dilek Kuyusu|Wishing Well, Gezegen Yuvası|Planet Nest, Ay Arenası|Moon Arena
Güneş Çekirdeği|Sun Core, Küre Odası|Orrery Hall, Ateş Yörüngesi|Fire Orbit; Alev Halkası|Flame Ring, Güneş Kapısı|Sun Gate, Erimiş Basamak|Molten Step, Kor Küresi|Ember Sphere, Magma Damarı|Magma Vein, Çekirdek Kabuğu|Core Shell, Yanardağ Dibi|Volcano Floor, Ateş Çarkı|Fire Wheel, Işık Çatlağı|Light Crack, Güneş Arenası|Sun Arena
Mamut Ovası|Mammoth Plain, Buzul Vadisi|Glacier Valley, Penguen Koyu|Penguin Cove; Mamut Geçidi|Mammoth Pass, Buz Kulübesi|Igloo, Donmuş Şelale|Frozen Falls, Çam Yamacı|Pine Slope, Penguen Yurdu|Penguin Colony, Kutup Işığı|Polar Light, Buzul Çatlağı|Glacier Crack, Kar Tüneli|Snow Tunnel, Kızak Yolu|Sled Road, Buz Arenası|Ice Arena
Çark Kenti|Gear City, Makine Kalesi|Machine Keep, Buhar Fabrikası|Steam Factory; Dişli Köprüsü|Gear Bridge, Piston Sokağı|Piston Street, Baca Ormanı|Chimney Forest, Hurda Dağı|Scrap Mountain, Buhar Kulesi|Steam Tower, Vida Merdiveni|Screw Stairs, Kablo Ağı|Cable Web, Montaj Hattı|Assembly Line, Tabela Sokağı|Signboard Street, Makine Arenası|Machine Arena
Mantar Ormanı|Mushroom Forest, Kurbağa Vadisi|Toad Valley, Peri Korusu|Fairy Grove; Mantar Kulübe|Mushroom Hut, Spor Bulutu|Spore Cloud, Sarmaşık Köprü|Vine Bridge, Kurbağa Göleti|Frog Pond, Peri Halkası|Fairy Ring, Ateş Böceği Yolu|Firefly Trail, Balçık Deresi|Slime Stream, Kök Kapısı|Root Gate, Yosun Yatağı|Moss Bed, Orman Arenası|Forest Arena
Piramit Çölü|Pyramid Desert, Vaha Geçidi|Oasis Pass, Firavun Vadisi|Pharaoh Valley; Kum Merdiveni|Sand Stairs, Kum Şehri|Sand City, Sfenks Kapısı|Sphinx Gate, Serap Gölü|Mirage Lake, Deve Yolu|Camel Road, Akrep Kuyusu|Scorpion Well, Firavun Odası|Pharaoh Room, Palmiye Vahası|Palm Oasis, Güneş Saati|Sundial, Kum Arenası|Sand Arena
Mercan Körfezi|Coral Bay, Denizaltı Kenti|Undersea City, İnci Resifi|Pearl Reef; Mercan Köprüsü|Coral Bridge, İnci Yatağı|Pearl Bed, Balina Geçidi|Whale Pass, Denizanası Bahçesi|Jellyfish Garden, Batık Saray|Sunken Palace, Yosun Perdesi|Kelp Curtain, Kabuk Kapısı|Shell Gate, Köpük Kuyusu|Bubble Well, Denizatı Yolu|Seahorse Road, Okyanus Arenası|Ocean Arena
Kristal Şatosu|Crystal Castle, Kule Bahçesi|Spire Garden, Ayna Sarayı|Mirror Palace; Kule Köprüsü|Tower Bridge, Taht Odası|Throne Room, Ayna Koridoru|Mirror Hall, Balo Salonu|Ballroom, Kristal Merdiven|Crystal Stairs, Cam Bahçe|Glass Garden, Kale Kapısı|Castle Gate, Vitray Pencere|Stained Window, Sancak Kulesi|Banner Tower, Saray Arenası|Palace Arena
Savaş Meydanı|Battlefield, Kuşatma Kalesi|Siege Fortress, Sancak Tepesi|Banner Hill; Mancınık Tepesi|Catapult Hill, Siper Hattı|Trench Line, Kılıç Tarlası|Field of Swords, Davul Geçidi|Drum Pass, Yıkık Köprü|Ruined Bridge, Kalkan Duvarı|Shield Wall, Boru Kulesi|Horn Tower, Okçu Kulesi|Archer Tower, Bayrak Tepesi|Flag Hill, Savaş Arenası|War Arena
Uzay İstasyonu|Space Station, Göktaşı Kuşağı|Asteroid Belt, Kuyruklu Yıldız Limanı|Comet Harbor; Uydu Limanı|Satellite Port, Roket Rampası|Rocket Ramp, Yerçekimi Kuyusu|Gravity Well, Meteor Tarlası|Meteor Field, Halka Köprüsü|Ring Bridge, Kara Delik Ağzı|Black Hole Mouth, Yıldız Gemisi|Starship, Işınlanma Odası|Teleport Room, Uzay Bahçesi|Space Garden, Yıldız Arenası|Star Arena
Maskeler Tapınağı|Mask Temple, Taş Yüz Sarayı|Stone Face Palace, Kahinler Diyarı|Land of Oracles; Taş Maske|Stone Mask, Sütun Ormanı|Pillar Forest, Mühür Kapısı|Seal Gate, Adak Havuzu|Offering Pool, Güneş Sunağı|Sun Altar, Yazıt Duvarı|Rune Wall, Tapınak Basamağı|Temple Step, Kubbe Altı|Dome Hall, Kehanet Odası|Oracle Room, Tapınak Arenası|Temple Arena`.trim().split('\n').map(r => r.split(';').map(L));
const KINDS = L(`Kayıp|Lost, Kadim|Ancient, Fısıldayan|Whispering, Unutulmuş|Forgotten, Sessiz|Silent, Gizli|Hidden, Parlak|Shining, Titreyen|Trembling, Sonsuz|Endless, Uğultulu|Howling, Yanık|Scorched, Solgun|Pale, Lanetli|Cursed, Büyülü|Enchanted, Uçan|Floating, Dönen|Spinning, Çatlak|Cracked, Devrik|Toppled, Öfkeli|Raging, Uykulu|Drowsy, Şarkı Söyleyen|Singing, Puslu|Hazy, Derin|Deep, Yankılı|Echoing, Zincirli|Chained, Mühürlü|Sealed, Çökük|Sagging, Işıltılı|Glittering, Tozlu|Dusty, Islak|Dripping, Sivri|Jagged, Eğri|Crooked, Baş Aşağı|Upside-Down, İkiz|Twin, Yalnız|Lonely, Karanlık|Dark, Ak|White, Son|Last, İlk|First, Yasak|Forbidden, Görkemli|Grand, Vahşi|Wild, Paslı|Rusty, Gömülü|Buried, Kırık|Broken, Bekleyen|Waiting, Koca|Huge`);
const STUFF = L(`Yakut|Ruby, Zümrüt|Emerald, Safir|Sapphire, Ametist|Amethyst, Topaz|Topaz, Opal|Opal, Kehribar|Amber, Yeşim|Jade, Obsidyen|Obsidian, Sedef|Nacre, Altın|Golden, Gümüş|Silver, Bakır|Copper, Bronz|Bronze, Çelik|Steel, Kristal|Crystal, Cam|Glass, Mermer|Marble, Fildişi|Ivory, Kemik|Bone, Ay Taşı|Moonstone, Güneş Taşı|Sunstone, Yıldız Tozu|Stardust, Mercan|Coral, İnci|Pearl, Lav Taşı|Lavastone, Buz|Ice, Granit|Granite, Elmas|Diamond, Gölge|Shadow, Rüya|Dream`);
const THINGS = L(`Pusula|Compass, Fener|Lantern, Kupa|Goblet, Kılıç|Sword, Taç|Crown, Yüzük|Ring, Anahtar|Key, Tılsım|Talisman, Boynuz|Horn, Maske|Mask, Davul|Drum, Flüt|Flute, Kum Saati|Hourglass, Harita|Map, Kalkan|Shield, Miğfer|Helmet, Asa|Staff, Çan|Bell, Ayna|Mirror, Tüy|Feather, Yumurta|Egg, Küre|Orb, Kolye|Necklace, Zar|Die, Satranç Atı|Chess Knight, Kazma|Pickaxe, Çekiç|Hammer, Dişli|Gear, Kalp|Heart, Göz|Eye, Kitap|Book, Tohum|Seed, Deniz Kabuğu|Seashell, Ok|Arrow, Eldiven|Glove, Çizme|Boot, Dürbün|Spyglass, Müzik Kutusu|Music Box, Uçurtma|Kite, Heykelcik|Figurine, Şamdan|Candlestick`);

// The law of a zone: one thing gets better, one gets worse. What it multiplies is explained in events.js (M).
export const LAWS = [
  ['Ağır Hava|Heavy Air', 'Yüklerin 1,4 kat para eder ama vinç %15 yavaş|Your loads pay 1.4x, but the crane is 15% slower', { hand: 1.4, speed: 0.85 }],
  ['Kızgın Taş|Hot Stone', 'Yüklerin 1,4 kat para eder ama kepçe %35 hızlı ısınır|Your loads pay 1.4x, but the scoop heats up 35% faster', { hand: 1.4, heat: 1.35 }],
  ['Serin Esinti|Cool Breeze', 'Kepçe %40 geç ısınır ama yüklerin %10 az para eder|The scoop heats up 40% slower, but your loads pay 10% less', { heat: 0.6, hand: 0.9 }],
  ['Çalışkan Robotlar|Busy Robots', 'Robotlar 1,8 kat taşır ama yüklerin %10 az para eder|Robots carry 1.8x, but your loads pay 10% less', { robot: 1.8, hand: 0.9 }],
  ['Cömert Damar|Generous Veins', 'Parlayan damarlar 2 kat para eder ama toprak %12 sert|Glowing veins pay double, but the ground is 12% harder', { vein: 2, dig: 0.88 }],
  ['Öfkeli Dağ|Angry Mountain', 'Yüklerin 1,4 kat para eder ama volkan 1,8 kat çabuk kızar|Your loads pay 1.4x, but the volcano gets angry 1.8x faster', { hand: 1.4, anger: 1.8 }],
  ['Yumuşak Toprak|Soft Ground', 'Kepçe %35 hızlı dolar ama yüklerin %10 az para eder|The scoop fills 35% faster, but your loads pay 10% less', { dig: 1.35, hand: 0.9 }],
  ['Kısa Nefes|Short Breath', 'Kombo 2 kat hızlı büyür ama %30 çabuk söner|Your combo grows twice as fast, but fades 30% sooner', { comboStep: 2, comboTime: 0.7 }],
  ['Sakin Dağ|Calm Mountain', 'Volkan 2 kat geç kızar ama damarlar %30 az para eder|The volcano gets angry half as fast, but veins pay 30% less', { anger: 0.5, vein: 0.7 }],
  ['Kalın Buhar|Thick Steam', 'Yüklerin 1,35 kat para eder ama kepçe %40 geç soğur|Your loads pay 1.35x, but the scoop cools 40% slower', { hand: 1.35, cool: 0.6 }],
  ['Gergin Halat|Tight Cable', 'Vinç %25 hızlı ama kepçe %20 hızlı ısınır|The crane is 25% faster, but the scoop heats up 20% faster', { speed: 1.25, heat: 1.2 }],
  ['Uzun Kombo|Long Combo', 'Kombo 1,8 kat uzun sürer ama kepçe %10 yavaş dolar|Your combo lasts 1.8x longer, but the scoop fills 10% slower', { comboTime: 1.8, dig: 0.9 }],
  ['Robot Grevi|Robot Strike', 'Yüklerin 1,5 kat para eder ama robotlar yarı hızda|Your loads pay 1.5x, but the robots work at half speed', { hand: 1.5, robotSpeed: 0.5 }],
];
const N = COLOURS.length, SKIES = 12, LAKES = 12, BASES = 37;
const zones = new Map();
// everything about zone k >= 0
export function zoneAt(k) {
  let z = zones.get(k); if (z) return z; if (zones.size > 60) zones.clear();
  const a = mod(k * 7 + 3, 19), b = mod(a + 1 + Math.floor(dice(k, 1) * 18), 19), c = COLOURS[k % N], variant = mod(Math.floor(k / 19), 3);
  z = { k, a, b, ...c, name: join(c.name, PLACES[a][0][variant], Math.floor(k / (57 * N))), sky: 1 + mod(k * 5 + Math.floor(k / SKIES) * 5 + 4, SKIES), lake: mod(k * 7 + Math.floor(k / LAKES) * 4 + 2, LAKES), wind: mod(k * 5 + Math.floor(k / 14) * 3, 14), wonder: mod(k * 5 + Math.floor(k / 13) * 3 + 2, 13), base: mod(k * 11 + Math.floor(k / BASES) * 5, BASES), law: LAWS[mod(k * 5 + Math.floor(k / LAWS.length) * 2 + 1, LAWS.length)] };
  zones.set(k, z); return z;
}
export const zoneOf = i => zoneAt(Math.floor(i / 10) - FROM / 10);
// which family stands on the left of layer i (with the big figure) and which one behind the lake: alone, left over right, right over left
const MIX = [0, 1, 2, 1, 0, 2, 1, 2, 1, 0];
export const mixOf = i => { const z = zoneOf(i), m = MIX[mod(i + z.k * 3, 10)]; return m === 1 ? [z.a, z.b] : m === 2 ? [z.b, z.a] : [z.a, z.a]; };
// ---------- what a place looks like. In the first universe that is the place itself above layer 100 and its zone below. In every other universe the first hundred layers wear the coat of the universe (evren.js), too:
// the same scenery, but its stuff, light, lake, sky and the great thing that hangs there are different. Names, rules and relics stay what they are.
let uni = null; const views = new Map(), family = i => (i < 10 ? i : Math.floor(i / 10) + 9);
export const universe = () => (uni ? uni.n : 0);
export function setUniverse(n) { n = Math.max(0, Math.floor(+n || 0)); if (n === universe()) return false; uni = n ? skyOf(n) : null; views.clear(); return true; }
export const coated = i => i >= FROM || !!uni;
export function viewOf(i) {
  if (i >= FROM || !uni) return zoneOf(i); let z = views.get(i); if (z) return z;
  const r = Math.floor(i / 10), g = r || 10 + i, u = uni.n, a = family(i), k = 100000 + u * 31 + g; // g: one light for each of the first ten places, then one for every ten layers
  z = { k, a, b: a, hue: mod(uni.h + (mod(g * 0.618034 + 0.38, 1) - 0.5) * (uni.skin === 'rain' ? 1 : 0.15), 1), sat: uni.s, skin: uni.skin, sky: 1 + mod(u * 5 + g * 7 + 1, SKIES), lake: mod(u * 7 + g * 5, LAKES), wind: mod(u * 3 + g * 5, 14), wonder: mod(u * 4 + g * 3, 13), base: i < 10 ? i : 10 + (r - 1) * 3 + (i % 10) % 3 };
  if (views.size > 60) views.clear(); views.set(i, z); return z;
}
export const pairOf = i => (i >= FROM || !uni ? mixOf(i) : [family(i), family(i)]);
export const hueAt = i => (0.03 + (i - 10) * 0.381966) % 1;
export const nameAt = i => { const z = zoneOf(i); return join(KINDS[mod(i * 13 + 5, KINDS.length)], PLACES[z.a][1][i % 10], Math.floor((i - FROM) / (190 * KINDS.length))); };
export const relicAt = i => join(STUFF[mod(i * 11, STUFF.length)], THINGS[mod(i * 7, THINGS.length)], Math.floor((i - FROM) / (STUFF.length * THINGS.length)));

// ---------- guardians that come back ----------
// title, colours of the coat (light, dark), glow, what the coat is made of
const TITLES = [
  ['Kor|Ember', '#ff8a4a', '#4a1408', '#ffc02e', 'ember'], ['Ayaz|Frost', '#d8f2ff', '#4a7ab8', '#7ae8ff', 'cover'], ['Yeşim|Jade', '#4ae0a0', '#0c5a48', '#c8ff5a', 'metal'], ['Altın|Golden', '#ffd24a', '#9a5a10', '#fff0a0', 'metal'],
  ['Gölge|Shadow', '#3a3454', '#0c0a18', '#b45aff', 'neon'], ['Safir|Sapphire', '#4a8aff', '#0c2478', '#8af4ff', 'gem'], ['Ametist|Amethyst', '#b45aff', '#3a1078', '#ff9af0', 'gem'], ['Yakut|Ruby', '#ff3a5a', '#6a0420', '#ffb04a', 'gem'],
  ['Hayalet|Phantom', '#d8fff0', '#4a9a8a', '#a0ffe0', 'ghost'], ['Güneş|Solar', '#fff0c0', '#e08a14', '#ffffff', 'pale'], ['Obsidyen|Obsidian', '#2a2434', '#08060c', '#ff3a1e', 'neon'], ['Prizma|Prismatic', '#ff9ae8', '#5a8aff', '#ffffff', 'rain'],
];
const ELDER = L('Kadim|Ancient, Ulu|Mighty, Ölümsüz|Immortal, Ezeli|Eternal');
// layer i (its last digit is 9): body 0..9, star = how many hundreds of layers below the first hundred, title and colours
export function returning(i) {
  const k = Math.floor(i / 10) - FROM / 10, c = Math.floor(k / 10), body = mod(k % 10 * 3 + c + 1, 10), n = mod(k * 5 + c * 2, TITLES.length), T = TITLES[n], age = Math.floor(c / TITLES.length), e = age ? ELDER[(age - 1) % ELDER.length] + ' ' : '', turn = Math.floor((age - 1) / ELDER.length);
  const [et, ee] = e ? e.trim().split('|') : ['', ''], [tt, te] = T[0].split('|');
  return { body, star: c + 1, look: n, title: [et ? `${et} ${tt}` : tt, ee ? `${ee} ${te}` : te], turn: turn > 0 ? ' ' + roman(turn + 1) : '', coat: [T[1], T[2]], glow: T[3], skin: T[4] };
}

// ---------- the museum below layer 100 in a save: two characters for every ten layers, five bits each ----------
const DIGITS = '0123456789abcdefghijklmnopqrstuv';
export function packDeep(set) {
  const m = []; for (const i of set) if (i >= FROM) { const k = Math.floor(i / 10) - FROM / 10; m[k] = (m[k] || 0) | 1 << i % 10; }
  let s = ''; for (let k = 0; k < m.length; k++) s += DIGITS[(m[k] || 0) >> 5] + DIGITS[(m[k] || 0) & 31]; return s;
}
export function readDeep(s, deepest = Infinity) { // whatever is broken or deeper than the player has been is left out
  const out = []; if (typeof s !== 'string') return out;
  for (let k = 0; k * 2 + 1 < s.length; k++) { const a = DIGITS.indexOf(s[k * 2]), b = DIGITS.indexOf(s[k * 2 + 1]); if (a < 0 || b < 0) continue; const v = a << 5 | b; if (v) for (let d = 0; d < 10; d++) if (v >> d & 1) { const i = FROM + k * 10 + d; if (i <= deepest) out.push(i); } }
  return out;
}
