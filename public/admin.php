<?php
/**
 * İyilikler Diyarı — Yönetici Paneli Yönlendirmesi
 * Kurulum yapılmamışsa install.php'ye, yapılmışsa SQLite tabanlı admin/login.php veya admin/dashboard.php'ye yönlendirir.
 */
require_once __DIR__ . '/api/config.php';

if (!isPlatformInstalled()) {
    header('Location: install.php');
    exit;
}

if (!empty($_SESSION['admin_logged_in'])) {
    header('Location: admin/dashboard.php');
    exit;
}

header('Location: admin/login.php');
exit;
