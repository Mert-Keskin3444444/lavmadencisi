// Names for everything that never ends: nodes and rings of the Magma Özü tree, forms after the tenth, universes and their laws.
// Every name comes from its number alone, so it is the same for every player and costs nothing to save. The word lists have lengths that
// share no factor, so a pair of words comes back only after hundreds of steps, and then it carries II, III, IV…
// Texts stay in both languages side by side, so this file is copied to en/ as it is.
import { EN } from './atlas.js';
import { ad } from './ad.js';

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
Gülen|Sorridente; Uykusuz|Insone; Çılgın|Maluco/a; Kocaman|Gigante; Cesur|Valente; İnatçı|Teimoso/a; Cömert|Generoso/a; Şanslı|Sortudo/a; Yaramaz|Travesso/a; Obur|Faminto/a
Esrarengiz|Misterioso/a; Pırıl Pırıl|Cintilante; Dans Eden|Dançante; Efsane|Lendário/a; Yıldızlı|Estrelado/a; Altın|Dourado/a; Kızıl|Carmesim; Buzlu|Gelado/a; Köpüren|Espumante; Gürleyen|Estrondoso/a
Fısıldayan|Sussurrante; Uçan|Voador/a; Dönen|Rodopiante; Zıplayan|Saltitante; Fokurdayan|Borbulhante; Acı Soslu|com Pimenta; Şekerli|Açucarado/a; Turbo|Turbo; Kozmik|Cósmico/a; Antika|Antigo/a
Durmayan|Incansável; Paslanmaz|Inoxidável; Görünmez|Invisível; Ninja|Ninja; Meşhur|Famoso/a; Havalı|Descolado/a; Asi|Rebelde; Usta|de Mestre; Közlenmiş|na Brasa; Tombul|Rechonchudo/a
Elektrikli|Elétrico/a; Roketli|a Jato; Magmalı|de Magma; Neşeli|Alegre; Kurnaz|Esperto/a; Sabırsız|Impaciente; Işık Hızında|Veloz como a Luz; Çifte|em Dobro; Gece Mavisi|Azul-Noite
Gökkuşaklı|Arco-Íris; Cilalı|Polido/a; Kadife|de Veludo; Şampiyon|Campeão/Campeã`);
const THINGS = {
  income: list('Kasa|Cofre; Para Musluğu|Torneira de Dinheiro*; Külçe|Lingote; Kumbara|Cofrinho; Para Yağmuru|Chuva de Dinheiro*; Cüzdan|Carteira*; Kese|Bolsa*; Maaş Günü|Dia de Pagamento; Yazar Kasa|Caixa Registradora*; Para Ağacı|Árvore de Dinheiro*; Sikke|Moeda*'),
  hand: list('Kürek|Pá*; Eldiven|Luva*; Pazı|Bíceps; Kova|Balde; Yumruk|Punho; Kanca|Gancho; El Arabası|Carrinho de Mão; Kazma|Picareta*; Tulum|Macacão; Nasır|Calo; Baret|Capacete'),
  robots: list('Dişli|Engrenagem*; Vida|Parafuso; Devre|Circuito; Pil|Pilha*; Anten|Antena*; Somun|Porca*; Yağdanlık|Almotolia*; Motor|Motor; Teneke|Lata*; Sigorta|Fusível; Bip Bip|Bip Bip'),
  tornado: list('Hortum|Tornado; Girdap|Redemoinho; Fırtına|Tempestade*; Rüzgâr|Vento; Kasırga|Furacão; Esinti|Brisa*; Vantilatör|Ventilador; Topaç|Pião; Poyraz|Vento Norte; Pervane|Hélice*; Fırıldak|Cata-Vento'),
  phoenix: list('Kanat|Asa*; Tüy|Pena*; Kuyruk|Cauda*; Yuva|Ninho; Yumurta|Ovo; Pençe|Garra*; Gaga|Bico; Alev|Chama*; Kıvılcım|Faísca*; Yem|Alpiste; Cıvıltı|Pio'),
  veins: list('Cevher|Pepita*; Kristal|Cristal; Yakut|Rubi; Büyüteç|Lupa*; Fener|Lanterna*; Pusula|Bússola*; Işıltı|Brilho; Filiz|Broto; Çakıl|Seixo; Mücevher|Joia*; Dedektör|Detector'),
  offline: list('Yastık|Travesseiro; Rüya|Sonho; Battaniye|Cobertor; Hamak|Rede*; Şekerleme|Soneca*; Gece Nöbeti|Plantão da Noite; Ninni|Cantiga de Ninar*; Terlik|Chinelo; Esneme|Bocejo; Pijama|Pijama; Horultu|Ronco'),
  combo: list('Zincir|Corrente*; Düğüm|Nó; Ritim|Ritmo; Davul|Tambor; Seri|Sequência*; Nakarat|Refrão; Alkış|Aplauso; Zil|Prato de Bateria; Islık|Assobio; Domino|Dominó; Tempo|Compasso'),
  chest: list('Sandık|Baú; Kilit|Cadeado; Anahtar|Chave*; Kapak|Tampa*; Çuval|Saco; Bohça|Trouxa*; Sürpriz|Surpresa*; Harita|Mapa; Korsan|Pirata; Paket|Pacote; Menteşe|Dobradiça*'),
  milestone: list('Zirve|Cume; Merdiven|Escada*; Bayrak|Bandeira*; Kupa|Troféu; Taç|Coroa*; Madalya|Medalha*; Rekor|Recorde; Kule|Torre*; Basamak|Degrau; Kürsü|Pódio; Havai Fişek|Fogo de Artifício'),
};
export const KINDS = Object.keys(THINGS);
// n: 0, 1, 2… within one kind. Two kinds with the same n, and neighbours up to three steps away, never share their first word.
export function treeName(kind, n) {
  n = whole(n); const k = Math.max(0, KINDS.indexOf(kind)), T = THINGS[KINDS[k]];
  return again(ad(T[n % T.length], FIRST[(n * 17 + k * 5) % FIRST.length]), Math.floor(n / (FIRST.length * T.length)));
}

// ---------- rings of the tree. 0 is the ring of today, with its eight nodes ----------
const RINGS = list('Kor|de Brasa; Kıvılcım|da Faísca; Şimşek|do Raio; Obsidyen|de Obsidiana; Ejder|do Dragão; Gök Gürültüsü|do Trovão; Ay Işığı|do Luar; Kuyruklu Yıldız|do Cometa; Güneş|do Sol; Kara Delik|do Buraco Negro');
const RING_A = list('Uyuyan|Adormecido/a; Kayıp|Perdido/a; Altın|Dourado/a; Yanan|Ardente; Kızıl|Carmesim; Donmuş|Congelado/a; Gümüş|Prateado/a; Dönen|Giratório/a; Kadim|Ancestral; Gizli|Oculto/a; Parlayan|Brilhante; Çifte|em Dobro; Sonsuz|Infinito/a');
const RING_B = list('Volkan|do Vulcão; Kaplan|do Tigre; Gezegen|do Planeta; Kartal|da Águia*; Yıldız|da Estrela*; Kurt|do Lobo; Fırtına|da Tempestade*; Ejder|do Dragão; Dev|do Gigante; Nehir|do Rio; Güneş|do Sol; Aslan|do Leão; Taç|da Coroa*; Balina|da Baleia*; Örs|da Bigorna*; Kor|da Brasa*; Ay|da Lua*');
export function ringName(n) {
  n = whole(n); const m = n - RINGS.length, w = m < 0 ? RINGS[n] : ad(RING_B[m % RING_B.length], RING_A[m % RING_A.length]);
  return again('Anel ' + w, Math.floor(m / (RING_A.length * RING_B.length)));
}

// ---------- forms of the machine. n is state.form: 0 to 9 are FORMS in power.js, 10 is the first one here ----------
const FORM_A = list(`
Galaksi|Galáctico/a; Kuasar|do Quasar; Nebula|da Nebulosa; Plazma|de Plasma; Şimşek|do Raio; Zaman|do Tempo; Gece Yarısı|da Meia-Noite; Tutulma|do Eclipse; Kozmos|do Cosmos; Sonsuzluk|do Infinito
Göktaşı|do Asteroide; Magma|de Magma; Gökkuşağı|Arco-Íris; Obsidyen|de Obsidiana; Neon|Neon; Atom|do Átomo; Safir|de Safira; Yörünge|da Órbita; Samanyolu|da Via Láctea; Pulsar|do Pulsar
Meteor|do Meteoro; Lazer|de Laser; Kehribar|de Âmbar; Krom|de Cromo; Hayalet|Fantasma; Roket|do Foguete; Şafak|da Alvorada; Elmas|de Diamante; Foton|de Fótons; Kobalt|de Cobalto; Kutup Işığı|da Aurora`);
// one row for each of the ten shapes, in the order of FORMS; every ten forms the next word of the row
const FORM_B = [
  'Kepçesi|Caçamba*; Küreği|Pá*; Kaşığı|Colher*', 'Fırını|Fornalha*; Ocağı|Forja*; Mangalı|Churrasqueira*', 'Kazanı|Caldeirão; Kupası|Taça*; Çanağı|Tigela*', 'Pençesi|Garra*; Kancası|Gancho; Yumruğu|Punho', 'Ejderi|Dragão; Canavarı|Fera*; Timsahı|Crocodilo',
  'Motoru|Motor; Reaktörü|Reator; Türbini|Turbina*', 'Kraliçesi|Rainha*; Prensesi|Princesa*; Patroniçesi|Chefona*', 'Tacı|Coroa*; Miğferi|Elmo; Kalesi|Fortaleza*', 'Girdabı|Vórtice; Süpürgesi|Aspirador; Kuyusu|Poço', 'Kalbi|Coração; Güneşi|Sol; Feneri|Farol',
].map(list);
// shape: which of the ten bodies the form wears, if that is not simply n % 10
export function formName(n, shape = whole(n) % 10) {
  const m = whole(whole(n) - 10), B = FORM_B[whole(shape) % 10];
  return again(ad(B[Math.floor(m / 10) % B.length], FORM_A[m % FORM_A.length]), Math.floor(m / (FORM_A.length * 30)));
}
const LINES = `
Galaksileri çay gibi karıştırıyor.|Mexe galáxias inteiras como quem mexe o café.
Isınmıyor, ısıtıyor.|Não esquenta. Faz o resto esquentar.
İçinde bir bulutsu pişiyor, tuzu eksik.|Tem uma nebulosa cozinhando lá dentro. Falta sal.
Dağlar onu görünce kenara çekiliyor.|As montanhas saem da frente quando veem esta máquina.
Gök gürlemiyor, onun karnı gurulduyor.|Não é trovão. É a barriga dela roncando.
Bu madeni dün kazdı, yarın da kazmıştı.|Cavou este minério ontem. E amanhã também.
Geceleri çalışıyor, çünkü gece onun.|Trabalha à noite, porque a noite é dela.
Güneş tutulmadı, önünden bu geçti.|Não foi eclipse. Foi ela passando na frente do Sol.
Çekim gücü çok, bahanesi yok.|Muita gravidade, nenhuma desculpa.
Sonsuza kadar saydı, sonra bir daha saydı.|Contou até o infinito. Duas vezes.
Volkan ona “abi” diyor.|O vulcão a chama de “chefia”.
Kahvesini lavla içiyor.|Toma café com lava.
Garantisi yok, çünkü bozulmuyor.|Não tem garantia. Nunca quebra.
Kılavuzu 900 sayfa, kimse okumadı.|O manual tem 900 páginas. Ninguém leu.
Park yeri bulmak biraz zor oluyor.|Estacionar é meio complicado.
Bir lokmada bir tepe yiyor, sonra tatlı istiyor.|Come um monte numa mordida e depois pede sobremesa.
Dünya dönüyor, çünkü bu itiyor.|O mundo gira porque ela empurra.
Robotlar onunla selfie çekmek için sırada.|Os robôs fazem fila para tirar uma selfie com ela.
Kazmadan önce parmaklarını çıtlatıyor.|Estala os dedos antes de cavar.
Yağ istemiyor, yıldız tozu istiyor.|Não quer óleo. Quer poeira estelar.
Boyası hâlâ yaş, sakın yaslanma!|A tinta ainda está fresca. Não encoste!
Fısıldasa üç köy öteden duyuluyor.|Dá para ouvir o sussurro dela a três cidades daqui.
Maden artık kendi isteğiyle içine atlıyor.|Agora o minério pula para dentro sozinho.
Kataloğa sığmadı, iki sayfaya bastılar.|Não coube no catálogo. Ganhou duas páginas.
Depremler önce ondan izin alıyor.|Os terremotos pedem licença a ela.
Korna sesi hâlâ çok tatlı.|A buzina continua uma fofura.
Freni var ama hiç denemedik.|Tem freio. Nunca testamos.
Gölgesinin bile gölgesi var.|Até a sombra dela tem sombra.
Elektrik faturası başka gezegene gidiyor.|A conta de luz vai para outro planeta.
Eski kepçen bunu görünce gururdan ağladı.|Sua primeira caçamba viu e chorou de orgulho.
Uyurken de kazıyor, horlaması ondan.|Cava até dormindo. Isso explica o ronco.
Biraz daha parlasın dedik, bizi duydu.|Pedimos um pouco mais de brilho. Ela ouviu.
Saatte bir gezegen yakıyor, şehir içinde iki.|Faz um planeta por hora. Na cidade, dois.
Kutusundan çıkarken kutuyu da kazdı.|Saiu da caixa cavando a própria caixa.
Adını duyan lav hafifçe titriyor.|A lava treme quando ouve o nome dela.
Ustası “biraz abartmışım” dedi.|Quem construiu disse: “Acho que exagerei.”
Müzeye koyduk, müzeyi kazdı.|Foi para o museu. Cavou o museu.
Sessiz modu var, sadece camları kırıyor.|Tem modo silencioso. Esse só quebra as janelas.
Yedek parçası yok, tek parça öfke.|Não tem peça de reposição. É fúria maciça.
Dedektifler bu çukurları hâlâ araştırıyor.|Detetives ainda investigam todos esses buracos.
Lava girdi, “biraz serinmiş” dedi.|Entrou na lava e disse: “Meio friazinha.”
Yavaş dönüyor ki kasları görünsün.|Gira devagar para mostrar os músculos.
Makine değil, doğa olayı.|Não é máquina. É fenômeno da natureza.
Bir kez hapşırdı, üç tünel açıldı.|Espirrou uma vez e abriu três túneis.
Gözlük takınca kimse tanımıyor.|De óculos, ninguém reconhece.
Yarışa girdi, pist pes etti.|Entrou numa corrida. A pista desistiu.
Daha büyüğü yapılamaz dediler, güldük.|Disseram que não dava para fazer maior. Rimos.`.trim().split('\n').map(x => t(...x.split('|')));
export const formLine = n => LINES[whole(whole(n) - 10) % LINES.length];

// ---------- universes. 0 is the one everybody starts in, 1 comes after the first Süpernova ----------
const UNI_A = list(`
Kehribar|de Âmbar; Aynalı|do Espelho; Ters|do Avesso; Şekerli|de Açúcar; Neon|Neon; Uykucu|Sonolento/a; Fırtınalı|Tempestuoso/a; Kristal|de Cristal; Tüylü|Peludo/a; Kurmalı|de Corda; Gümüş|de Prata
Gürültülü|Barulhento/a; Derin Mavi|Azul-Profundo; Zıpır|Pateta; Mercan|de Coral; Pikselli|Pixelado/a; Baharatlı|Apimentado/a; Manyetik|Magnético/a; Köpüklü|Borbulhante; Kâğıttan|de Papel; Gölgeli|das Sombras; Elektrikli|Elétrico/a
Çift Güneşli|de Dois Sóis; Yeşim|de Jade; Minik|Minúsculo/a; Gökkuşaklı|Arco-Íris; Kadife|de Veludo; Kükreyen|Rugidor/a; Unutkan|Esquecido/a; Buzdan|de Gelo; Işıl Işıl|Resplandecente`);
const UNI_B = list('Evren|Universo; Galaksi|Galáxia*; Boyut|Dimensão*; Kozmos|Cosmos');
export function universeName(n) {
  n = whole(n); if (!n) return t('İlk Evren', 'Primeiro Universo'); const m = n - 1, A = UNI_A.length;
  return again(ad(UNI_B[Math.floor(m / A) % UNI_B.length], UNI_A[m % A]), Math.floor(m / (A * UNI_B.length)));
}
// The laws a universe is born with. What they do is in LAW in config.js: change text and numbers together.
export const LAWS = [
  { id: 'slowmo', name: t('Ağır Çekim', 'Câmera Lenta'), good: t('Elle taşıdığın yük x3 para eder', 'Cargas que você leva pagam x3'), bad: t('Vinç %35 yavaş', 'O guindaste fica 35% mais lento') },
  { id: 'republic', name: t('Robot Cumhuriyeti', 'República dos Robôs'), good: t('Robotlar x4 taşır', 'Robôs levam x4'), bad: t('Kepçen robotların yanında üçte bir iş görür', 'Ao lado deles, sua caçamba faz um terço do trabalho') },
  { id: 'oneman', name: t('Tek Kişilik Gösteri', 'Show Solo'), good: t('Kepçen x3 maden taşır', 'Sua caçamba leva x3 minério'), bad: t('Robotlar yarı hızda çalışır', 'Os robôs trabalham na metade da velocidade') },
  { id: 'windy', name: t('Rüzgâr Ektik', 'Parque Eólico'), good: t('Lav Hortumu iki kat çabuk dolar', 'O Tornado de Lava carrega duas vezes mais rápido'), bad: t('Hortum yokken kazanç -%25', '-25% nos ganhos sem tornado ligado') },
  { id: 'season', name: t('Anka Mevsimi', 'Temporada da Fênix'), good: t('Anka iki kat sık gelir', 'A fênix vem duas vezes mais'), bad: t('Düşürmek için beş kez vurmalısın', 'São precisos cinco golpes para derrubá-la') },
  { id: 'chill', name: t('Sıfırın Altında', 'Abaixo de Zero'), good: t('Kepçe yarı yarıya az ısınır', 'A caçamba esquenta na metade da velocidade'), bad: t('Donmuş maden %25 yavaş kazılır', 'Minério congelado: cava 25% mais devagar') },
  { id: 'powder', name: t('Barut Fıçısı', 'Barril de Pólvora'), good: t('Bütün kazanç x3', 'Todos os ganhos x3'), bad: t('Lav bombaları iki kat fazla', 'O dobro de bombas de lava') },
  { id: 'grumpy', name: t('Uykusunu Alamamış Volkan', 'Vulcão Rabugento'), good: t('Vurulmadan atlatma ödülü x5', 'Prêmio por sair ileso x5'), bad: t('Volkan iki kat çabuk kızar', 'O vulcão se irrita duas vezes mais rápido') },
  { id: 'web', name: t('Damar Ağı', 'Teia de Veios'), good: t('Damar kazancı x5', 'Ganhos dos veios x5'), bad: t('Damar dışındaki maden %30 ucuz', 'Minério fora dos veios paga 30% menos') },
  { id: 'escape', name: t('Büyük Kaçış', 'A Grande Fuga'), good: t('Sandıklar çok daha sık çıkar', 'Aparecem muito mais baús'), bad: t('Sandıkların hepsi kaçar ve %40 az öder', 'Todo baú foge e paga 40% menos') },
  { id: 'beat', name: t('Ritmi Kaçırma', 'Não Perca o Ritmo'), good: t('Kombo kazancı iki katına çıkar', 'Os ganhos do combo dobram'), bad: t('Kombo iki kat çabuk söner', 'O combo some duas vezes mais rápido') },
  { id: 'heaps', name: t('Dağ Gibi', 'Uma Montanha'), good: t('Maden x3 değerli, sonraki Süpernova %50 fazla yıldız tozu bırakır', 'O minério vale x3 e a próxima Supernova deixa 50% mais poeira estelar'), bad: t('Yığınlar iki kat büyük', 'Os montes têm o dobro do tamanho') },
  { id: 'lights', name: t('Işıklar Kesildi', 'Apagão'), good: t('Bütün kazanç x2,5', 'Todos os ganhos x2,5'), bad: t('Bütün katmanlar karanlık', 'Todas as camadas são escuras') },
  { id: 'sleepwalk', name: t('Uyurgezer', 'Sonambulismo'), good: t('Sen yokken kazanç x3', 'Ganhos na sua ausência x3'), bad: t('Sen oynarken kazanç -%20', '-20% nos ganhos enquanto você joga') },
];
export const lawPace = time => { const p = Math.round(Math.abs(1 - time) * 100); return !p ? '' : time < 1 ? t(`Yeni katmanlar %${p} kısa sürer`, `Novas camadas levam ${p}% menos tempo`) : t(`Yeni katmanlar %${p} uzun sürer`, `Novas camadas levam ${p}% mais tempo`); };
