<?php
require_once __DIR__ . '/../api/config.php';
if (empty($_SESSION['admin_logged_in'])) {
    header('Location: login.php');
    exit;
}
$csrfToken = getCsrfToken();
$currentPage = basename($_SERVER['PHP_SELF'], '.php');
?>
<!DOCTYPE html>
<html lang="tr">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title><?= htmlspecialchars($pageTitle ?? 'Yönetim Paneli') ?> | İyilikler Diyarı</title>
    <style>
        :root {
            --kaaba: #121316;
            --kaaba-card: #1A1C20;
            --gold: #D4AF37;
            --gold-light: #F3E5AB;
            --ravza: #1B4D3E;
            --ravza-light: #2D6A53;
            --sand: #FAF7F0;
        }
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: 'Nunito', -apple-system, sans-serif; }
        body { background: #0E0F12; color: #FAF7F0; min-height: 100vh; display: flex; flex-direction: column; }
        .admin-nav { background: var(--kaaba); border-bottom: 2px solid var(--gold); padding: 0.8rem 1.5rem; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 1rem; }
        .brand { display: flex; align-items: center; gap: 0.75rem; text-decoration: none; }
        .brand-icon { font-size: 1.6rem; }
        .brand-text h1 { font-size: 1.05rem; font-weight: 900; color: var(--gold-light); line-height: 1.2; }
        .brand-text p { font-size: 0.75rem; color: var(--gold); }
        .nav-links { display: flex; gap: 0.4rem; flex-wrap: wrap; }
        .nav-links a { color: #9CA3AF; text-decoration: none; font-size: 0.8rem; font-weight: 800; padding: 0.45rem 0.85rem; border-radius: 10px; transition: all 0.2s; display: inline-flex; align-items: center; gap: 0.4rem; border: 1px solid transparent; }
        .nav-links a:hover { color: var(--gold-light); background: #1A1C20; border-color: rgba(212, 175, 55, 0.3); }
        .nav-links a.active { color: var(--gold-light); background: var(--ravza); border-color: var(--gold); }
        .nav-actions { display: flex; align-items: center; gap: 0.5rem; }
        .btn-site { background: var(--kaaba-card); color: var(--gold-light); border: 1px solid var(--gold); padding: 0.4rem 0.8rem; border-radius: 8px; text-decoration: none; font-size: 0.75rem; font-weight: 800; }
        .btn-logout { background: #4C0519; color: #FECDD3; border: 1px solid #F43F5E; padding: 0.4rem 0.8rem; border-radius: 8px; text-decoration: none; font-size: 0.75rem; font-weight: 800; }
        .container { max-width: 1080px; width: 100%; margin: 1.5rem auto; padding: 0 1rem; flex: 1; }
        .card { background: var(--kaaba-card); border: 1px solid rgba(212, 175, 55, 0.3); border-radius: 20px; padding: 1.5rem; margin-bottom: 1.5rem; box-shadow: 0 10px 30px rgba(0,0,0,0.5); }
        .card-header { display: flex; align-items: center; justify-content: space-between; margin-bottom: 1.25rem; border-bottom: 1px solid rgba(212, 175, 55, 0.2); padding-bottom: 0.75rem; }
        .card-title { font-size: 1.1rem; font-weight: 900; color: var(--gold-light); display: flex; align-items: center; gap: 0.5rem; }
        .table { width: 100%; border-collapse: collapse; font-size: 0.85rem; margin-top: 0.5rem; }
        .table th { background: #121316; color: var(--gold); text-align: left; padding: 0.75rem 0.9rem; font-weight: 900; border-bottom: 1px solid rgba(212, 175, 55, 0.3); }
        .table td { padding: 0.75rem 0.9rem; border-bottom: 1px solid rgba(255,255,255,0.06); color: #E5E7EB; }
        .table tr:hover td { background: rgba(212, 175, 55, 0.05); }
        .btn { padding: 0.6rem 1.2rem; border-radius: 10px; font-weight: 800; font-size: 0.85rem; cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; gap: 0.4rem; border: none; transition: all 0.2s; }
        .btn-primary { background: var(--ravza); color: var(--gold-light); border: 1px solid var(--gold); }
        .btn-primary:hover { background: var(--ravza-light); }
        .btn-danger { background: #9F1239; color: #FFF; }
        .badge { display: inline-block; padding: 0.2rem 0.55rem; border-radius: 6px; font-size: 0.7rem; font-weight: 900; }
        .badge-success { background: rgba(27, 77, 62, 0.8); color: #6EE7B7; border: 1px solid #10B981; }
        .badge-warning { background: rgba(217, 119, 6, 0.3); color: #FCD34D; border: 1px solid #F59E0B; }
        .badge-danger { background: rgba(159, 18, 57, 0.4); color: #FDA4AF; border: 1px solid #F43F5E; }
        .form-group { margin-bottom: 1rem; }
        .form-group label { display: block; font-size: 0.8rem; font-weight: 800; color: var(--gold-light); margin-bottom: 0.4rem; }
        .form-control { width: 100%; background: #121316; border: 1px solid rgba(212, 175, 55, 0.4); border-radius: 10px; padding: 0.65rem 0.85rem; color: #FFF; font-size: 0.85rem; outline: none; }
        .form-control:focus { border-color: var(--gold); }
        .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; }
        .grid-3 { display: grid; grid-template-columns: repeat(auto-fit, minmax(220px, 1fr)); gap: 1rem; }
    </style>
</head>
<body>
    <nav class="admin-nav">
        <a href="dashboard.php" class="brand">
            <span class="brand-icon">🔑</span>
            <div class="brand-text">
                <h1>İyilikler Diyarı Yönetim</h1>
                <p>Eğitim, Takvim ve Öğrenci Paneli</p>
            </div>
        </a>
        <div class="nav-links">
            <a href="dashboard.php" class="<?= $currentPage === 'dashboard' ? 'active' : '' ?>">📊 Özet</a>
            <a href="calendar.php" class="<?= $currentPage === 'calendar' ? 'active' : '' ?>">📅 Takvim & Tatil</a>
            <a href="profiles.php" class="<?= $currentPage === 'profiles' ? 'active' : '' ?>">⚙️ Profiller</a>
            <a href="announcements.php" class="<?= $currentPage === 'announcements' ? 'active' : '' ?>">📢 Duyurular</a>
            <a href="students.php" class="<?= $currentPage === 'students' ? 'active' : '' ?>">🎓 Öğrenciler</a>
            <a href="videos.php" class="<?= $currentPage === 'videos' ? 'active' : '' ?>">🎬 Videolar</a>
            <a href="tv.php" class="<?= $currentPage === 'tv' ? 'active' : '' ?>">📺 Canlı TV</a>
            <a href="settings.php" class="<?= $currentPage === 'settings' ? 'active' : '' ?>">🔧 Ayarlar</a>
        </div>
        <div class="nav-actions">
            <a href="../index.php" target="_blank" class="btn-site">🌐 Siteyi Gör</a>
            <a href="logout.php" class="btn-logout">Çıkış</a>
        </div>
    </nav>
