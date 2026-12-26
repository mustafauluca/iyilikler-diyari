<?php
/**
 * İyilikler Diyarı — Güvenli Veritabanı Migration Aracı (MySQL/MariaDB & SQLite)
 * Kullanım:
 *   1) CLI: php migrate.php --dry-run   veya   php migrate.php --apply
 *   2) Web (Yalnızca yönetici oturumu + CSRF + tek kullanımlık kilit ile)
 */

$isCli = (PHP_SAPI === 'cli');

// Web kökünün bulunması (/release içinden veya proje kökünden çalışabilir)
$possibleRoots = [
    dirname(__DIR__) . '/release',
    dirname(__DIR__) . '/public',
    dirname(__DIR__),
];

$appRoot = null;
foreach ($possibleRoots as $candidate) {
    if (file_exists($candidate . '/api/config.php') && file_exists($candidate . '/api/database.php')) {
        $appRoot = $candidate;
        break;
    }
}

if (!$appRoot) {
    $msg = "HATA: api/config.php ve api/database.php bulunamadı.\n";
    if ($isCli) {
        fwrite(STDERR, $msg);
        exit(1);
    }
    http_response_code(500);
    exit(htmlspecialchars($msg));
}

require_once $appRoot . '/api/config.php';
require_once $appRoot . '/api/database.php';

if (!$isCli) {
    // Web üzerinden çalışıyorsa mutlaka yönetici oturumu ve kilit kontrolü yap
    if (file_exists(__DIR__ . '/migration.lock')) {
        http_response_code(423);
        exit('Migration kilitli (migration.lock mevcut). Tekrar çalıştırmak için CLI kullanın veya migration.lock dosyasını inceleyin.');
    }
    if (empty($_SESSION['admin_logged_in'])) {
        http_response_code(403);
        exit('Yetkisiz erişim. Lütfen önce yönetici panelinden giriş yapın.');
    }
}

$db = Database::getInstance();
$pdo = $db->getPDO();
$driver = $db->getDriver();
$versionsDir = __DIR__ . '/versions';
$files = glob($versionsDir . '/*.sql');
sort($files, SORT_NATURAL);

$report = [
    'driver' => $driver,
    'started_at' => date('c'),
    'applied' => [],
    'skipped' => [],
    'errors' => [],
    'counts_before' => $db->getTableStats(),
    'counts_after' => [],
    'legacy_import' => ['settings' => 0, 'scores' => 0],
];

