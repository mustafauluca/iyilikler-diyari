<?php
$pageTitle = 'Yönetim Özeti';
require_once __DIR__ . '/header.php';
require_once __DIR__ . '/../api/config.php';
require_once __DIR__ . '/../api/database.php';

if (!isPlatformInstalled()) {
    header('Location: ../install.php');
    exit;
}

$db = Database::getInstance();
$pdo = $db->getPDO();
$today = date('Y-m-d');
$dayOfWeek = date('N');
$isWeekend = ($dayOfWeek == 6 || $dayOfWeek == 7);

$rowHoliday = $pdo->prepare('SELECT key_value FROM settings WHERE key_name = ? LIMIT 1');
$rowHoliday->execute(['bayram_tatil_modu']);
$valRaw = $rowHoliday->fetchColumn();
$isHolidayFree = ($valRaw === 'true' || $valRaw === '1');

if (isset($_POST['toggle_holiday'])) {
    if (!verifyCsrfToken($_POST['csrf_token'] ?? '')) {
        http_response_code(403);
        exit('Güvenlik doğrulaması başarısız.');
    }
    $nextVal = !$isHolidayFree ? 'true' : 'false';
    $db->upsertSetting('bayram_tatil_modu', $nextVal, 'Bayram/Tatil serbest oyun modu');
    header('Location: dashboard.php?msg=updated');
    exit;
}

$stmtRule = $pdo->prepare('SELECT * FROM calendar_rules WHERE is_active = 1 AND start_date <= ? AND end_date >= ? ORDER BY id DESC LIMIT 1');
$stmtRule->execute([$today, $today]);
$activeRule = $stmtRule->fetch();
$dbStats = $db->getTableStats();
$dbPath = $db->getDbPath();
$dbSizeKb = (!$db->isMysql() && file_exists($dbPath)) ? round(filesize($dbPath) / 1024, 1) : 0;
?>

<div class="container">
    <?php if (isset($_GET['msg']) && $_GET['msg'] === 'updated'): ?>
        <div style="background: rgba(27,77,62,0.6); border: 1px solid #10B981; color: #6EE7B7; padding: 0.8rem; border-radius: 12px; margin-bottom: 1rem; font-weight: bold; font-size: 0.85rem;">
            ✅ Sistem durumu veritabanında güncellendi!
        </div>
    <?php endif; ?>

    <div class="card" style="border-color: var(--gold);">
        <div class="card-header">
            <div class="card-title"><span>🌙</span> Günlük Durum ve Oyun İzni Kontrolü</div>
            <span class="badge <?= $isHolidayFree ? 'badge-success' : 'badge-warning' ?>">
                <?= $isHolidayFree ? 'OYUNLAR SERBEST (TATİL MODU)' : 'NORMAL DERS KURALI AKTİF' ?>
            </span>
        </div>

        <div style="display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1.5rem;">
            <div style="max-width: 600px;">
                <p style="font-size: 0.95rem; color: #F3E5AB; font-weight: 800; margin-bottom: 0.4rem;">
                    Bugün: <strong><?= date('d.m.Y') ?></strong> (<?= $isWeekend ? 'Hafta Sonu' : 'Hafta İçi' ?>)
                </p>
                <p style="font-size: 0.85rem; color: #9CA3AF; line-height: 1.5;">
                    <?php if ($activeRule): ?>
                        🎉 <strong>Aktif Takvim Kuralı:</strong> <?= htmlspecialchars($activeRule['title']) ?> (Profil: <?= htmlspecialchars($activeRule['profile_slug']) ?>)
                    <?php else: ?>
                        Şu an özel bir tatil kuralı tanımlı değil. Normal profil kuralları geçerlidir.
                    <?php endif; ?>
                </p>
            </div>

            <form method="POST">
                <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken) ?>">
                <input type="hidden" name="toggle_holiday" value="1">
                <button type="submit" class="btn" style="background: <?= $isHolidayFree ? '#059669' : '#1B4D3E' ?>; color: #F3E5AB; border: 1px solid var(--gold); padding: 0.8rem 1.5rem; font-size: 0.9rem; border-radius: 14px;">
                    <?= $isHolidayFree ? '🔓 Tatil Modunu Kapat (Normale Dön)' : '🌙 Bayram / Tatil Modunu Aç (Oyunları Serbest Bırak)' ?>
                </button>
            </form>
        </div>
    </div>

    <div class="grid-3">
        <div class="card">
            <div style="display: flex; align-items: center; justify-content: space-between;">
                <div>
                    <span style="font-size: 0.75rem; color: var(--gold); font-weight: 800; text-transform: uppercase;">Aktif Veritabanı</span>
                    <h3 style="font-size: 1.35rem; font-weight: 900; color: #FFF; margin-top: 0.2rem;"><?= $db->isMysql() ? 'MySQL / MariaDB' : ('SQLite 3 (' . $dbSizeKb . ' KB)') ?></h3>
                </div>
                <span style="font-size: 2rem;">🗄️</span>
            </div>
            <p style="font-size: 0.75rem; color: #9CA3AF; margin-top: 0.5rem;"><?= htmlspecialchars($db->getDbLabel()) ?></p>
        </div>

        <div class="card">
            <div style="display: flex; align-items: center; justify-content: space-between;">
                <div>
                    <span style="font-size: 0.75rem; color: var(--gold); font-weight: 800; text-transform: uppercase;">Öğrenciler &amp; Skorlar</span>
                    <h3 style="font-size: 1.35rem; font-weight: 900; color: #FFF; margin-top: 0.2rem;"><?= $dbStats['students'] ?> Öğrenci · <?= $dbStats['scores'] ?> Sınav</h3>
                </div>
                <span style="font-size: 2rem;">🎓</span>
            </div>
            <p style="font-size: 0.75rem; color: #9CA3AF; margin-top: 0.5rem;">Tüm yıldız ve test geçmişi yerel SQLite dosyasında saklanır.</p>
        </div>

        <div class="card">
            <div style="display: flex; align-items: center; justify-content: space-between;">
                <div>
                    <span style="font-size: 0.75rem; color: var(--gold); font-weight: 800; text-transform: uppercase;">Yedekleme</span>
                    <h3 style="font-size: 1.1rem; font-weight: 900; color: #FFF; margin-top: 0.3rem;"><a href="../api/backup.php" class="btn btn-primary" style="padding: 0.45rem 0.9rem; font-size: 0.78rem;">📥 .sqlite Yedeği İndir</a></h3>
                </div>
                <span style="font-size: 2rem;">💾</span>
            </div>
            <p style="font-size: 0.75rem; color: #9CA3AF; margin-top: 0.5rem;">Tek dosya yedeği ile verilerinizi güvenle saklayın.</p>
        </div>
    </div>
</div>
</body>
</html>
