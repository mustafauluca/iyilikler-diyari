<?php
/**
 * İyilikler Diyarı — Öğrenci ve Skor Yönetimi API (SQLite & MySQL)
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/auth.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    requireAdminAuth();
    if (!isPlatformInstalled()) {
        jsonResponse(['ok' => true, 'students' => []]);
    }
    $rows = Database::getInstance()->getPDO()->query('SELECT * FROM students ORDER BY total_stars DESC, id DESC')->fetchAll();
    jsonResponse(['ok' => true, 'students' => $rows]);
}

if ($method === 'POST') {
    requireSameOriginAjax();
    if (!isPlatformInstalled()) {
        jsonResponse(['ok' => true, 'skipped' => true]);
    }
    $input = json_decode(file_get_contents('php://input'), true) ?: $_POST;
    $name = mb_substr(trim(strval($input['name'] ?? 'Misafir')), 0, 64) ?: 'Misafir';
    $stars = max(0, min(1000000, intval($input['stars'] ?? 0)));
    $rawLessons = $input['completed_lessons'] ?? [];
    if (is_array($rawLessons)) {
        $rawLessons = array_slice($rawLessons, 0, 64);
        $completed_lessons = json_encode(array_values($rawLessons), JSON_UNESCAPED_UNICODE);
    } else {
        $completed_lessons = mb_substr(strval($rawLessons), 0, 4096) ?: '[]';
    }

    Database::getInstance()->upsertStudent($name, $stars, $completed_lessons);

    jsonResponse(['ok' => true, 'message' => 'Öğrenci verisi veritabanına güncellendi.']);
}
