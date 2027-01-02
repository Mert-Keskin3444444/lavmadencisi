// The hundred layers: name, ore hue, the rules that make each one play differently, and the relic it hides.
// Below them the mine never ends: deep.js makes a name, a look and a law for every number.
// Both languages stay side by side, so this file is copied to en/ as it is. tools/katman.mjs checks that no two layers share the same rules.
import * as DEEP from './deep.js';
export const EN = typeof document !== 'undefined' && document.documentElement?.lang !== 'tr';
const t = (tr, en) => (EN ? en : tr);

// what a rule does (shown on arrival and in the atlas) and what its relic asks for; n is filled in per layer
export const RULES = {
  hour: [t('Altın Saat', 'ゴールデンタイム'), t('Gök altın rengi olunca elle taşıdığın yük 4 kat para eder', '空が金色になると、自分で運ぶ積み荷が4倍'), t('Altın saatte {n} yük boşalt', 'ゴールデンタイムに{n}回降ろす'), 5],
  chain: [t('Zincir Damar', '鉱脈チェイン'), t('Bir damarı bitirince yenisi parlar. Zincir uzadıkça damar daha çok para eder', '鉱脈を掘り終えると次が光る。つながるほど稼ぎが増える'), t('{n} halkalı zincir yap', 'チェインを{n}つなげる'), 4],
  dark: [t('Karanlık', '暗闇'), t('Yalnızca kepçenin çevresini görürsün', 'バケットのまわりしか見えない'), t('Karanlıkta {n} damar bul', '暗闇で鉱脈を{n}本見つける'), 5],
  temper: [t('Sinirli Volkan', '短気'), t('Volkan çok çabuk kızar, her kusursuz kepçe onu yatıştırır', '火山がすぐ怒る。でもパーフェクトのたびに落ち着く'), t('Volkanı {n} kez yatıştır', '火山を{n}回落ち着かせる'), 8],
  stuck: [t('Soğumayan Kepçe', '冷却なし'), t('Kepçe havada soğumaz, yalnızca yük boşaltınca soğur', '空中では冷めず、降ろしたときだけ冷える'), t('Eritmeden art arda {n} yük boşalt', '溶かさず{n}回続けて降ろす'), 8],
  runner: [t('Kaçak Sandık', '逃げる宝箱'), t('Sandıklar kaçar, kovala ve üstünü kaz', '宝箱が逃げる。追いかけて掘ろう'), t('{n} kaçak sandık yakala', '逃げる宝箱を{n}個つかまえる'), 4],
  spark: [t('Yıldırım', '雷'), t('Yerinde durursan yıldırım düşer, kazarken gezin', '止まると雷が落ちる。動きながら掘ろう'), t('{n} yıldırımdan kaç', '雷を{n}回よける'), 6],
  rain: [t('Cevher Yağmuru', '鉱石の雨'), t('Gökten cevher düşer, altına girip kepçeyle yakala', '空から鉱石が降る。下に入ってバケットで受けよう'), t('Yağan cevheri {n} kez yakala', '降ってくる鉱石を{n}回受ける'), 5],
  ice: [t('Buzlu Halat', '凍ったケーブル'), t('Kepçe kayar ama çok yavaş ısınır', 'バケットがすべる。でもなかなか熱くならない'), t('Kayarken {n} kusursuz kepçe al', 'すべりながらパーフェクトを{n}回出す'), 6],
  wind: [t('Rüzgâr', '風'), t('Esinti kepçeyi yana iter, karşı koy', '突風がバケットを押す。逆へ動かそう'), t('Rüzgâr eserken {n} yük boşalt', '突風の間に{n}回降ろす'), 5],
  spring: [t('Serin Pınar', '冷たい泉'), t('Pınarın içinde kepçe ısınmaz, dışında çok ısınır', '泉の中では冷たいまま、外ではすぐ熱くなる'), t('Pınarda {n} kepçe doldur', '泉の中でバケットを{n}回満たす'), 7],
  volatile: [t('Kararsız Cevher', '不安定な鉱石'), t('Yük 2 kat para eder ama 7 saniyede patlar', '積み荷は2倍、でも7秒で爆発する'), t('Patlatmadan art arda {n} yük boşalt', '爆発する前に{n}回続けて降ろす'), 9],
  hidden: [t('Gizli Sandık', '隠れた宝箱'), t('Sandıklar görünmez, sıcak soğuk oynayarak bul', '宝箱が見えない。熱い、冷たいのヒントで探そう'), t('{n} gizli sandık bul', '隠れた宝箱を{n}個見つける'), 3],
  sleepy: [t('Uykucu Robotlar', 'ねむいロボット'), t('Robotlar uyuyakalır, dolu yük boşaltınca uyanırlar', 'ロボットが居眠りする。満タンの積み荷で起きる'), t('Robotları {n} kez uyandır', 'ロボットを{n}回起こす'), 4],
  light: [t('Gezen Işık', 'さまよう光'), t('Parlayan damar durmaz, ışığı takip ederek kaz', '光る鉱脈が止まらない。光を追って掘ろう'), t('Işığın altından {n} yük topla', '光の下で{n}杯分集める'), 6],
  crust: [t('Sert Kabuk', '固い地殻'), t('Toprak çok sert, kusursuz kepçe kabuğu 8 saniye kırar', '地面が固い。パーフェクトで8秒間割れる'), t('Kabuğu {n} kez kır', '地殻を{n}回割る'), 7],
  solo: [t('Yalnız Usta', 'ひとり親方'), t('Robotlar burada çalışmaz, onların payı da senin yüküne eklenir', 'ロボットは働かない。その分が自分の積み荷に加わる'), t('Tek başına {n} dolu yük taşı', 'ひとりで満タンを{n}回運ぶ'), 14],
  shift: [t('Robot Vardiyası', 'ロボットの当番'), t('Robotlar 4 kat taşır ama bombalar peşlerinde. Devrileni kaldır', 'ロボットの積載4倍、でも爆弾に狙われる。倒れたら起こそう'), t('Devrilen {n} robotu kaldır', '倒れたロボットを{n}台起こす'), 6],
  row: [t('Gayzer Hattı', '間欠泉の列'), t('Gayzerler sırayla patlayıp üstüne gelir', '間欠泉が次々とこちらへ噴き出す'), t('{n} gayzer hattını vurulmadan atlat', '間欠泉の列を{n}回、無傷で越える'), 4],
  gate: [t('Kapaklı Huni', 'パクパクホッパー'), t('Huninin kapağı açılıp kapanır, açıkken boşalt', 'ホッパーのフタが開いたり閉じたり。開いている間に降ろそう'), t('Kapak açılınca hemen {n} yük boşalt', '開いた直後に{n}回降ろす'), 5],
  pole: [t('Gezgin Mıknatıs', 'さまよう磁石'), t('Bir mıknatıs gezer, kepçeyi de cevheri de çeker', '磁石が歩き回り、バケットも鉱石も引き寄せる'), t('Mıknatısın yanında {n} kepçe doldur', '磁石のそばでバケットを{n}回満たす'), 6],
  heavy: [t('Kurşun Cevher', '鉛の鉱石'), t('Cevher ağır ama pahalı: kepçe doldukça vinç yavaşlar', '重くて高く売れる鉱石。満ちるほどクレーンが遅くなる'), t('Ağzına kadar dolu {n} yük taşı', 'ふちまで満タンで{n}回運ぶ'), 8],
  leak: [t('Delik Kepçe', '穴あきバケット'), t('Yük yolda dökülür. Huniye yakın kaz, elini çabuk tut', '運ぶ途中で積み荷がもれる。ホッパーの近くで掘り、急ごう'), t('Yarıdan fazlası doluyken {n} kez boşalt', '半分以上残して{n}回降ろす'), 8],
  order: [t('Acil Sipariş', '特急注文'), t('Süre dolmadan istenen yükü teslim et, büyük ödül al', '時間内に積み荷を届けると大きな報酬'), t('{n} siparişi yetiştir', '注文を{n}回こなす'), 3],
  combo: [t('Kombo Ateşi', 'コンボフィーバー'), t('Kazanç komboyla büyür ama kombo çabuk söner', 'コンボで収入が増える。でもコンボはすぐ切れる'), t('Komboyu {n} yap', 'コンボ{n}に到達'), 8],
  gas: [t('Zehirli Gaz', '毒ガス'), t('Gaz bulutunun içinde kepçe çok hızlı ısınır', 'ガスの雲の中ではバケットがすぐ熱くなる'), t('Gaza hiç girmeden {n} yük boşalt', 'ガスに触れずに{n}回降ろす'), 6],
  tired: [t('Yorgun Toprak', '疲れた地面'), t('Aynı yeri kazarsan az çıkar, her yükte yer değiştir', '同じ場所は取れ高が減る。毎回場所を変えよう'), t('Kepçeyi {n} kez taze topraktan doldur', '新しい地面で{n}回満タンにする'), 9],
  ghost: [t('Lav Ruhu', '溶岩の精霊'), t('Bir ruh peşine düşer, dokunursa yükünü döker', '精霊が追ってきて、触れると積み荷をこぼす'), t('Ruha yakalanmadan art arda {n} yük boşalt', 'つかまらずに{n}回続けて降ろす'), 6],
  tide: [t('Lav Gelgiti', '溶岩の潮'), t('Lav yükselince kepçeyi kaldır, yoksa erir', '溶岩が上がったらバケットを上げないと溶ける'), t('Kepçe havadayken {n} gelgit atlat', 'バケットを空中に上げて潮を{n}回やり過ごす'), 4],
  meteor: [t('Meteor Yağmuru', '流星群'), t('Meteorlar durmadan düşer, vurdukları yerden cevher saçar', '隕石が降り続け、落ちた所に鉱石をまき散らす'), t('Art arda {n} meteordan kaç', '隕石を{n}回続けてよける'), 8],
  quake: [t('Deprem', '地震'), t('Uyarıyı görünce kepçeyi boşalt, yoksa deprem yükünü döker', '警告を見たらバケットを空に。揺れで積み荷がこぼれる'), t('Yük dökmeden {n} deprem atlat', 'こぼさずに地震を{n}回越える'), 4],
};
RULES.boss = [t('Bekçi', 'ガーディアン'), t('Yığın azalınca bekçi uyanır. Huniye boşalttığın her yük ona gülle gibi çarpar', '山が減るとガーディアンが目覚める。降ろした積み荷が砲弾のように当たる'), t('Bekçiyi yen', 'ガーディアンを倒す'), 1];

