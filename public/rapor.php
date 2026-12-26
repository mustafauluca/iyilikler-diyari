<?php
// Rapor: tüm derslerin skor.csv dosyalarını okur (ebeveyn/öğretmen için).
require_once __DIR__ . '/api/config.php';
require_once __DIR__ . '/api/auth.php';
requireAdminAuth();
require __DIR__ . '/motor/kutuphane.php';
$ad = isset($_GET['ad']) && $_GET['ad'] !== '' ? temizAd($_GET['ad']) : null;
$kisiler = []; $bolumler = [];
foreach (dersKlasorleri() as $k) {
    $d = dersOku($k); $satirlar = skorSatirlari($k, $ad);
    foreach (skorSatirlari($k) as $s) $kisiler[$s['ad']] = true;
    $hata = [];
    foreach ($satirlar as $s) foreach (array_filter(explode(';', $s['hatalar'])) as $h) $hata[$h] = ($hata[$h] ?? 0) + 1;
    arsort($hata);
    $etiket = [];
    foreach ($hata as $id => $n) { $o = $d['ogeler'][$id] ?? null; $etiket[($o['yazi'] ?? $id) . ' ' . ($o['okunus'] ?? '')] = $n; }
    $bolumler[] = ['d' => $d, 'satirlar' => array_reverse($satirlar), 'hata' => array_slice($etiket, 0, 8, true)];
}
ksort($kisiler);
?>
<!DOCTYPE html><html lang="tr"><head><meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Elif-Ba Rapor</title>
<style>
body{font-family:Arial,sans-serif;max-width:900px;margin:20px auto;padding:0 14px;background:#f5f6fa;color:#2f3542}
h1{color:#5f27cd}.kart{background:#fff;border-radius:14px;padding:16px;margin:14px 0;box-shadow:0 3px 10px rgba(0,0,0,.08);overflow-x:auto}
table{width:100%;border-collapse:collapse}th,td{padding:6px 8px;border-bottom:1px solid #eee;text-align:left;font-size:14px}
th{background:#5f27cd;color:#fff}.ar{font-size:22px;font-family:'Amiri','Traditional Arabic',serif}.g{color:#1e9e52}.k{color:#e0303f}
</style></head><body>
<h1>📊 Elif-Ba Öğrenme Raporu</h1>
<form class="kart">Çocuk: <select name="ad" onchange="this.form.submit()"><option value="">Hepsi</option>
<?php foreach (array_keys($kisiler) as $kisi): ?><option <?= $ad === $kisi ? 'selected' : '' ?>><?= htmlspecialchars($kisi) ?></option><?php endforeach; ?>
</select></form>
<?php foreach ($bolumler as $b): ?>
<div class="kart"><h2><?= htmlspecialchars(($b['d']['emoji'] ?? '') . ' ' . $b['d']['sira'] . '. Ders: ' . $b['d']['baslik']) ?></h2>
<?php if ($b['hata']): ?><p><b>En çok karıştırılanlar:</b> <?php foreach ($b['hata'] as $e => $n): ?><span class="ar"><?= htmlspecialchars($e) ?></span> <small>(×<?= $n ?>)</small> &nbsp;<?php endforeach; ?></p><?php endif; ?>
<table><tr><th>Tarih</th><th>Ad</th><th>Aşama</th><th>Test</th><th>Doğru</th><th>%</th><th>Sonuç</th><th>Süre</th></tr>
<?php foreach (array_slice($b['satirlar'], 0, 40) as $s): ?>
<tr><td><?= htmlspecialchars($s['tarih']) ?></td><td><?= htmlspecialchars($s['ad']) ?></td><td><?= htmlspecialchars($s['asama']) ?></td><td><?= (int)$s['test_no'] ?></td>
<td><?= (int)$s['dogru'] ?>/<?= (int)$s['toplam'] ?></td><td><?= (int)$s['yuzde'] ?></td><td class="<?= $s['gecti'] === '1' ? 'g' : 'k' ?>"><?= $s['gecti'] === '1' ? '✅ Geçti' : '❌ Kaldı' ?></td><td><?= (int)$s['sure_sn'] ?> sn</td></tr>
<?php endforeach; ?><?php if (!$b['satirlar']): ?><tr><td colspan="8">Henüz kayıt yok.</td></tr><?php endif; ?></table></div>
<?php endforeach; ?>
</body></html>
