// Everything below layer 100, made from the number alone: no table ends here, and every player sees the same mine.
// Ten layers form a zone (k = 0 for layers 101-110). A zone has a name, two families of scenery that get mixed, a colour, a material, a sky, a lake, weather and a law.
// Pure numbers and words, no drawing: atlas.js turns it into texts and rules, world/themes.js and world/regions/deep.js into pictures.
// Both languages stand side by side as 'TR|EN', so this file is copied to en/ as it is.
import { skyOf } from './evren.js';
import { ad } from './ad.js';
export const FROM = 100;
// a random number in 0..1 that always comes out the same for the same number; s picks another series
export const dice = (n, s = 0) => { let a = Math.imul((n % 4294967296) ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(Math.floor(n / 4294967296) + s * 7919 + 1, 0xc2b2ae35); a ^= a >>> 15; a = Math.imul(a, 0x2c1b3c6d); a ^= a >>> 12; a = Math.imul(a, 0x297a2d39); a ^= a >>> 15; return (a >>> 0) / 4294967296; };
const mod = (a, n) => ((a % n) + n) % n;
const ROMAN = [[1000, 'M'], [900, 'CM'], [500, 'D'], [400, 'CD'], [100, 'C'], [90, 'XC'], [50, 'L'], [40, 'XL'], [10, 'X'], [9, 'IX'], [5, 'V'], [4, 'IV'], [1, 'I']];
export const roman = n => { if (n > 3999) return String(n); let s = ''; for (const [v, r] of ROMAN) while (n >= v) { s += r; n -= v; } return s; };
const L = s => s.trim().split(/\s*,\s*|\n/).map(x => x.trim()).filter(Boolean);
const join = (a, b, turn) => { const [x, y] = a.split('|'), [p, q] = b.split('|'), n = turn > 0 ? ' ' + roman(turn + 1) : ''; return [`${x} ${p}${n}`, `${ad(q, y)}${n}`]; };

// What colours a zone: name, hue of its air and light, what its things are made of (world/regions/skin.js), how strong the colours are.
// own = as built, only turned to another hue | gem = cut stone | metal | pale = marble and ivory | neon = black with burning seams | ember = glows from below | cover = something lies on top | ghost = see-through pale light | duo = two colours only | rain = all colours at once
const COLOURS = `
Elektrik|Elétrico/a .56 neon 1
Bal Sızan|de Mel .11 cover 1
Lavanta|Lavanda .73 pale .8
Sisli|Enevoado/a .38 ghost .55
Mavi Alevli|de Chama Azul .58 ember 1
Gümüş|de Prata .57 metal .3
Fildişi|de Marfim .1 pale .7
Mor|Violeta .8 duo 1
Akuamarin|Água-Marinha .52 gem .9
Pırıltılı|Cintilante .7 cover 1
Kor|de Brasa .03 ember 1
Şeker|de Açúcar .9 pale 1
Neon|Neon .5 neon 1
Topaz|de Topázio .135 gem 1
Gökkuşağı|Arco-Íris .7 rain 1
Çiçekli|Florido/a .93 cover 1
Tropik|Tropical .46 own 1.1
Safir|de Safira .61 gem 1
Alevli|em Chamas .07 ember 1
Lazer|Laser .92 neon 1
Yeşim|de Jade .43 metal .9
Ametist|de Ametista .77 gem 1
Lacivert|Azul-Marinho .64 duo 1
Karlı|Nevado/a .55 cover .8
Pembe Altın|Ouro Rosa .98 metal .8
Kehribar|de Âmbar .1 gem 1
Obsidyen|de Obsidiana .75 neon 1
Yosunlu|Musgoso/a .3 cover .9
Mehtaplı|Enluarado/a .63 ghost .8
Günbatımı|do Pôr do Sol .04 own 1
Mermer|de Mármore .58 pale .4
Zehirli|Venenoso/a .27 neon 1
Sonbahar|de Outono .08 own 1
Mor Alevli|de Chama Violeta .79 ember 1
Hayalet|Fantasma .46 ghost .7
Porselen|de Porcelana .62 pale .7
Bronz|de Bronze .07 metal .85
Kızıl|Carmesim .99 duo 1
Turkuaz|Turquesa .48 gem 1
Çelik|de Aço .6 metal .45
Küllü|de Cinzas .05 cover .35
Yakut|de Rubi .97 gem 1
Nane|de Menta .44 pale .8
Gece Yarısı|da Meia-Noite .65 neon 1
Altın|Dourado/a .125 metal 1
Şafak|da Aurora .95 own 1
Zümrüt|de Esmeralda .4 gem 1`.trim().split('\n').map(s => { const m = /^(.+?) (\.\d+) (\w+) ([\d.]+)$/.exec(s); return { name: m[1], hue: +m[2], skin: m[3], sat: +m[4] }; });

// The nineteen families of scenery (order of world/regions/scenes.js): three names for a zone, then nine places in it and the arena of its guardian.
const PLACES = `
Devler Geçidi|Passo dos Gigantes, Dev Ocağı|Oficina dos Titãs*, Uyuyan Dev Yurdu|Lar do Gigante Adormecido; Dev Yumruğu|Punho do Gigante, Raylı Geçit|Passo dos Trilhos, Maden Köprüsü|Ponte da Mina*, Boru Hattı|Tubulação*, Dev Omzu|Ombro do Gigante, Vagon Durağı|Parada dos Vagões*, Perçin Duvarı|Muro de Rebites, Uyku Odası|Salão do Sono, Dişli Çukuru|Poço das Engrenagens, Dev Arenası|Arena dos Gigantes*
Ejder İni|Covil do Dragão, Ejder Hazinesi|Tesouro do Dragão, Ejder Sarayı|Palácio do Dragão; Sikke Tepesi|Colina das Moedas*, Ejder Yuvası|Ninho do Dragão, Pul Yolu|Estrada das Escamas*, Hazine Odası|Sala do Tesouro*, Taç Kasası|Cofre da Coroa, Sikke Nehri|Rio de Moedas, Ejder Boynuzu|Chifre do Dragão, Mücevher Kuyusu|Poço das Joias, Kasa Kapısı|Porta do Cofre*, Ejder Arenası|Arena do Dragão*
Prizma Mağarası|Caverna do Prisma*, Işık Vadisi|Vale da Luz, Kristal Gölü|Lago de Cristal; Prizma Köprüsü|Ponte do Prisma*, Işık Şelalesi|Cascata de Luz*, Elmas Kovan|Colmeia de Diamante*, Işık Kapısı|Portal da Luz, Kristal Ormanı|Bosque de Cristal, Ayna Gölü|Lago Espelhado, Cam Dikitler|Torre de Vidro*, Parıltı Kuyusu|Poço do Brilho, Işın Bahçesi|Jardim dos Raios, Prizma Arenası|Arena do Prisma*
Ruhlar Bataklığı|Pântano dos Espíritos, Kuru Kafa Vadisi|Vale das Caveiras, Cadı Diyarı|Terra das Bruxas*; Fener Yolu|Estrada das Lanternas*, Kafatası Kayası|Rocha da Caveira*, Bataklık Köprüsü|Ponte do Pântano*, Fısıltı Kapısı|Portal dos Sussurros, Kemik Merdiven|Escada de Ossos*, Dikenli Çalılık|Moita de Espinhos*, Cadı Kazanı|Caldeirão da Bruxa, Yarasa Kovuğu|Toca dos Morcegos*, Mum Tepesi|Colina das Velas*, Ruh Arenası|Arena dos Espíritos*
Kalp Odası|Câmara do Coração*, Kök Labirenti|Labirinto de Raízes, Nabız Kuyusu|Poço do Pulso; Atan Duvar|Parede Pulsante*, Kök Köprüsü|Ponte de Raízes*, Damar Geçidi|Passagem dos Veios*, Nabız Odası|Sala do Pulso*, Gül Kovuğu|Gruta das Rosas*, Sarmaşık Perdesi|Cortina de Cipós*, Can Pınarı|Fonte da Vida*, Taç Yaprağı|Salão das Pétalas, Kalp Kapısı|Portal do Coração, Kalp Arenası|Arena do Coração*
Demirci Ocağı|Forja do Ferreiro*, Örs Tapınağı|Templo da Bigorna, Fırın Kenti|Cidade das Fornalhas*; Örs Tepesi|Colina da Bigorna*, Çekiç Meydanı|Praça do Martelo*, Körük Odası|Sala dos Foles*, Kıvılcım Yolu|Estrada das Faíscas*, Döküm Havuzu|Tanque de Fundição, Zincir Kuyusu|Poço das Correntes, Kılıç Duvarı|Muro das Espadas, Baca Tepesi|Colina das Chaminés*, Maşa Geçidi|Passo da Tenaz, Örs Arenası|Arena da Bigorna*
Değirmen Vadisi|Vale dos Moinhos, Bahar Köyü|Vila da Primavera*, Masal Bahçesi|Jardim dos Contos; Yel Değirmeni|Moinho de Vento, Arı Kovanı|Colmeia*, Çiçek Yamacı|Encosta das Flores*, Ahşap Köprü|Ponte de Madeira*, Elma Bahçesi|Pomar de Maçãs, Kelebek Çayırı|Campina das Borboletas*, Pınar Başı|Nascente*, Korkuluk Tarlası|Campo do Espantalho, Köy Meydanı|Praça da Vila*, Bahar Arenası|Arena da Primavera*
Fırtına Limanı|Porto da Tempestade, Batık Gemi Koyu|Baía do Naufrágio*, Korsan Adası|Ilha dos Piratas*; Fener Burnu|Ponta do Farol*, Gemi Direği|Mastro do Navio, Dalgakıran|Quebra-Mar, Şimşek Kulesi|Torre dos Raios*, Halat Köprüsü|Ponte de Cordas*, Girdap Ağzı|Boca do Redemoinho*, Çapa Mezarlığı|Cemitério das Âncoras, Yağmur Kapısı|Portal da Chuva, Martı Kayası|Rocha da Gaivota*, Fırtına Arenası|Arena da Tempestade*
Rüya Gökleri|Céu dos Sonhos, Ay Bahçesi|Jardim da Lua, Yıldız Beşiği|Berço das Estrelas; Ay Salıncağı|Balanço da Lua, Yıldız Merdiveni|Escada das Estrelas*, Bulut Köprüsü|Ponte das Nuvens*, Uyku Tepesi|Colina do Sono*, Rüya Balonu|Balão dos Sonhos, Kuyruklu Yol|Estrada dos Cometas*, Gece Bahçesi|Jardim da Noite, Dilek Kuyusu|Poço dos Desejos, Gezegen Yuvası|Ninho dos Planetas, Ay Arenası|Arena da Lua*
Güneş Çekirdeği|Núcleo do Sol, Küre Odası|Salão das Esferas, Ateş Yörüngesi|Órbita de Fogo*; Alev Halkası|Anel de Chamas, Güneş Kapısı|Portal do Sol, Erimiş Basamak|Degrau Derretido, Kor Küresi|Esfera de Brasa*, Magma Damarı|Veio de Magma, Çekirdek Kabuğu|Casca do Núcleo*, Yanardağ Dibi|Fundo do Vulcão, Ateş Çarkı|Roda de Fogo*, Işık Çatlağı|Fenda de Luz*, Güneş Arenası|Arena do Sol*
Mamut Ovası|Planície dos Mamutes*, Buzul Vadisi|Vale das Geleiras, Penguen Koyu|Enseada dos Pinguins*; Mamut Geçidi|Passo do Mamute, Buz Kulübesi|Iglu, Donmuş Şelale|Cascata Congelada*, Çam Yamacı|Encosta dos Pinheiros*, Penguen Yurdu|Colônia dos Pinguins*, Kutup Işığı|Luz Polar*, Buzul Çatlağı|Fenda da Geleira*, Kar Tüneli|Túnel de Neve, Kızak Yolu|Pista de Trenó*, Buz Arenası|Arena do Gelo*
Çark Kenti|Cidade das Engrenagens*, Makine Kalesi|Fortaleza das Máquinas*, Buhar Fabrikası|Fábrica de Vapor*; Dişli Köprüsü|Ponte das Engrenagens*, Piston Sokağı|Rua dos Pistões*, Baca Ormanı|Floresta de Chaminés*, Hurda Dağı|Montanha de Sucata*, Buhar Kulesi|Torre de Vapor*, Vida Merdiveni|Escada de Parafusos*, Kablo Ağı|Teia de Cabos*, Montaj Hattı|Linha de Montagem*, Tabela Sokağı|Rua dos Letreiros*, Makine Arenası|Arena das Máquinas*
Mantar Ormanı|Floresta dos Cogumelos*, Kurbağa Vadisi|Vale dos Sapos, Peri Korusu|Bosque das Fadas; Mantar Kulübe|Cabana de Cogumelo*, Spor Bulutu|Nuvem de Esporos*, Sarmaşık Köprü|Ponte de Cipós*, Kurbağa Göleti|Lagoa dos Sapos*, Peri Halkası|Roda das Fadas*, Ateş Böceği Yolu|Trilha dos Vaga-Lumes*, Balçık Deresi|Riacho de Gosma, Kök Kapısı|Portal das Raízes, Yosun Yatağı|Cama de Musgo*, Orman Arenası|Arena da Floresta*
Piramit Çölü|Deserto das Pirâmides, Vaha Geçidi|Passo do Oásis, Firavun Vadisi|Vale do Faraó; Kum Merdiveni|Escada de Areia*, Kum Şehri|Cidade de Areia*, Sfenks Kapısı|Portal da Esfinge, Serap Gölü|Lago da Miragem, Deve Yolu|Estrada dos Camelos*, Akrep Kuyusu|Poço do Escorpião, Firavun Odası|Sala do Faraó*, Palmiye Vahası|Oásis das Palmeiras, Güneş Saati|Relógio de Sol, Kum Arenası|Arena de Areia*
Mercan Körfezi|Baía dos Corais*, Denizaltı Kenti|Cidade Submarina*, İnci Resifi|Recife das Pérolas; Mercan Köprüsü|Ponte de Coral*, İnci Yatağı|Leito de Pérolas, Balina Geçidi|Passagem das Baleias*, Denizanası Bahçesi|Jardim das Águas-Vivas, Batık Saray|Palácio Submerso, Yosun Perdesi|Cortina de Algas*, Kabuk Kapısı|Portal da Concha, Köpük Kuyusu|Poço das Bolhas, Denizatı Yolu|Estrada dos Cavalos-Marinhos*, Okyanus Arenası|Arena do Oceano*
Kristal Şatosu|Castelo de Cristal, Kule Bahçesi|Jardim das Torres, Ayna Sarayı|Palácio dos Espelhos; Kule Köprüsü|Ponte da Torre*, Taht Odası|Sala do Trono*, Ayna Koridoru|Corredor dos Espelhos, Balo Salonu|Salão de Baile, Kristal Merdiven|Escada de Cristal*, Cam Bahçe|Jardim de Vidro, Kale Kapısı|Portão do Castelo, Vitray Pencere|Janela de Vitral*, Sancak Kulesi|Torre do Estandarte*, Saray Arenası|Arena do Palácio*
Savaş Meydanı|Campo de Batalha, Kuşatma Kalesi|Fortaleza do Cerco*, Sancak Tepesi|Colina do Estandarte*; Mancınık Tepesi|Colina da Catapulta*, Siper Hattı|Linha das Trincheiras*, Kılıç Tarlası|Campo das Espadas, Davul Geçidi|Passo dos Tambores, Yıkık Köprü|Ponte em Ruínas*, Kalkan Duvarı|Muralha de Escudos*, Boru Kulesi|Torre da Trombeta*, Okçu Kulesi|Torre dos Arqueiros*, Bayrak Tepesi|Colina da Bandeira*, Savaş Arenası|Arena da Guerra*
Uzay İstasyonu|Estação Espacial*, Göktaşı Kuşağı|Cinturão de Asteroides, Kuyruklu Yıldız Limanı|Porto dos Cometas; Uydu Limanı|Porto dos Satélites, Roket Rampası|Rampa de Foguetes*, Yerçekimi Kuyusu|Poço da Gravidade, Meteor Tarlası|Campo de Meteoros, Halka Köprüsü|Ponte do Anel*, Kara Delik Ağzı|Boca do Buraco Negro*, Yıldız Gemisi|Nave Estelar*, Işınlanma Odası|Sala de Teleporte*, Uzay Bahçesi|Jardim Espacial, Yıldız Arenası|Arena das Estrelas*
Maskeler Tapınağı|Templo das Máscaras, Taş Yüz Sarayı|Palácio das Faces de Pedra, Kahinler Diyarı|Terra dos Oráculos*; Taş Maske|Máscara de Pedra*, Sütun Ormanı|Floresta de Colunas*, Mühür Kapısı|Portal do Selo, Adak Havuzu|Tanque das Oferendas, Güneş Sunağı|Altar do Sol, Yazıt Duvarı|Muro das Runas, Tapınak Basamağı|Degrau do Templo, Kubbe Altı|Salão da Cúpula, Kehanet Odası|Sala do Oráculo*, Tapınak Arenası|Arena do Templo*`.trim().split('\n').map(r => r.split(';').map(L));
const KINDS = L(`Kayıp|Perdido/a, Kadim|Ancestral, Fısıldayan|Sussurrante, Unutulmuş|Esquecido/a, Sessiz|Silencioso/a, Gizli|Oculto/a, Parlak|Reluzente, Titreyen|Trêmulo/a, Sonsuz|Infinito/a, Uğultulu|Uivante, Yanık|Chamuscado/a, Solgun|Pálido/a, Lanetli|Amaldiçoado/a, Büyülü|Encantado/a, Uçan|Flutuante, Dönen|Giratório/a, Çatlak|Rachado/a, Devrik|Tombado/a, Öfkeli|Enfurecido/a, Uykulu|Sonolento/a, Şarkı Söyleyen|Cantante, Puslu|Nebuloso/a, Derin|Profundo/a, Yankılı|Ecoante, Zincirli|Acorrentado/a, Mühürlü|Selado/a, Çökük|Afundado/a, Işıltılı|Resplandecente, Tozlu|Empoeirado/a, Islak|Encharcado/a, Sivri|Pontiagudo/a, Eğri|Torto/a, Baş Aşağı|Invertido/a, İkiz|Gêmeo/a, Yalnız|Solitário/a, Karanlık|Sombrio/a, Ak|Branco/a, Son|Final, İlk|Inicial, Yasak|Proibido/a, Görkemli|Grandioso/a, Vahşi|Selvagem, Paslı|Enferrujado/a, Gömülü|Enterrado/a, Kırık|Quebrado/a, Bekleyen|Paciente, Koca|Enorme`);
const STUFF = L(`Yakut|de Rubi, Zümrüt|de Esmeralda, Safir|de Safira, Ametist|de Ametista, Topaz|de Topázio, Opal|de Opala, Kehribar|de Âmbar, Yeşim|de Jade, Obsidyen|de Obsidiana, Sedef|de Nácar, Altın|de Ouro, Gümüş|de Prata, Bakır|de Cobre, Bronz|de Bronze, Çelik|de Aço, Kristal|de Cristal, Cam|de Vidro, Mermer|de Mármore, Fildişi|de Marfim, Kemik|de Osso, Ay Taşı|de Pedra da Lua, Güneş Taşı|de Pedra do Sol, Yıldız Tozu|de Poeira Estelar, Mercan|de Coral, İnci|de Pérola, Lav Taşı|de Pedra de Lava, Buz|de Gelo, Granit|de Granito, Elmas|de Diamante, Gölge|de Sombra, Rüya|de Sonho`);
const THINGS = L(`Pusula|Bússola*, Fener|Lanterna*, Kupa|Taça*, Kılıç|Espada*, Taç|Coroa*, Yüzük|Anel, Anahtar|Chave*, Tılsım|Talismã, Boynuz|Chifre, Maske|Máscara*, Davul|Tambor, Flüt|Flauta*, Kum Saati|Ampulheta*, Harita|Mapa, Kalkan|Escudo, Miğfer|Elmo, Asa|Cajado, Çan|Sino, Ayna|Espelho, Tüy|Pena*, Yumurta|Ovo, Küre|Orbe, Kolye|Colar, Zar|Dado, Satranç Atı|Cavalo de Xadrez, Kazma|Picareta*, Çekiç|Martelo, Dişli|Engrenagem*, Kalp|Coração, Göz|Olho, Kitap|Livro, Tohum|Semente*, Deniz Kabuğu|Concha*, Ok|Flecha*, Eldiven|Luva*, Çizme|Bota*, Dürbün|Luneta*, Müzik Kutusu|Caixinha de Música*, Uçurtma|Pipa*, Heykelcik|Estatueta*, Şamdan|Castiçal`);

// The law of a zone: one thing gets better, one gets worse. What it multiplies is explained in events.js (M).
export const LAWS = [
  ['Ağır Hava|Ar Pesado', 'Yüklerin 1,4 kat para eder ama vinç %15 yavaş|Suas cargas pagam 1,4x, mas o guindaste fica 15% mais lento', { hand: 1.4, speed: 0.85 }],
  ['Kızgın Taş|Pedra Quente', 'Yüklerin 1,4 kat para eder ama kepçe %35 hızlı ısınır|Suas cargas pagam 1,4x, mas a caçamba esquenta 35% mais rápido', { hand: 1.4, heat: 1.35 }],
  ['Serin Esinti|Brisa Fresca', 'Kepçe %40 geç ısınır ama yüklerin %10 az para eder|A caçamba esquenta 40% mais devagar, mas suas cargas pagam 10% menos', { heat: 0.6, hand: 0.9 }],
  ['Çalışkan Robotlar|Robôs Trabalhadores', 'Robotlar 1,8 kat taşır ama yüklerin %10 az para eder|Robôs levam 1,8x, mas suas cargas pagam 10% menos', { robot: 1.8, hand: 0.9 }],
  ['Cömert Damar|Veios Generosos', 'Parlayan damarlar 2 kat para eder ama toprak %12 sert|Veios brilhantes pagam o dobro, mas o chão é 12% mais duro', { vein: 2, dig: 0.88 }],
  ['Öfkeli Dağ|Montanha Brava', 'Yüklerin 1,4 kat para eder ama volkan 1,8 kat çabuk kızar|Suas cargas pagam 1,4x, mas o vulcão se irrita 1,8x mais rápido', { hand: 1.4, anger: 1.8 }],
  ['Yumuşak Toprak|Chão Macio', 'Kepçe %35 hızlı dolar ama yüklerin %10 az para eder|A caçamba enche 35% mais rápido, mas suas cargas pagam 10% menos', { dig: 1.35, hand: 0.9 }],
  ['Kısa Nefes|Fôlego Curto', 'Kombo 2 kat hızlı büyür ama %30 çabuk söner|Seu combo cresce duas vezes mais rápido, mas some 30% antes', { comboStep: 2, comboTime: 0.7 }],
  ['Sakin Dağ|Montanha Calma', 'Volkan 2 kat geç kızar ama damarlar %30 az para eder|O vulcão demora o dobro para se irritar, mas os veios pagam 30% menos', { anger: 0.5, vein: 0.7 }],
  ['Kalın Buhar|Vapor Espesso', 'Yüklerin 1,35 kat para eder ama kepçe %40 geç soğur|Suas cargas pagam 1,35x, mas a caçamba esfria 40% mais devagar', { hand: 1.35, cool: 0.6 }],
  ['Gergin Halat|Cabo Esticado', 'Vinç %25 hızlı ama kepçe %20 hızlı ısınır|O guindaste fica 25% mais rápido, mas a caçamba esquenta 20% mais rápido', { speed: 1.25, heat: 1.2 }],
  ['Uzun Kombo|Combo Longo', 'Kombo 1,8 kat uzun sürer ama kepçe %10 yavaş dolar|Seu combo dura 1,8x mais, mas a caçamba enche 10% mais devagar', { comboTime: 1.8, dig: 0.9 }],
  ['Robot Grevi|Greve dos Robôs', 'Yüklerin 1,5 kat para eder ama robotlar yarı hızda|Suas cargas pagam 1,5x, mas os robôs trabalham na metade da velocidade', { hand: 1.5, robotSpeed: 0.5 }],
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
  ['Kor|de Brasa', '#ff8a4a', '#4a1408', '#ffc02e', 'ember'], ['Ayaz|da Geada', '#d8f2ff', '#4a7ab8', '#7ae8ff', 'cover'], ['Yeşim|de Jade', '#4ae0a0', '#0c5a48', '#c8ff5a', 'metal'], ['Altın|de Ouro', '#ffd24a', '#9a5a10', '#fff0a0', 'metal'],
  ['Gölge|das Sombras', '#3a3454', '#0c0a18', '#b45aff', 'neon'], ['Safir|de Safira', '#4a8aff', '#0c2478', '#8af4ff', 'gem'], ['Ametist|de Ametista', '#b45aff', '#3a1078', '#ff9af0', 'gem'], ['Yakut|de Rubi', '#ff3a5a', '#6a0420', '#ffb04a', 'gem'],
  ['Hayalet|Fantasma', '#d8fff0', '#4a9a8a', '#a0ffe0', 'ghost'], ['Güneş|Solar', '#fff0c0', '#e08a14', '#ffffff', 'pale'], ['Obsidyen|de Obsidiana', '#2a2434', '#08060c', '#ff3a1e', 'neon'], ['Prizma|do Prisma', '#ff9ae8', '#5a8aff', '#ffffff', 'rain'],
];
const ELDER = L('Kadim|Ancestral, Ulu|Poderoso/a, Ölümsüz|Imortal, Ezeli|Eterno/a');
// layer i (its last digit is 9): body 0..9, star = how many hundreds of layers below the first hundred, title and colours
export function returning(i) {
  const k = Math.floor(i / 10) - FROM / 10, c = Math.floor(k / 10), body = mod(k % 10 * 3 + c + 1, 10), n = mod(k * 5 + c * 2, TITLES.length), T = TITLES[n], age = Math.floor(c / TITLES.length), e = age ? ELDER[(age - 1) % ELDER.length] + ' ' : '', turn = Math.floor((age - 1) / ELDER.length);
  const [et, ee] = e ? e.trim().split('|') : ['', ''], [tt, te] = T[0].split('|');
  return { body, star: c + 1, look: n, title: [et ? `${et} ${tt}` : tt, ee ? `${te} ${ee}` : te], turn: turn > 0 ? ' ' + roman(turn + 1) : '', coat: [T[1], T[2]], glow: T[3], skin: T[4] };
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