export const REGIONS = ['Volkanın Kapısı|火山の門', 'Donmuş Ateş|凍った炎', 'Makine Şehri|機械の都', 'Zehir Ormanı|毒の森', 'Kum Diyarı|砂の国', 'Lav Okyanusu|溶岩の海', 'Kristal Saraylar|水晶の宮殿', 'Kızıl Savaş|真紅の戦い', 'Yıldızların Altı|星空の下', 'Her Şeyin Sonu|すべての終わり'].map(s => t(...s.split('|')));

// name TR | name EN | hue of the ore | rules | relic TR | relic EN
const ROWS = `
Bakır Yatağı|銅の床|.06||Paslı Kazma|さびたつるはし
Altın Damarı|黄金の鉱脈|.12|hour|Cep Saati|懐中時計
Elmas Mağarası|ダイヤの洞くつ|.54|chain|Elmas Halka|ダイヤの鎖
Obsidyen Krateri|黒曜石のクレーター|.73|dark|Gece Lambası|ランプシェード
Volkanın Kalbi|火山の心臓|.87|temper|Taş Kalp|石の心臓
Yakut Fırını|ルビーの炉|.98|stuck|Yakut Maşa|ルビーのやっとこ
Zümrüt Bahçesi|エメラルドの庭|.41|runner|Altın Ayakkabı|黄金の靴
Fırtına Kuyusu|嵐の井戸|.63|spark|Paratoner|避雷針
Yıldız Madeni|星の鉱山|.7|rain|Kayan Yıldız|流れ星
Dünyanın Çekirdeği|地球の核|.1|boss|Çekirdek Anahtarı|核の鍵
Buzlu Kubbe|氷のドーム|.52|ice|Buz Pateni|氷のスケート靴
Rüzgâr Boğazı|風の海峡|.48|wind|Rüzgâr Gülü|風見鶏
Serin Pınar|冷たい泉|.5|spring|Kristal Bardak|水晶のグラス
Cam Köprüler|ガラスの橋|.57|volatile|Cam Kum Saati|ガラスの砂時計
Kar Mağarası|雪の洞くつ|.6|hidden|Eski Harita|古い地図
Donmuş Dişliler|凍った歯車|.55|sleepy|Çalar Saat|目覚まし時計
Kutup Işığı|オーロラ|.38|light|Işık Kavanozu|光のびん
Buzul Çatlağı|氷河の裂け目|.58|crust|Buz Kıracağı|アイスピック
Aytaşı Ocağı|月の石切り場|.66|solo|Aytaşı|月長石
Buz Kralının Tahtı|氷の王の玉座|.53|ice boss|Buz Tacı|氷の冠
Paslı Fabrika|さびた工場|.04|shift|İlk Robotun Eli|最初のロボットの手
Buhar Hattı|蒸気の路線|.02|row|Tren Düdüğü|汽笛
Bakır Ciğer|銅の肺|.07|gate|Körük|ふいご
Mıknatıs Kulesi|磁石の塔|.95|pole|Pusula|羅針盤
Kurşun Deposu|鉛の倉庫|.68|heavy|Kurşun Külçe|鉛のインゴット
Delik Kazan|穴あきボイラー|.09|leak|Yamalı Kova|つぎはぎバケツ
Sipariş Hangarı|注文の格納庫|.14|order|Mühürlü Kutu|封印された箱
Çekiç Tezgâhı|金づちの作業台|.99|combo|Ritim Çekici|リズムの金づち
Saat Kulesi|時計塔|.11|hour gate|Kule Zili|塔の鐘
Demir Devin Garajı|鉄の巨人の車庫|.03|heavy boss|Demir Yumruk|鉄のこぶし
Mantar Ormanı|きのこの森|.32|gas|Gaz Maskesi|ガスマスク
Yorgun Tarla|疲れた畑|.18|tired|Gümüş Tohum|銀の種
Hayalet Bataklığı|幽霊の沼|.44|ghost|Ruh Feneri|精霊のランタン
Sarmaşık Tüneli|ツタのトンネル|.35|wind gas|Sarmaşık Halat|ツタのロープ
Ateşböceği Vadisi|ホタルの谷|.2|dark light|Ateşböceği|ホタル
Zehirli Göl|毒の湖|.28|tide|Kurbağa Heykeli|カエルの像
Kök Labirenti|根の迷宮|.08|hidden tired|Kök Anahtar|根の鍵
Bal Peteği|ミツバチの巣|.13|chain stuck|Bal Kavanozu|蜂蜜のつぼ
Fısıltı Korusu|ささやきの林|.4|runner ghost|Orman Flütü|森の笛
Zehir Kraliçesinin Yuvası|毒の女王の巣|.3|gas boss|Zehirli İğne|毒の針
Meteor Çölü|隕石の砂漠|.05|meteor|Meteor Parçası|隕石のかけら
Deprem Yaylası|揺れる高原|.1|quake|Eski Terazi|古い天びん
Kum Fırtınası|砂嵐|.12|wind tired|Çöl Gözlüğü|砂漠のゴーグル
Serap Vahası|蜃気楼のオアシス|.46|spring hidden|Serap Aynası|蜃気楼の鏡
Akrep Geçidi|サソリの峠|.0|spark leak|Altın Akrep|黄金のサソリ
Firavunun Kasası|ファラオの金庫|.14|runner volatile|Firavun Maskesi|ファラオの仮面
Güneş Saati|日時計|.11|hour stuck|Güneş Diski|太陽の円盤
Kervan Yolu|隊商の道|.07|order heavy|Deve Çanı|ラクダの鈴
Yıldız Yağmuru|星の雨|.69|rain meteor|Yıldız Tozu|星の粉
Kum Titanının Çukuru|砂のタイタンの穴|.09|quake boss|Titanın Dişi|タイタンの牙
Mercan Kayalığı|サンゴ礁|.97|tide chain|Mercan Kolye|サンゴの首飾り
İnci Yatağı|真珠の床|.85|rain gate|Kara İnci|黒真珠
Batık Gemi|難破船|.51|hidden tide|Kaptan Dürbünü|船長の望遠鏡
Girdap Çukuru|渦の穴|.56|pole ice|Girdap Şişesi|びんの中の渦
Derin Karanlık|深い闇|.65|dark ghost|Fener Balığı|チョウチンアンコウ
Medcezir Kapısı|潮の門|.49|tide gate|Ay Takvimi|月のカレンダー
Denizanası Bahçesi|クラゲの庭|.8|spark light|Cam Denizanası|ガラスのクラゲ
Balina Mezarlığı|クジラの墓場|.61|heavy combo|Balina Kemiği|クジラの骨
Tuz Kristali|塩の結晶|.92|crust volatile|Tuz Küresi|塩の玉
Derinlerin Ağzı|深海の口|.53|tide boss|Dev Ahtapot Kolu|巨大な触手
Ametist Salonu|アメジストの広間|.77|chain combo|Ametist Piyano|アメジストのピアノ
Ayna Sarayı|鏡の宮殿|.55|light pole|Kırık Ayna|割れた鏡
Prizma Kuyusu|プリズムの井戸|.9|hour chain|Prizma|プリズム
Cam Fırtınası|ガラスの嵐|.47|wind volatile|Cam Kuş|ガラスの鳥
Opal Merdiven|オパールの階段|.82|ice order|Opal Basamak|オパールの段
Yankı Odası|こだまの間|.71|quake temper|Diyapazon|音さ
Neon Damarlar|ネオンの鉱脈|.88|light hour|Neon Tüp|ネオン管
Kırılgan Köprü|もろい橋|.59|leak wind|Cam Civata|ガラスのねじ
Safir Kubbe|サファイアのドーム|.62|solo spark|Safir Göz|サファイアの目
Kristal Muhafızın Salonu|水晶の番人の広間|.75|spark boss|Kristal Kalkan|水晶の盾
Kül Ovası|灰の平原|.03|meteor gas|Kül Vazosu|灰のつぼ
Demirci Ocağı|鍛冶屋の炉|.06|crust stuck|Usta Örsü|親方の金床
Barut Deposu|火薬庫|.01|meteor volatile|Fitilli Fıçı|導火線つきの樽
Zincir Zindanı|鎖の地下牢|.7|sleepy gate|Pranga|足かせ
Kızıl Arena|真紅の闘技場|.98|temper combo|Arena Miğferi|闘士の兜
Lav Şelalesi|溶岩の滝|.04|tide row|Taş Kayık|石の舟
İsyan Tüneli|反乱のトンネル|.94|sleepy quake|Yırtık Sancak|破れた軍旗
Kantaşı|血の石|.0|heavy ghost|Kantaşı Yüzük|血の石の指輪
Ejder Yuvası|竜のすみか|.05|row ghost|Ejder Yumurtası|竜の卵
Kızıl Ejder|真紅の竜|.99|row boss|Ejder Pulu|竜のうろこ
Yerçekimsiz Boşluk|無重力の虚空|.67|ice rain pole|Uzay Botu|宇宙ブーツ
Kara Delik|ブラックホール|.76|pole heavy dark|Olay Ufku|事象の地平面
Kuyruklu Yıldız|彗星|.5|meteor light spark|Kuyruklu Yıldız Buzu|彗星の氷
Uydu Fabrikası|衛星工場|.57|shift order quake|Uydu Çanağı|衛星アンテナ
Nebula Bahçesi|星雲の庭|.86|gas rain chain|Nebula Çiçeği|星雲の花
Pulsar|パルサー|.6|hour spark tide|Pulsar Kalbi|パルサーの核
Asteroit Kuşağı|小惑星帯|.08|meteor wind crust|Asteroit Kemeri|小惑星のバックル
Solucan Deliği|ワームホール|.79|hidden runner pole|Portal Taşı|扉の石
Süpernova|超新星|.12|temper stuck hour|Süpernova Külü|超新星の灰
Yıldız Yutan|星を喰らう者|.73|pole boss|Yutulan Güneş|飲まれた太陽
Zamanın Başı|時の夜明け|.15|gate volatile chain|İlk Saniye|最初の1秒
Unutulmuş Tanrılar|忘れられた神々|.81|dark hidden ghost|Tanrı Maskesi|神の仮面
Kader Çarkı|運命の輪|.93|order combo hour|Kader Zarı|運命のサイコロ
Bitmeyen Merdiven|終わりのない階段|.45|tired heavy wind|Son Basamak|最後の段
Gölge Krallığı|影の王国|.72|dark spark tide|Gölge Pelerin|影のマント
Ruhlar Ocağı|精霊のかまど|.42|ghost leak crust|Ruh Ateşi|精霊の火
Altın Cehennem|黄金の地獄|.13|solo meteor stuck|Altın Boynuz|黄金の角
Kaos Fırtınası|混沌の嵐|.91|wind quake row|Kaos Küresi|混沌の宝珠
Son Kapı|最後の扉|.64|spring tired runner|Son Anahtar|最後の鍵
Volkanın Ruhu|火山の魂|.02|temper boss|Volkanın Ruhu|火山の心`.trim().split('\n').map(r => r.split('|'));
export const ATLAS = ROWS.map(r => ({ name: t(r[0], r[1]), hue: +r[2], rules: r[3] ? r[3].split(' ') : [], relic: t(r[4], r[5]) }));
export const COUNT = ATLAS.length;

