<?php
$pageTitle = 'Sistem ve Veritabanı Ayarları';
require_once __DIR__ . '/header.php';
require_once __DIR__ . '/../api/config.php';
require_once __DIR__ . '/../api/database.php';

$db = Database::getInstance();
$pdo = $db->getPDO();
$msg = '';

if (isset($_POST['save_settings'])) {
    if (!verifyCsrfToken($_POST['csrf_token'] ?? '')) {
        http_response_code(403);
        exit('Güvenlik doğrulaması başarısız.');
    }
    $theme = in_array($_POST['tema_modu'] ?? '', ['acik', 'koyu', 'mushaf'], true) ? $_POST['tema_modu'] : 'acik';
    $quality = max(1, min(5, intval($_POST['grafik_fizik_kalitesi'] ?? 4)));
    $pairs = [
        'hafta_ici_oyun_suresi_dk' => strval(max(5, intval($_POST['hafta_ici_oyun_suresi_dk'] ?? 30))),
        'hafta_sonu_oyun_suresi_dk' => strval(max(5, intval($_POST['hafta_sonu_oyun_suresi_dk'] ?? 60))),
        'mola_suresi_dk' => strval(max(1, intval($_POST['mola_suresi_dk'] ?? 10))),
        'gecme_orani' => strval(max(0.5, min(1.0, floatval($_POST['gecme_orani'] ?? 0.8)))),
        'bayram_tatil_modu' => isset($_POST['bayram_tatil_modu']) ? 'true' : 'false',
        'tema_modu' => $theme,
        'grafik_fizik_kalitesi' => strval($quality),
    ];
    foreach ($pairs as $k => $v) {
        $db->upsertSetting($k, $v);
    }
    $msg = 'Sistem ayarları veritabanına kaydedildi!';
}

$rows = $pdo->query('SELECT key_name, key_value FROM settings')->fetchAll();
$settings = [];
foreach ($rows as $r) {
    $settings[$r['key_name']] = $r['key_value'];
}
$curTheme = $settings['tema_modu'] ?? 'acik';
$curQuality = intval($settings['grafik_fizik_kalitesi'] ?? 4);
?>

<div class="container">
    <?php if ($msg): ?>
        <div style="background: rgba(27,77,62,0.6); border: 1px solid #10B981; color: #6EE7B7; padding: 0.8rem; border-radius: 12px; margin-bottom: 1rem; font-weight: bold; font-size: 0.85rem;">
            ✅ <?= htmlspecialchars($msg) ?>
        </div>
    <?php endif; ?>

    <div class="card">
        <div class="card-header"><div class="card-title"><span>🔧</span> Genel Sistem, Tema ve 3D Kalite Ayarları (<?= $db->isMysql() ? 'MySQL/MariaDB' : 'SQLite' ?>)</div></div>
        <form method="POST">
            <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken) ?>">
            <input type="hidden" name="save_settings" value="1">
            <div class="grid-3">
                <div class="form-group"><label>Hafta İçi Oyun Süresi (Dk):</label><input type="number" name="hafta_ici_oyun_suresi_dk" class="form-control" value="<?= htmlspecialchars($settings['hafta_ici_oyun_suresi_dk'] ?? '30') ?>" min="5" max="240"></div>
                <div class="form-group"><label>Hafta Sonu Oyun Süresi (Dk):</label><input type="number" name="hafta_sonu_oyun_suresi_dk" class="form-control" value="<?= htmlspecialchars($settings['hafta_sonu_oyun_suresi_dk'] ?? '60') ?>" min="5" max="300"></div>
                <div class="form-group"><label>Zorunlu Mola Süresi (Dk):</label><input type="number" name="mola_suresi_dk" class="form-control" value="<?= htmlspecialchars($settings['mola_suresi_dk'] ?? '10') ?>" min="0" max="60"></div>
            </div>
            <div class="grid-3" style="margin-top: 1rem;">
                <div class="form-group"><label>Test Geçme Oranı (0.80 = %80):</label><input type="text" name="gecme_orani" class="form-control" value="<?= htmlspecialchars($settings['gecme_orani'] ?? '0.8') ?>"></div>
                <div class="form-group">
                    <label>Eğitim Modülü Teması:</label>
                    <select name="tema_modu" class="form-control">
                        <option value="acik" <?= $curTheme === 'acik' ? 'selected' : '' ?>>☀️ Açık Tema</option>
                        <option value="koyu" <?= $curTheme === 'koyu' ? 'selected' : '' ?>>🌙 Koyu Tema</option>
                        <option value="mushaf" <?= $curTheme === 'mushaf' ? 'selected' : '' ?>>📖 Kur'an Sayfaları (Mushaf)</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>3D Grafik &amp; Fizik Kalitesi (1-5):</label>
                    <select name="grafik_fizik_kalitesi" class="form-control">
                        <option value="1" <?= $curQuality === 1 ? 'selected' : '' ?>>1 — Çok Az</option>
                        <option value="2" <?= $curQuality === 2 ? 'selected' : '' ?>>2 — Az</option>
                        <option value="3" <?= $curQuality === 3 ? 'selected' : '' ?>>3 — Orta</option>
                        <option value="4" <?= $curQuality === 4 ? 'selected' : '' ?>>4 — Yüksek</option>
                        <option value="5" <?= $curQuality === 5 ? 'selected' : '' ?>>5 — Çok Yüksek</option>
                    </select>
                </div>
            </div>
            <div style="margin-top: 1rem;">
                <label style="display:flex;align-items:center;gap:0.5rem;font-size:0.85rem;color:#FFF;cursor:pointer;">
                    <input type="checkbox" name="bayram_tatil_modu" value="1" <?= (($settings['bayram_tatil_modu'] ?? '') === 'true' || ($settings['bayram_tatil_modu'] ?? '') === '1') ? 'checked' : '' ?>>
                    <span>Bayram / Tatil Modu (Ders şartsız oyun)</span>
                </label>
            </div>
            <div style="margin-top: 1.5rem; text-align: right;">
                <button type="submit" class="btn btn-primary" style="padding: 0.8rem 2rem;">💾 Ayarları Kaydet</button>
            </div>
        </form>
    </div>
</div>
</body>
</html>
