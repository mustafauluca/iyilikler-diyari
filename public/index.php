<?php
/**
 * İyilikler Diyarı — Elif-Ba ve İslami Macera Platformu
 * PHP Ana Giriş Dosyası (Web Sunucusu, Kurulum Kontrolü ve SQLite API)
 */
require_once __DIR__ . '/api/config.php';

header('Content-Type: text/html; charset=UTF-8');
header('X-Powered-By: IyiliklerDiyari/2.6');

$api = $_GET['api'] ?? '';
if ($api !== '') {
    header('Content-Type: application/json; charset=UTF-8');
    if ($api === 'ozet') {
        echo json_encode([
            'ok' => true,
            'uygulama' => 'İyilikler Diyarı - Elif-Ba ve İslami Macera Platformu',
            'surum' => '2.6.0',
            'veritabani' => 'sqlite',
            'kurulu' => isPlatformInstalled(),
        ], JSON_UNESCAPED_UNICODE);
        exit;
    }
    if ($api === 'ayarlar') {
        require_once __DIR__ . '/api/settings.php';
        exit;
    }
}

// Doğrudan PHP Kurulum Sihirbazı istendiyse
if (isset($_GET['kurulum']) && $_GET['kurulum'] === '1') {
    require_once __DIR__ . '/install.php';
    exit;
}

// Derlenmiş React SPA Uygulamasını Sun (Kurulu değilse SPA içinde de Kurulum Sihirbazı açılır)
$htmlPath = __DIR__ . '/index.html';
if (file_exists($htmlPath)) {
    echo file_get_contents($htmlPath);
} else {
    echo '<!DOCTYPE html><html><head><meta charset="utf-8"><title>Hata</title></head><body><h1>Hata: index.html bulunamadı!</h1></body></html>';
}
