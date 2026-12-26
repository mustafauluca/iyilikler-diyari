<?php
// Elif-Ba ortak PHP kütüphanesi: ders okuma, skor.csv, kilit/ilerleme hesabı.
// Her dersin kendi ders.php dosyası bunu çağırır (modüler yapı).

const CSV_BASLIK = ['tarih','ad','asama','test_no','dogru','toplam','yuzde','gecti','sure_sn','hatalar'];

function kokYol(){ return realpath(__DIR__ . '/..'); }

function ayarlar(){
    static $a = null;
    if ($a === null) {
        $a = json_decode((string)@file_get_contents(kokYol() . '/ayarlar.json'), true) ?: [];
        $a += ['kilit' => true, 'gecme_orani' => 0.8, 'metinler' => []];
    }
    return $a;
}

function cevapla($veri, $kod = 200){
    http_response_code($kod);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($veri, JSON_UNESCAPED_UNICODE);
    exit;
}

function temizAd($s){
    $s = trim((string)$s);
    $s = preg_replace('/[^\p{L}\p{N} _-]/u', '', $s);
    $s = mb_substr($s, 0, 20);
    return $s === '' ? 'Misafir' : $s;
}

function dersKlasorleri(){
    $liste = glob(kokYol() . '/dersler/*/ders.json') ?: [];
    $sonuc = [];
    foreach ($liste as $f) {
        $d = json_decode((string)file_get_contents($f), true);
        if ($d) { $sonuc[(int)($d['sira'] ?? 99) * 1000 + count($sonuc)] = dirname($f); }
    }
    ksort($sonuc);
    return array_values($sonuc);
}

function dersOku($klasor){
    $d = json_decode((string)file_get_contents($klasor . '/ders.json'), true) ?: [];
    $d['slug'] = basename($klasor);
    $d['metinler'] = array_merge(ayarlar()['metinler'], $d['metinler'] ?? []);
    $d['gecme_orani'] = (float)(ayarlar()['gecme_orani']);
    $d['info'] = is_file($klasor . '/info.txt') ? file_get_contents($klasor . '/info.txt') : '';
    return $d;
}

function skorSatirlari($klasor, $ad = null){
    $f = $klasor . '/skor.csv';
    $satirlar = [];
    if (!is_file($f)) return $satirlar;
    $h = fopen($f, 'r');
    fgetcsv($h); // başlık
    while (($r = fgetcsv($h)) !== false) {
        if (count($r) < 8) continue;
        $s = array_combine(CSV_BASLIK, array_pad(array_slice($r, 0, 10), 10, ''));
        if ($ad === null || mb_strtolower($s['ad']) === mb_strtolower($ad)) $satirlar[] = $s;
    }
    fclose($h);
    return $satirlar;
}

function csvYaz($klasor, $satir){
    $f = $klasor . '/skor.csv';
    $yeni = !is_file($f) || filesize($f) === 0;
    $h = fopen($f, 'a');
    if (!$h) return false;
    flock($h, LOCK_EX);
    if ($yeni) fputcsv($h, CSV_BASLIK);
    // CSV enjeksiyonuna karşı: formül karakteriyle başlayan metinleri etkisizleştir
    $satir = array_map(function($v){ return (is_string($v) && preg_match('/^[=+\-@]/', $v)) ? "'" . $v : $v; }, $satir);
    fputcsv($h, $satir);
    flock($h, LOCK_UN);
    fclose($h);
    return true;
}

// Bir çocuğun bir dersteki aşama durumları
function dersDurumu($ders, $klasor, $ad, $oncekiDersTamam = true){
    $satirlar = skorSatirlari($klasor, $ad);
    $kilit = ayarlar()['kilit'];
    $acik = $oncekiDersTamam || !$kilit;
    $asamalar = []; $hepsi = true;
    foreach ($ders['asamalar'] as $a) {
        $gecen = 0; $deneme = 0; $enIyi = 0;
        foreach ($satirlar as $s) {
            if ($s['asama'] !== $a['id']) continue;
            $deneme++;
            $enIyi = max($enIyi, (int)$s['yuzde']);
            if ($s['gecti'] === '1') $gecen++;
        }
        $gerekli = (int)$a['test_sayisi'];
        $tamam = $gecen >= $gerekli;
        $asamalar[$a['id']] = ['gecen' => min($gecen, $gerekli), 'gerekli' => $gerekli, 'tamam' => $tamam,
                               'deneme' => $deneme, 'en_iyi' => $enIyi, 'kilitli' => !$acik, 'sonraki_test' => min($gecen, $gerekli - 1) + 1];
        if ($acik && $kilit) { $acik = $tamam; } // sonraki aşama bu aşama bitince açılır
        $hepsi = $hepsi && $tamam;
    }
    return ['asamalar' => $asamalar, 'tamam' => $hepsi];
}

