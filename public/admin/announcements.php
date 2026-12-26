<?php
$pageTitle = 'Öğrenci Duyuru Panosu';
require_once __DIR__ . '/header.php';
require_once __DIR__ . '/../api/config.php';
require_once __DIR__ . '/../api/database.php';

$db = Database::getInstance();
$pdo = $db->getPDO();
$msg = '';

if (isset($_POST['save_announcement'])) {
    if (!verifyCsrfToken($_POST['csrf_token'] ?? '')) {
        http_response_code(403);
        exit('Güvenlik doğrulaması başarısız.');
    }
    $title = trim($_POST['title'] ?? '');
    $content = trim($_POST['content'] ?? '');
    $audience = in_array($_POST['audience'] ?? '', ['all', 'elementary', 'advanced', 'teachers'], true) ? $_POST['audience'] : 'all';
    $is_important = isset($_POST['is_important']) ? 1 : 0;
    $start_date = $_POST['start_date'] ?? date('Y-m-d');
    $end_date = $_POST['end_date'] ?? date('Y-m-d', strtotime('+30 days'));
    $is_active = isset($_POST['is_active']) ? 1 : 0;

    if ($title && $content) {
        $stmt = $pdo->prepare('INSERT INTO announcements (title, content, audience, is_important, start_date, end_date, is_active) VALUES (?, ?, ?, ?, ?, ?, ?)');
        $stmt->execute([$title, $content, $audience, $is_important, $start_date, $end_date, $is_active]);

        $duyuruPayload = [
            'aktif' => (bool)$is_active,
            'baslik' => $title,
            'metin' => $content,
            'tarih' => date('d.m.Y', strtotime($start_date)),
            'oncelik' => $is_important ? 'onemli' : 'normal'
        ];
        $db->upsertSetting('duyuru', json_encode($duyuruPayload, JSON_UNESCAPED_UNICODE), 'Öğrenci duyuru panosu');
        $msg = 'Duyuru veritabanına başarıyla kaydedildi!';
    }
}

if (isset($_POST['delete_announcement'])) {
    if (!verifyCsrfToken($_POST['csrf_token'] ?? '')) {
        http_response_code(403);
        exit('Güvenlik doğrulaması başarısız.');
    }
    $delId = intval($_POST['delete_announcement']);
    $stmt = $pdo->prepare('DELETE FROM announcements WHERE id = ?');
    $stmt->execute([$delId]);
    header('Location: announcements.php?msg=deleted');
    exit;
}

$announcements = $pdo->query('SELECT * FROM announcements ORDER BY id DESC')->fetchAll();
?>

<div class="container">
    <?php if ($msg || isset($_GET['msg'])): ?>
        <div style="background: rgba(27,77,62,0.6); border: 1px solid #10B981; color: #6EE7B7; padding: 0.8rem; border-radius: 12px; margin-bottom: 1rem; font-weight: bold; font-size: 0.85rem;">
            ✅ <?= htmlspecialchars($msg ?: 'İşlem başarıyla tamamlandı!') ?>
        </div>
    <?php endif; ?>

    <div class="card">
        <div class="card-header"><div class="card-title"><span>➕</span> Yeni Duyuru Yayınla</div></div>
        <form method="POST">
            <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken) ?>">
            <input type="hidden" name="save_announcement" value="1">
            <div class="grid-2">
                <div class="form-group">
                    <label>Duyuru Başlığı:</label>
                    <input type="text" name="title" class="form-control" placeholder="Örn: 📢 Çarşamba Günü Harf Sınavı" required>
                </div>
                <div class="form-group">
                    <label>Hedef Kitle:</label>
                    <select name="audience" class="form-control">
                        <option value="all">Tüm Öğrenciler</option>
                        <option value="elementary">Başlangıç Seviyesi (Elif-Ba)</option>
                        <option value="advanced">İleri Seviye (Kısa Sureler)</option>
                        <option value="teachers">Öğretmenler &amp; Veliler</option>
                    </select>
                </div>
            </div>
            <div class="form-group">
                <label>Duyuru Metni:</label>
                <textarea name="content" class="form-control" rows="3" required></textarea>
            </div>
            <div class="grid-2">
                <div class="form-group"><label>Başlangıç Tarihi:</label><input type="date" name="start_date" class="form-control" value="<?= date('Y-m-d') ?>" required></div>
                <div class="form-group"><label>Bitiş Tarihi:</label><input type="date" name="end_date" class="form-control" value="<?= date('Y-m-d', strtotime('+15 days')) ?>" required></div>
            </div>
            <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 1rem; flex-wrap: wrap; gap: 1rem;">
                <div style="display: flex; gap: 1.5rem;">
                    <label style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; color: #FFF; cursor: pointer;">
                        <input type="checkbox" name="is_important" value="1" checked><span>⭐ Önemli Duyuru</span>
                    </label>
                    <label style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; color: #FFF; cursor: pointer;">
                        <input type="checkbox" name="is_active" value="1" checked><span>Hemen Yayına Al</span>
                    </label>
                </div>
                <button type="submit" class="btn btn-primary">🚀 Duyuruyu Yayınla</button>
            </div>
        </form>
    </div>

    <div class="card">
        <div class="card-header"><div class="card-title"><span>📋</span> Duyurular (<?= count($announcements) ?> Adet)</div></div>
        <div style="overflow-x: auto;">
            <table class="table">
                <thead><tr><th>Başlık ve İçerik</th><th>Kitle</th><th>Tarih Aralığı</th><th>Durum</th><th>İşlem</th></tr></thead>
                <tbody>
                    <?php if (empty($announcements)): ?>
                        <tr><td colspan="5" style="text-align: center; color: #9CA3AF;">Henüz duyuru eklenmemiş.</td></tr>
                    <?php else: foreach ($announcements as $a): ?>
                        <tr>
                            <td><strong style="color:#F3E5AB;"><?= htmlspecialchars($a['title']) ?></strong><p style="font-size:0.75rem;color:#9CA3AF;"><?= htmlspecialchars($a['content']) ?></p></td>
                            <td><span class="badge badge-warning"><?= htmlspecialchars($a['audience']) ?></span></td>
                            <td><?= htmlspecialchars($a['start_date']) ?> — <?= htmlspecialchars($a['end_date']) ?></td>
                            <td><?= !empty($a['is_active']) ? '<span style="color:#34D399;">● Yayında</span>' : '<span style="color:#9CA3AF;">○ Gizli</span>' ?></td>
                            <td>
                                <form method="POST" style="display:inline;">
                                    <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken) ?>">
                                    <input type="hidden" name="delete_announcement" value="<?= intval($a['id']) ?>">
                                    <button type="submit" class="btn btn-danger" style="padding:0.3rem 0.6rem;font-size:0.75rem;">Sil</button>
                                </form>
                            </td>
                        </tr>
                    <?php endforeach; endif; ?>
                </tbody>
            </table>
        </div>
    </div>
</div>
</body>
</html>
