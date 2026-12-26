<?php
/**
 * İyilikler Diyarı — Ses Dosyası Yükleme & Durum API'si (FTP/PHP Sunucu)
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/auth.php';

$action = $_GET['action'] ?? $_POST['action'] ?? 'status';

function isAllowedAudioTarget($relPath) {
    $clean = ltrim(str_replace('\\', '/', $relPath), '/');
    if (strpos($clean, '..') !== false) {
        return false;
    }
    if (!preg_match('/^(dersler|oyunlar|ortak)\/[a-zA-Z0-9_\/-]+\.(mp3|wav|ogg|m4a|webm)$/', $clean)) {
        return false;
    }
    return $clean;
}

if ($action === 'upload' && $_SERVER['REQUEST_METHOD'] === 'POST') {
    requireSameOriginAjax();
    requireAdminAuth();
    $targetRel = isAllowedAudioTarget($_POST['target_path'] ?? '');
    if (!$targetRel || empty($_FILES['audio']['tmp_name'])) {
        jsonResponse(['ok' => false, 'error' => 'Geçersiz ses yolu veya dosya.'], 400);
    }
    if (intval($_FILES['audio']['size'] ?? 0) > 15 * 1024 * 1024) {
        jsonResponse(['ok' => false, 'error' => 'Ses dosyası en fazla 15 MB olabilir.'], 400);
    }

    $destFull = ROOT_PATH . '/' . $targetRel;
    $destDir = dirname($destFull);
    if (!is_dir($destDir)) {
        @mkdir($destDir, 0755, true);
    }

    if (move_uploaded_file($_FILES['audio']['tmp_name'], $destFull)) {
        jsonResponse(['ok' => true, 'path' => $targetRel, 'size' => filesize($destFull)]);
    } else {
        jsonResponse(['ok' => false, 'error' => 'Dosya sunucuya yazılamadı.'], 500);
    }
}

if ($action === 'check') {
    $targetRel = isAllowedAudioTarget($_GET['path'] ?? '');
    if (!$targetRel) {
        jsonResponse(['ok' => false, 'exists' => false]);
    }
    $full = ROOT_PATH . '/' . $targetRel;
    jsonResponse([
        'ok' => true,
        'exists' => file_exists($full),
        'size' => file_exists($full) ? filesize($full) : 0,
    ]);
}

jsonResponse(['ok' => true, 'service' => 'audio_api']);
