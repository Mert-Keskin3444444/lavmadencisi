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
Gülen|Grinning; Uykusuz|Sleepless; Çılgın|Crazy; Kocaman|Giant; Cesur|Brave; İnatçı|Stubborn; Cömert|Generous; Şanslı|Lucky; Yaramaz|Cheeky; Obur|Hungry
Esrarengiz|Mysterious; Pırıl Pırıl|Sparkling; Dans Eden|Dancing; Efsane|Legendary; Yıldızlı|Starry; Altın|Golden; Kızıl|Crimson; Buzlu|Icy; Köpüren|Foaming; Gürleyen|Roaring
Fısıldayan|Whispering; Uçan|Flying; Dönen|Twirling; Zıplayan|Bouncing; Fokurdayan|Bubbling; Acı Soslu|Hot Sauce; Şekerli|Sugary; Turbo|Turbo; Kozmik|Cosmic; Antika|Antique
Durmayan|Nonstop; Paslanmaz|Stainless; Görünmez|Invisible; Ninja|Ninja; Meşhur|Famous; Havalı|Cool; Asi|Rebel; Usta|Master; Közlenmiş|Char-Grilled; Tombul|Chubby
Elektrikli|Electric; Roketli|Rocket; Magmalı|Magma; Neşeli|Cheerful; Kurnaz|Sly; Sabırsız|Impatient; Işık Hızında|Light-Speed; Çifte|Double; Gece Mavisi|Midnight Blue
Gökkuşaklı|Rainbow; Cilalı|Polished; Kadife|Velvet; Şampiyon|Champion`);
const THINGS = {
  income: list('Kasa|Vault; Para Musluğu|Money Tap; Külçe|Ingot; Kumbara|Piggy Bank; Para Yağmuru|Money Rain; Cüzdan|Wallet; Kese|Purse; Maaş Günü|Payday; Yazar Kasa|Cash Register; Para Ağacı|Money Tree; Sikke|Coin'),
  hand: list('Kürek|Shovel; Eldiven|Glove; Pazı|Biceps; Kova|Bucket; Yumruk|Fist; Kanca|Hook; El Arabası|Wheelbarrow; Kazma|Pickaxe; Tulum|Overalls; Nasır|Callus; Baret|Hard Hat'),
  robots: list('Dişli|Gear; Vida|Screw; Devre|Circuit; Pil|Battery; Anten|Antenna; Somun|Bolt; Yağdanlık|Oil Can; Motor|Engine; Teneke|Tin Can; Sigorta|Fuse; Bip Bip|Beep Beep'),
  tornado: list('Hortum|Tornado; Girdap|Whirlwind; Fırtına|Storm; Rüzgâr|Wind; Kasırga|Hurricane; Esinti|Breeze; Vantilatör|Fan; Topaç|Spinning Top; Poyraz|North Wind; Pervane|Propeller; Fırıldak|Pinwheel'),
  phoenix: list('Kanat|Wing; Tüy|Feather; Kuyruk|Tail; Yuva|Nest; Yumurta|Egg; Pençe|Talon; Gaga|Beak; Alev|Flame; Kıvılcım|Spark; Yem|Birdseed; Cıvıltı|Chirp'),
  veins: list('Cevher|Nugget; Kristal|Crystal; Yakut|Ruby; Büyüteç|Magnifier; Fener|Lantern; Pusula|Compass; Işıltı|Glimmer; Filiz|Sprout; Çakıl|Pebble; Mücevher|Jewel; Dedektör|Detector'),
  offline: list('Yastık|Pillow; Rüya|Dream; Battaniye|Blanket; Hamak|Hammock; Şekerleme|Nap; Gece Nöbeti|Night Shift; Ninni|Lullaby; Terlik|Slipper; Esneme|Yawn; Pijama|Pajamas; Horultu|Snore'),
  combo: list('Zincir|Chain; Düğüm|Knot; Ritim|Rhythm; Davul|Drum; Seri|Streak; Nakarat|Chorus; Alkış|Applause; Zil|Cymbal; Islık|Whistle; Domino|Domino; Tempo|Tempo'),
  chest: list('Sandık|Chest; Kilit|Lock; Anahtar|Key; Kapak|Lid; Çuval|Sack; Bohça|Bundle; Sürpriz|Surprise; Harita|Map; Korsan|Pirate; Paket|Package; Menteşe|Hinge'),
  milestone: list('Zirve|Summit; Merdiven|Ladder; Bayrak|Flag; Kupa|Trophy; Taç|Crown; Madalya|Medal; Rekor|Record; Kule|Tower; Basamak|Step; Kürsü|Podium; Havai Fişek|Firework'),
};
export const KINDS = Object.keys(THINGS);
// n: 0, 1, 2… within one kind. Two kinds with the same n, and neighbours up to three steps away, never share their first word.
export function treeName(kind, n) {
  n = whole(n); const k = Math.max(0, KINDS.indexOf(kind)), T = THINGS[KINDS[k]];
  return again(FIRST[(n * 17 + k * 5) % FIRST.length] + ' ' + T[n % T.length], Math.floor(n / (FIRST.length * T.length)));
}

// ---------- rings of the tree. 0 is the ring of today, with its eight nodes ----------
const RINGS = list('Kor|Ember; Kıvılcım|Spark; Şimşek|Lightning; Obsidyen|Obsidian; Ejder|Dragon; Gök Gürültüsü|Thunder; Ay Işığı|Moonlight; Kuyruklu Yıldız|Comet; Güneş|Sun; Kara Delik|Black Hole');
const RING_A = list('Uyuyan|Sleeping; Kayıp|Lost; Altın|Golden; Yanan|Burning; Kızıl|Crimson; Donmuş|Frozen; Gümüş|Silver; Dönen|Turning; Kadim|Ancient; Gizli|Hidden; Parlayan|Shining; Çifte|Twin; Sonsuz|Endless');
const RING_B = list('Volkan|Volcano; Kaplan|Tiger; Gezegen|Planet; Kartal|Eagle; Yıldız|Star; Kurt|Wolf; Fırtına|Storm; Ejder|Dragon; Dev|Giant; Nehir|River; Güneş|Sun; Aslan|Lion; Taç|Crown; Balina|Whale; Örs|Anvil; Kor|Ember; Ay|Moon');
export function ringName(n) {
  n = whole(n); const m = n - RINGS.length, w = m < 0 ? RINGS[n] : RING_A[m % RING_A.length] + ' ' + RING_B[m % RING_B.length];
  return again(w + t(' Halkası', ' Ring'), Math.floor(m / (RING_A.length * RING_B.length)));
}

// ---------- forms of the machine. n is state.form: 0 to 9 are FORMS in power.js, 10 is the first one here ----------
const FORM_A = list(`
Galaksi|Galaxy; Kuasar|Quasar; Nebula|Nebula; Plazma|Plasma; Şimşek|Lightning; Zaman|Time; Gece Yarısı|Midnight; Tutulma|Eclipse; Kozmos|Cosmos; Sonsuzluk|Infinity
Göktaşı|Asteroid; Magma|Magma; Gökkuşağı|Rainbow; Obsidyen|Obsidian; Neon|Neon; Atom|Atom; Safir|Sapphire; Yörünge|Orbit; Samanyolu|Milky Way; Pulsar|Pulsar
Meteor|Meteor; Lazer|Laser; Kehribar|Amber; Krom|Chrome; Hayalet|Phantom; Roket|Rocket; Şafak|Dawn; Elmas|Diamond; Foton|Photon; Kobalt|Cobalt; Kutup Işığı|Aurora`);
// one row for each of the ten shapes, in the order of FORMS; every ten forms the next word of the row
const FORM_B = [
  'Kepçesi|Scoop; Küreği|Shovel; Kaşığı|Spoon', 'Fırını|Furnace; Ocağı|Forge; Mangalı|Grill', 'Kazanı|Cauldron; Kupası|Goblet; Çanağı|Bowl', 'Pençesi|Claw; Kancası|Hook; Yumruğu|Fist', 'Ejderi|Dragon; Canavarı|Beast; Timsahı|Crocodile',
  'Motoru|Engine; Reaktörü|Reactor; Türbini|Turbine', 'Kraliçesi|Queen; Prensesi|Princess; Patroniçesi|Boss Lady', 'Tacı|Crown; Miğferi|Helmet; Kalesi|Fortress', 'Girdabı|Vortex; Süpürgesi|Vacuum; Kuyusu|Well', 'Kalbi|Heart; Güneşi|Sun; Feneri|Lighthouse',
].map(list);
// shape: which of the ten bodies the form wears, if that is not simply n % 10
export function formName(n, shape = whole(n) % 10) {
  const m = whole(whole(n) - 10), B = FORM_B[whole(shape) % 10];
  return again(FORM_A[m % FORM_A.length] + ' ' + B[Math.floor(m / 10) % B.length], Math.floor(m / (FORM_A.length * 30)));
}
const LINES = `
Galaksileri çay gibi karıştırıyor.|Stirs whole galaxies like a cup of tea.
Isınmıyor, ısıtıyor.|It doesn’t get hot. It makes everything else hot.
İçinde bir bulutsu pişiyor, tuzu eksik.|There’s a nebula cooking inside. Needs salt.
Dağlar onu görünce kenara çekiliyor.|Mountains step aside when they see it.
Gök gürlemiyor, onun karnı gurulduyor.|That’s not thunder. That’s its stomach.
Bu madeni dün kazdı, yarın da kazmıştı.|It dug this ore yesterday. And tomorrow.
Geceleri çalışıyor, çünkü gece onun.|It works nights, because it owns the night.
Güneş tutulmadı, önünden bu geçti.|That was no eclipse. It just walked past the Sun.
Çekim gücü çok, bahanesi yok.|All gravity, no excuses.
Sonsuza kadar saydı, sonra bir daha saydı.|It counted to infinity. Twice.
Volkan ona “abi” diyor.|The volcano calls it “boss”.
Kahvesini lavla içiyor.|Takes its coffee with lava.
Garantisi yok, çünkü bozulmuyor.|No warranty. It never breaks.
Kılavuzu 900 sayfa, kimse okumadı.|The manual has 900 pages. Nobody read it.
Park yeri bulmak biraz zor oluyor.|Parking is a bit of a problem.
Bir lokmada bir tepe yiyor, sonra tatlı istiyor.|Eats a hill in one bite, then asks for dessert.
Dünya dönüyor, çünkü bu itiyor.|The world turns because this thing pushes it.
Robotlar onunla selfie çekmek için sırada.|The robots are queuing for a selfie with it.
Kazmadan önce parmaklarını çıtlatıyor.|Cracks its knuckles before it digs.
Yağ istemiyor, yıldız tozu istiyor.|It doesn’t want oil. It wants stardust.
Boyası hâlâ yaş, sakın yaslanma!|The paint is still wet. Don’t lean on it!
Fısıldasa üç köy öteden duyuluyor.|You can hear it whisper three villages away.
Maden artık kendi isteğiyle içine atlıyor.|The ore jumps in by itself now.
Kataloğa sığmadı, iki sayfaya bastılar.|Too big for the catalog. They gave it two pages.
Depremler önce ondan izin alıyor.|Earthquakes ask it for permission first.
Korna sesi hâlâ çok tatlı.|Its horn still sounds adorable.
Freni var ama hiç denemedik.|It has brakes. We never tried them.
Gölgesinin bile gölgesi var.|Even its shadow has a shadow.
Elektrik faturası başka gezegene gidiyor.|The power bill goes to another planet.
Eski kepçen bunu görünce gururdan ağladı.|Your old scoop saw it and cried with pride.
Uyurken de kazıyor, horlaması ondan.|It digs in its sleep. That explains the snoring.
Biraz daha parlasın dedik, bizi duydu.|We asked for a bit more shine. It heard us.
Saatte bir gezegen yakıyor, şehir içinde iki.|Burns one planet per hour. Two in the city.
Kutusundan çıkarken kutuyu da kazdı.|It dug through its own box on the way out.
Adını duyan lav hafifçe titriyor.|The lava shivers when it hears the name.
Ustası “biraz abartmışım” dedi.|Its builder said, “I may have overdone it.”
Müzeye koyduk, müzeyi kazdı.|We put it in a museum. It dug up the museum.
Sessiz modu var, sadece camları kırıyor.|It has a quiet mode. That one only breaks windows.
Yedek parçası yok, tek parça öfke.|No spare parts. It’s one solid piece of fury.
Dedektifler bu çukurları hâlâ araştırıyor.|Detectives are still looking into all these holes.
Lava girdi, “biraz serinmiş” dedi.|It stepped into the lava and said, “A bit chilly.”
Yavaş dönüyor ki kasları görünsün.|It turns slowly, to show off the muscles.
Makine değil, doğa olayı.|Not a machine. A force of nature.
Bir kez hapşırdı, üç tünel açıldı.|It sneezed once and opened three tunnels.
Gözlük takınca kimse tanımıyor.|Nobody recognizes it with glasses on.
Yarışa girdi, pist pes etti.|It entered a race. The track gave up.
Daha büyüğü yapılamaz dediler, güldük.|They said nothing bigger could be built. We laughed.`.trim().split('\n').map(x => t(...x.split('|')));
export const formLine = n => LINES[whole(whole(n) - 10) % LINES.length];

// ---------- universes. 0 is the one everybody starts in, 1 comes after the first Süpernova ----------
const UNI_A = list(`
Kehribar|Amber; Aynalı|Mirror; Ters|Upside-Down; Şekerli|Candy; Neon|Neon; Uykucu|Sleepy; Fırtınalı|Stormy; Kristal|Crystal; Tüylü|Fluffy; Kurmalı|Clockwork; Gümüş|Silver
Gürültülü|Noisy; Derin Mavi|Deep Blue; Zıpır|Goofy; Mercan|Coral; Pikselli|Pixel; Baharatlı|Spicy; Manyetik|Magnetic; Köpüklü|Bubbly; Kâğıttan|Paper; Gölgeli|Shadowy; Elektrikli|Electric
Çift Güneşli|Twin-Sun; Yeşim|Jade; Minik|Tiny; Gökkuşaklı|Rainbow; Kadife|Velvet; Kükreyen|Roaring; Unutkan|Forgetful; Buzdan|Ice; Işıl Işıl|Glittering`);
const UNI_B = list('Evren|Universe; Galaksi|Galaxy; Boyut|Dimension; Kozmos|Cosmos');
export function universeName(n) {
  n = whole(n); if (!n) return t('İlk Evren', 'First Universe'); const m = n - 1, A = UNI_A.length;
  return again(UNI_A[m % A] + ' ' + UNI_B[Math.floor(m / A) % UNI_B.length], Math.floor(m / (A * UNI_B.length)));
}
// The laws a universe is born with. What they do is in LAW in config.js: change text and numbers together.
export const LAWS = [
  { id: 'slowmo', name: t('Ağır Çekim', 'Slow Motion'), good: t('Elle taşıdığın yük x3 para eder', 'Loads you carry pay x3'), bad: t('Vinç %35 yavaş', 'The crane is 35% slower') },
  { id: 'republic', name: t('Robot Cumhuriyeti', 'Robot Republic'), good: t('Robotlar x4 taşır', 'Robots carry x4'), bad: t('Kepçen robotların yanında üçte bir iş görür', 'Next to them, your scoop does a third of the work') },
  { id: 'oneman', name: t('Tek Kişilik Gösteri', 'One-Miner Show'), good: t('Kepçen x3 maden taşır', 'Your scoop carries x3 ore'), bad: t('Robotlar yarı hızda çalışır', 'Robots work at half speed') },
  { id: 'windy', name: t('Rüzgâr Ektik', 'Wind Farm'), good: t('Lav Hortumu iki kat çabuk dolar', 'The Lava Tornado charges twice as fast'), bad: t('Hortum yokken kazanç -%25', '-25% income while no tornado is on') },
  { id: 'season', name: t('Anka Mevsimi', 'Phoenix Season'), good: t('Anka iki kat sık gelir', 'The phoenix comes twice as often'), bad: t('Düşürmek için beş kez vurmalısın', 'It takes five hits to bring it down') },
  { id: 'chill', name: t('Sıfırın Altında', 'Below Zero'), good: t('Kepçe yarı yarıya az ısınır', 'The scoop heats up half as fast'), bad: t('Donmuş maden %25 yavaş kazılır', 'Frozen ore digs 25% slower') },
  { id: 'powder', name: t('Barut Fıçısı', 'Powder Keg'), good: t('Bütün kazanç x3', 'All income x3'), bad: t('Lav bombaları iki kat fazla', 'Twice as many lava bombs') },
  { id: 'grumpy', name: t('Uykusunu Alamamış Volkan', 'Grumpy Volcano'), good: t('Vurulmadan atlatma ödülü x5', 'Reward for a clean dodge x5'), bad: t('Volkan iki kat çabuk kızar', 'The volcano gets angry twice as fast') },
  { id: 'web', name: t('Damar Ağı', 'Web of Veins'), good: t('Damar kazancı x5', 'Vein income x5'), bad: t('Damar dışındaki maden %30 ucuz', 'Ore outside the veins pays 30% less') },
  { id: 'escape', name: t('Büyük Kaçış', 'The Great Escape'), good: t('Sandıklar çok daha sık çıkar', 'Chests appear much more often'), bad: t('Sandıkların hepsi kaçar ve %40 az öder', 'Every chest runs away and pays 40% less') },
  { id: 'beat', name: t('Ritmi Kaçırma', 'Keep the Beat'), good: t('Kombo kazancı iki katına çıkar', 'Combo income is doubled'), bad: t('Kombo iki kat çabuk söner', 'The combo fades twice as fast') },
  { id: 'heaps', name: t('Dağ Gibi', 'Like a Mountain'), good: t('Maden x3 değerli, sonraki Süpernova %50 fazla yıldız tozu bırakır', 'Ore is worth x3 and the next Supernova leaves 50% more stardust'), bad: t('Yığınlar iki kat büyük', 'The piles are twice as big') },
  { id: 'lights', name: t('Işıklar Kesildi', 'Power Cut'), good: t('Bütün kazanç x2,5', 'All income x2.5'), bad: t('Bütün katmanlar karanlık', 'Every layer is dark') },
  { id: 'sleepwalk', name: t('Uyurgezer', 'Sleepwalker'), good: t('Sen yokken kazanç x3', 'Income while you are away x3'), bad: t('Sen oynarken kazanç -%20', '-20% income while you play') },
];
export const lawPace = time => { const p = Math.round(Math.abs(1 - time) * 100); return !p ? '' : time < 1 ? t(`Yeni katmanlar %${p} kısa sürer`, `New layers take ${p}% less time`) : t(`Yeni katmanlar %${p} uzun sürer`, `New layers take ${p}% more time`); };
