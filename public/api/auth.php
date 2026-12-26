<?php
/**
 * İyilikler Diyarı — Yönetici Kimlik Doğrulama API (SQLite PDO)
 */

require_once __DIR__ . '/config.php';
require_once __DIR__ . '/database.php';

function checkAdminAuth() {
    return !empty($_SESSION['admin_logged_in']);
}

function requireAdminAuth() {
    if (!checkAdminAuth()) {
        jsonResponse(['ok' => false, 'error' => 'Yetkisiz erişim. Lütfen giriş yapın.'], 401);
    }
}

// Guard when included by other API scripts directly
if (basename($_SERVER['SCRIPT_FILENAME'] ?? '') !== 'auth.php') {
    return;
}

$rawInput = json_decode(file_get_contents('php://input'), true);
$action = $_GET['action'] ?? $_POST['action'] ?? ($rawInput['action'] ?? 'check');

if ($action === 'login') {
    if (!isPlatformInstalled()) {
        jsonResponse(['ok' => false, 'error' => 'Önce Kurulum Sihirbazı tamamlanmalıdır.'], 409);
    }

    $username = trim(strval($rawInput['username'] ?? $_POST['username'] ?? 'admin'));
    $password = strval($rawInput['password'] ?? $_POST['password'] ?? '');

    if ($password === '') {
        jsonResponse(['ok' => false, 'error' => 'Şifre boş bırakılamaz.'], 400);
    }

    try {
        $pdo = Database::getInstance()->getPDO();
        $stmt = $pdo->prepare('SELECT id, username, password_hash FROM admins WHERE username = ? LIMIT 1');
        $stmt->execute([$username ?: 'admin']);
        $admin = $stmt->fetch();

        if ($admin && password_verify($password, $admin['password_hash'])) {
            session_regenerate_id(true);
            $_SESSION['admin_logged_in'] = true;
            $_SESSION['admin_username'] = $admin['username'];
            $_SESSION['admin_login_time'] = time();
            jsonResponse([
                'ok' => true,
                'message' => 'Giriş başarılı.',
                'user' => $admin['username'],
            ]);
        }
    } catch (Exception $e) {
        jsonResponse(['ok' => false, 'error' => 'Veritabanı doğrulama hatası.'], 500);
    }

    jsonResponse(['ok' => false, 'error' => 'Geçersiz kullanıcı adı veya şifre.'], 401);
}

if ($action === 'logout') {
    unset($_SESSION['admin_logged_in'], $_SESSION['admin_username'], $_SESSION['admin_login_time']);
    jsonResponse(['ok' => true, 'message' => 'Çıkış yapıldı.']);
}

jsonResponse([
    'ok' => true,
    'authenticated' => checkAdminAuth(),
    'installed' => isPlatformInstalled(),
    'user' => $_SESSION['admin_username'] ?? null,
]);