// schema_migrations tablosunu hazırla
if ($driver === 'mysql') {
    $pdo->exec("CREATE TABLE IF NOT EXISTS `schema_migrations` (
        `version` VARCHAR(64) PRIMARY KEY,
        `description` VARCHAR(255) NOT NULL,
        `checksum` VARCHAR(64) NOT NULL,
        `applied_at` DATETIME DEFAULT CURRENT_TIMESTAMP
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
} else {
    $pdo->exec("CREATE TABLE IF NOT EXISTS schema_migrations (
        version TEXT PRIMARY KEY,
        description TEXT NOT NULL,
        checksum TEXT NOT NULL,
        applied_at TEXT DEFAULT (datetime('now'))
    )");
}

$dryRun = $isCli && in_array('--dry-run', $argv ?? [], true);
$shouldRun = $isCli ? !$dryRun : ($_SERVER['REQUEST_METHOD'] === 'POST' && verifyCsrfToken($_POST['csrf_token'] ?? ''));

if ($shouldRun) {
    if ($driver === 'mysql') {
        foreach ($files as $file) {
            $version = basename($file, '.sql');
            $sqlRaw = file_get_contents($file);
            $checksum = hash('sha256', $sqlRaw);

            $stmt = $pdo->prepare('SELECT checksum FROM `schema_migrations` WHERE `version` = ? LIMIT 1');
            $stmt->execute([$version]);
            $existing = $stmt->fetchColumn();

            if ($existing !== false) {
                if ($existing !== $checksum && strpos($existing, 'manual-sql-') !== 0) {
                    $report['errors'][] = "Uyarısız değişiklik tespit edildi: {$version} dosyası daha önce farklı checksum ile uygulanmış!";
                    break;
                }
                $report['skipped'][] = $version;
                continue;
            }

            try {
                // Yorum satırlarını temizleyip statement bazında çalıştır
                $lines = preg_split('/\R/', $sqlRaw);
                $clean = [];
                foreach ($lines as $ln) {
                    if (strpos(ltrim($ln), '--') === 0 || trim($ln) === '') continue;
                    $clean[] = $ln;
                }
                $stmts = preg_split('/;\s*(?:\R|$)/', implode("\n", $clean));
                foreach ($stmts as $s) {
                    $s = trim($s);
                    if ($s !== '') {
                        $pdo->exec($s);
                    }
                }
                $ins = $pdo->prepare('INSERT INTO `schema_migrations` (`version`, `description`, `checksum`) VALUES (?, ?, ?)');
                $ins->execute([$version, 'PHP Migration Runner', $checksum]);
                $report['applied'][] = $version;
            } catch (Exception $e) {
                $report['errors'][] = "{$version}: " . $e->getMessage();
                break;
            }
        }
    } else {
        // SQLite için şema ve güvenli veri senkronizasyonu (DROP/DELETE içermez)
        $db->initializeSchema();
        $schemaChecksum = hash_file('sha256', $appRoot . '/database/schema_sqlite.sql');
        $stmtChk = $pdo->prepare('SELECT version FROM schema_migrations WHERE version = ?');
        $stmtChk->execute(['sqlite_sync_2_6_0']);
        if (!$stmtChk->fetchColumn()) {
            $ins = $pdo->prepare('INSERT INTO schema_migrations (version, description, checksum) VALUES (?, ?, ?)');
            $ins->execute(['sqlite_sync_2_6_0', 'SQLite 2.6.0 şema ve indeks senkronizasyonu', $schemaChecksum]);
            $report['applied'][] = 'sqlite_sync_2_6_0';
        } else {
            $report['skipped'][] = 'sqlite_sync_2_6_0';
        }

        // Eksik yeni ayarları tamamla
        $defaults = [
            'grafik_fizik_kalitesi' => '4',
            'tema_modu' => 'acik',
            'oyun_sesleri' => '{}',
            'gecme_orani' => '0.8',
        ];
        foreach ($defaults as $k => $v) {
            $chk = $pdo->prepare('SELECT key_name FROM settings WHERE key_name = ?');
            $chk->execute([$k]);
            if (!$chk->fetchColumn()) {
                $db->upsertSetting($k, $v, 'Migration ile eklendi');
            }
        }
    }

    // Legacy ayarlar.json'dan eksik ayarları içe aktar (mevcut DB ayarını ezmez)
    $ayarlarFile = $appRoot . '/ayarlar.json';
    if (empty($report['errors']) && file_exists($ayarlarFile)) {
        $legacySettings = json_decode(@file_get_contents($ayarlarFile), true);
        if (is_array($legacySettings)) {
            $allowed = ['bayram_tatil_modu', 'hafta_ici_oyun_suresi_dk', 'hafta_sonu_oyun_suresi_dk', 'mola_suresi_dk', 'gecme_orani', 'tema_modu', 'oyun_sesleri'];
            foreach ($allowed as $k) {
                if (array_key_exists($k, $legacySettings)) {
                    $chk = $pdo->prepare('SELECT key_name FROM settings WHERE key_name = ?');
                    $chk->execute([$k]);
                    if (!$chk->fetchColumn()) {
                        $val = is_string($legacySettings[$k]) ? $legacySettings[$k] : json_encode($legacySettings[$k], JSON_UNESCAPED_UNICODE);
                        $db->upsertSetting($k, $val, 'Legacy ayarlar.json üzerinden taşındı');
                        $report['legacy_import']['settings']++;
                    }
                }
            }
        }
    }

    // Legacy dersler/*/skor.csv dosyalarını skor tablosuna ekle (kopya kontrolüyle, CSV silinmez)
    if (empty($report['errors'])) {
        $csvFiles = glob($appRoot . '/dersler/*/skor.csv') ?: [];
        $checkScoreStmt = $pdo->prepare('SELECT COUNT(*) FROM scores WHERE student_name = ? AND lesson_slug = ? AND stage_id = ? AND test_no = ? AND created_at = ?');
        $insertScoreStmt = $pdo->prepare('INSERT INTO scores (student_name, lesson_slug, stage_id, test_no, correct_count, total_count, percentage, passed, duration_sec, mistakes_json, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
        foreach ($csvFiles as $csvPath) {
            $lessonSlug = basename(dirname($csvPath));
            if (($fh = @fopen($csvPath, 'r')) !== false) {
                $header = fgetcsv($fh);
                while (($row = fgetcsv($fh)) !== false) {
                    if (count($row) < 8) continue;
                    $createdAt = trim($row[0]);
                    $ad = trim($row[1]) ?: 'Misafir';
                    $asama = trim($row[2]);
                    $testNo = intval($row[3]);
                    $dogru = intval($row[4]);
                    $toplam = max(1, intval($row[5]));
                    $yuzde = intval($row[6]);
                    $gecti = intval($row[7]);
                    $sure = isset($row[8]) ? intval($row[8]) : 0;
                    $hatalar = isset($row[9]) ? json_encode(array_filter(explode(';', $row[9])), JSON_UNESCAPED_UNICODE) : '[]';

                    $checkScoreStmt->execute([$ad, $lessonSlug, $asama, $testNo, $createdAt]);
                    if (intval($checkScoreStmt->fetchColumn()) === 0) {
                        $insertScoreStmt->execute([$ad, $lessonSlug, $asama, $testNo, $dogru, $toplam, $yuzde, $gecti, $sure, $hatalar, $createdAt ?: date('Y-m-d H:i:s')]);
                        $report['legacy_import']['scores']++;
                    }
                }
                fclose($fh);
            }
        }
    }

    if (!$isCli && empty($report['errors'])) {
        @file_put_contents(__DIR__ . '/migration.lock', 'Migrated at ' . date('c'));
    }
}

$report['counts_after'] = $db->getTableStats();

if ($isCli) {
    echo json_encode($report, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE) . "\n";
    exit(empty($report['errors']) ? 0 : 1);
}

$csrfToken = getCsrfToken();
?>
<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8">
  <title>Veritabanı Migration Aracı | İyilikler Diyarı</title>
  <style>
    body { background: #121316; color: #FAF7F0; font-family: system-ui, sans-serif; padding: 2rem; max-width: 780px; margin: auto; }
    .card { background: #1A1C20; border: 1px solid #D4AF37; border-radius: 16px; padding: 1.5rem; margin-bottom: 1rem; }
    .btn { background: #1B4D3E; color: #F3E5AB; border: 1px solid #D4AF37; padding: 0.7rem 1.4rem; border-radius: 10px; font-weight: bold; cursor: pointer; }
    pre { background: #0E0F12; padding: 1rem; border-radius: 10px; overflow: auto; font-size: 0.85rem; }
  </style>
</head>
<body>
  <div class="card">
    <h2>🛠️ İyilikler Diyarı — Güvenli Veritabanı Migration</h2>
    <p>Aktif Motor: <strong><?= htmlspecialchars(strtoupper($driver)) ?></strong> · Sürüm: <strong>2.6.0-schema-004</strong></p>
    <p style="color:#FCD34D;">Uyarı: İşlem öncesi tam veritabanı yedeği aldığınızdan emin olun.</p>
    <form method="POST">
      <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken) ?>">
      <button type="submit" class="btn">🚀 Migration'ı Güvenle Uygula</button>
    </form>
  </div>
  <div class="card">
    <h3>Durum &amp; Sonuç Raporu</h3>
    <pre><?= htmlspecialchars(json_encode($report, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE)) ?></pre>
  </div>
</body>
</html>
