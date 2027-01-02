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
const join = (a, b, turn) => { const [x, y] = a.split('|'), [p, q] = b.split('|'), n = turn > 0 ? ' ' + roman(turn + 1) : ''; return [`${x} ${p}${n}`, `${y}${q}${n}`]; };

// What colours a zone: name, hue of its air and light, what its things are made of (world/regions/skin.js), how strong the colours are.
// own = as built, only turned to another hue | gem = cut stone | metal | pale = marble and ivory | neon = black with burning seams | ember = glows from below | cover = something lies on top | ghost = see-through pale light | duo = two colours only | rain = all colours at once
const COLOURS = `
Elektrik|電気の .56 neon 1
Bal Sızan|蜂蜜の .11 cover 1
Lavanta|ラベンダーの .73 pale .8
Sisli|霧の .38 ghost .55
Mavi Alevli|青い炎の .58 ember 1
Gümüş|銀の .57 metal .3
Fildişi|象牙の .1 pale .7
Mor|紫の .8 duo 1
Akuamarin|水色の .52 gem .9
Pırıltılı|きらめく .7 cover 1
Kor|残り火の .03 ember 1
Şeker|お菓子の .9 pale 1
Neon|ネオンの .5 neon 1
Topaz|トパーズの .135 gem 1
Gökkuşağı|虹の .7 rain 1
Çiçekli|花咲く .93 cover 1
Tropik|南国の .46 own 1.1
Safir|サファイアの .61 gem 1
Alevli|燃える .07 ember 1
Lazer|レーザーの .92 neon 1
Yeşim|翡翠の .43 metal .9
Ametist|アメジストの .77 gem 1
Lacivert|紺色の .64 duo 1
Karlı|雪の .55 cover .8
Pembe Altın|ローズゴールドの .98 metal .8
Kehribar|琥珀の .1 gem 1
Obsidyen|黒曜石の .75 neon 1
Yosunlu|苔むした .3 cover .9
Mehtaplı|月明かりの .63 ghost .8
Günbatımı|夕焼けの .04 own 1
Mermer|大理石の .58 pale .4
Zehirli|毒の .27 neon 1
Sonbahar|秋の .08 own 1
Mor Alevli|紫の炎の .79 ember 1
Hayalet|幻の .46 ghost .7
Porselen|磁器の .62 pale .7
Bronz|青銅の .07 metal .85
Kızıl|真紅の .99 duo 1
Turkuaz|ターコイズの .48 gem 1
Çelik|鋼の .6 metal .45
Küllü|灰の .05 cover .35
Yakut|ルビーの .97 gem 1
Nane|ミントの .44 pale .8
Gece Yarısı|真夜中の .65 neon 1
Altın|黄金の .125 metal 1
Şafak|夜明けの .95 own 1
Zümrüt|エメラルドの .4 gem 1`.trim().split('\n').map(s => { const m = /^(.+?) (\.\d+) (\w+) ([\d.]+)$/.exec(s); return { name: m[1], hue: +m[2], skin: m[3], sat: +m[4] }; });

