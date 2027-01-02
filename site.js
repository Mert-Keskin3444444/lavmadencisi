{
  // isimsiz günlük ziyaret sayısı, bkz. gizlilik.html
  const root = document.documentElement, PT = root.lang === 'pt-BR', kaynak = new URL(PT ? 'pt/oyun/src/' : 'oyun/src/', document.currentScript.src);
  import(new URL('stats.js', kaynak)).then(m => m.count('z')).catch(() => {});
  const haberler = new URL('news.js', kaynak);
  haberler.search = Math.floor(Date.now() / 3e5); // tarayıcı eski listeyi önbellekten vermesin, yeni sürüm hemen görünsün
  const $ = id => document.getElementById(id);
  const EN = root.lang === 'en', d = (tr, en, pt = en) => (PT ? pt : EN ? en : tr); // pt yazılmayan yerde İngilizcesi

  // ---------- her sayfada: menü, görsel büyütme, metin kopyalama ----------
  const menu = document.querySelector('.menu');
  if (menu) {
    menu.addEventListener('click', e => { if (e.target.closest('a')) menu.open = false; });
    document.addEventListener('click', e => { if (!menu.contains(e.target)) menu.open = false; });
    menu.addEventListener('keydown', e => { if (e.key === 'Escape' && menu.open) { menu.open = false; menu.querySelector('summary').focus(); } });
  }
  const buyuk = $('buyuk');
  if (buyuk?.showModal) {
    for (const a of document.querySelectorAll('.buyut')) a.addEventListener('click', e => {
      if (e.ctrlKey || e.metaKey || e.shiftKey) return;
      e.preventDefault();
      const i = buyuk.querySelector('img'); i.src = a.href; i.alt = a.querySelector('img').alt;
      buyuk.showModal();
    });
    buyuk.addEventListener('click', e => { if (e.target === buyuk) buyuk.close(); });
  }
  async function kopyala(b, metin) {
    const eski = b.dataset.yazi ??= b.textContent;
    try { await navigator.clipboard.writeText(metin); b.textContent = d('Kopyalandı', 'Copied', 'Copiado'); } catch { b.textContent = d('Kopyalanamadı', 'Could not copy', 'Não deu para copiar'); }
    setTimeout(() => { b.textContent = eski; }, 2500);
  }
  for (const b of document.querySelectorAll('[data-kopya]')) b.addEventListener('click', () => kopyala(b, $(b.dataset.kopya).textContent));

  // ---------- 100 katman sayfası (tools/katmanlar.mjs): arama, olaya göre süzme ----------
  const bul = $('bul');
  if (bul) {
    const dil = d('tr', 'en'), kartlar = [...document.querySelectorAll('.kuyuda li')], bolgeler = [...document.querySelectorAll('.kuyuda')], sonuc = $('sonuc');
    const suz = (olay = '', aciklama = '') => {
      const q = bul.value.trim().toLocaleLowerCase(dil), sayi = /^\d+$/.test(q); let n = 0;
      for (const k of kartlar) {
        const var_ = !q || (sayi ? k.dataset.ara.split(' ', 1)[0] === q : olay ? [...k.querySelectorAll('.olay button')].some(b => b.textContent === olay) : k.dataset.ara.includes(q));
        k.hidden = !var_; n += var_;
      }
      for (const b of bolgeler) b.hidden = !b.querySelector('li:not([hidden])');
      root.classList.toggle('suzuk', !!q);
      sonuc.textContent = !q ? '' : !n ? d('Buna uyan katman yok. Başka bir ad ya da numara dene.', 'No layer matches that. Try another name or number.')
        : (olay ? `${olay}: ${aciklama}. ` : '') + (n === 1 ? d('1 katman bulundu.', '1 layer found.') : d(`${n} katman bulundu.`, `${n} layers found.`));
    };
    bul.addEventListener('input', () => suz());
    for (const b of document.querySelectorAll('.olay button')) b.addEventListener('click', () => { bul.value = b.textContent; suz(b.textContent, b.dataset.olay); scrollTo({ top: 0 }); bul.focus({ preventScroll: true }); });
    for (const a of document.querySelectorAll('.durak a')) a.addEventListener('click', () => { bul.value = ''; suz(); });
    if (bul.value) suz(); // tarayıcı geri dönünce yazıyı hatırlar
  }

  // ---------- kısa döngüler: görününce iner ve sessiz oynar, ekrandan çıkınca durur; az hareket isteyene yalnız resim. Ses düğmeyle açılır, aynı anda yalnız birinde ----------
  const dongu = document.querySelectorAll('.dongu');
  if (dongu.length && !matchMedia('(prefers-reduced-motion:reduce)').matches && !navigator.connection?.saveData) {
    const g = new IntersectionObserver(l => { for (const { target: v, isIntersecting: i } of l) { if (i && !v.src) v.src = v.dataset.src; if (i) v.play().catch(() => { if (!v.muted) { ses(v, false); v.play().catch(() => {}); } }); else v.pause(); } }, { rootMargin: '120px' });
    const DALGA = '<svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true"><path fill="currentColor" d="M3 9v6h4l5 4.5v-15L7 9z"/><path class="acik" d="M15 8.6a4.6 4.6 0 0 1 0 6.8M17.8 5.8a8.6 8.6 0 0 1 0 12.4"/><path class="kapali" d="m15.5 9 6 6m0-6-6 6"/></svg>';
    const ses = (v, ac) => {
      if (ac) { for (const o of document.querySelectorAll('video')) if (o !== v) { if (o.dugme) ses(o, false); else o.pause(); } }
      const y = ac ? d('Sesi kapat', 'Sound off', 'Desligar som') : d('Sesi aç', 'Sound on', 'Ligar som');
      v.muted = !ac; v.dugme.innerHTML = `${DALGA}<span>${y}</span>`; v.dugme.setAttribute('aria-label', y); v.dugme.classList.toggle('acildi', ac);
    };
    for (const v of dongu) {
      const b = v.dugme = document.createElement('button'); b.className = 'dark ses'; b.type = 'button'; b.addEventListener('click', () => { ses(v, v.muted); v.play().catch(() => {}); });
      // küçük videonun düğmesi videonun kendi kutusunda durur, arka plan videolarınınki bölümün içinde
      if (v.parentNode.tagName === 'FIGURE') { const k = document.createElement('div'); k.className = 'sesli'; v.replaceWith(k); k.append(v, b); } else v.after(b);
      ses(v, false); g.observe(v);
    }
    for (const o of document.querySelectorAll('video[controls]')) o.addEventListener('play', () => { for (const v of dongu) if (!v.muted) ses(v, false); });
  }

  // ---------- reklam (ayarlar reklam.js'te) ----------
  const R = window.REKLAM || {}, alanlar = [...document.querySelectorAll('.reklam')];
  // Yalnız kendi adresimizde: eski adreste ve kopyalarda Google'a hiç bağlanılmaz
  const adsense = alanlar.length && R.adsense && R.birim && location.hostname === new URL(document.querySelector('link[rel=canonical]').href).hostname;
  if (adsense) {
    window.adsbygoogle = window.adsbygoogle || [];
    window.adBreak = window.adConfig = o => window.adsbygoogle.push(o);
    // Google'ın izin penceresi yüklenince seçimi değiştirme bağlantısı altta belirir
    const fc = window.googlefc = window.googlefc || {};
    (fc.callbackQueue = fc.callbackQueue || []).push({ CONSENT_API_READY: () => {
      const b = document.createElement('button'); b.className = 'secim'; b.textContent = d('Reklam çerezi seçimi', 'Ad cookie choices', 'Opções de cookies de anúncios');
      b.addEventListener('click', () => window.googlefc.showRevocationMessage());
      document.querySelector('footer nav:last-of-type').append(b);
    } });
    const k = document.createElement('script');
    k.async = true; k.crossOrigin = 'anonymous';
    k.src = 'https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=' + encodeURIComponent(R.adsense);
    document.head.append(k);
    if (R.oyunOncesi) window.adConfig({ preloadAdBreaks: 'on', sound: 'on' });
  }
  for (const a of alanlar) {
    const kutu = a.querySelector('.kutu'), kod = R.ozelKod?.[a.dataset.alan];
    if (kod) {
      a.classList.add('dolu');
      kutu.append(document.createRange().createContextualFragment(kod)); // içindeki <script> de çalışır
    } else if (adsense) {
      a.classList.add('dolu');
      const i = document.createElement('ins');
      i.className = 'adsbygoogle'; i.style.display = 'block';
      Object.assign(i.dataset, { adClient: R.adsense, adSlot: R.birim, adFormat: 'auto', fullWidthResponsive: 'true' });
      kutu.append(i); window.adsbygoogle.push({});
    } else kutu.textContent = d('Reklam buraya gelecek (yalnızca #reklam önizlemesinde görünür)', 'Ad goes here (only visible in the #reklam preview)');
  }
  const goster = () => alanlar.forEach(a => a.classList.toggle('goster', location.hash === '#reklam'));
  goster(); addEventListener('hashchange', goster);

  if ($('sahne')) anaSayfa();
  function anaSayfa() {
  const adres = document.querySelector('link[rel=canonical]').href;
  const sahne = $('sahne');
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
      cerceve.src = 'oyun/index.html?basla'; // oyunun kendi açılış ekranı ikinci bir Oyna sormasın
      cerceve.title = d('Lav Madencisi 3D', 'Lava Miner 3D');
      cerceve.allow = 'autoplay; fullscreen';
      cerceve.addEventListener('load', () => cerceve.contentWindow?.focus());
      sahne.append(cerceve);
      root.classList.add('oyunda');
    }
    if (kucuk()) tam(true); else sahne.scrollIntoView({ block: 'start' });
  }
  // Çıkınca oyun kapanır; ilerleme oyunun kendi kaydında durur.
  function cik() { cerceve?.remove(); cerceve = null; root.classList.remove('oyunda'); tam(false); $('oyna').focus({ preventScroll: true }); sahne.scrollIntoView({ block: 'start' }); }

  const basla = () => {
    if (!(R.oyunOncesi && adsense && window.adsbygoogle?.loaded)) return oyna();
    let bitti = false;
    const devam = () => { if (!bitti) { bitti = true; oyna(); } };
    window.adBreak({ type: 'preroll', name: 'oyun-oncesi', adBreakDone: devam });
  };
  $('oyna').addEventListener('click', basla);
  for (const a of document.querySelectorAll('[data-oyna]')) a.addEventListener('click', e => { e.preventDefault(); basla(); });
  // başka sayfadaki "Oyna" düğmesi buraya #oyna ile gelir
  if (location.hash === '#oyna') { history.replaceState(null, '', location.pathname + location.search); addEventListener('load', basla); }
  $('kapat').addEventListener('click', cik);
  $('cik').addEventListener('click', cik);
  $('tamEkran').addEventListener('click', () => {
    if (sahne.requestFullscreen) sahne.requestFullscreen().then(() => cerceve?.focus()).catch(() => tam(true)); else tam(true);
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && root.classList.contains('tam') && !kucuk()) tam(false); });

  // ---------- hız: sayfa boşa çıkınca oyunun dosyaları arkada iner, "Oyna" beklemeden açılır ----------
  async function oyunuIndir() {
    const h = navigator.connection;
    if (cerceve || h?.saveData || /2g/.test(h?.effectiveType || '')) return;
    const { files } = await (await fetch('oyun/surum.json', { priority: 'low' })).json();
    const sira = Object.keys(files).filter(f => /\.(js|css|html|woff2)$/.test(f) && !/noble|worker/.test(f)).sort((a, b) => /three\.module/.test(b) - /three\.module/.test(a));
    const al = async () => { for (let f; !cerceve && (f = sira.shift());) await (await fetch('oyun/' + f + (f === 'index.html' ? '?basla' : ''), { priority: 'low' })).arrayBuffer(); };
    await Promise.all([al(), al(), al()]);
  }
  addEventListener('load', () => (window.requestIdleCallback || setTimeout)(() => oyunuIndir().catch(() => {}), window.requestIdleCallback ? { timeout: 4000 } : 1500));

  // ---------- yenilikler: sayfada henüz yazmayan sürümler oyunun kendi listesinden (oyun/src/news.js) eklenir ----------
  import(haberler).then(({ NEWS }) => {
    const kutu = $('yenilikler'), var_ = new Set([...kutu.querySelectorAll('[data-surum]')].map(a => a.dataset.surum));
    const once = kutu.querySelector('article');
    const rozet = document.querySelector('.yeni b'); if (rozet && NEWS[0]) rozet.textContent = NEWS[0].v;
    for (const n of NEWS) if (!var_.has(n.v)) {
      const a = document.createElement('article'), t = document.createElement('time'), h = document.createElement('h3'), u = document.createElement('ul');
      a.dataset.surum = n.v; t.dateTime = n.d; h.textContent = d('Sürüm ', 'Version ', 'Versão ') + n.v;
      t.textContent = new Date(n.d + 'T12:00').toLocaleDateString(d('tr-TR', 'en-US', 'pt-BR'), { year: 'numeric', month: 'long', day: 'numeric' });
      for (const m of n[d('tr', 'en')]) { const l = document.createElement('li'); l.textContent = m; u.append(l); }
      a.append(t, h, u); once.before(a);
    }
    // son üç sürüm açık durur, eskiler tek satırın altında toplanır
    const eski = [...kutu.querySelectorAll('article')].slice(3);
    if (eski.length) {
      const k = document.createElement('details'), b = document.createElement('summary');
      k.className = 'eski'; b.textContent = d('Önceki sürümler', 'Earlier versions', 'Versões anteriores'); k.append(b, ...eski); kutu.append(k);
    }
  }).catch(() => {});

  // ---------- paylaşım ----------
  const soz = d('Volkanın içinde maden kazıyorum. Lav Madencisi 3D, tarayıcıda ücretsiz:', 'I am digging treasure out of a volcano. Lava Miner 3D, free in your browser:', 'Estou cavando tesouros dentro de um vulcão. Lava Miner 3D, grátis no navegador:');
  const u = encodeURIComponent(adres), s = encodeURIComponent(soz);
  $('dugmeler').insertAdjacentHTML('beforeend', [
    ['WhatsApp', `https://wa.me/?text=${s}%20${u}`],
    ['X', `https://x.com/intent/post?text=${s}&url=${u}`],
    ['Telegram', `https://t.me/share/url?url=${u}&text=${s}`],
    ['Facebook', `https://www.facebook.com/sharer/sharer.php?u=${u}`],
    ['Reddit', `https://www.reddit.com/submit?url=${u}&title=${s}`],
  ].map(([ad, l]) => `<a class="btn" target="_blank" rel="noopener" href="${l.replace(/&/g, '&amp;')}">${ad}</a>`).join(''));
  if (navigator.share && matchMedia('(pointer:coarse)').matches) {
    const b = document.createElement('button'); b.textContent = d('Paylaş', 'Share', 'Compartilhar');
    b.addEventListener('click', () => navigator.share({ title: document.title, text: soz, url: adres }).catch(() => {}));
    $('dugmeler').prepend(b);
  }
  $('kopyala').addEventListener('click', e => kopyala(e.currentTarget, adres));
  }
}
