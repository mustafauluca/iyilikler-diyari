<?php
/**
 * İyilikler Diyarı — Güvenli Video Yükleme API (MP4, WebM, OGG, M4V)
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/auth.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(['ok' => false, 'error' => 'Yalnızca POST isteği kabul edilir.'], 405);
}

requireSameOriginAjax();
requireAdminAuth();

if (empty($_FILES['video']) || !is_array($_FILES['video'])) {
    jsonResponse(['ok' => false, 'error' => 'Video dosyası bulunamadı.'], 400);
}

$file = $_FILES['video'];
if (($file['error'] ?? UPLOAD_ERR_NO_FILE) !== UPLOAD_ERR_OK) {
    jsonResponse(['ok' => false, 'error' => 'Yükleme hatası oluştu.'], 400);
}

$maxBytes = 75 * 1024 * 1024;
$size = intval($file['size'] ?? 0);
if ($size <= 0 || $size > $maxBytes) {
    jsonResponse(['ok' => false, 'error' => 'Dosya boyutu 1 bayt ile 75 MB arasında olmalıdır.'], 400);
}

$origName = basename(strval($file['name'] ?? 'video.mp4'));
$ext = strtolower(pathinfo($origName, PATHINFO_EXTENSION));
$allowedExt = ['mp4', 'webm', 'ogg', 'm4v'];
if (!in_array($ext, $allowedExt, true)) {
    jsonResponse(['ok' => false, 'error' => 'Yalnızca .mp4, .webm, .ogg veya .m4v dosyalarına izin verilir.'], 400);
}

$finfo = function_exists('finfo_open') ? finfo_open(FILEINFO_MIME_TYPE) : false;
if ($finfo) {
    $mime = finfo_file($finfo, $file['tmp_name']);
    finfo_close($finfo);
    $allowedMime = ['video/mp4', 'video/webm', 'video/ogg', 'application/ogg', 'video/x-m4v', 'application/octet-stream'];
    if ($mime && !in_array($mime, $allowedMime, true)) {
        jsonResponse(['ok' => false, 'error' => 'Geçersiz video MIME türü.'], 400);
    }
}

$uploadDir = ROOT_PATH . '/uploads/videolar';
if (!is_dir($uploadDir)) {
    mkdir($uploadDir, 0755, true);
}

$base = preg_replace('/[^a-z0-9_-]/', '_', strtolower(pathinfo($origName, PATHINFO_FILENAME)));
$base = substr($base ?: 'video', 0, 48);
$finalName = $base . '_' . time() . '_' . bin2hex(random_bytes(3)) . '.' . $ext;
$dest = realpath($uploadDir) . DIRECTORY_SEPARATOR . $finalName;

if (strpos($dest, realpath($uploadDir) . DIRECTORY_SEPARATOR) !== 0) {
    jsonResponse(['ok' => false, 'error' => 'Geçersiz hedef dizin.'], 400);
}

if (!move_uploaded_file($file['tmp_name'], $dest)) {
    jsonResponse(['ok' => false, 'error' => 'Video dosyası taşınamadı.'], 500);
}

jsonResponse([
    'ok' => true,
    'url' => 'uploads/videolar/' . $finalName,
    'filename' => $finalName,
    'size_bytes' => $size,
]);
