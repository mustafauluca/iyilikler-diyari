<?php
/**
 * İyilikler Diyarı — Sistem Ayarları API (SQLite 3 & MySQL/MariaDB)
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/auth.php';

$method = $_SERVER['REQUEST_METHOD'];

$defaultSettings = [
    'bayram_tatil_modu' => false,
    'hafta_ici_oyun_suresi_dk' => 30,
    'hafta_sonu_oyun_suresi_dk' => 60,
    'mola_suresi_dk' => 10,
    'gecme_orani' => 0.8,
    'active_profile' => 'normal',
    'sound_mode' => 'mp3_first_then_tts',
    'duyuru' => [
        'aktif' => true,
        'baslik' => '📢 Önemli Duyuru: Harf Sınavı',
        'metin' => "Sevgili öğrencilerimiz, Çarşamba günü saat 14:00'te 1. Ders Harfler sınavı yapılacaktır. Hepinize başarılar dileriz!",
        'tarih' => date('d.m.Y'),
        'oncelik' => 'onemli',
    ],
    'ses_ayarlari' => [
        'voiceVolume' => 1.0,
        'sfxVolume' => 0.22,
        'celebrationVolume' => 0.48,
    ],
    'grafik_fizik_kalitesi' => 4,
    'tema_modu' => 'acik',
    'oyun_sesleri' => [],
    'video_katalogu' => [
        'playlists' => [],
        'videos' => [],
    ],
    'tv_yayini' => [
        'enabled' => false,
        'channelTitle' => 'İyilikler Diyarı Canlı TV',
        'description' => '',
        'streamUrl' => '',
        'backupUrl' => '',
        'posterUrl' => '',
        'streamType' => 'auto',
        'scheduleNote' => '',
    ],
    'ebeveyn_kiosk' => [
        'enabled' => false,
        'pinSet' => false,
        'pinSalt' => '',
        'pinHash' => '',
        'requirePinOnStartup' => true,
        'lockFullscreen' => true,
        'blockOtherApps' => true,
        'autoStartOnBoot' => true,
        'allowPhoneCalls' => true,
        'emergencyPhone' => '112',
    ],
];

$driver = getConfiguredDbDriver();
$engineLabel = $driver === 'mysql' ? 'MySQL / MariaDB' : 'SQLite 3';

if ($method === 'GET') {
    if (!isPlatformInstalled()) {
        jsonResponse([
            'ok' => true,
            'installed' => false,
            'db_engine' => $engineLabel,
            'settings' => $defaultSettings,
        ]);
    }

    try {
        $pdo = Database::getInstance()->getPDO();
        $rows = $pdo->query('SELECT key_name, key_value FROM settings')->fetchAll();
        $settings = $defaultSettings;
        foreach ($rows as $r) {
            $decoded = json_decode($r['key_value'], true);
            $settings[$r['key_name']] = ($decoded !== null || $r['key_value'] === 'null') ? $decoded : $r['key_value'];
        }
        jsonResponse([
            'ok' => true,
            'installed' => true,
            'db_engine' => $engineLabel,
            'settings' => $settings,
        ]);
    } catch (Exception $e) {
        jsonResponse(['ok' => true, 'installed' => false, 'db_engine' => $engineLabel, 'settings' => $defaultSettings]);
    }
}

if ($method === 'POST') {
    requireSameOriginAjax();
    requireAdminAuth();
    if (!isPlatformInstalled()) {
        jsonResponse(['ok' => false, 'error' => 'Önce kurulumu tamamlayınız.'], 409);
    }
    $input = json_decode(file_get_contents('php://input'), true) ?: $_POST;
    if (!is_array($input)) {
        jsonResponse(['ok' => false, 'error' => 'Geçersiz ayar verisi.'], 400);
    }

    $allowedKeys = [
        'site_title',
        'bayram_tatil_modu',
        'hafta_ici_oyun_suresi_dk',
        'hafta_sonu_oyun_suresi_dk',
        'mola_suresi_dk',
        'gecme_orani',
        'active_profile',
        'sound_mode',
        'duyuru',
        'ses_ayarlari',
        'deneysel_sensorler',
        'grafik_fizik_kalitesi',
        'oyun_sesleri',
        'tema_modu',
        'video_katalogu',
        'tv_yayini',
        'ebeveyn_kiosk',
    ];
    $filtered = [];
    foreach ($input as $k => $v) {
        if (in_array($k, $allowedKeys, true)) {
            $filtered[$k] = $v;
        }
    }

    try {
        $db = Database::getInstance();
        $pdo = $db->getPDO();
        foreach ($filtered as $k => $v) {
            $valStr = is_string($v) ? $v : json_encode($v, JSON_UNESCAPED_UNICODE);
            $db->upsertSetting($k, $valStr);
        }

        if (!empty($filtered['duyuru']) && is_array($filtered['duyuru']) && !empty($filtered['duyuru']['baslik']) && !empty($filtered['duyuru']['metin'])) {
            $d = $filtered['duyuru'];
            $latest = $pdo->query('SELECT id FROM announcements ORDER BY id DESC LIMIT 1')->fetch();
            if ($latest) {
                $up = $pdo->prepare('UPDATE announcements SET title=?, content=?, is_important=?, is_active=? WHERE id=?');
                $up->execute([trim(strval($d['baslik'])), trim(strval($d['metin'])), ($d['oncelik'] ?? '') === 'onemli' ? 1 : 0, !empty($d['aktif']) ? 1 : 0, $latest['id']]);
            }
        }
    } catch (Exception $e) {
        jsonResponse(['ok' => false, 'error' => 'Ayar kaydetme hatası.'], 500);
    }

    $ayarlarPath = ROOT_PATH . '/ayarlar.json';
    $current = file_exists($ayarlarPath) ? (json_decode(file_get_contents($ayarlarPath), true) ?: []) : [];
    unset($current['admin_sifre']);
    $merged = array_merge($current, $filtered);
    file_put_contents($ayarlarPath, json_encode($merged, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));

    jsonResponse(['ok' => true, 'message' => 'Ayarlar veritabanına kaydedildi.']);
}
