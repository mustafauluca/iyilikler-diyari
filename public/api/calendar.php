<?php
/**
 * İyilikler Diyarı — Oyun Erişim Takvimi API (SQLite PDO)
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/auth.php';

$method = $_SERVER['REQUEST_METHOD'];
$today = date('Y-m-d');
$dayOfWeek = date('N');
$isWeekend = ($dayOfWeek == 6 || $dayOfWeek == 7);

if ($method === 'GET') {
    $action = $_GET['action'] ?? 'status';

    if ($action === 'status') {
        $matchedRule = null;
        $profileSlug = $isWeekend ? 'hafta_sonu' : 'normal';
        if (isPlatformInstalled()) {
            $pdo = Database::getInstance()->getPDO();
            $stmt = $pdo->prepare('SELECT * FROM calendar_rules WHERE is_active = 1 AND start_date <= ? AND end_date >= ? ORDER BY id DESC LIMIT 1');
            $stmt->execute([$today, $today]);
            $matchedRule = $stmt->fetch() ?: null;
            if ($matchedRule) {
                $profileSlug = $matchedRule['profile_slug'];
            }
        }
        jsonResponse([
            'ok' => true,
            'today' => $today,
            'is_weekend' => $isWeekend,
            'matched_rule' => $matchedRule,
            'effective_profile' => $profileSlug,
            'is_free_play' => ($profileSlug === 'bayram' || $profileSlug === 'serbest'),
        ]);
    }

    if ($action === 'list') {
        requireAdminAuth();
        $rows = Database::getInstance()->getPDO()->query('SELECT * FROM calendar_rules ORDER BY start_date ASC')->fetchAll();
        jsonResponse(['ok' => true, 'rules' => $rows]);
    }
}

if ($method === 'POST') {
    requireSameOriginAjax();
    requireAdminAuth();
    $input = json_decode(file_get_contents('php://input'), true) ?: $_POST;
    $id = intval($input['id'] ?? 0);
    $title = trim($input['title'] ?? '');
    $rule_type = $input['rule_type'] ?? 'custom_range';
    $start_date = $input['start_date'] ?? $today;
    $end_date = $input['end_date'] ?? $today;
    $profile_slug = $input['profile_slug'] ?? 'bayram';
    $is_active = isset($input['is_active']) ? intval($input['is_active']) : 1;
    $description = trim($input['description'] ?? '');

    if ($title === '') {
        jsonResponse(['ok' => false, 'error' => 'Kural başlığı zorunludur.'], 400);
    }

    $pdo = Database::getInstance()->getPDO();
    if ($id > 0) {
        $stmt = $pdo->prepare('UPDATE calendar_rules SET title=?, rule_type=?, start_date=?, end_date=?, profile_slug=?, is_active=?, description=? WHERE id=?');
        $stmt->execute([$title, $rule_type, $start_date, $end_date, $profile_slug, $is_active, $description, $id]);
    } else {
        $stmt = $pdo->prepare('INSERT INTO calendar_rules (title, rule_type, start_date, end_date, profile_slug, is_active, description) VALUES (?, ?, ?, ?, ?, ?, ?)');
        $stmt->execute([$title, $rule_type, $start_date, $end_date, $profile_slug, $is_active, $description]);
        $id = intval($pdo->lastInsertId());
    }
    jsonResponse(['ok' => true, 'id' => $id, 'message' => 'Takvim kuralı SQLite veritabanına kaydedildi.']);
}

if ($method === 'DELETE') {
    requireSameOriginAjax();
    requireAdminAuth();
    $id = intval($_GET['id'] ?? 0);
    if (!$id) jsonResponse(['ok' => false, 'error' => 'ID zorunlu.'], 400);
    $stmt = Database::getInstance()->getPDO()->prepare('DELETE FROM calendar_rules WHERE id = ?');
    $stmt->execute([$id]);
    jsonResponse(['ok' => true, 'message' => 'Kural silindi.']);
}