function ozetHazirla($ad){
    $sonuc = []; $onceki = true;
    foreach (dersKlasorleri() as $k) {
        $d = dersOku($k);
        $du = dersDurumu($d, $k, $ad, $onceki);
        $toplam = 0; $gecen = 0;
        foreach ($du['asamalar'] as $a) { $toplam += $a['gerekli']; $gecen += $a['gecen']; }
        $sonuc[] = ['slug' => $d['slug'], 'baslik' => $d['baslik'], 'emoji' => $d['emoji'] ?? '📖', 'sira' => $d['sira'] ?? 0,
                    'kisa' => $d['kisa'] ?? '', 'kapak' => 'dersler/' . $d['slug'] . '/' . ($d['kapak'] ?? 'cover.svg'),
                    'kilitli' => ayarlar()['kilit'] && !$onceki, 'tamam' => $du['tamam'], 'gecen' => $gecen, 'toplam' => $toplam,
                    'asama_sayisi' => count($d['asamalar']), 'info' => $d['info']];
        $onceki = $du['tamam'];
    }
    return $sonuc;
}

// Dersin kendi ders.php'si bunu çağırır
function dersIstegi($klasor){
    $slug = basename($klasor);
    $islem = $_GET['islem'] ?? '';
    if ($islem === '') { header('Location: ../../index.php?ders=' . rawurlencode($slug)); exit; }

    $ad = temizAd($_GET['ad'] ?? '');
    $ders = dersOku($klasor);

    // önceki derslerin tamamlanma durumu (kilit hesabı)
    $onceki = true;
    foreach (dersKlasorleri() as $k) {
        if (basename($k) === $slug) break;
        $onceki = dersDurumu(dersOku($k), $k, $ad, $onceki)['tamam'];
    }

    if ($islem === 'veri') {
        $ders['kilitli'] = ayarlar()['kilit'] && !$onceki;
        cevapla(['ok' => true, 'ders' => $ders, 'durum' => dersDurumu($ders, $klasor, $ad, $onceki)]);
    }

    if ($islem === 'kaydet' && $_SERVER['REQUEST_METHOD'] === 'POST') {
        $g = json_decode((string)file_get_contents('php://input'), true) ?: [];
        $ad = temizAd($g['ad'] ?? $ad);
        $asamaId = (string)($g['asama'] ?? '');
        $asama = null;
        foreach ($ders['asamalar'] as $a) if ($a['id'] === $asamaId) $asama = $a;
        if (!$asama) cevapla(['ok' => false, 'mesaj' => 'Aşama yok'], 400);
        $toplam = max(1, min(100, (int)($g['toplam'] ?? 0)));
        $dogru = max(0, min($toplam, (int)($g['dogru'] ?? 0)));
        $yuzde = (int)round($dogru * 100 / $toplam);
        $gecti = ($dogru / $toplam) >= $ders['gecme_orani'] ? 1 : 0;
        $hatalar = preg_replace('/[^\w;_-]/', '', (string)($g['hatalar'] ?? ''));
        csvYaz($klasor, [date('Y-m-d H:i:s'), $ad, $asamaId, (int)($g['test_no'] ?? 1), $dogru, $toplam, $yuzde, $gecti,
                         max(0, min(7200, (int)($g['sure'] ?? 0))), mb_substr($hatalar, 0, 300)]);
        cevapla(['ok' => true, 'gecti' => (bool)$gecti, 'yuzde' => $yuzde, 'durum' => dersDurumu($ders, $klasor, $ad, $onceki)]);
    }
    cevapla(['ok' => false, 'mesaj' => 'Bilinmeyen işlem'], 400);
}
