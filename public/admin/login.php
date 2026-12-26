<?php
require_once __DIR__ . '/../api/config.php';
require_once __DIR__ . '/../api/database.php';

if (!isPlatformInstalled()) {
    header('Location: ../install.php');
    exit;
}

if (!empty($_SESSION['admin_logged_in'])) {
    header('Location: dashboard.php');
    exit;
}

$error = '';

if (isset($_POST['login_submit'])) {
    $username = trim($_POST['username'] ?? 'admin') ?: 'admin';
    $password = $_POST['password'] ?? '';

    try {
        $pdo = Database::getInstance()->getPDO();
        $stmt = $pdo->prepare('SELECT username, password_hash FROM admins WHERE username = ? LIMIT 1');
        $stmt->execute([$username]);
        $admin = $stmt->fetch();

        if ($admin && password_verify($password, $admin['password_hash'])) {
            session_regenerate_id(true);
            $_SESSION['admin_logged_in'] = true;
            $_SESSION['admin_username'] = $admin['username'];
            $_SESSION['admin_login_time'] = time();
            header('Location: dashboard.php');
            exit;
        }
    } catch (Exception $e) {
        $error = 'Veritabanı bağlantı hatası oluştu.';
    }

    if (!$error) {
        $error = 'Geçersiz kullanıcı adı veya şifre.';
    }
}
?>
<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Yönetici Girişi | İyilikler Diyarı</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
        body { background: #0E0F12 radial-gradient(circle at center, #1B4D3E 0%, #121316 85%); color: #FAF7F0; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 1rem; }
        .login-card { width: 100%; max-width: 420px; background: #121316; border: 2px solid #D4AF37; border-radius: 28px; padding: 2.5rem 2rem; box-shadow: 0 25px 60px rgba(0,0,0,0.8); text-align: center; }
        .login-icon { font-size: 3.5rem; margin-bottom: 0.75rem; }
        h1 { font-size: 1.25rem; font-weight: 900; color: #F3E5AB; margin-bottom: 0.35rem; }
        p { font-size: 0.8rem; color: #9CA3AF; margin-bottom: 1.75rem; }
        .form-group { margin-bottom: 1rem; }
        input[type="text"], input[type="password"] { width: 100%; background: #1A1C20; border: 1px solid rgba(212, 175, 55, 0.4); border-radius: 14px; padding: 0.85rem; color: #FFF; font-size: 1rem; text-align: center; outline: none; }
        input:focus { border-color: #D4AF37; box-shadow: 0 0 0 3px rgba(212, 175, 55, 0.2); }
        .btn-submit { width: 100%; background: #1B4D3E; color: #F3E5AB; border: 1px solid #D4AF37; padding: 0.9rem; border-radius: 14px; font-weight: 900; font-size: 0.95rem; cursor: pointer; transition: all 0.2s; }
        .btn-submit:hover { background: #2D6A53; transform: translateY(-1px); }
        .alert-error { background: rgba(225, 29, 72, 0.2); border: 1px solid #F43F5E; color: #FDA4AF; padding: 0.75rem; border-radius: 12px; margin-bottom: 1.25rem; font-size: 0.8rem; font-weight: bold; }
        .back-link { display: inline-block; margin-top: 1.5rem; color: #D4AF37; text-decoration: none; font-size: 0.8rem; font-weight: 700; }
    </style>
</head>
<body>
    <div class="login-card">
        <div class="login-icon">🔒</div>
        <h1>Öğretmen &amp; Yönetici Girişi</h1>
        <p>Kurulum Sihirbazı sırasında belirlediğiniz yönetici bilgilerinizi giriniz.</p>

        <?php if ($error): ?>
            <div class="alert-error"><?= htmlspecialchars($error) ?></div>
        <?php endif; ?>

        <form method="POST" action="login.php">
            <div class="form-group">
                <input type="text" name="username" value="admin" placeholder="Kullanıcı Adı" required>
            </div>
            <div class="form-group">
                <input type="password" name="password" placeholder="Yönetici Şifresi" required autofocus>
            </div>
            <button type="submit" name="login_submit" class="btn-submit">Giriş Yap</button>
        </form>

        <a href="../index.php" class="back-link">← Uygulamaya Dön</a>
    </div>
</body>
</html>
