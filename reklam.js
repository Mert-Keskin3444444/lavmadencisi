// REKLAM AYARLARI. Site reklamı yalnızca buradan açılır ve yalnızca kendi adresimizde (sayfadaki canonical adresi) çalışır.
// Boş bırakılan alan sitede hiç görünmez, Google'a da bağlanılmaz. Alanların yerini görmek için adresin sonuna #reklam ekle.
window.REKLAM = {
  // Google AdSense yayıncı kimliği. Örnek: 'ca-pub-1234567890123456'. Aynı kimlik ads.txt'de ve ana sayfalardaki google-adsense-account etiketinde de durur.
  adsense: 'ca-pub-5749433303786153',
  // AdSense'te açılan esnek görüntülü reklam biriminin numarası (data-ad-slot). Bütün alanlar bunu kullanır. Site onaylanıp izin penceresi kurulmadan doldurma.
  birim: '',
  // Google "H5 Games Ads" onayı gelince true yap: Oyna'ya basınca oyundan önce kısa reklam çıkar.
  oyunOncesi: false,
  // AdinPlay gibi başka bir ağ kullanılırsa verdiği HTML kodu buraya (AdSense yerine geçer). Alanlar: ust, orta, alt, rehber, katman
  ozelKod: {},
};
