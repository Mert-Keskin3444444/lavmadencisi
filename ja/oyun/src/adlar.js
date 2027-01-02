// Names for everything that never ends: nodes and rings of the Magma Özü tree, forms after the tenth, universes and their laws.
// Every name comes from its number alone, so it is the same for every player and costs nothing to save. The word lists have lengths that
// share no factor, so a pair of words comes back only after hundreds of steps, and then it carries II, III, IV…
// Texts stay in both languages side by side, so this file is copied to en/ as it is.
import { EN } from './atlas.js';

const t = (tr, en) => (EN ? en : tr);
const list = s => s.trim().split(/\s*\n\s*|\s*;\s*/).map(x => t(...x.split('|')));
const whole = n => Math.max(0, Math.floor(+n) || 0);
export function roman(n) {
  if (!(n >= 1 && n < 4000)) return String(n);
  let s = ''; for (const [v, r] of [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']]) while (n >= v) { s += r; n -= v; }
  return s;
}
const again = (name, lap) => (lap > 0 ? name + ' ' + roman(lap + 1) : name); // the second time round is II

// ---------- nodes of the tree: 53 first words × 11 things = 583 names per kind before II ----------
const FIRST = list(`
Gülen|にやける; Uykusuz|眠れない; Çılgın|おかしな; Kocaman|巨大な; Cesur|勇敢な; İnatçı|がんこな; Cömert|気前のいい; Şanslı|幸運の; Yaramaz|いたずらな; Obur|腹ぺこの
Esrarengiz|謎めいた; Pırıl Pırıl|きらきらの; Dans Eden|踊る; Efsane|伝説の; Yıldızlı|星の; Altın|黄金の; Kızıl|真紅の; Buzlu|氷の; Köpüren|泡立つ; Gürleyen|とどろく
Fısıldayan|ささやく; Uçan|空飛ぶ; Dönen|くるくる回る; Zıplayan|はねる; Fokurdayan|ぐつぐつの; Acı Soslu|激辛; Şekerli|甘い; Turbo|ターボ; Kozmik|宇宙の; Antika|アンティークの
Durmayan|止まらない; Paslanmaz|さびない; Görünmez|見えない; Ninja|忍者の; Meşhur|有名な; Havalı|イケてる; Asi|反逆の; Usta|名人の; Közlenmiş|炭火焼きの; Tombul|ぽっちゃりした
Elektrikli|電気の; Roketli|ロケット; Magmalı|マグマの; Neşeli|ごきげんな; Kurnaz|ずるがしこい; Sabırsız|せっかちな; Işık Hızında|光速の; Çifte|2倍の; Gece Mavisi|真夜中の
Gökkuşaklı|虹の; Cilalı|ぴかぴかの; Kadife|ビロードの; Şampiyon|王者の`);
const THINGS = {
  income: list('Kasa|金庫; Para Musluğu|お金の蛇口; Külçe|金塊; Kumbara|貯金箱; Para Yağmuru|お金の雨; Cüzdan|財布; Kese|巾着; Maaş Günü|給料日; Yazar Kasa|レジ; Para Ağacı|お金の木; Sikke|コイン'),
  hand: list('Kürek|シャベル; Eldiven|手袋; Pazı|力こぶ; Kova|バケツ; Yumruk|げんこつ; Kanca|フック; El Arabası|手押し車; Kazma|つるはし; Tulum|作業着; Nasır|手のマメ; Baret|ヘルメット'),
  robots: list('Dişli|歯車; Vida|ねじ; Devre|回路; Pil|電池; Anten|アンテナ; Somun|ナット; Yağdanlık|油さし; Motor|エンジン; Teneke|ブリキ缶; Sigorta|ヒューズ; Bip Bip|ピーポー'),
  tornado: list('Hortum|トルネード; Girdap|つむじ風; Fırtına|嵐; Rüzgâr|風; Kasırga|ハリケーン; Esinti|そよ風; Vantilatör|扇風機; Topaç|コマ; Poyraz|北風; Pervane|プロペラ; Fırıldak|風車'),
  phoenix: list('Kanat|翼; Tüy|羽根; Kuyruk|しっぽ; Yuva|巣; Yumurta|卵; Pençe|かぎ爪; Gaga|くちばし; Alev|炎; Kıvılcım|火花; Yem|鳥のエサ; Cıvıltı|さえずり'),
  veins: list('Cevher|原石; Kristal|水晶; Yakut|ルビー; Büyüteç|虫めがね; Fener|ランタン; Pusula|羅針盤; Işıltı|きらめき; Filiz|若芽; Çakıl|小石; Mücevher|宝石; Dedektör|探知機'),
  offline: list('Yastık|まくら; Rüya|夢; Battaniye|毛布; Hamak|ハンモック; Şekerleme|昼寝; Gece Nöbeti|夜勤; Ninni|子守歌; Terlik|スリッパ; Esneme|あくび; Pijama|パジャマ; Horultu|いびき'),
  combo: list('Zincir|鎖; Düğüm|結び目; Ritim|リズム; Davul|太鼓; Seri|連続記録; Nakarat|サビ; Alkış|拍手; Zil|シンバル; Islık|口笛; Domino|ドミノ; Tempo|テンポ'),
  chest: list('Sandık|宝箱; Kilit|錠前; Anahtar|鍵; Kapak|フタ; Çuval|袋; Bohça|包み; Sürpriz|サプライズ; Harita|地図; Korsan|海賊; Paket|小包; Menteşe|ちょうつがい'),
  milestone: list('Zirve|頂上; Merdiven|はしご; Bayrak|旗; Kupa|トロフィー; Taç|王冠; Madalya|メダル; Rekor|新記録; Kule|塔; Basamak|段; Kürsü|表彰台; Havai Fişek|花火'),
};
export const KINDS = Object.keys(THINGS);
// n: 0, 1, 2… within one kind. Two kinds with the same n, and neighbours up to three steps away, never share their first word.
export function treeName(kind, n) {
  n = whole(n); const k = Math.max(0, KINDS.indexOf(kind)), T = THINGS[KINDS[k]];
  return again(FIRST[(n * 17 + k * 5) % FIRST.length] + T[n % T.length], Math.floor(n / (FIRST.length * T.length)));
}

// ---------- rings of the tree. 0 is the ring of today, with its eight nodes ----------
const RINGS = list('Kor|残り火; Kıvılcım|火花; Şimşek|稲妻; Obsidyen|黒曜石; Ejder|竜; Gök Gürültüsü|雷鳴; Ay Işığı|月光; Kuyruklu Yıldız|彗星; Güneş|太陽; Kara Delik|ブラックホール');
const RING_A = list('Uyuyan|眠れる; Kayıp|失われた; Altın|黄金の; Yanan|燃える; Kızıl|真紅の; Donmuş|凍った; Gümüş|銀の; Dönen|回る; Kadim|古代の; Gizli|隠された; Parlayan|輝く; Çifte|双子の; Sonsuz|果てしない');
const RING_B = list('Volkan|火山; Kaplan|虎; Gezegen|惑星; Kartal|鷲; Yıldız|星; Kurt|狼; Fırtına|嵐; Ejder|竜; Dev|巨人; Nehir|川; Güneş|太陽; Aslan|獅子; Taç|王冠; Balina|クジラ; Örs|金床; Kor|残り火; Ay|月');
export function ringName(n) {
  n = whole(n); const m = n - RINGS.length, w = m < 0 ? RINGS[n] : RING_A[m % RING_A.length] + RING_B[m % RING_B.length];
  return again(w + 'の輪', Math.floor(m / (RING_A.length * RING_B.length)));
}

// ---------- forms of the machine. n is state.form: 0 to 9 are FORMS in power.js, 10 is the first one here ----------
const FORM_A = list(`
Galaksi|銀河の; Kuasar|クエーサーの; Nebula|星雲の; Plazma|プラズマの; Şimşek|稲妻の; Zaman|時の; Gece Yarısı|真夜中の; Tutulma|日食の; Kozmos|宇宙の; Sonsuzluk|無限の
Göktaşı|小惑星の; Magma|マグマの; Gökkuşağı|虹の; Obsidyen|黒曜石の; Neon|ネオンの; Atom|原子の; Safir|サファイアの; Yörünge|軌道の; Samanyolu|天の川の; Pulsar|パルサーの
Meteor|隕石の; Lazer|レーザーの; Kehribar|琥珀の; Krom|クロムの; Hayalet|幻の; Roket|ロケットの; Şafak|夜明けの; Elmas|ダイヤの; Foton|光子の; Kobalt|コバルトの; Kutup Işığı|オーロラの`);
// one row for each of the ten shapes, in the order of FORMS; every ten forms the next word of the row
const FORM_B = [
  'Kepçesi|バケット; Küreği|シャベル; Kaşığı|スプーン', 'Fırını|溶鉱炉; Ocağı|鍛冶炉; Mangalı|グリル', 'Kazanı|大釜; Kupası|杯; Çanağı|どんぶり', 'Pençesi|爪; Kancası|フック; Yumruğu|こぶし', 'Ejderi|竜; Canavarı|獣; Timsahı|ワニ',
  'Motoru|エンジン; Reaktörü|原子炉; Türbini|タービン', 'Kraliçesi|女王; Prensesi|姫; Patroniçesi|女ボス', 'Tacı|冠; Miğferi|兜; Kalesi|要塞', 'Girdabı|渦; Süpürgesi|掃除機; Kuyusu|井戸', 'Kalbi|心臓; Güneşi|太陽; Feneri|灯台',
].map(list);
// shape: which of the ten bodies the form wears, if that is not simply n % 10
export function formName(n, shape = whole(n) % 10) {
  const m = whole(whole(n) - 10), B = FORM_B[whole(shape) % 10];
  return again(FORM_A[m % FORM_A.length] + B[Math.floor(m / 10) % B.length], Math.floor(m / (FORM_A.length * 30)));
}
const LINES = `
Galaksileri çay gibi karıştırıyor.|銀河をお茶のようにかき混ぜる。
Isınmıyor, ısıtıyor.|熱くならない。まわりを熱くする。
İçinde bir bulutsu pişiyor, tuzu eksik.|中で星雲を煮込み中。塩が足りない。
Dağlar onu görünce kenara çekiliyor.|山のほうから道をあけてくれる。
Gök gürlemiyor, onun karnı gurulduyor.|雷じゃない。お腹が鳴った音だ。
Bu madeni dün kazdı, yarın da kazmıştı.|この鉱石は昨日掘った。明日も掘った。
Geceleri çalışıyor, çünkü gece onun.|夜に働く。夜は自分のものだから。
Güneş tutulmadı, önünden bu geçti.|日食じゃない。太陽の前を横切っただけ。
Çekim gücü çok, bahanesi yok.|重力たっぷり、言い訳ゼロ。
Sonsuza kadar saydı, sonra bir daha saydı.|無限まで数えた。2回。
Volkan ona “abi” diyor.|火山に「親分」と呼ばれている。
Kahvesini lavla içiyor.|コーヒーには溶岩を入れる派。
Garantisi yok, çünkü bozulmuyor.|保証書なし。壊れないので。
Kılavuzu 900 sayfa, kimse okumadı.|説明書は900ページ。誰も読んでいない。
Park yeri bulmak biraz zor oluyor.|駐車場探しがちょっと大変。
Bir lokmada bir tepe yiyor, sonra tatlı istiyor.|山をひと口で食べて、デザートを頼む。
Dünya dönüyor, çünkü bu itiyor.|世界が回るのは、これが押しているから。
Robotlar onunla selfie çekmek için sırada.|ロボットたちが自撮りの列を作っている。
Kazmadan önce parmaklarını çıtlatıyor.|掘る前に指をポキポキ鳴らす。
Yağ istemiyor, yıldız tozu istiyor.|油はいらない。星くずがいい。
Boyası hâlâ yaş, sakın yaslanma!|ペンキ塗りたて。寄りかからないで！
Fısıldasa üç köy öteden duyuluyor.|ささやき声が村3つ先まで聞こえる。
Maden artık kendi isteğiyle içine atlıyor.|いまや鉱石のほうから飛び込んでくる。
Kataloğa sığmadı, iki sayfaya bastılar.|カタログに入りきらず、見開きになった。
Depremler önce ondan izin alıyor.|地震のほうが先に許可を取りにくる。
Korna sesi hâlâ çok tatlı.|クラクションの音は、いまもかわいい。
Freni var ama hiç denemedik.|ブレーキはある。試したことはない。
Gölgesinin bile gölgesi var.|影にまで影がある。
Elektrik faturası başka gezegene gidiyor.|電気代の請求は別の惑星へ。
Eski kepçen bunu görünce gururdan ağladı.|最初のバケットが見て、誇らしさに泣いた。
Uyurken de kazıyor, horlaması ondan.|寝ながらも掘る。いびきの正体はそれ。
Biraz daha parlasın dedik, bizi duydu.|もう少し輝いてと頼んだら、聞こえていた。
Saatte bir gezegen yakıyor, şehir içinde iki.|燃費は1時間に惑星1個。街中では2個。
Kutusundan çıkarken kutuyu da kazdı.|出てくるときに自分の箱まで掘った。
Adını duyan lav hafifçe titriyor.|名前を聞いただけで溶岩が震える。
Ustası “biraz abartmışım” dedi.|作った人いわく「やりすぎたかも」。
Müzeye koyduk, müzeyi kazdı.|博物館に入れたら、博物館を掘った。
Sessiz modu var, sadece camları kırıyor.|静音モードあり。割れるのは窓だけ。
Yedek parçası yok, tek parça öfke.|交換部品なし。まるごと怒りのかたまり。
Dedektifler bu çukurları hâlâ araştırıyor.|この穴だらけの件、探偵がまだ調査中。
Lava girdi, “biraz serinmiş” dedi.|溶岩に入って「ちょっと冷えるね」。
Yavaş dönüyor ki kasları görünsün.|筋肉を見せるため、ゆっくり回る。
Makine değil, doğa olayı.|機械じゃない。自然現象だ。
Bir kez hapşırdı, üç tünel açıldı.|くしゃみ1回でトンネルが3本開いた。
Gözlük takınca kimse tanımıyor.|メガネをかけると誰にも気づかれない。
Yarışa girdi, pist pes etti.|レースに出たら、コースが降参した。
Daha büyüğü yapılamaz dediler, güldük.|これ以上は無理と言われた。笑った。`.trim().split('\n').map(x => t(...x.split('|')));
export const formLine = n => LINES[whole(whole(n) - 10) % LINES.length];

// ---------- universes. 0 is the one everybody starts in, 1 comes after the first Süpernova ----------
const UNI_A = list(`
Kehribar|琥珀の; Aynalı|鏡の; Ters|さかさまの; Şekerli|お菓子の; Neon|ネオンの; Uykucu|ねぼけた; Fırtınalı|嵐の; Kristal|水晶の; Tüylü|ふわふわの; Kurmalı|ぜんまいの; Gümüş|銀の
Gürültülü|にぎやかな; Derin Mavi|深青の; Zıpır|おとぼけ; Mercan|サンゴの; Pikselli|ドット絵の; Baharatlı|スパイシーな; Manyetik|磁石の; Köpüklü|しゅわしゅわの; Kâğıttan|紙の; Gölgeli|影の; Elektrikli|電気の
Çift Güneşli|双子太陽の; Yeşim|翡翠の; Minik|ちっちゃな; Gökkuşaklı|虹の; Kadife|ビロードの; Kükreyen|吠える; Unutkan|忘れっぽい; Buzdan|氷の; Işıl Işıl|きらめく`);
const UNI_B = list('Evren|宇宙; Galaksi|銀河; Boyut|次元; Kozmos|コスモス');
export function universeName(n) {
  n = whole(n); if (!n) return t('İlk Evren', '最初の宇宙'); const m = n - 1, A = UNI_A.length;
  return again(UNI_A[m % A] + UNI_B[Math.floor(m / A) % UNI_B.length], Math.floor(m / (A * UNI_B.length)));
}
// The laws a universe is born with. What they do is in LAW in config.js: change text and numbers together.
export const LAWS = [
  { id: 'slowmo', name: t('Ağır Çekim', 'スローモーション'), good: t('Elle taşıdığın yük x3 para eder', '自分で運ぶ積み荷x3'), bad: t('Vinç %35 yavaş', 'クレーンが35%遅い') },
  { id: 'republic', name: t('Robot Cumhuriyeti', 'ロボット共和国'), good: t('Robotlar x4 taşır', 'ロボットの積載x4'), bad: t('Kepçen robotların yanında üçte bir iş görür', 'ロボットの横で、バケットの働きは3分の1') },
  { id: 'oneman', name: t('Tek Kişilik Gösteri', 'ワンマンショー'), good: t('Kepçen x3 maden taşır', 'バケットの積載x3'), bad: t('Robotlar yarı hızda çalışır', 'ロボットの速さが半分') },
  { id: 'windy', name: t('Rüzgâr Ektik', '風力発電所'), good: t('Lav Hortumu iki kat çabuk dolar', '溶岩トルネードが2倍速くたまる'), bad: t('Hortum yokken kazanç -%25', 'トルネードが出ていない間、収入-25%') },
  { id: 'season', name: t('Anka Mevsimi', 'フェニックスの季節'), good: t('Anka iki kat sık gelir', 'フェニックスが2倍よく来る'), bad: t('Düşürmek için beş kez vurmalısın', '落とすには5回当てる必要がある') },
  { id: 'chill', name: t('Sıfırın Altında', '氷点下'), good: t('Kepçe yarı yarıya az ısınır', 'バケットの過熱が半分'), bad: t('Donmuş maden %25 yavaş kazılır', '凍った鉱石は掘るのが25%遅い') },
  { id: 'powder', name: t('Barut Fıçısı', '火薬庫'), good: t('Bütün kazanç x3', '全収入x3'), bad: t('Lav bombaları iki kat fazla', '溶岩弾が2倍') },
  { id: 'grumpy', name: t('Uykusunu Alamamış Volkan', '寝不足の火山'), good: t('Vurulmadan atlatma ödülü x5', '無傷で乗り切る報酬x5'), bad: t('Volkan iki kat çabuk kızar', '火山が2倍速く怒る') },
  { id: 'web', name: t('Damar Ağı', '鉱脈の網'), good: t('Damar kazancı x5', '鉱脈の収入x5'), bad: t('Damar dışındaki maden %30 ucuz', '鉱脈以外の鉱石は30%安い') },
  { id: 'escape', name: t('Büyük Kaçış', '大脱走'), good: t('Sandıklar çok daha sık çıkar', '宝箱がずっとよく出る'), bad: t('Sandıkların hepsi kaçar ve %40 az öder', '宝箱が全部逃げ、中身は-40%') },
  { id: 'beat', name: t('Ritmi Kaçırma', 'リズムにのって'), good: t('Kombo kazancı iki katına çıkar', 'コンボの収入が2倍'), bad: t('Kombo iki kat çabuk söner', 'コンボが2倍速く切れる') },
  { id: 'heaps', name: t('Dağ Gibi', '山のごとし'), good: t('Maden x3 değerli, sonraki Süpernova %50 fazla yıldız tozu bırakır', '鉱石の価値x3、次の超新星の星くず+50%'), bad: t('Yığınlar iki kat büyük', '山の大きさが2倍') },
  { id: 'lights', name: t('Işıklar Kesildi', '停電'), good: t('Bütün kazanç x2,5', '全収入x2.5'), bad: t('Bütün katmanlar karanlık', 'どの階層も真っ暗') },
  { id: 'sleepwalk', name: t('Uyurgezer', '夢遊病'), good: t('Sen yokken kazanç x3', '留守中の収入x3'), bad: t('Sen oynarken kazanç -%20', 'プレイ中の収入-20%') },
];
export const lawPace = time => { const p = Math.round(Math.abs(1 - time) * 100); return !p ? '' : time < 1 ? t(`Yeni katmanlar %${p} kısa sürer`, `新しい階層の時間-${p}%`) : t(`Yeni katmanlar %${p} uzun sürer`, `新しい階層の時間+${p}%`); };
