// node tools/katmanlar.mjs : 100 katmanın sayfasını (katmanlar.html, en/layers.html) oyunun kendi listesinden üretir.
// İkisi de elle düzenlenmez. oyun/src/atlas.js ya da config.js değişince önce tools/en.mjs, sonra bu betik çalışır.
// Üst menü ve alt bilgi rehber sayfalarından alınır. Resimler: img/katman/1..100.webp (her onuncusu geniş, bekçinin resmi).
import fs from 'node:fs';
const SITE = 'https://lavaminer.com.tr/';
const RENK = [['#ff9a5c', '#2a1512'], ['#7fd8ff', '#0f2440'], ['#ffb02e', '#25202c'], ['#a6ff62', '#0e2a1c'], ['#ffd98a', '#33200f'], ['#4fe0c0', '#0a2c2c'], ['#c9b6ff', '#2a1644'], ['#ff6a78', '#30121a'], ['#9aa6ff', '#12123a'], ['#ff7fe2', '#321026']];
const ALTI = [118, 157, 217, 254, 343, 1003]; // resimleri img/site/derin-1..6.webp (site-cekim/derinlik/yer.js)
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

async function yaz(en) {
  if (en) globalThis.document = { documentElement: { lang: 'en' } };
  const kok = en ? '../en/oyun/src/' : '../oyun/src/', A = await import(kok + 'atlas.js'), C = await import(kok + 'config.js'), Y = await import(kok + 'adlar.js');
  const t = (tr, e) => (en ? e : tr), p = en ? '../' : '', sayi = n => n.toLocaleString(en ? 'en-US' : 'tr-TR');
  const dosya = t('katmanlar.html', 'en/layers.html'), url = SITE + dosya, eslesme = fs.readFileSync(t('rehber.html', 'en/guide.html'), 'utf8');
  const ust = eslesme.match(/<header>[\s\S]*?<\/header>/)[0].replace(t('href="en/guide.html"', 'href="../rehber.html"'), t('href="en/layers.html"', 'href="../katmanlar.html"')), alt = eslesme.match(/<footer>[\s\S]*<\/html>\s*$/)[0], css = eslesme.match(/<link rel="stylesheet"[^>]*>/)[0];
  const baslik = t('Lav Madencisi katmanları: 100 katmanın olayı, görevi ve zırhı', 'Lava Miner layers: the event, task and armor of all 100');
  const ozet = t('Lav Madencisi 3D’nin 100 katmanı tek sayfada: her katmanın resmi, olayı, hazine görevi, derinliği ve gereken ısı zırhı.', 'All 100 layers of Lava Miner 3D on one page: a picture of each, its event, relic task, depth and the heat armor it needs.');

  const kart = i => {
    const L = C.layerAt(i), a = A.ATLAS[i], g = A.goalOf(i), bek = a.rules.includes('boss'), b = bek && A.bossAt(i);
    const olay = a.rules.filter(r => r !== 'boss').map(r => `<button type="button" data-olay="${esc(A.RULES[r][1])}">${esc(A.RULES[r][0])}</button>`).join('');
    const ad = bek ? b.name : L.name, altyazi = bek ? t(`${b.name}, ${L.name} katmanında yığının arkasında duruyor`, `${b.name} standing behind the pile on ${L.name}`) : t(`${L.name}: maden yığını, dolu kepçe ve robotlar`, `${L.name}: the ore pile, a full scoop and robots`);
    const ara = [i + 1, L.name, bek ? b.name + ' ' + A.RULES.boss[0] : '', ...a.rules.map(r => A.RULES[r][0]), a.relic].join(' ').toLocaleLowerCase(en ? 'en' : 'tr');
    return `<li${bek ? ' class="bekci"' : ''} id="${t('katman', 'layer')}-${i + 1}" data-ara="${esc(ara)}"><img src="${p}img/katman/${i + 1}.webp" width="${bek ? 1120 : 560}" height="${bek ? 630 : 420}" loading="lazy" alt="${esc(altyazi)}"><div><h3><b>${i + 1}</b>${esc(ad)}</h3>`
      + (bek ? `<p class="yer">${esc(L.name)}</p>` : '') + (olay ? `<p class="olay">${olay}</p>` : '')
      + `<dl><div><dt>${t('Derinlik', 'Depth')}</dt><dd>${sayi((i + 1) * 100)} m</dd></div><div><dt>${t('Isı zırhı', 'Heat armor')}</dt><dd>${L.armor ? t('Sv. ', 'Lv. ') + L.armor : t('gerekmez', 'not needed')}</dd></div><div><dt>${t('Hazine', 'Relic')}</dt><dd>${esc(a.relic)}</dd></div><div><dt>${t('Görev', 'Task')}</dt><dd>${esc(g.text)}</dd></div></dl></div></li>`;
  };
  const alti = (i, k) => { const ilk = Math.floor(i / 10) * 10 + 1, L = A.lawAt(i), b = A.bossAt(ilk + 8), y = '★'.repeat(Math.min(5, b.star));
    const ara = [ilk, A.regionOf(i), b.name, L.name].join(' ').toLocaleLowerCase(en ? 'en' : 'tr');
    return `<li data-ara="${esc(ara)}"><img src="${p}img/site/derin-${k + 1}.webp" width="960" height="540" loading="lazy" alt="${esc(A.regionOf(i))}"><div><h3 class="sade">${esc(A.regionOf(i))}</h3><p class="yer">${t('Katman', 'Layers')} ${ilk}-${ilk + 9}</p><dl><div><dt>${t('Kural', 'Rule')}</dt><dd>${esc(L.name)}: ${esc(L.text)}</dd></div><div><dt>${t('Bekçi', 'Guardian')}</dt><dd>${esc(b.name)}${b.star > 5 ? ` (${b.star} ★)` : ` <span aria-label="${b.star} ${t('yıldız', b.star > 1 ? 'stars' : 'star')}">${y}</span>`}</dd></div></dl></div></li>`; };
  const bolge = k => { const ad = A.REGIONS[k];
    return `<section class="kuyuda kaya" id="${t('bolge', 'region')}-${k + 1}" style="--r:${RENK[k][0]};--k:${RENK[k][1]}"><div class="in"><h2>${esc(ad)}</h2><p>${t(`Katman ${k * 10 + 1}-${k * 10 + 10}`, `Layers ${k * 10 + 1}-${k * 10 + 10}`)}</p><ol>${Array.from({ length: 10 }, (_, j) => '\n' + kart(k * 10 + j)).join('')}\n</ol></div></section>`; };
  const reklam = `<aside class="reklam" data-alan="katman"><div class="in"><small>${t('Reklam', 'Advertisement')}</small><div class="kutu"></div></div></aside>\n`; // içi reklam.js'e göre dolar
  const kisa = A.REGIONS.map((ad, k) => `<a href="#${t('bolge', 'region')}-${k + 1}" style="--r:${RENK[k][0]}"><b>${k * 10 + 1}-${k * 10 + 10}</b><span>${esc(ad)}</span></a>`).join('');

  // rehberdeki olay ve evren yasası listeleri de aynı kaynaktan gelir
  const rehber = t('rehber.html', 'en/guide.html'), liste = Object.entries(A.RULES).filter(([k]) => k !== 'boss').map(([, r]) => `<li><b>${esc(r[0])}:</b> ${esc(r[1])}.</li>`).join('');
  fs.writeFileSync(rehber, eslesme.replace(/<!-- olaylar -->[\s\S]*?<!-- \/olaylar -->/, () => `<!-- olaylar --><ul>${liste}</ul><!-- /olaylar -->`)
    .replace(/<!-- yasalar -->[\s\S]*?<!-- \/yasalar -->/, () => `<!-- yasalar --><ul>${Y.LAWS.map(y => `<li><b>${esc(y.name)}:</b> ${esc(y.good)}. ${esc(y.bad)}.</li>`).join('')}</ul><!-- /yasalar -->`));

  fs.writeFileSync(dosya, `<!DOCTYPE html>
<html lang="${t('tr', 'en')}">
<head>
<meta charset="utf-8">
<script src="${p}oyun/src/tasi.js"></script>
<title>${baslik}</title>
<meta name="description" content="${ozet}">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="robots" content="max-image-preview:large">
<meta name="theme-color" content="#12060f">
<link rel="canonical" href="${url}">
<link rel="alternate" hreflang="tr" href="${SITE}katmanlar.html">
<link rel="alternate" hreflang="en" href="${SITE}en/layers.html">
<link rel="alternate" hreflang="x-default" href="${SITE}en/layers.html">
<link rel="icon" href="${p}img/site/ikon-48.png" type="image/png" sizes="48x48">
<meta property="og:type" content="article">
<meta property="og:locale" content="${t('tr_TR', 'en_US')}">
<meta property="og:locale:alternate" content="${t('en_US', 'tr_TR')}">
<meta property="og:site_name" content="${t('Lav Madencisi 3D', 'Lava Miner 3D')}">
<meta property="og:title" content="${t('Lav Madencisi: 100 katman', 'Lava Miner: 100 layers')}">
<meta property="og:description" content="${ozet}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}img/${t('paylasim.jpg', 'share-en.jpg')}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="${t('Volkanın içinde altın yığınını kazan vinç ve Lav Madencisi logosu', 'A crane digging a pile of gold inside a volcano, with the Lava Miner logo')}">
<meta name="twitter:card" content="summary_large_image">
${css}
<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@type': 'BreadcrumbList', itemListElement: [{ '@type': 'ListItem', position: 1, name: t('Lav Madencisi 3D', 'Lava Miner 3D'), item: SITE + t('', 'en/') }, { '@type': 'ListItem', position: 2, name: t('100 katman', '100 layers'), item: url }] })}</script>
</head>
<body>
<!-- tools/katmanlar.mjs üretir, elle düzenleme -->
<a class="atla" href="#icerik">${t('İçeriğe geç', 'Skip to content')}</a>
${ust}
<main id="icerik" class="maden">
<div class="in tepe"><div><h1>${t('Yüz katman, yukarıdan aşağıya', 'A hundred layers, top to bottom')}</h1><p>${t('Her katmanın kendi görünüşü, olayı ve hazinesi var. Görevi elinle bitirirsen hazine müzene girer ve bütün kazancını kalıcı olarak %2 artırır.', 'Every layer has its own look, event and relic. Finish the task by hand and the relic joins your museum, raising all your income by 2% for good.')}</p><p class="uyari">${t('Sürprizleri kendin görmek istersen yalnızca indiğin katmanlara bak.', 'If you would rather be surprised, only look at the layers you have reached.')}</p></div>
<label class="bul"><span>${t('Katman bul', 'Find a layer')}</span><input type="search" id="bul" autocomplete="off" placeholder="${t('Numara, ad ya da olay', 'Number, name or event')}"></label></div>
<nav class="durak in" aria-label="${t('Bölgeler', 'Regions')}">${kisa}</nav>
<p class="in sonuc" id="sonuc" role="status"></p>
${A.REGIONS.map((_, k) => (k === 3 || k === 7 ? reklam : '') + bolge(k)).join('\n')}
<section class="kuyuda kaya" id="${t('alti', 'below')}" style="--r:#7fe9ff;--k:#0b1230"><div class="in"><h2>${t('100. katmanın altı', 'Below layer 100')}</h2><p>${t('Buradan sonra her on katmanda yeni bir bölge başlar ve bunun sonu yok. Her bölgenin kendi gökyüzü, havası ve kuralı var. İşte altısı.', 'From here on a new region starts every ten layers, and there is no last one. Each has its own sky, weather and rule. Here are six of them.')}</p><ol>${ALTI.map((i, k) => '\n' + alti(i, k)).join('')}\n</ol></div></section>
<div class="in dip"><h2>${t('Sıradaki bölge kimsenin görmediği bir yer olabilir', 'The next region may be one nobody has seen')}</h2><p>${t('Yendiğin bekçiler orada geri döner: her yüz katmanda bir yıldız, yeni bir zırh ve yeni bir saldırıyla.', 'The guardians you beat return down there: one more star, new armor and a new attack every hundred layers.')}</p><a class="btn" href="./#oyna">${t('Kazmaya başla', 'Start digging')}</a></div>
</main>
${alt}`);
  delete globalThis.document;
  console.log(dosya);
}
await yaz(false); await yaz(true);
