<?php
/**
 * İyilikler Diyarı — Yetkili Veritabanı Yedek İndirme API (SQLite & MySQL)
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/auth.php';

requireAdminAuth();

if (!isPlatformInstalled()) {
    jsonResponse(['ok' => false, 'error' => 'Veritabanı henüz oluşturulmadı.'], 404);
}

$db = Database::getInstance();

if ($db->isMysql()) {
    $pdo = $db->getPDO();
    $tables = ['admins', 'settings', 'profiles', 'calendar_rules', 'announcements', 'students', 'scores', 'games'];
    $filename = 'iyilikler_diyari_backup_' . date('Ymd_His') . '.sql';
    header('Content-Type: application/sql; charset=UTF-8');
    header('Content-Disposition: attachment; filename="' . $filename . '"');
    echo "-- İyilikler Diyarı MySQL/MariaDB Yedeği (" . date('c') . ")\nSET NAMES utf8mb4;\nSET FOREIGN_KEY_CHECKS = 0;\n\n";
    foreach ($tables as $t) {
        try {
            $rows = $pdo->query("SELECT * FROM `{$t}`")->fetchAll();
            if (!$rows) continue;
            $cols = array_map(function ($c) { return "`{$c}`"; }, array_keys($rows[0]));
            echo "-- Tablo: {$t}\n";
            foreach ($rows as $r) {
                $vals = array_map(function ($v) use ($pdo) {
                    return $v === null ? 'NULL' : $pdo->quote(strval($v));
                }, array_values($r));
                echo "INSERT IGNORE INTO `{$t}` (" . implode(', ', $cols) . ") VALUES (" . implode(', ', $vals) . ");\n";
            }
            echo "\n";
        } catch (Exception $e) {
            echo "-- {$t} okunamadı\n";
        }
    }
    echo "SET FOREIGN_KEY_CHECKS = 1;\n";
    exit;
}

$dbPath = getSqliteDbPath();
if (!file_exists($dbPath)) {
    jsonResponse(['ok' => false, 'error' => 'SQLite veritabanı dosyası bulunamadı.'], 404);
}

try {
    $db->getPDO()->exec('PRAGMA wal_checkpoint(TRUNCATE)');
} catch (Exception $e) {
    // non-fatal
}

$filename = basename($dbPath);
header('Content-Type: application/x-sqlite3');
header('Content-Disposition: attachment; filename="' . $filename . '"');
header('Content-Length: ' . filesize($dbPath));
readfile($dbPath);
exit;
