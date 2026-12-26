<?php
/**
 * İyilikler Diyarı — Kurulum Sihirbazı API (SQLite 3 & MySQL/MariaDB Destekli)
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/auth.php';

$method = $_SERVER['REQUEST_METHOD'];
$action = $_GET['action'] ?? $_POST['action'] ?? ($method === 'GET' ? 'status' : 'install');

function buildEnvChecks() {
    $phpOk = version_compare(PHP_VERSION, '7.4.0', '>=');
    $sqliteOk = extension_loaded('pdo_sqlite') || class_exists('SQLite3');
    $mysqlOk = extension_loaded('pdo_mysql');
    $dbDirWritable = is_dir(DATABASE_DIR) && is_writable(DATABASE_DIR);
    $uploadsWritable = is_dir(UPLOADS_PATH) && is_writable(UPLOADS_PATH);
    $installed = isPlatformInstalled();

    return [
        [
            'id' => 'php_version',
            'label' => 'PHP Sürüm Kontrolü (7.4+)',
            'passed' => $phpOk,
            'detail' => 'Mevcut PHP ' . PHP_VERSION,
        ],
        [
            'id' => 'sqlite_engine',
            'label' => 'Veritabanı Sürücüsü (PDO_SQLITE / PDO_MYSQL)',
            'passed' => ($sqliteOk || $mysqlOk),
            'detail' => 'SQLite: ' . ($sqliteOk ? 'Aktif' : 'Yok') . ' · MySQL: ' . ($mysqlOk ? 'Aktif' : 'Yok'),
        ],
        [
            'id' => 'data_dir',
            'label' => 'Veritabanı Dizini Yazma İzni',
            'passed' => $dbDirWritable,
            'detail' => $dbDirWritable ? 'database/ yazılabilir' : 'database/ klasörüne yazma izni (chmod 755) verin',
        ],
        [
            'id' => 'uploads_dir',
            'label' => 'Ses & Medya Yükleme Dizini',
            'passed' => $uploadsWritable,
            'detail' => $uploadsWritable ? 'uploads/ yazılabilir' : 'uploads/ klasörüne yazma izni verin',
        ],
        [
            'id' => 'install_lock',
            'label' => 'Kurulum Durumu',
            'passed' => true,
            'detail' => $installed ? 'Kurulum tamamlanmış (Kilitli)' : 'İlk kurulum bekleniyor',
        ],
    ];
}

if ($action === 'status' && $method === 'GET') {
    $installed = isPlatformInstalled();
    $isAdmin = checkAdminAuth();
    $driver = getConfiguredDbDriver();
    $engineLabel = $driver === 'mysql' ? 'MySQL / MariaDB (PDO)' : 'SQLite 3 (PDO)';

    if ($installed && !$isAdmin) {
        jsonResponse([
            'ok' => true,
            'installed' => true,
            'db_engine' => $engineLabel,
            'checks' => [],
        ]);
    }

    $dbFile = getConfiguredSqliteFilename();
    $dbPath = getSqliteDbPath();
    $size = ($driver === 'sqlite' && file_exists($dbPath)) ? filesize($dbPath) : 0;
    $stats = null;
    if ($installed) {
        try {
            $stats = Database::getInstance()->getTableStats();
        } catch (Exception $e) {
            $stats = null;
        }
    }

    jsonResponse([
        'ok' => true,
        'installed' => $installed,
        'db_engine' => $engineLabel,
        'db_file' => $driver === 'mysql' ? Database::getInstance()->getDbLabel() : ('database/' . $dbFile),
        'db_size_bytes' => $size,
        'checks' => buildEnvChecks(),
        'stats' => $stats,
    ]);
}

if ($action === 'reset' && $method === 'POST') {
    requireSameOriginAjax();
    requireAdminAuth();
    if (file_exists(INSTALL_LOCK_FILE)) {
        @unlink(INSTALL_LOCK_FILE);
    }
    jsonResponse(['ok' => true, 'message' => 'Kurulum kilidi kaldırıldı. Kurulum Sihirbazı tekrar çalıştırılabilir.']);
}

if ($method === 'POST') {
    requireSameOriginAjax();
    if (isPlatformInstalled()) {
        jsonResponse(['ok' => false, 'error' => 'Platform zaten kurulmuş. Yeniden kurulum için yönetici sıfırlaması gerekir.'], 403);
    }

    $input = json_decode(file_get_contents('php://input'), true);
    if (!is_array($input)) {
        $input = $_POST;
    }

    $driver = (($input['dbDriver'] ?? 'sqlite') === 'mysql') ? 'mysql' : 'sqlite';
    $dbFilename = 'iyilikler_diyari.sqlite';

    $dbConfigPayload = ['driver' => $driver];
    if ($driver === 'sqlite') {
        $fnCheck = sanitizeSqliteFilename($input['dbFilename'] ?? 'iyilikler_diyari.sqlite');
        if (!$fnCheck['ok']) {
            jsonResponse(['ok' => false, 'error' => $fnCheck['error']], 400);
        }
        $dbFilename = $fnCheck['filename'];
        $dbConfigPayload['db_filename'] = $dbFilename;
    } else {
        $mysqlHost = trim(strval($input['mysqlHost'] ?? '127.0.0.1'));
        $mysqlPort = max(1, min(65535, intval($input['mysqlPort'] ?? 3306)));
        $mysqlDb = trim(strval($input['mysqlDatabase'] ?? ''));
        $mysqlUser = trim(strval($input['mysqlUser'] ?? ''));
        $mysqlPass = strval($input['mysqlPassword'] ?? '');
        if ($mysqlHost === '' || $mysqlDb === '' || $mysqlUser === '') {
            jsonResponse(['ok' => false, 'error' => 'MySQL sunucu, veritabanı adı ve kullanıcı adı zorunludur.'], 400);
        }
        $dbConfigPayload['mysql'] = [
            'host' => $mysqlHost,
            'port' => $mysqlPort,
            'database' => $mysqlDb,
            'username' => $mysqlUser,
            'password' => $mysqlPass,
            'charset' => 'utf8mb4',
        ];
    }

    $siteTitle = trim(strval($input['siteTitle'] ?? 'İyilikler Diyarı - Elif-Ba ve İslami Macera Platformu'));
    $adminUser = trim(strval($input['adminUsername'] ?? 'admin'));
    $adminPass = strval($input['adminPassword'] ?? '');
    $adminPassConfirm = strval($input['adminPasswordConfirm'] ?? '');
    $seedSample = isset($input['seedSampleData']) ? (bool)$input['seedSampleData'] : true;
    $weekdayMin = max(5, min(240, intval($input['weekdayPlayMin'] ?? 30)));
    $weekendMin = max(5, min(300, intval($input['weekendPlayMin'] ?? 60)));
    $breakMin = max(0, min(60, intval($input['breakMin'] ?? 10)));
    $passRate = max(0.5, min(1.0, floatval($input['passRate'] ?? 0.8)));
    $bayramFree = !empty($input['bayramTatilModu']);

    if (!preg_match('/^[a-zA-Z0-9_.-]{3,32}$/', $adminUser)) {
        jsonResponse(['ok' => false, 'error' => 'Yönetici kullanıcı adı 3-32 karakter olmalıdır.'], 400);
    }
    if (strlen($adminPass) < 8) {
        jsonResponse(['ok' => false, 'error' => 'Yönetici şifresi en az 8 karakter olmalıdır.'], 400);
    }
    if ($adminPass !== $adminPassConfirm) {
        jsonResponse(['ok' => false, 'error' => 'Şifreler birbiriyle eşleşmiyor.'], 400);
    }

    file_put_contents(DB_CONFIG_FILE, json_encode($dbConfigPayload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));

    try {
        $db = Database::resetInstance($dbConfigPayload);
        $db->initializeSchema();
        $pdo = $db->getPDO();

        $hash = password_hash($adminPass, PASSWORD_DEFAULT);
        $db->upsertAdmin($adminUser, $hash, 'admin@iyiliklerdiyari.local');

        $defaultAnnouncement = [
            'aktif' => true,
            'baslik' => '📢 Önemli Duyuru: Harf Sınavı',
            'metin' => "Sevgili öğrencilerimiz, Çarşamba günü saat 14:00'te 1. Ders Harfler sınavı yapılacaktır. Hepinize başarılar dileriz!",
            'tarih' => date('d.m.Y'),
            'oncelik' => 'onemli',
        ];
        $defaultVolumes = [
            'voiceVolume' => 1.0,
            'sfxVolume' => 0.22,
            'celebrationVolume' => 0.48,
        ];

        $db->upsertSetting('site_title', $siteTitle, 'Platform başlığı');
        $db->upsertSetting('bayram_tatil_modu', json_encode($bayramFree), 'Bayram/Tatil serbest oyun modu');
        $db->upsertSetting('hafta_ici_oyun_suresi_dk', strval($weekdayMin), 'Hafta içi oyun süresi');
        $db->upsertSetting('hafta_sonu_oyun_suresi_dk', strval($weekendMin), 'Hafta sonu oyun süresi');
        $db->upsertSetting('mola_suresi_dk', strval($breakMin), 'Zorunlu mola süresi');
        $db->upsertSetting('gecme_orani', strval($passRate), 'Test geçme oranı');
        $db->upsertSetting('active_profile', $bayramFree ? 'bayram' : 'normal', 'Aktif profil');
        $db->upsertSetting('sound_mode', 'mp3_first_then_tts', 'Ses çalma önceliği');
        $db->upsertSetting('grafik_fizik_kalitesi', '4', '3D ve fizik motoru kalite seviyesi (1-5)');
        $db->upsertSetting('tema_modu', 'acik', 'Portal tema modu (acik, koyu, mushaf)');
        $db->upsertSetting('oyun_sesleri', '{}', 'Oyun bazlı arka plan ses ayarları');
        $db->upsertSetting('duyuru', json_encode($defaultAnnouncement, JSON_UNESCAPED_UNICODE), 'Öğrenci duyuru panosu');
        $db->upsertSetting('ses_ayarlari', json_encode($defaultVolumes), 'Ses mikseri seviyeleri');

        $db->upsertProfile('normal', 'Normal Eğitim Profili', $weekdayMin, $weekendMin, $breakMin, 0, 1);
        $db->upsertProfile('hafta_sonu', 'Hafta Sonu Profili', max($weekdayMin, 45), max($weekendMin, 90), $breakMin, 0, 1);
        $db->upsertProfile('bayram', 'Bayram Profili (Serbest Oyun)', 120, 120, 5, 1, 1);
        $db->upsertProfile('tatil', 'Yarıyıl & Yaz Tatili Profili', 60, 90, 10, 1, 1);
        $db->upsertProfile('serbest', 'Sınırsız Serbest Mod', 180, 180, 0, 1, 1);

        if ($seedSample) {
            $cntRules = intval($pdo->query('SELECT COUNT(*) FROM calendar_rules')->fetchColumn());
            if ($cntRules === 0) {
                $stmtRule = $pdo->prepare('INSERT INTO calendar_rules (title, rule_type, start_date, end_date, profile_slug, is_active, description) VALUES (?, ?, ?, ?, ?, 1, ?)');
                $stmtRule->execute(['Ramazan Bayramı', 'religious_holiday', '2026-03-20', '2026-03-23', 'bayram', 'Ramazan Bayramı süresince oyunlar serbest açılır.']);
                $stmtRule->execute(['Kurban Bayramı', 'religious_holiday', '2026-05-27', '2026-05-30', 'bayram', 'Kurban Bayramı serbest oyun izni.']);
                $stmtRule->execute(['Yarıyıl Tatili', 'school_break', '2027-01-18', '2027-02-01', 'tatil', 'Sömestr tatili esnek oyun saatleri.']);
            }
            $cntAnn = intval($pdo->query('SELECT COUNT(*) FROM announcements')->fetchColumn());
            if ($cntAnn === 0) {
                $stmtAnn = $pdo->prepare('INSERT INTO announcements (title, content, audience, is_important, start_date, end_date, is_active) VALUES (?, ?, ?, ?, ?, ?, 1)');
                $stmtAnn->execute([$defaultAnnouncement['baslik'], $defaultAnnouncement['metin'], 'all', 1, '2026-01-01', '2027-12-31']);
                $stmtAnn->execute(['🌙 Hoş Geldiniz', 'İyilikler Diyarı veritabanı ile kuruldu. İyi dersler!', 'all', 0, '2026-01-01', '2027-12-31']);
            }
        }

        $gamesSeed = [
            ['ebabil', 'Ebabil: Kabe Muhafızları', 'tarih'],
            ['sahi-topu', 'Şahi Topu: İstanbul’un Fethi', 'tarih'],
            ['bedir', 'Bedir: Kum Fırtınası ve Kalkan', 'tarih'],
            ['uhud', 'Uhud: Okçular Tepesi Muhafızı', 'tarih'],
            ['mekke-fethi', 'Mekke’nin Fethi: Barış Yürüyüşü 3D', 'tarih'],
            ['tavaf-yardimcisi', 'Kâbe ve Çevresi 3D Gezgin', 'tarih'],
            ['kizildeniz', 'Kızıldeniz Yolculuğu: Asa Mucizesi', 'tarih'],
            ['yunus', 'Yunus’un Deniz Yolculuğu', 'tarih'],
            ['medine-postacisi', 'Medine Postacısı: Zeyd', 'kultur'],
            ['endulus', 'Endülüs Kaşifleri: Simya Atölyesi', 'kultur'],
            ['beytulhikme', 'Beytülhikme Muhafızı', 'kultur'],
            ['vaha', 'Elif-Ba Hafıza Vahası', 'kultur'],
            ['hezarfen', 'Hezarfen’in Kanatları', 'kultur'],
            ['cini-cezeri', 'Çini Ustası & El-Cezeri Atölyesi', 'kultur'],
            ['kedi-sudoku', 'Müezzâ Kedi Sudoku', 'kultur'],
            ['harf-bublet', 'Harf Bublet: Elif-Ba Baloncuk', 'kultur'],
            ['kelime-avcisi', 'İyilik Kelime Bulmaca', 'kultur'],
            ['blok-mozaik', 'Yıldız Blok Bulmaca', 'kultur'],
            ['01_hicret', 'Hicret: İyilik Kervanı 3D', '3d'],
            ['02_muezza', 'Müezzâ ile Elif-Ba Avlusu 3D', '3d'],
            ['03_kitmir', 'Kıtmir ile Dua Vahası 3D', '3d'],
            ['04_abdest', 'Şadırvan Abdest Macerası 3D', '3d'],
            ['05_zeka', 'İslami Hafıza Avlusu 3D', '3d'],
            ['06_sartlar', 'İslam & İman Bahçesi 3D', '3d'],
            ['tavaf-macerasi', 'Tavaf Macerası 3D: İlim Halkası', '3d'],
            ['saglikli-kosu', 'Sağlıklı Koşu: İyilik ve Şifa 3D', '3d'],
        ];
        foreach ($gamesSeed as $g) {
            $db->upsertGame($g[0], $g[1], $g[2], 1);
        }

        file_put_contents(INSTALL_LOCK_FILE, json_encode([
            'installed_at' => date('c'),
            'driver' => $driver,
            'db_file' => $driver === 'mysql' ? $db->getDbLabel() : $dbFilename,
            'admin_username' => $adminUser,
        ], JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));

        $ayarlarPath = ROOT_PATH . '/ayarlar.json';
        $ayarlar = file_exists($ayarlarPath) ? (json_decode(file_get_contents($ayarlarPath), true) ?: []) : [];
        unset($ayarlar['admin_sifre']);
        $ayarlar['bayram_tatil_modu'] = $bayramFree;
        $ayarlar['hafta_ici_oyun_suresi_dk'] = $weekdayMin;
        $ayarlar['hafta_sonu_oyun_suresi_dk'] = $weekendMin;
        $ayarlar['mola_suresi_dk'] = $breakMin;
        $ayarlar['gecme_orani'] = $passRate;
        $ayarlar['tema_modu'] = 'acik';
        $ayarlar['duyuru'] = $defaultAnnouncement;
        file_put_contents($ayarlarPath, json_encode($ayarlar, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));

        session_regenerate_id(true);
        $_SESSION['admin_logged_in'] = true;
        $_SESSION['admin_username'] = $adminUser;
        $_SESSION['admin_login_time'] = time();

        $dbPath = getSqliteDbPath($dbFilename);
        jsonResponse([
            'ok' => true,
            'driver' => $driver,
            'db_file' => $driver === 'mysql' ? $db->getDbLabel() : ('database/' . $dbFilename),
            'db_size_bytes' => ($driver === 'sqlite' && file_exists($dbPath)) ? filesize($dbPath) : 0,
            'user' => $adminUser,
            'message' => 'Kurulum başarıyla tamamlandı!',
        ]);
    } catch (Exception $e) {
        jsonResponse(['ok' => false, 'error' => 'Kurulum sırasında veritabanı hatası oluştu: ' . $e->getMessage()], 500);
    }
}
