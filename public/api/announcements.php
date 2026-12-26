<?php
/**
 * İyilikler Diyarı — Öğrenci Duyuru API (SQLite PDO)
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/database.php';
require_once __DIR__ . '/auth.php';

$method = $_SERVER['REQUEST_METHOD'];
$today = date('Y-m-d');

if ($method === 'GET') {
    if (!isPlatformInstalled()) {
        jsonResponse(['ok' => true, 'announcements' => []]);
    }
    $forAdmin = !empty($_GET['all']) && checkAdminAuth();
    $pdo = Database::getInstance()->getPDO();
    if ($forAdmin) {
        $rows = $pdo->query('SELECT * FROM announcements ORDER BY id DESC')->fetchAll();
    } else {
        $stmt = $pdo->prepare('SELECT * FROM announcements WHERE is_active = 1 AND start_date <= ? AND end_date >= ? ORDER BY is_important DESC, id DESC');
        $stmt->execute([$today, $today]);
        $rows = $stmt->fetchAll();
    }
    jsonResponse(['ok' => true, 'announcements' => $rows]);
}

if ($method === 'POST') {
    requireSameOriginAjax();
    requireAdminAuth();
    $input = json_decode(file_get_contents('php://input'), true) ?: $_POST;
    $id = intval($input['id'] ?? 0);
    $title = trim($input['title'] ?? '');
    $content = trim($input['content'] ?? '');
    $audience = in_array($input['audience'] ?? '', ['all', 'elementary', 'advanced', 'teachers'], true) ? $input['audience'] : 'all';
    $is_important = !empty($input['is_important']) ? 1 : 0;
    $start_date = $input['start_date'] ?? $today;
    $end_date = $input['end_date'] ?? date('Y-m-d', strtotime('+30 days'));
    $is_active = isset($input['is_active']) ? intval($input['is_active']) : 1;

    if ($title === '' || $content === '') {
        jsonResponse(['ok' => false, 'error' => 'Duyuru başlığı ve açıklaması zorunludur.'], 400);
    }

    $pdo = Database::getInstance()->getPDO();
    if ($id > 0) {
        $stmt = $pdo->prepare('UPDATE announcements SET title=?, content=?, audience=?, is_important=?, start_date=?, end_date=?, is_active=? WHERE id=?');
        $stmt->execute([$title, $content, $audience, $is_important, $start_date, $end_date, $is_active, $id]);
    } else {
        $stmt = $pdo->prepare('INSERT INTO announcements (title, content, audience, is_important, start_date, end_date, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)');
        $stmt->execute([$title, $content, $audience, $is_important, $start_date, $end_date, $is_active]);
        $id = intval($pdo->lastInsertId());
    }
    jsonResponse(['ok' => true, 'id' => $id, 'message' => 'Duyuru SQLite veritabanına kaydedildi.']);
}

if ($method === 'DELETE') {
    requireSameOriginAjax();
    requireAdminAuth();
    $id = intval($_GET['id'] ?? 0);
    if (!$id) jsonResponse(['ok' => false, 'error' => 'ID belirtilmedi.'], 400);
    $stmt = Database::getInstance()->getPDO()->prepare('DELETE FROM announcements WHERE id = ?');
    $stmt->execute([$id]);
    jsonResponse(['ok' => true, 'message' => 'Duyuru silindi.']);
}
