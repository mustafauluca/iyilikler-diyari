<?php
/**
 * İyilikler Diyarı — İstatistik ve Veritabanı Durum API (SQLite & MySQL)
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/auth.php';

requireAdminAuth();

$installed = isPlatformInstalled();
$driver = getConfiguredDbDriver();
$dbPath = getSqliteDbPath();
$dbSize = ($driver === 'sqlite' && file_exists($dbPath)) ? filesize($dbPath) : 0;
$tables = null;

if ($installed) {
    try {
        $tables = Database::getInstance()->getTableStats();
    } catch (Exception $e) {
        $tables = null;
    }
}

$stats = [
    'app_name' => 'İyilikler Diyarı - Elif-Ba ve İslami Macera Platformu',
    'version' => '2.6.0',
    'status' => $installed ? 'online' : 'needs_install',
    'installed' => $installed,
    'php_version' => PHP_VERSION,
    'db_engine' => $driver === 'mysql' ? 'MySQL / MariaDB (PDO)' : 'SQLite 3 (Yerel Dosya)',
    'db_file' => $driver === 'mysql' ? Database::getInstance()->getDbLabel() : ('database/' . getConfiguredSqliteFilename()),
    'db_size_bytes' => $dbSize,
    'tables' => $tables,
    'today' => date('d.m.Y'),
];

jsonResponse(['ok' => true, 'stats' => $stats]);