// guardians: name, attack patterns in the order they join in, colours (rock, dark rock, glow), horns: 0 none, 1 horns, 2 crown, 3 fins
export const BOSSES = [
  ['Çekirdek Golemi|核のゴーレム', 'aim ring line', '#8a5a3c', '#3a1c14', '#ffb02e', 0],
  ['Buz Kralı|氷の王', 'line freeze', '#8fc4e8', '#2c5a8c', '#5cf2ff', 2],
  ['Demir Dev|鉄の巨人', 'quake line', '#7d86a6', '#30344c', '#ff7a2a', 1],
  ['Zehir Kraliçesi|毒の女王', 'gas spiral', '#5c8a3a', '#22381c', '#c8ff3a', 2],
  ['Kum Titanı|砂のタイタン', 'grid wind', '#d9a860', '#7c4c22', '#ffe08a', 1],
  ['Derinlerin Efendisi|深海の主', 'ghosts tide', '#2f6a8c', '#10283e', '#3affd8', 3],
  ['Kristal Muhafız|水晶の番人', 'spark ring spiral', '#9a70e0', '#3c2270', '#ff9cf4', 2],
  ['Kızıl Ejder|真紅の竜', 'aim line grid', '#b8322c', '#4c1018', '#ffc23a', 1],
  ['Yıldız Yutan|星を喰らう者', 'ring grid ghosts', '#3a2c6c', '#120c2c', '#b88aff', 3],
  ['Volkanın Ruhu|火山の魂', 'aim ring line spiral grid ghosts', '#4a2020', '#1a0808', '#ff5a1e', 2],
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
  const r = DEEP.returning(i), B = BOSSES[r.body]; return { ...B, id: r.body, star: r.star, look: r.look, skin: r.skin, rock: r.coat[0], dark: r.coat[1], glow: r.glow, name: `${r.title[1]}${B.name}${r.turn}`, moves: movesOf(B.moves, r.star, i) };
}
// one attack more with every star: first the four that only the deep knows, then the ones it never had, in the end two at once
const NEW = ['cross', 'sweep', 'hail', 'vortex'], ALL = ['aim', 'ring', 'line', 'spiral', 'grid', 'freeze', 'quake', 'wind', 'tide', 'gas', 'ghosts', 'spark'];
function movesOf(own, star, i) {
  const more = [], turn = (l, k) => l.map((_, j) => l[(j + k) % l.length]), k = Math.floor(i / 10); more.push(...turn(NEW, k).slice(0, 2), ...turn(ALL.filter(m => !own.includes(m)), k * 5 % 11), ...turn(NEW, k).slice(2));
  const add = more.slice(0, star), list = []; for (let j = 0; j < Math.max(own.length, add.length); j++) { if (own[j]) list.push(own[j]); if (add[j]) list.push(add[j]); } // mixed, so the new ones come early in the fight
   for (let n = star - more.length, j = 0; n > 0 && j < 8; n--, j++) list.push(`${NEW[(k + j) % 4]}+${ALL[(k * 7 + j * 5) % 12]}`); return list;
}
export const relicAt = i => (i < COUNT ? ATLAS[i].relic : i % 10 === 9 ? t(`${bossAt(i).name} Mührü`, `${bossAt(i).name}の紋章`) : t(...DEEP.relicAt(i)));
const STREAK = new Set(['chain', 'stuck', 'volatile', 'ghost', 'meteor']); // done in one go, so they grow more slowly
export const goalOf = i => {
  const r = rulesAt(i), id = r.includes('boss') ? 'boss' : i < COUNT ? r[0] : r[Math.floor(DEEP.dice(i, 5) * r.length)]; if (!id) return { id: '', n: 5, text: t('5 kusursuz kepçe al', 'パーフェクトを5回出す') };
  const [, , text, n] = RULES[id], far = i < COUNT ? i / 100 : 0.7 + 0.6 * DEEP.dice(i, 6), k = Math.round(n * (id === 'combo' || id === 'boss' ? 1 : 1 + far * (STREAK.has(id) ? 0.4 : 0.8))); return { id, n: k, text: text.replace('{n}', k) };
};
