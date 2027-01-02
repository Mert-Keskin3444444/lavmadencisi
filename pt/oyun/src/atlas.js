// The hundred layers: name, ore hue, the rules that make each one play differently, and the relic it hides.
// Below them the mine never ends: deep.js makes a name, a look and a law for every number.
// Both languages stay side by side, so this file is copied to en/ as it is. tools/katman.mjs checks that no two layers share the same rules.
import * as DEEP from './deep.js';
import { ad } from './ad.js';
export const EN = typeof document !== 'undefined' && document.documentElement?.lang !== 'tr';
const t = (tr, en) => (EN ? en : tr);

// what a rule does (shown on arrival and in the atlas) and what its relic asks for; n is filled in per layer
export const RULES = {
  hour: [t('Altın Saat', 'Hora Dourada'), t('Gök altın rengi olunca elle taşıdığın yük 4 kat para eder', 'Quando o céu fica dourado, as cargas que você leva pagam 4x'), t('Altın saatte {n} yük boşalt', 'Descarregue {n} vezes na hora dourada'), 5],
  chain: [t('Zincir Damar', 'Corrente de Veios'), t('Bir damarı bitirince yenisi parlar. Zincir uzadıkça damar daha çok para eder', 'Termine um veio e o próximo acende. Quanto maior a corrente, mais ela paga'), t('{n} halkalı zincir yap', 'Faça uma corrente de {n}'), 4],
  dark: [t('Karanlık', 'Escuridão'), t('Yalnızca kepçenin çevresini görürsün', 'Você só enxerga em volta da caçamba'), t('Karanlıkta {n} damar bul', 'Ache {n} veios no escuro'), 5],
  temper: [t('Sinirli Volkan', 'Pavio Curto'), t('Volkan çok çabuk kızar, her kusursuz kepçe onu yatıştırır', 'O vulcão se irrita rápido, mas cada carga perfeita o acalma'), t('Volkanı {n} kez yatıştır', 'Acalme o vulcão {n} vezes'), 8],
  stuck: [t('Soğumayan Kepçe', 'Sem Refresco'), t('Kepçe havada soğumaz, yalnızca yük boşaltınca soğur', 'A caçamba não esfria no ar, só quando descarrega'), t('Eritmeden art arda {n} yük boşalt', 'Descarregue {n} vezes seguidas sem derreter'), 8],
  runner: [t('Kaçak Sandık', 'Baú Fujão'), t('Sandıklar kaçar, kovala ve üstünü kaz', 'Os baús fogem: corra atrás e cave em cima'), t('{n} kaçak sandık yakala', 'Pegue {n} baús fujões'), 4],
  spark: [t('Yıldırım', 'Raios'), t('Yerinde durursan yıldırım düşer, kazarken gezin', 'Se você parar, cai um raio. Cave sem ficar no mesmo lugar'), t('{n} yıldırımdan kaç', 'Desvie de {n} raios'), 6],
  rain: [t('Cevher Yağmuru', 'Chuva de Minério'), t('Gökten cevher düşer, altına girip kepçeyle yakala', 'Cai minério do céu. Fique embaixo e pegue com a caçamba'), t('Yağan cevheri {n} kez yakala', 'Pegue minério no ar {n} vezes'), 5],
  ice: [t('Buzlu Halat', 'Cabo Gelado'), t('Kepçe kayar ama çok yavaş ısınır', 'A caçamba desliza, mas esquenta bem devagar'), t('Kayarken {n} kusursuz kepçe al', 'Faça {n} cargas perfeitas deslizando'), 6],
  wind: [t('Rüzgâr', 'Vento'), t('Esinti kepçeyi yana iter, karşı koy', 'As rajadas empurram a caçamba, puxe contra elas'), t('Rüzgâr eserken {n} yük boşalt', 'Descarregue {n} vezes durante uma rajada'), 5],
  spring: [t('Serin Pınar', 'Fonte Fresca'), t('Pınarın içinde kepçe ısınmaz, dışında çok ısınır', 'Dentro da fonte a caçamba não esquenta, fora dela esquenta rápido'), t('Pınarda {n} kepçe doldur', 'Encha {n} caçambas na fonte'), 7],
  volatile: [t('Kararsız Cevher', 'Minério Instável'), t('Yük 2 kat para eder ama 7 saniyede patlar', 'As cargas pagam o dobro, mas explodem em 7 segundos'), t('Patlatmadan art arda {n} yük boşalt', 'Descarregue {n} vezes seguidas antes de explodir'), 9],
  hidden: [t('Gizli Sandık', 'Baú Escondido'), t('Sandıklar görünmez, sıcak soğuk oynayarak bul', 'Os baús são invisíveis. Brinque de quente e frio para achar'), t('{n} gizli sandık bul', 'Ache {n} baús escondidos'), 3],
  sleepy: [t('Uykucu Robotlar', 'Robôs Sonolentos'), t('Robotlar uyuyakalır, dolu yük boşaltınca uyanırlar', 'Os robôs cochilam, uma carga cheia os acorda'), t('Robotları {n} kez uyandır', 'Acorde os robôs {n} vezes'), 4],
  light: [t('Gezen Işık', 'Luz Errante'), t('Parlayan damar durmaz, ışığı takip ederek kaz', 'O veio brilhante não para, siga a luz enquanto cava'), t('Işığın altından {n} yük topla', 'Junte {n} cargas debaixo da luz'), 6],
  crust: [t('Sert Kabuk', 'Crosta Dura'), t('Toprak çok sert, kusursuz kepçe kabuğu 8 saniye kırar', 'O chão é duro, uma carga perfeita quebra a crosta por 8 segundos'), t('Kabuğu {n} kez kır', 'Quebre a crosta {n} vezes'), 7],
  solo: [t('Yalnız Usta', 'Por Conta Própria'), t('Robotlar burada çalışmaz, onların payı da senin yüküne eklenir', 'Os robôs não trabalham aqui, então a parte deles vai para as suas cargas'), t('Tek başına {n} dolu yük taşı', 'Leve {n} cargas cheias por conta própria'), 14],
  shift: [t('Robot Vardiyası', 'Turno dos Robôs'), t('Robotlar 4 kat taşır ama bombalar peşlerinde. Devrileni kaldır', 'Os robôs levam 4x, mas as bombas vão atrás deles. Levante os caídos'), t('Devrilen {n} robotu kaldır', 'Levante {n} robôs caídos'), 6],
  row: [t('Gayzer Hattı', 'Linha de Gêiseres'), t('Gayzerler sırayla patlayıp üstüne gelir', 'Os gêiseres estouram um após o outro na sua direção'), t('{n} gayzer hattını vurulmadan atlat', 'Passe por {n} linhas de gêiseres sem levar pancada'), 4],
  gate: [t('Kapaklı Huni', 'Funil com Tampa'), t('Huninin kapağı açılıp kapanır, açıkken boşalt', 'A tampa do funil abre e fecha, descarregue com ela aberta'), t('Kapak açılınca hemen {n} yük boşalt', 'Descarregue {n} vezes logo que ela abrir'), 5],
  pole: [t('Gezgin Mıknatıs', 'Ímã Errante'), t('Bir mıknatıs gezer, kepçeyi de cevheri de çeker', 'Um ímã passeia e puxa a caçamba e o minério'), t('Mıknatısın yanında {n} kepçe doldur', 'Encha {n} caçambas perto do ímã'), 6],
  heavy: [t('Kurşun Cevher', 'Minério de Chumbo'), t('Cevher ağır ama pahalı: kepçe doldukça vinç yavaşlar', 'Minério pesado que paga mais: quanto mais cheia a caçamba, mais lento o guindaste'), t('Ağzına kadar dolu {n} yük taşı', 'Leve {n} cargas cheias até a borda'), 8],
  leak: [t('Delik Kepçe', 'Caçamba Furada'), t('Yük yolda dökülür. Huniye yakın kaz, elini çabuk tut', 'A carga vaza pelo caminho. Cave perto do funil e não demore'), t('Yarıdan fazlası doluyken {n} kez boşalt', 'Descarregue {n} vezes com mais da metade da carga'), 8],
  order: [t('Acil Sipariş', 'Pedido Urgente'), t('Süre dolmadan istenen yükü teslim et, büyük ödül al', 'Entregue as cargas antes do fim do tempo e ganhe um prêmio grande'), t('{n} siparişi yetiştir', 'Complete {n} pedidos'), 3],
  combo: [t('Kombo Ateşi', 'Febre do Combo'), t('Kazanç komboyla büyür ama kombo çabuk söner', 'Os ganhos crescem com o combo, mas ele some rápido'), t('Komboyu {n} yap', 'Chegue a um combo de {n}'), 8],
  gas: [t('Zehirli Gaz', 'Gás Tóxico'), t('Gaz bulutunun içinde kepçe çok hızlı ısınır', 'Dentro da nuvem de gás a caçamba esquenta muito rápido'), t('Gaza hiç girmeden {n} yük boşalt', 'Descarregue {n} cargas sem encostar no gás'), 6],
  tired: [t('Yorgun Toprak', 'Chão Cansado'), t('Aynı yeri kazarsan az çıkar, her yükte yer değiştir', 'Cavar no mesmo lugar rende pouco, mude a cada carga'), t('Kepçeyi {n} kez taze topraktan doldur', 'Encha a caçamba em chão novo {n} vezes'), 9],
  ghost: [t('Lav Ruhu', 'Espírito da Lava'), t('Bir ruh peşine düşer, dokunursa yükünü döker', 'Um espírito persegue você e derruba a carga se encostar'), t('Ruha yakalanmadan art arda {n} yük boşalt', 'Descarregue {n} vezes seguidas sem ser pego'), 6],
  tide: [t('Lav Gelgiti', 'Maré de Lava'), t('Lav yükselince kepçeyi kaldır, yoksa erir', 'Levante a caçamba quando a lava subir, senão ela derrete'), t('Kepçe havadayken {n} gelgit atlat', 'Espere {n} marés com a caçamba no ar'), 4],
  meteor: [t('Meteor Yağmuru', 'Chuva de Meteoros'), t('Meteorlar durmadan düşer, vurdukları yerden cevher saçar', 'Os meteoros não param de cair e espalham minério onde batem'), t('Art arda {n} meteordan kaç', 'Desvie de {n} meteoros seguidos'), 8],
  quake: [t('Deprem', 'Terremoto'), t('Uyarıyı görünce kepçeyi boşalt, yoksa deprem yükünü döker', 'Esvazie a caçamba ao ver o aviso, senão o tremor derruba a carga'), t('Yük dökmeden {n} deprem atlat', 'Passe por {n} tremores sem derrubar a carga'), 4],
};
RULES.boss = [t('Bekçi', 'Guardião'), t('Yığın azalınca bekçi uyanır. Huniye boşalttığın her yük ona gülle gibi çarpar', 'O guardião acorda quando o monte fica baixo. Cada carga que você descarrega o atinge como uma bala de canhão'), t('Bekçiyi yen', 'Derrote o guardião'), 1];

