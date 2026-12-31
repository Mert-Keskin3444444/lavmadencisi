# Lava Miner 3D / Lav Madencisi 3D

[![Lava Miner 3D](img/share-en.jpg)](https://mert-keskin3444444.github.io/lavmadencisi/en/)

**[Play in English](https://mert-keskin3444444.github.io/lavmadencisi/en/)** · **[Türkçe oyna](https://mert-keskin3444444.github.io/lavmadencisi/)**

A free 3D incremental browser game about digging treasure out of a live volcano. Hold to fill the scoop, let go at the perfect moment, unload before it melts. Dodge lava bombs, build a robot crew, descend through 100 different layers, beat a guardian on every tenth one, erupt the volcano and start again stronger. Works with mouse and touch, no download or sign-up. Built with three.js.

Volkanın içinde vinçle maden kazdığın ücretsiz 3D tarayıcı oyunu. İndirme ve üyelik yok.

Press kit: [English](https://mert-keskin3444444.github.io/lavmadencisi/en/press.html) · [Türkçe](https://mert-keskin3444444.github.io/lavmadencisi/basin.html)

You are welcome to record, stream and monetize videos of the game.

## Geliştirme

- `oyun/`: oyunun kendisi (Türkçe). `en/oyun/` bundan üretilir, elle düzenlenmez: `node tools/en.mjs`
- Anlık güncelleme: `oyun/src/update.js`. Oyunu açık olanlar yeni sürümü 30 saniye içinde fark eder, dosyalar arkada iner, oyun kaydedilip kısa bir yükleme ekranıyla aynı yerden devam eder. Bunu `surum.json` başlatır; `node tools/en.mjs` onu da yazar, o yüzden `oyun/` içinde ne değişirse değişsin çalıştır. Birleştirmede `surum.json` çakışırsa yeniden çalıştırman yeterli. Kontrol: `node tools/surum.mjs --kontrol`
- `oyun/src/news.js`: yayınlanan güncellemelerin iki dildeki tek listesi. Oyundaki Yenilikler ekranı ve sürüm numarası buradan gelir, site sayfaları da buradan okuyabilir: `import { NEWS } from './oyun/src/news.js'`. Yalnızca yayına giren şeyleri yaz.
- `node tools/denge.mjs 6`: oyunu bir bota oynatır, her katmanın kaç dakika sürdüğünü yazar. Fiyat ya da katman sayıları değişince çalıştır.
- `index.html`, `rehber.html`, `basin.html`, `gizlilik.html` ve `en/` altındaki karşılıkları: site sayfaları. Bir metin değişince iki dilde de değiştir.
- `katmanlar.html` ve `en/layers.html`: 100 katmanın sayfası, elle düzenlenmez. `oyun/src/atlas.js`, `config.js`, rehberin üst menüsü ya da alt bilgisi değişince: `node tools/katmanlar.mjs`. Resimler `img/katman/` içinde.
- `site.css` ya da `site.js` değişince sayfalardaki `?v=` sayısını bir artır, yoksa tarayıcılar eskisini gösterebilir.
- `img/basin/` içindeki adresler oyun sitelerinde kullanılıyor, dosya adlarını değiştirme.
- `reklam.js`: reklam ayarları
- Yayın: `main` güncellenir, sonra `git push origin main:gh-pages`
