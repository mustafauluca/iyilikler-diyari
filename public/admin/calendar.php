<?php
$pageTitle = 'Oyun Erişim Takvimi & Tatiller';
require_once __DIR__ . '/header.php';
require_once __DIR__ . '/../api/config.php';
require_once __DIR__ . '/../api/database.php';

$pdo = Database::getInstance()->getPDO();
$msg = '';

if (isset($_POST['save_rule'])) {
    if (!verifyCsrfToken($_POST['csrf_token'] ?? '')) {
        http_response_code(403);
        exit('Güvenlik doğrulaması başarısız.');
    }
    $title = trim($_POST['title'] ?? '');
    $rule_type = $_POST['rule_type'] ?? 'religious_holiday';
    $start_date = $_POST['start_date'] ?? date('Y-m-d');
    $end_date = $_POST['end_date'] ?? date('Y-m-d');
    $profile_slug = $_POST['profile_slug'] ?? 'bayram';
    $is_active = isset($_POST['is_active']) ? 1 : 0;
    $description = trim($_POST['description'] ?? '');

    if ($title) {
        $stmt = $pdo->prepare('INSERT INTO calendar_rules (title, rule_type, start_date, end_date, profile_slug, is_active, description) VALUES (?, ?, ?, ?, ?, ?, ?)');
        $stmt->execute([$title, $rule_type, $start_date, $end_date, $profile_slug, $is_active, $description]);
        $msg = 'Takvim kuralı SQLite veritabanına kaydedildi!';
    }
}

if (isset($_POST['delete_rule'])) {
    if (!verifyCsrfToken($_POST['csrf_token'] ?? '')) {
        http_response_code(403);
        exit('Güvenlik doğrulaması başarısız.');
    }
    $delId = intval($_POST['delete_rule']);
    $stmt = $pdo->prepare('DELETE FROM calendar_rules WHERE id = ?');
    $stmt->execute([$delId]);
    header('Location: calendar.php?msg=deleted');
    exit;
}

$rules = $pdo->query('SELECT * FROM calendar_rules ORDER BY start_date ASC')->fetchAll();
?>

<div class="container">
    <?php if ($msg || isset($_GET['msg'])): ?>
        <div style="background: rgba(27,77,62,0.6); border: 1px solid #10B981; color: #6EE7B7; padding: 0.8rem; border-radius: 12px; margin-bottom: 1rem; font-weight: bold; font-size: 0.85rem;">
            ✅ <?= htmlspecialchars($msg ?: 'İşlem başarıyla tamamlandı!') ?>
        </div>
    <?php endif; ?>

    <div class="card">
        <div class="card-header"><div class="card-title"><span>➕</span> Yeni Takvim Kuralı Ekle</div></div>
        <form method="POST">
            <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken) ?>">
            <input type="hidden" name="save_rule" value="1">
            <div class="grid-2">
                <div class="form-group"><label>Kural / Tatil Adı:</label><input type="text" name="title" class="form-control" required></div>
                <div class="form-group">
                    <label>Kural Türü:</label>
                    <select name="rule_type" class="form-control">
                        <option value="religious_holiday">Dinî Bayram (Ramazan / Kurban)</option>
                        <option value="official_holiday">Resmî Bayram / Tatil</option>
                        <option value="school_break">Okul Ara / Yarıyıl Tatili</option>
                        <option value="weekend">Hafta Sonu Kuralı</option>
                        <option value="custom_range">Özel Tarih Aralığı</option>
                    </select>
                </div>
            </div>
            <div class="grid-3">
                <div class="form-group"><label>Başlangıç Tarihi:</label><input type="date" name="start_date" class="form-control" value="<?= date('Y-m-d') ?>" required></div>
                <div class="form-group"><label>Bitiş Tarihi:</label><input type="date" name="end_date" class="form-control" value="<?= date('Y-m-d', strtotime('+3 days')) ?>" required></div>
                <div class="form-group">
                    <label>Uygulanacak Profil:</label>
                    <select name="profile_slug" class="form-control">
                        <option value="bayram">Bayram Profili (Serbest Oyun)</option>
                        <option value="tatil">Tatil Profili</option>
                        <option value="serbest">Sınırsız Serbest Mod</option>
                        <option value="normal">Normal Eğitim Profili</option>
                    </select>
                </div>
            </div>
            <div class="form-group"><label>Açıklama:</label><input type="text" name="description" class="form-control"></div>
            <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 1rem;">
                <label style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; color: #FFF; cursor: pointer;">
                    <input type="checkbox" name="is_active" value="1" checked><span>Bu kural hemen aktif olsun</span>
                </label>
                <button type="submit" class="btn btn-primary">💾 Kuralı Kaydet</button>
            </div>
        </form>
    </div>

    <div class="card">
        <div class="card-header"><div class="card-title"><span>📋</span> Tanımlı Takvim Kuralları (<?= count($rules) ?> Adet)</div></div>
        <div style="overflow-x: auto;">
            <table class="table">
                <thead><tr><th>Başlık</th><th>Tür</th><th>Tarih Aralığı</th><th>Profil</th><th>İşlem</th></tr></thead>
                <tbody>
                    <?php if (empty($rules)): ?>
                        <tr><td colspan="5" style="text-align: center; color: #9CA3AF;">Henüz takvim kuralı eklenmemiş.</td></tr>
                    <?php else: foreach ($rules as $r): ?>
                        <tr>
                            <td style="font-weight:800;color:#F3E5AB;"><?= htmlspecialchars($r['title']) ?></td>
                            <td><span class="badge badge-warning"><?= htmlspecialchars($r['rule_type']) ?></span></td>
                            <td><?= htmlspecialchars($r['start_date']) ?> — <?= htmlspecialchars($r['end_date']) ?></td>
                            <td><span class="badge badge-success"><?= htmlspecialchars($r['profile_slug']) ?></span></td>
                            <td>
                                <form method="POST" style="display:inline;">
                                    <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken) ?>">
                                    <input type="hidden" name="delete_rule" value="<?= intval($r['id']) ?>">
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