export const REGIONS = ['Volkanın Kapısı|Portal do Vulcão', 'Donmuş Ateş|Fogo Congelado', 'Makine Şehri|Cidade das Máquinas', 'Zehir Ormanı|Floresta do Veneno', 'Kum Diyarı|Terra da Areia', 'Lav Okyanusu|Oceano de Lava', 'Kristal Saraylar|Palácios de Cristal', 'Kızıl Savaş|Guerra Carmesim', 'Yıldızların Altı|Sob as Estrelas', 'Her Şeyin Sonu|O Fim de Tudo'].map(s => t(...s.split('|')));

// name TR | name EN | hue of the ore | rules | relic TR | relic EN
const ROWS = `
Bakır Yatağı|Leito de Cobre|.06||Paslı Kazma|Picareta Enferrujada
Altın Damarı|Veio de Ouro|.12|hour|Cep Saati|Relógio de Bolso
Elmas Mağarası|Caverna de Diamante|.54|chain|Elmas Halka|Elo de Diamante
Obsidyen Krateri|Cratera de Obsidiana|.73|dark|Gece Lambası|Abajur
Volkanın Kalbi|Coração do Vulcão|.87|temper|Taş Kalp|Coração de Pedra
Yakut Fırını|Fornalha de Rubi|.98|stuck|Yakut Maşa|Tenaz de Rubi
Zümrüt Bahçesi|Jardim de Esmeralda|.41|runner|Altın Ayakkabı|Sapato de Ouro
Fırtına Kuyusu|Poço da Tempestade|.63|spark|Paratoner|Para-Raios
Yıldız Madeni|Mina das Estrelas|.7|rain|Kayan Yıldız|Estrela Cadente
Dünyanın Çekirdeği|Núcleo da Terra|.1|boss|Çekirdek Anahtarı|Chave do Núcleo
Buzlu Kubbe|Cúpula de Gelo|.52|ice|Buz Pateni|Patim de Gelo
Rüzgâr Boğazı|Estreito dos Ventos|.48|wind|Rüzgâr Gülü|Cata-Vento
Serin Pınar|Fonte Fresca|.5|spring|Kristal Bardak|Copo de Cristal
Cam Köprüler|Pontes de Vidro|.57|volatile|Cam Kum Saati|Ampulheta de Vidro
Kar Mağarası|Caverna de Neve|.6|hidden|Eski Harita|Mapa Antigo
Donmuş Dişliler|Engrenagens Congeladas|.55|sleepy|Çalar Saat|Despertador
Kutup Işığı|Aurora Boreal|.38|light|Işık Kavanozu|Pote de Luz
Buzul Çatlağı|Fenda da Geleira|.58|crust|Buz Kıracağı|Picador de Gelo
Aytaşı Ocağı|Pedreira da Lua|.66|solo|Aytaşı|Pedra da Lua
Buz Kralının Tahtı|Trono do Rei do Gelo|.53|ice boss|Buz Tacı|Coroa de Gelo
Paslı Fabrika|Fábrica Enferrujada|.04|shift|İlk Robotun Eli|Mão do Primeiro Robô
Buhar Hattı|Linha do Vapor|.02|row|Tren Düdüğü|Apito de Trem
Bakır Ciğer|Pulmão de Cobre|.07|gate|Körük|Fole
Mıknatıs Kulesi|Torre do Ímã|.95|pole|Pusula|Bússola
Kurşun Deposu|Depósito de Chumbo|.68|heavy|Kurşun Külçe|Lingote de Chumbo
Delik Kazan|Caldeira Furada|.09|leak|Yamalı Kova|Balde Remendado
Sipariş Hangarı|Hangar dos Pedidos|.14|order|Mühürlü Kutu|Caixa Lacrada
Çekiç Tezgâhı|Bancada do Martelo|.99|combo|Ritim Çekici|Martelo do Ritmo
Saat Kulesi|Torre do Relógio|.11|hour gate|Kule Zili|Sino da Torre
Demir Devin Garajı|Garagem do Gigante de Ferro|.03|heavy boss|Demir Yumruk|Punho de Ferro
Mantar Ormanı|Floresta dos Cogumelos|.32|gas|Gaz Maskesi|Máscara de Gás
Yorgun Tarla|Campo Cansado|.18|tired|Gümüş Tohum|Semente de Prata
Hayalet Bataklığı|Pântano Fantasma|.44|ghost|Ruh Feneri|Lanterna dos Espíritos
Sarmaşık Tüneli|Túnel dos Cipós|.35|wind gas|Sarmaşık Halat|Corda de Cipó
Ateşböceği Vadisi|Vale dos Vaga-Lumes|.2|dark light|Ateşböceği|Vaga-Lume
Zehirli Göl|Lago Venenoso|.28|tide|Kurbağa Heykeli|Estátua de Sapo
Kök Labirenti|Labirinto de Raízes|.08|hidden tired|Kök Anahtar|Chave de Raiz
Bal Peteği|Favo de Mel|.13|chain stuck|Bal Kavanozu|Pote de Mel
Fısıltı Korusu|Bosque dos Sussurros|.4|runner ghost|Orman Flütü|Flauta da Floresta
Zehir Kraliçesinin Yuvası|Ninho da Rainha do Veneno|.3|gas boss|Zehirli İğne|Ferrão Venenoso
Meteor Çölü|Deserto dos Meteoros|.05|meteor|Meteor Parçası|Lasca de Meteoro
Deprem Yaylası|Planalto dos Tremores|.1|quake|Eski Terazi|Balança Antiga
Kum Fırtınası|Tempestade de Areia|.12|wind tired|Çöl Gözlüğü|Óculos do Deserto
Serap Vahası|Oásis da Miragem|.46|spring hidden|Serap Aynası|Espelho da Miragem
Akrep Geçidi|Passo do Escorpião|.0|spark leak|Altın Akrep|Escorpião de Ouro
Firavunun Kasası|Cofre do Faraó|.14|runner volatile|Firavun Maskesi|Máscara do Faraó
Güneş Saati|Relógio de Sol|.11|hour stuck|Güneş Diski|Disco do Sol
Kervan Yolu|Rota das Caravanas|.07|order heavy|Deve Çanı|Sino de Camelo
Yıldız Yağmuru|Chuva de Estrelas|.69|rain meteor|Yıldız Tozu|Pó de Estrela
Kum Titanının Çukuru|Fosso do Titã da Areia|.09|quake boss|Titanın Dişi|Dente do Titã
Mercan Kayalığı|Recife de Coral|.97|tide chain|Mercan Kolye|Colar de Coral
İnci Yatağı|Leito de Pérolas|.85|rain gate|Kara İnci|Pérola Negra
Batık Gemi|Navio Naufragado|.51|hidden tide|Kaptan Dürbünü|Luneta do Capitão
Girdap Çukuru|Fosso do Redemoinho|.56|pole ice|Girdap Şişesi|Redemoinho na Garrafa
Derin Karanlık|Escuridão Profunda|.65|dark ghost|Fener Balığı|Peixe-Pescador
Medcezir Kapısı|Portão das Marés|.49|tide gate|Ay Takvimi|Calendário da Lua
Denizanası Bahçesi|Jardim das Águas-Vivas|.8|spark light|Cam Denizanası|Água-Viva de Vidro
Balina Mezarlığı|Cemitério das Baleias|.61|heavy combo|Balina Kemiği|Osso de Baleia
Tuz Kristali|Cristal de Sal|.92|crust volatile|Tuz Küresi|Globo de Sal
Derinlerin Ağzı|Boca das Profundezas|.53|tide boss|Dev Ahtapot Kolu|Tentáculo Gigante
Ametist Salonu|Salão de Ametista|.77|chain combo|Ametist Piyano|Piano de Ametista
Ayna Sarayı|Palácio dos Espelhos|.55|light pole|Kırık Ayna|Espelho Quebrado
Prizma Kuyusu|Poço do Prisma|.9|hour chain|Prizma|Prisma
Cam Fırtınası|Tempestade de Vidro|.47|wind volatile|Cam Kuş|Pássaro de Vidro
Opal Merdiven|Escadaria de Opala|.82|ice order|Opal Basamak|Degrau de Opala
Yankı Odası|Câmara do Eco|.71|quake temper|Diyapazon|Diapasão
Neon Damarlar|Veios de Neon|.88|light hour|Neon Tüp|Tubo de Neon
Kırılgan Köprü|Ponte Frágil|.59|leak wind|Cam Civata|Parafuso de Vidro
Safir Kubbe|Cúpula de Safira|.62|solo spark|Safir Göz|Olho de Safira
Kristal Muhafızın Salonu|Salão do Guardião de Cristal|.75|spark boss|Kristal Kalkan|Escudo de Cristal
Kül Ovası|Planície das Cinzas|.03|meteor gas|Kül Vazosu|Vaso de Cinzas
Demirci Ocağı|Forja do Ferreiro|.06|crust stuck|Usta Örsü|Bigorna do Mestre
Barut Deposu|Paiol de Pólvora|.01|meteor volatile|Fitilli Fıçı|Barril com Pavio
Zincir Zindanı|Masmorra das Correntes|.7|sleepy gate|Pranga|Grilhão
Kızıl Arena|Arena Carmesim|.98|temper combo|Arena Miğferi|Elmo da Arena
Lav Şelalesi|Cachoeira de Lava|.04|tide row|Taş Kayık|Barco de Pedra
İsyan Tüneli|Túnel da Revolta|.94|sleepy quake|Yırtık Sancak|Estandarte Rasgado
Kantaşı|Pedra de Sangue|.0|heavy ghost|Kantaşı Yüzük|Anel de Pedra de Sangue
Ejder Yuvası|Covil do Dragão|.05|row ghost|Ejder Yumurtası|Ovo de Dragão
Kızıl Ejder|O Dragão Carmesim|.99|row boss|Ejder Pulu|Escama de Dragão
Yerçekimsiz Boşluk|Vazio sem Gravidade|.67|ice rain pole|Uzay Botu|Bota Espacial
Kara Delik|Buraco Negro|.76|pole heavy dark|Olay Ufku|Horizonte de Eventos
Kuyruklu Yıldız|Cometa|.5|meteor light spark|Kuyruklu Yıldız Buzu|Gelo de Cometa
Uydu Fabrikası|Fábrica de Satélites|.57|shift order quake|Uydu Çanağı|Antena de Satélite
Nebula Bahçesi|Jardim da Nebulosa|.86|gas rain chain|Nebula Çiçeği|Flor da Nebulosa
Pulsar|Pulsar|.6|hour spark tide|Pulsar Kalbi|Núcleo de Pulsar
Asteroit Kuşağı|Cinturão de Asteroides|.08|meteor wind crust|Asteroit Kemeri|Fivela de Asteroide
Solucan Deliği|Buraco de Minhoca|.79|hidden runner pole|Portal Taşı|Pedra do Portal
Süpernova|Supernova|.12|temper stuck hour|Süpernova Külü|Cinza de Supernova
Yıldız Yutan|O Devorador de Estrelas|.73|pole boss|Yutulan Güneş|Sol Engolido
Zamanın Başı|Aurora do Tempo|.15|gate volatile chain|İlk Saniye|O Primeiro Segundo
Unutulmuş Tanrılar|Deuses Esquecidos|.81|dark hidden ghost|Tanrı Maskesi|Máscara de um Deus
Kader Çarkı|Roda do Destino|.93|order combo hour|Kader Zarı|Dado do Destino
Bitmeyen Merdiven|Escada sem Fim|.45|tired heavy wind|Son Basamak|Último Degrau
Gölge Krallığı|Reino das Sombras|.72|dark spark tide|Gölge Pelerin|Manto das Sombras
Ruhlar Ocağı|Lareira dos Espíritos|.42|ghost leak crust|Ruh Ateşi|Fogo dos Espíritos
Altın Cehennem|Inferno Dourado|.13|solo meteor stuck|Altın Boynuz|Chifre de Ouro
Kaos Fırtınası|Tempestade do Caos|.91|wind quake row|Kaos Küresi|Orbe do Caos
Son Kapı|A Última Porta|.64|spring tired runner|Son Anahtar|A Última Chave
Volkanın Ruhu|Espírito do Vulcão|.02|temper boss|Volkanın Ruhu|Alma do Vulcão`.trim().split('\n').map(r => r.split('|'));
export const ATLAS = ROWS.map(r => ({ name: t(r[0], r[1]), hue: +r[2], rules: r[3] ? r[3].split(' ') : [], relic: t(r[4], r[5]) }));
export const COUNT = ATLAS.length;