// The nineteen families of scenery (order of world/regions/scenes.js): three names for a zone, then nine places in it and the arena of its guardian.
const PLACES = `
Devler Geçidi|巨人の峠, Dev Ocağı|巨人の工場, Uyuyan Dev Yurdu|眠れる巨人の家; Dev Yumruğu|巨人のこぶし, Raylı Geçit|線路の峠, Maden Köprüsü|鉱山の橋, Boru Hattı|パイプライン, Dev Omzu|巨人の肩, Vagon Durağı|トロッコ駅, Perçin Duvarı|リベットの壁, Uyku Odası|眠りの広間, Dişli Çukuru|歯車の穴, Dev Arenası|巨人の闘技場
Ejder İni|竜のすみか, Ejder Hazinesi|竜の財宝, Ejder Sarayı|竜の宮殿; Sikke Tepesi|金貨の丘, Ejder Yuvası|竜の巣, Pul Yolu|うろこの道, Hazine Odası|宝物庫, Taç Kasası|王冠の金庫, Sikke Nehri|金貨の川, Ejder Boynuzu|竜の角, Mücevher Kuyusu|宝石の井戸, Kasa Kapısı|金庫の扉, Ejder Arenası|竜の闘技場
Prizma Mağarası|プリズムの洞くつ, Işık Vadisi|光の谷, Kristal Gölü|水晶の湖; Prizma Köprüsü|プリズムの橋, Işık Şelalesi|光の滝, Elmas Kovan|ダイヤの巣箱, Işık Kapısı|光の門, Kristal Ormanı|水晶の林, Ayna Gölü|鏡の湖, Cam Dikitler|ガラスの塔, Parıltı Kuyusu|きらめきの井戸, Işın Bahçesi|光線の庭, Prizma Arenası|プリズムの闘技場
Ruhlar Bataklığı|精霊の沼, Kuru Kafa Vadisi|どくろ谷, Cadı Diyarı|魔女の国; Fener Yolu|ランタンの道, Kafatası Kayası|どくろ岩, Bataklık Köprüsü|沼の橋, Fısıltı Kapısı|ささやきの門, Kemik Merdiven|骨の階段, Dikenli Çalılık|いばらの茂み, Cadı Kazanı|魔女の大釜, Yarasa Kovuğu|コウモリの穴, Mum Tepesi|ろうそくの丘, Ruh Arenası|精霊の闘技場
Kalp Odası|心臓の間, Kök Labirenti|根の迷宮, Nabız Kuyusu|脈打つ井戸; Atan Duvar|脈打つ壁, Kök Köprüsü|根の橋, Damar Geçidi|鉱脈の通路, Nabız Odası|鼓動の間, Gül Kovuğu|バラの洞, Sarmaşık Perdesi|ツタのカーテン, Can Pınarı|命の泉, Taç Yaprağı|花びらの広間, Kalp Kapısı|心臓の門, Kalp Arenası|心臓の闘技場
Demirci Ocağı|鍛冶屋の炉, Örs Tapınağı|金床の神殿, Fırın Kenti|溶鉱炉の町; Örs Tepesi|金床の丘, Çekiç Meydanı|金づちの広場, Körük Odası|ふいごの間, Kıvılcım Yolu|火花の道, Döküm Havuzu|鋳物の池, Zincir Kuyusu|鎖の井戸, Kılıç Duvarı|剣の壁, Baca Tepesi|煙突の丘, Maşa Geçidi|やっとこの峠, Örs Arenası|金床の闘技場
Değirmen Vadisi|風車の谷, Bahar Köyü|春の村, Masal Bahçesi|おとぎの庭; Yel Değirmeni|風車小屋, Arı Kovanı|ミツバチの巣, Çiçek Yamacı|花の斜面, Ahşap Köprü|木の橋, Elma Bahçesi|りんご園, Kelebek Çayırı|蝶の草原, Pınar Başı|湧き水, Korkuluk Tarlası|かかしの畑, Köy Meydanı|村の広場, Bahar Arenası|春の闘技場
Fırtına Limanı|嵐の港, Batık Gemi Koyu|難破船の入り江, Korsan Adası|海賊島; Fener Burnu|灯台岬, Gemi Direği|船のマスト, Dalgakıran|防波堤, Şimşek Kulesi|稲妻の塔, Halat Köprüsü|縄の橋, Girdap Ağzı|渦の口, Çapa Mezarlığı|いかりの墓場, Yağmur Kapısı|雨の門, Martı Kayası|カモメ岩, Fırtına Arenası|嵐の闘技場
Rüya Gökleri|夢の空, Ay Bahçesi|月の庭, Yıldız Beşiği|星のゆりかご; Ay Salıncağı|月のブランコ, Yıldız Merdiveni|星の階段, Bulut Köprüsü|雲の橋, Uyku Tepesi|まどろみの丘, Rüya Balonu|夢の気球, Kuyruklu Yol|彗星の道, Gece Bahçesi|夜の庭, Dilek Kuyusu|願いの井戸, Gezegen Yuvası|惑星の巣, Ay Arenası|月の闘技場
Güneş Çekirdeği|太陽の核, Küre Odası|天球の間, Ateş Yörüngesi|炎の軌道; Alev Halkası|炎の輪, Güneş Kapısı|太陽の門, Erimiş Basamak|溶けた階段, Kor Küresi|残り火の球, Magma Damarı|マグマの鉱脈, Çekirdek Kabuğu|核の殻, Yanardağ Dibi|火山の底, Ateş Çarkı|火の車輪, Işık Çatlağı|光の裂け目, Güneş Arenası|太陽の闘技場
Mamut Ovası|マンモス平原, Buzul Vadisi|氷河の谷, Penguen Koyu|ペンギンの入り江; Mamut Geçidi|マンモスの峠, Buz Kulübesi|氷の家, Donmuş Şelale|凍った滝, Çam Yamacı|松の斜面, Penguen Yurdu|ペンギンの村, Kutup Işığı|極光, Buzul Çatlağı|氷河の裂け目, Kar Tüneli|雪のトンネル, Kızak Yolu|そりの道, Buz Arenası|氷の闘技場
Çark Kenti|歯車の町, Makine Kalesi|機械の砦, Buhar Fabrikası|蒸気工場; Dişli Köprüsü|歯車の橋, Piston Sokağı|ピストン通り, Baca Ormanı|煙突の森, Hurda Dağı|スクラップの山, Buhar Kulesi|蒸気の塔, Vida Merdiveni|ねじの階段, Kablo Ağı|ケーブルの巣, Montaj Hattı|組立ライン, Tabela Sokağı|看板通り, Makine Arenası|機械の闘技場
Mantar Ormanı|きのこの森, Kurbağa Vadisi|カエル谷, Peri Korusu|妖精の林; Mantar Kulübe|きのこの小屋, Spor Bulutu|胞子の雲, Sarmaşık Köprü|ツタの橋, Kurbağa Göleti|カエルの池, Peri Halkası|妖精の輪, Ateş Böceği Yolu|ホタルの道, Balçık Deresi|スライムの小川, Kök Kapısı|根の門, Yosun Yatağı|苔のベッド, Orman Arenası|森の闘技場
Piramit Çölü|ピラミッドの砂漠, Vaha Geçidi|オアシスの峠, Firavun Vadisi|ファラオの谷; Kum Merdiveni|砂の階段, Kum Şehri|砂の都, Sfenks Kapısı|スフィンクスの門, Serap Gölü|蜃気楼の湖, Deve Yolu|ラクダの道, Akrep Kuyusu|サソリの井戸, Firavun Odası|ファラオの間, Palmiye Vahası|ヤシのオアシス, Güneş Saati|日時計, Kum Arenası|砂の闘技場
Mercan Körfezi|サンゴの入り江, Denizaltı Kenti|海底都市, İnci Resifi|真珠の礁; Mercan Köprüsü|サンゴの橋, İnci Yatağı|真珠の床, Balina Geçidi|クジラの通り道, Denizanası Bahçesi|クラゲの庭, Batık Saray|沈んだ宮殿, Yosun Perdesi|海藻のカーテン, Kabuk Kapısı|貝の門, Köpük Kuyusu|泡の井戸, Denizatı Yolu|タツノオトシゴの道, Okyanus Arenası|海の闘技場
Kristal Şatosu|水晶の城, Kule Bahçesi|尖塔の庭, Ayna Sarayı|鏡の宮殿; Kule Köprüsü|塔の橋, Taht Odası|玉座の間, Ayna Koridoru|鏡の回廊, Balo Salonu|舞踏室, Kristal Merdiven|水晶の階段, Cam Bahçe|ガラスの庭, Kale Kapısı|城門, Vitray Pencere|ステンドグラス, Sancak Kulesi|旗の塔, Saray Arenası|宮殿の闘技場
Savaş Meydanı|戦場, Kuşatma Kalesi|包囲の砦, Sancak Tepesi|軍旗の丘; Mancınık Tepesi|投石機の丘, Siper Hattı|ざんごう, Kılıç Tarlası|剣の野原, Davul Geçidi|太鼓の峠, Yıkık Köprü|崩れた橋, Kalkan Duvarı|盾の壁, Boru Kulesi|角笛の塔, Okçu Kulesi|弓兵の塔, Bayrak Tepesi|旗の丘, Savaş Arenası|戦の闘技場
Uzay İstasyonu|宇宙ステーション, Göktaşı Kuşağı|小惑星帯, Kuyruklu Yıldız Limanı|彗星の港; Uydu Limanı|衛星の港, Roket Rampası|ロケット発射台, Yerçekimi Kuyusu|重力の井戸, Meteor Tarlası|隕石の野原, Halka Köprüsü|輪の橋, Kara Delik Ağzı|ブラックホールの口, Yıldız Gemisi|宇宙船, Işınlanma Odası|転送室, Uzay Bahçesi|宇宙の庭, Yıldız Arenası|星の闘技場
Maskeler Tapınağı|仮面の神殿, Taş Yüz Sarayı|石の顔の宮殿, Kahinler Diyarı|予言者の国; Taş Maske|石の仮面, Sütun Ormanı|柱の森, Mühür Kapısı|封印の門, Adak Havuzu|供物の池, Güneş Sunağı|太陽の祭壇, Yazıt Duvarı|ルーンの壁, Tapınak Basamağı|神殿の階段, Kubbe Altı|ドームの広間, Kehanet Odası|予言の間, Tapınak Arenası|神殿の闘技場`.trim().split('\n').map(r => r.split(';').map(L));
const KINDS = L(`Kayıp|迷子の, Kadim|古代の, Fısıldayan|ささやく, Unutulmuş|忘れられた, Sessiz|静かな, Gizli|隠された, Parlak|輝く, Titreyen|震える, Sonsuz|果てしない, Uğultulu|吠える, Yanık|焦げた, Solgun|青ざめた, Lanetli|呪われた, Büyülü|魔法の, Uçan|浮かぶ, Dönen|回る, Çatlak|ひび割れた, Devrik|倒れた, Öfkeli|荒れ狂う, Uykulu|眠たい, Şarkı Söyleyen|歌う, Puslu|かすむ, Derin|深い, Yankılı|こだまする, Zincirli|鎖の, Mühürlü|封印された, Çökük|沈みゆく, Işıltılı|きらめく, Tozlu|ほこりっぽい, Islak|しずくの, Sivri|とがった, Eğri|曲がった, Baş Aşağı|さかさまの, İkiz|双子の, Yalnız|ひとりぼっちの, Karanlık|暗い, Ak|白い, Son|最後の, İlk|最初の, Yasak|禁じられた, Görkemli|壮大な, Vahşi|野生の, Paslı|さびた, Gömülü|埋もれた, Kırık|壊れた, Bekleyen|待ちわびる, Koca|巨大な`);
const STUFF = L(`Yakut|ルビーの, Zümrüt|エメラルドの, Safir|サファイアの, Ametist|アメジストの, Topaz|トパーズの, Opal|オパールの, Kehribar|琥珀の, Yeşim|翡翠の, Obsidyen|黒曜石の, Sedef|螺鈿の, Altın|黄金の, Gümüş|銀の, Bakır|銅の, Bronz|青銅の, Çelik|鋼の, Kristal|水晶の, Cam|ガラスの, Mermer|大理石の, Fildişi|象牙の, Kemik|骨の, Ay Taşı|月長石の, Güneş Taşı|日長石の, Yıldız Tozu|星くずの, Mercan|サンゴの, İnci|真珠の, Lav Taşı|溶岩石の, Buz|氷の, Granit|花こう岩の, Elmas|ダイヤの, Gölge|影の, Rüya|夢の`);
const THINGS = L(`Pusula|羅針盤, Fener|ランタン, Kupa|杯, Kılıç|剣, Taç|王冠, Yüzük|指輪, Anahtar|鍵, Tılsım|お守り, Boynuz|角笛, Maske|仮面, Davul|太鼓, Flüt|笛, Kum Saati|砂時計, Harita|地図, Kalkan|盾, Miğfer|兜, Asa|杖, Çan|鐘, Ayna|鏡, Tüy|羽根, Yumurta|卵, Küre|宝珠, Kolye|首飾り, Zar|サイコロ, Satranç Atı|チェスのナイト, Kazma|つるはし, Çekiç|金づち, Dişli|歯車, Kalp|心臓, Göz|目, Kitap|本, Tohum|種, Deniz Kabuğu|貝がら, Ok|矢, Eldiven|手袋, Çizme|ブーツ, Dürbün|望遠鏡, Müzik Kutusu|オルゴール, Uçurtma|凧, Heykelcik|置物, Şamdan|燭台`);

