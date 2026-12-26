<?php
/**
 * İyilikler Diyarı — Test ve Sınav Skor Geçmişi API (SQLite PDO)
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/auth.php';

$method = $_SERVER['REQUEST_METHOD'];

if ($method === 'GET') {
    requireAdminAuth();
    if (!isPlatformInstalled()) {
        jsonResponse(['ok' => true, 'scores' => []]);
    }
    $rows = Database::getInstance()->getPDO()->query('SELECT * FROM scores ORDER BY id DESC LIMIT 100')->fetchAll();
    jsonResponse(['ok' => true, 'scores' => $rows]);
}

if ($method === 'POST') {
    requireSameOriginAjax();
    if (!isPlatformInstalled()) {
        jsonResponse(['ok' => true, 'skipped' => true]);
    }
    $input = json_decode(file_get_contents('php://input'), true) ?: $_POST;
    $studentName = mb_substr(trim(strval($input['student_name'] ?? $input['ad'] ?? 'Misafir')), 0, 64) ?: 'Misafir';
    $lessonSlug = mb_substr(trim(strval($input['lesson_slug'] ?? $input['lessonSlug'] ?? '')), 0, 64);
    $stageId = mb_substr(trim(strval($input['stage_id'] ?? $input['asamaId'] ?? '')), 0, 64);
    $testNo = max(1, min(999, intval($input['test_no'] ?? $input['testNo'] ?? 1)));
    $correctCount = max(0, min(1000, intval($input['correct_count'] ?? $input['dogru'] ?? 0)));
    $totalCount = max(1, min(1000, intval($input['total_count'] ?? $input['toplam'] ?? 1)));
    $percentage = max(0, min(100, intval($input['percentage'] ?? $input['yuzde'] ?? 0)));
    $passed = !empty($input['passed'] ?? $input['gecti']) ? 1 : 0;
    $durationSec = max(0, min(86400, intval($input['duration_sec'] ?? $input['sureSn'] ?? 0)));
    $rawMistakes = is_array($input['hatalar'] ?? null) ? array_slice($input['hatalar'], 0, 50) : [];
    $mistakesJson = json_encode($rawMistakes, JSON_UNESCAPED_UNICODE);

    $pdo = Database::getInstance()->getPDO();
    $stmt = $pdo->prepare('INSERT INTO scores (student_name, lesson_slug, stage_id, test_no, correct_count, total_count, percentage, passed, duration_sec, mistakes_json) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)');
    $stmt->execute([$studentName, $lessonSlug, $stageId, $testNo, $correctCount, $totalCount, $percentage, $passed, $durationSec, $mistakesJson]);

    jsonResponse(['ok' => true, 'message' => 'Test skoru SQLite veritabanına kaydedildi.']);
}