// guardians: name, attack patterns in the order they join in, colours (rock, dark rock, glow), horns: 0 none, 1 horns, 2 crown, 3 fins
export const BOSSES = [
  ['Çekirdek Golemi|Golem do Núcleo', 'aim ring line', '#8a5a3c', '#3a1c14', '#ffb02e', 0],
  ['Buz Kralı|Rei do Gelo', 'line freeze', '#8fc4e8', '#2c5a8c', '#5cf2ff', 2],
  ['Demir Dev|Gigante de Ferro', 'quake line', '#7d86a6', '#30344c', '#ff7a2a', 1],
  ['Zehir Kraliçesi|Rainha do Veneno', 'gas spiral', '#5c8a3a', '#22381c', '#c8ff3a', 2],
  ['Kum Titanı|Titã da Areia', 'grid wind', '#d9a860', '#7c4c22', '#ffe08a', 1],
  ['Derinlerin Efendisi|Senhor das Profundezas', 'ghosts tide', '#2f6a8c', '#10283e', '#3affd8', 3],
  ['Kristal Muhafız|Guardião de Cristal', 'spark ring spiral', '#9a70e0', '#3c2270', '#ff9cf4', 2],
  ['Kızıl Ejder|Dragão Carmesim', 'aim line grid', '#b8322c', '#4c1018', '#ffc23a', 1],
  ['Yıldız Yutan|Devorador de Estrelas', 'ring grid ghosts', '#3a2c6c', '#120c2c', '#b88aff', 3],
  ['Volkanın Ruhu|Espírito do Vulcão', 'aim ring line spiral grid ghosts', '#4a2020', '#1a0808', '#ff5a1e', 2],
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
  const r = DEEP.returning(i), B = BOSSES[r.body]; return { ...B, id: r.body, star: r.star, look: r.look, skin: r.skin, rock: r.coat[0], dark: r.coat[1], glow: r.glow, name: `${ad(B.name + (r.body === 3 ? '*' : ''), r.title[1])}${r.turn}`, moves: movesOf(B.moves, r.star, i) };
}
// one attack more with every star: first the four that only the deep knows, then the ones it never had, in the end two at once
const NEW = ['cross', 'sweep', 'hail', 'vortex'], ALL = ['aim', 'ring', 'line', 'spiral', 'grid', 'freeze', 'quake', 'wind', 'tide', 'gas', 'ghosts', 'spark'];
function movesOf(own, star, i) {
  const more = [], turn = (l, k) => l.map((_, j) => l[(j + k) % l.length]), k = Math.floor(i / 10); more.push(...turn(NEW, k).slice(0, 2), ...turn(ALL.filter(m => !own.includes(m)), k * 5 % 11), ...turn(NEW, k).slice(2));
  const add = more.slice(0, star), list = []; for (let j = 0; j < Math.max(own.length, add.length); j++) { if (own[j]) list.push(own[j]); if (add[j]) list.push(add[j]); } // mixed, so the new ones come early in the fight
   for (let n = star - more.length, j = 0; n > 0 && j < 8; n--, j++) list.push(`${NEW[(k + j) % 4]}+${ALL[(k * 7 + j * 5) % 12]}`); return list;
}
export const relicAt = i => (i < COUNT ? ATLAS[i].relic : i % 10 === 9 ? t(`${bossAt(i).name} Mührü`, `Selo: ${bossAt(i).name}`) : t(...DEEP.relicAt(i)));
const STREAK = new Set(['chain', 'stuck', 'volatile', 'ghost', 'meteor']); // done in one go, so they grow more slowly
export const goalOf = i => {
  const r = rulesAt(i), id = r.includes('boss') ? 'boss' : i < COUNT ? r[0] : r[Math.floor(DEEP.dice(i, 5) * r.length)]; if (!id) return { id: '', n: 5, text: t('5 kusursuz kepçe al', 'Faça 5 cargas perfeitas') };
  const [, , text, n] = RULES[id], far = i < COUNT ? i / 100 : 0.7 + 0.6 * DEEP.dice(i, 6), k = Math.round(n * (id === 'combo' || id === 'boss' ? 1 : 1 + far * (STREAK.has(id) ? 0.4 : 0.8))); return { id, n: k, text: text.replace('{n}', k) };
};