// The law of a zone: one thing gets better, one gets worse. What it multiplies is explained in events.js (M).
export const LAWS = [
  ['Ağır Hava|重い空気', 'Yüklerin 1,4 kat para eder ama vinç %15 yavaş|自分の積み荷1.4倍、でもクレーンが15%遅い', { hand: 1.4, speed: 0.85 }],
  ['Kızgın Taş|焼けた石', 'Yüklerin 1,4 kat para eder ama kepçe %35 hızlı ısınır|自分の積み荷1.4倍、でもバケットが35%速く熱くなる', { hand: 1.4, heat: 1.35 }],
  ['Serin Esinti|涼しい風', 'Kepçe %40 geç ısınır ama yüklerin %10 az para eder|バケットの過熱が40%遅い、でも自分の積み荷-10%', { heat: 0.6, hand: 0.9 }],
  ['Çalışkan Robotlar|働きものロボット', 'Robotlar 1,8 kat taşır ama yüklerin %10 az para eder|ロボットの積載1.8倍、でも自分の積み荷-10%', { robot: 1.8, hand: 0.9 }],
  ['Cömert Damar|気前のいい鉱脈', 'Parlayan damarlar 2 kat para eder ama toprak %12 sert|光る鉱脈が2倍、でも地面が12%固い', { vein: 2, dig: 0.88 }],
  ['Öfkeli Dağ|怒れる山', 'Yüklerin 1,4 kat para eder ama volkan 1,8 kat çabuk kızar|自分の積み荷1.4倍、でも火山が1.8倍速く怒る', { hand: 1.4, anger: 1.8 }],
  ['Yumuşak Toprak|やわらかい地面', 'Kepçe %35 hızlı dolar ama yüklerin %10 az para eder|バケットが35%速く満ちる、でも自分の積み荷-10%', { dig: 1.35, hand: 0.9 }],
  ['Kısa Nefes|短い息', 'Kombo 2 kat hızlı büyür ama %30 çabuk söner|コンボが2倍速く育つ、でも30%早く切れる', { comboStep: 2, comboTime: 0.7 }],
  ['Sakin Dağ|おだやかな山', 'Volkan 2 kat geç kızar ama damarlar %30 az para eder|火山が怒るのに2倍かかる、でも鉱脈-30%', { anger: 0.5, vein: 0.7 }],
  ['Kalın Buhar|濃い蒸気', 'Yüklerin 1,35 kat para eder ama kepçe %40 geç soğur|自分の積み荷1.35倍、でもバケットが冷めるのが40%遅い', { hand: 1.35, cool: 0.6 }],
  ['Gergin Halat|ぴんと張ったケーブル', 'Vinç %25 hızlı ama kepçe %20 hızlı ısınır|クレーンが25%速い、でもバケットが20%速く熱くなる', { speed: 1.25, heat: 1.2 }],
  ['Uzun Kombo|ロングコンボ', 'Kombo 1,8 kat uzun sürer ama kepçe %10 yavaş dolar|コンボが1.8倍長く続く、でもバケットの満ちる速さ-10%', { comboTime: 1.8, dig: 0.9 }],
  ['Robot Grevi|ロボットのスト', 'Yüklerin 1,5 kat para eder ama robotlar yarı hızda|自分の積み荷1.5倍、でもロボットの速さ半分', { hand: 1.5, robotSpeed: 0.5 }],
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
  ['Kor|残り火の', '#ff8a4a', '#4a1408', '#ffc02e', 'ember'], ['Ayaz|霜の', '#d8f2ff', '#4a7ab8', '#7ae8ff', 'cover'], ['Yeşim|翡翠の', '#4ae0a0', '#0c5a48', '#c8ff5a', 'metal'], ['Altın|黄金の', '#ffd24a', '#9a5a10', '#fff0a0', 'metal'],
  ['Gölge|影の', '#3a3454', '#0c0a18', '#b45aff', 'neon'], ['Safir|サファイアの', '#4a8aff', '#0c2478', '#8af4ff', 'gem'], ['Ametist|アメジストの', '#b45aff', '#3a1078', '#ff9af0', 'gem'], ['Yakut|ルビーの', '#ff3a5a', '#6a0420', '#ffb04a', 'gem'],
  ['Hayalet|幻の', '#d8fff0', '#4a9a8a', '#a0ffe0', 'ghost'], ['Güneş|太陽の', '#fff0c0', '#e08a14', '#ffffff', 'pale'], ['Obsidyen|黒曜石の', '#2a2434', '#08060c', '#ff3a1e', 'neon'], ['Prizma|虹色の', '#ff9ae8', '#5a8aff', '#ffffff', 'rain'],
];
const ELDER = L('Kadim|古代の, Ulu|偉大なる, Ölümsüz|不死の, Ezeli|永遠の');
// layer i (its last digit is 9): body 0..9, star = how many hundreds of layers below the first hundred, title and colours
export function returning(i) {
  const k = Math.floor(i / 10) - FROM / 10, c = Math.floor(k / 10), body = mod(k % 10 * 3 + c + 1, 10), n = mod(k * 5 + c * 2, TITLES.length), T = TITLES[n], age = Math.floor(c / TITLES.length), e = age ? ELDER[(age - 1) % ELDER.length] + ' ' : '', turn = Math.floor((age - 1) / ELDER.length);
  const [et, ee] = e ? e.trim().split('|') : ['', ''], [tt, te] = T[0].split('|');
  return { body, star: c + 1, look: n, title: [et ? `${et} ${tt}` : tt, ee ? `${ee}${te}` : te], turn: turn > 0 ? ' ' + roman(turn + 1) : '', coat: [T[1], T[2]], glow: T[3], skin: T[4] };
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
