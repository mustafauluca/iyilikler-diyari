<?php
// ders3_uc_harfli: bu dersin kendi PHP dosyası.
//   ders.php?islem=veri&ad=Ali      -> ders verisi + ilerleme durumu (JSON)
//   ders.php?islem=kaydet (POST)    -> test sonucunu bu klasördeki skor.csv'ye yazar
//   ders.php (parametresiz)         -> ana sayfaya (tam ekran uygulama) yönlendirir
require __DIR__ . '/../../motor/kutuphane.php';
dersIstegi(__DIR__);
