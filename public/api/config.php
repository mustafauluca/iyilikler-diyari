<?php
/**
 * İyilikler Diyarı — Sistem Yapılandırması (SQLite 3 & MySQL/MariaDB Çift Motor Destekli)
 */

if (session_status() === PHP_SESSION_NONE) {
    $isHttps = (!empty($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off') || (($_SERVER['HTTP_X_FORWARDED_PROTO'] ?? '') === 'https');
    if (PHP_VERSION_ID >= 70300) {
        session_set_cookie_params([
            'lifetime' => 43200,
            'path' => '/',
            'secure' => $isHttps,
            'httponly' => true,
            'samesite' => $isHttps ? 'None' : 'Lax',
        ]);
    }
    session_start();
}

define('ROOT_PATH', dirname(__DIR__));
define('DATABASE_DIR', ROOT_PATH . '/database');
define('UPLOADS_PATH', ROOT_PATH . '/uploads');
define('INSTALL_LOCK_FILE', DATABASE_DIR . '/installed.lock');
define('DB_CONFIG_FILE', DATABASE_DIR . '/db_config.json');
define('LOCAL_CONFIG_FILE', __DIR__ . '/config.local.php');

if (!is_dir(DATABASE_DIR)) {
    @mkdir(DATABASE_DIR, 0755, true);
}
if (!is_dir(UPLOADS_PATH)) {
    @mkdir(UPLOADS_PATH, 0755, true);
}

// Opsiyonel harici/yerel PHP yapılandırması (üretimde config.example.php kopyalanarak kullanılır)
$__LOCAL_DB_CONFIG = file_exists(LOCAL_CONFIG_FILE) ? (require LOCAL_CONFIG_FILE) : [];
if (!is_array($__LOCAL_DB_CONFIG)) {
    $__LOCAL_DB_CONFIG = [];
}

function getDbConfig() {
    global $__LOCAL_DB_CONFIG;

    $cfg = [
        'driver' => 'sqlite',
        'db_filename' => 'iyilikler_diyari.sqlite',
        'mysql' => [
            'host' => '127.0.0.1',
            'port' => 3306,
            'database' => '',
            'username' => '',
            'password' => '',
            'charset' => 'utf8mb4',
        ],
    ];

    if (file_exists(DB_CONFIG_FILE)) {
        $jsonCfg = json_decode(@file_get_contents(DB_CONFIG_FILE), true);
        if (is_array($jsonCfg)) {
            if (!empty($jsonCfg['driver']) && in_array($jsonCfg['driver'], ['sqlite', 'mysql'], true)) {
                $cfg['driver'] = $jsonCfg['driver'];
            }
            if (!empty($jsonCfg['db_filename'])) {
                $checked = sanitizeSqliteFilename($jsonCfg['db_filename']);
                if ($checked['ok']) {
                    $cfg['db_filename'] = $checked['filename'];
                }
            }
            if (!empty($jsonCfg['mysql']) && is_array($jsonCfg['mysql'])) {
                $cfg['mysql'] = array_merge($cfg['mysql'], $jsonCfg['mysql']);
            }
        }
    }

    if (!empty($__LOCAL_DB_CONFIG)) {
        if (!empty($__LOCAL_DB_CONFIG['driver']) && in_array($__LOCAL_DB_CONFIG['driver'], ['sqlite', 'mysql'], true)) {
            $cfg['driver'] = $__LOCAL_DB_CONFIG['driver'];
        }
        if (!empty($__LOCAL_DB_CONFIG['db_filename'])) {
            $checked = sanitizeSqliteFilename($__LOCAL_DB_CONFIG['db_filename']);
            if ($checked['ok']) {
                $cfg['db_filename'] = $checked['filename'];
            }
        }
        if (!empty($__LOCAL_DB_CONFIG['mysql']) && is_array($__LOCAL_DB_CONFIG['mysql'])) {
            $cfg['mysql'] = array_merge($cfg['mysql'], $__LOCAL_DB_CONFIG['mysql']);
        }
    }

    return $cfg;
}

function getConfiguredDbDriver() {
    $cfg = getDbConfig();
    return $cfg['driver'] === 'mysql' ? 'mysql' : 'sqlite';
}

function sanitizeSqliteFilename($raw) {
    $trimmed = trim(strval($raw));
    if ($trimmed === '' || strpos($trimmed, '..') !== false || strpos($trimmed, '/') !== false || strpos($trimmed, '\\') !== false || strpos($trimmed, "\0") !== false) {
        return ['ok' => false, 'filename' => 'iyilikler_diyari.sqlite', 'error' => 'Geçersiz veritabanı dosya adı.'];
    }
    if (!preg_match('/\.(sqlite|db)$/i', $trimmed)) {
        $trimmed .= '.sqlite';
    }
    if (!preg_match('/^[a-zA-Z0-9_-]{3,48}\.(sqlite|db)$/i', $trimmed)) {
        return ['ok' => false, 'filename' => 'iyilikler_diyari.sqlite', 'error' => 'Dosya adı 3-48 karakter olmalı ve yalnızca harf, rakam, - veya _ içermelidir.'];
    }
    return ['ok' => true, 'filename' => $trimmed];
}

function getConfiguredSqliteFilename() {
    $cfg = getDbConfig();
    return $cfg['db_filename'] ?: 'iyilikler_diyari.sqlite';
}

function getSqliteDbPath($filename = null) {
    $name = $filename ? sanitizeSqliteFilename($filename)['filename'] : getConfiguredSqliteFilename();
    return DATABASE_DIR . '/' . $name;
}

function isPlatformInstalled() {
    if (!file_exists(INSTALL_LOCK_FILE)) {
        return false;
    }
    if (getConfiguredDbDriver() === 'mysql') {
        $cfg = getDbConfig();
        return !empty($cfg['mysql']['database']) && !empty($cfg['mysql']['username']);
    }
    return file_exists(getSqliteDbPath());
}

function jsonResponse($data, $statusCode = 200) {
    http_response_code($statusCode);
    header('Content-Type: application/json; charset=UTF-8');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_PRETTY_PRINT);
    exit;
}

function getCsrfToken() {
    if (empty($_SESSION['csrf_token'])) {
        $_SESSION['csrf_token'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['csrf_token'];
}

function verifyCsrfToken($candidate) {
    $expected = $_SESSION['csrf_token'] ?? '';
    if (!$expected || !is_string($candidate) || $candidate === '') {
        return false;
    }
    return hash_equals($expected, $candidate);
}

function requireSameOriginAjax() {
    $origin = $_SERVER['HTTP_ORIGIN'] ?? '';
    if ($origin === '') {
        return;
    }
    $originHost = parse_url($origin, PHP_URL_HOST);
    $serverHost = $_SERVER['HTTP_X_FORWARDED_HOST'] ?? ($_SERVER['HTTP_HOST'] ?? '');
    $serverHostOnly = explode(':', $serverHost)[0];
    if (!$originHost || strcasecmp($originHost, $serverHostOnly) !== 0) {
        jsonResponse(['ok' => false, 'error' => 'Geçersiz istek kaynağı.'], 403);
    }
}
