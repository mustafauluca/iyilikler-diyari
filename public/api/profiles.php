<?php
/**
 * İyilikler Diyarı — Profil Yönetimi API (SQLite & MySQL)
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/auth.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    if (!isPlatformInstalled()) {
        jsonResponse(['ok' => true, 'profiles' => []]);
    }
    $rows = Database::getInstance()->getPDO()->query('SELECT * FROM profiles ORDER BY id ASC')->fetchAll();
    jsonResponse(['ok' => true, 'profiles' => $rows]);
}

if ($method === 'POST') {
    requireSameOriginAjax();
    requireAdminAuth();
    $input = json_decode(file_get_contents('php://input'), true) ?: $_POST;
    $slug = trim($input['slug'] ?? '');
    $name = trim($input['name'] ?? '');
    $weekday_play_min = max(5, intval($input['weekday_play_min'] ?? 30));
    $weekend_play_min = max(5, intval($input['weekend_play_min'] ?? 60));
    $break_min = max(0, intval($input['break_min'] ?? 10));
    $is_free_play = !empty($input['is_free_play']) ? 1 : 0;
    $is_active = isset($input['is_active']) ? intval($input['is_active']) : 1;

    if ($slug === '' || $name === '') {
        jsonResponse(['ok' => false, 'error' => 'Profil adı ve slug zorunludur.'], 400);
    }

    Database::getInstance()->upsertProfile($slug, $name, $weekday_play_min, $weekend_play_min, $break_min, $is_free_play, $is_active);
    jsonResponse(['ok' => true, 'message' => 'Profil veritabanına kaydedildi.']);
}
