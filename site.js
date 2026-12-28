{
  // isimsiz günlük ziyaret sayısı, bkz. gizlilik.html
  import(new URL('oyun/src/stats.js', document.currentScript.src)).then(m => m.count('z')).catch(() => {});
  const $ = id => document.getElementById(id), root = document.documentElement;
  const adres = document.querySelector('link[rel=canonical]').href;
  const sahne = $('sahne'), R = window.REKLAM || {};
  const EN = document.documentElement.lang === 'en', d = (tr, en) => (EN ? en : tr);
  let cerceve = null;

  // ---------- oyun ----------
  const kucuk = () => matchMedia('(max-width:760px),(max-height:500px)').matches;
  function tam(ac) {
    root.classList.toggle('tam', ac);
    if (!ac && document.fullscreenElement) document.exitFullscreen().catch(() => {});
  }
  function oyna() {
    if (!cerceve) {
      cerceve = document.createElement('iframe');
      cerceve.src = 'oyun/index.html';
      cerceve.title = d('Lav Madencisi 3D', 'Lava Miner 3D');
      cerceve.allow = 'autoplay; fullscreen';
      cerceve.addEventListener('load', () => cerceve.contentWindow?.focus());
      sahne.append(cerceve);
      root.classList.add('oyunda');
    }
    if (kucuk()) tam(true); else sahne.scrollIntoView({ block: 'start' });
  }
  // Çıkınca oyun kapanır; ilerleme oyunun kendi kaydında durur.
  function cik() { cerceve?.remove(); cerceve = null; root.classList.remove('oyunda'); tam(false); $('oyna').focus(); }

  $('oyna').addEventListener('click', () => {
    if (!(R.oyunOncesi && R.adsense && window.adsbygoogle?.loaded)) return oyna();
    let bitti = false;
    const devam = () => { if (!bitti) { bitti = true; oyna(); } };
    window.adBreak({ type: 'preroll', name: 'oyun-oncesi', adBreakDone: devam });
  });
  $('kapat').addEventListener('click', cik);
  $('tamEkran').addEventListener('click', () => {
    if (sahne.requestFullscreen) sahne.requestFullscreen().then(() => cerceve?.focus()).catch(() => tam(true)); else tam(true);
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('tam') && !kucuk()) tam(false); });

  // ---------- paylaşım ----------
  const soz = d('Volkanın içinde maden kazıyorum. Lav Madencisi 3D, tarayıcıda ücretsiz:', 'I am digging treasure out of a volcano. Lava Miner 3D, free in your browser:');
  const u = encodeURIComponent(adres), s = encodeURIComponent(soz);
  $('dugmeler').insertAdjacentHTML('beforeend', [
    ['WhatsApp', `https://wa.me/?text=${s}%20${u}`],
    ['X', `https://x.com/intent/post?text=${s}&url=${u}`],
    ['Telegram', `https://t.me/share/url?url=${u}&text=${s}`],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ['Reddit', `https://www.reddit.com/submit?url=${u}&title=${s}`],
  ].map(([ad, l]) => `<a class="btn" target="_blank" rel="noopener" href="${l.replace(/&/g, '&amp;')}">${ad}</a>`).join(''));
  $('kopyala').addEventListener('click', async e => {
    const b = e.currentTarget;
    try { await navigator.clipboard.writeText(adres); b.textContent = d('Kopyalandı', 'Copied'); } catch { b.textContent = adres; }
    setTimeout(() => { b.textContent = d('Bağlantıyı kopyala', 'Copy link'); }, 2500);
  });

  // ---------- reklam ----------
  const alanlar = [...document.querySelectorAll('.reklam')];
  if (R.adsense) {
    window.adsbygoogle = window.adsbygoogle || [];
    window.adBreak = window.adConfig = o => window.adsbygoogle.push(o);
    const k = document.createElement('script');
    k.async = true; k.crossOrigin = 'anonymous';
    k.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(R.adsense);
    document.head.append(k);
    if (R.oyunOncesi) window.adConfig({ preloadAdBreaks: 'on', sound: 'on' });
  }
  for (const a of alanlar) {
    const ad = a.dataset.alan, kutu = a.querySelector('.kutu'), kod = R.ozelKod?.[ad], birim = R.birimler?.[ad];
    if (kod) {
      a.classList.add('dolu');
      kutu.append(document.createRange().createContextualFragment(kod)); // içindeki <script> de çalışır
    } else if (R.adsense && birim) {
      a.classList.add('dolu');
      const i = document.createElement('ins');
      i.className = 'adsbygoogle'; i.style.display = 'block';
      Object.assign(i.dataset, { adClient: R.adsense, adSlot: birim, adFormat: 'auto', fullWidthResponsive: 'true' });
      kutu.append(i); window.adsbygoogle.push({});
    } else kutu.textContent = d('Reklam buraya gelecek (yalnızca #reklam önizlemesinde görünür)', 'Ad goes here (only visible in the #reklam preview)');
  }
  const goster = () => alanlar.forEach(a => a.classList.toggle('goster', location.hash === '#reklam'));
  goster(); addEventListener('hashchange', goster);
}
