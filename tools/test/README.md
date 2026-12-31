# Testler ve ölçüm

`oyun/` içinde bir şey değişince, göndermeden önce:

    node tools/en.mjs
    NODE_PATH=$(npm root -g) node tools/test/hepsi.mjs

Yaklaşık bir buçuk dakika sürer: oyun mantığı (27 test), sıralama (9), kalite geçişinde takılma ve gerçek sayfada on akış.
Tek parça: `hepsi.mjs win` ya da `hepsi.mjs mantik gecis`. Başka bir oyun klasörü: başına `ROOT=<yol>/oyun` (mantık ve sıralama hep bu daldakini dener).

Ölçüm (`NODE_PATH` ile):

- `sim/deep.test.js` (parça adı `derinlik`): 100. katmanın altı; adlar, bölgeler, yıldızlı bekçiler, hazine kaydı
- `perf/dusus.js`: yüzlerce katman birden düşüş, gerçek oyunla; nerede durduğu, en uzun kare, geç derlenen program
- `perf/anlar.js high derin` ve `perf/anlar.js high yıldızlı`: 100. katmanın altında bölge geçişi ve bekçiler
- `perf/cpu.js <katman 0-99> <low|medium|high|ultra> <saniye>`: kare başına işlemci süresi, en kötü kareler, derlenen program
- `perf/boot.js`: açılış ve her kalite geçişi
- `perf/gecis.js`: kalite geçişinde geç derlenen program (0 olmalı)
- `perf/long.js <dakika> <katman>`: uzun oyunda bellek ve nesne sızıntısı
- `perf/total.js <kalite> <en> <boy> <katman> <oyun klasörü...>`: bütün karenin çizim yükü, sürümler yan yana
- `denge/olcum.mjs <src> <dakika> <dalgin,dikkatli,usta> <tohum> [json]`: insan gibi oynayan botlarla katman süreleri; `denge/ozet.mjs` ortalamalarını alır
- `../denge.mjs [saat] [prestij katmanı] [otopilot]`: hızlı ekonomi benzetimi
