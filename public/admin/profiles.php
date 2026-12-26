<?php
$pageTitle = 'Kullanım Profilleri & Oyun İzinleri';
require_once __DIR__ . '/header.php';
require_once __DIR__ . '/../api/config.php';
require_once __DIR__ . '/../api/database.php';

$db = Database::getInstance();
$pdo = $db->getPDO();
$msg = '';

if (isset($_POST['save_profile'])) {
    if (!verifyCsrfToken($_POST['csrf_token'] ?? '')) {
        http_response_code(403);
        exit('Güvenlik doğrulaması başarısız.');
    }
    $slug = trim($_POST['slug'] ?? '');
    $name = trim($_POST['name'] ?? '');
    $weekday_play_min = max(5, intval($_POST['weekday_play_min'] ?? 30));
    $weekend_play_min = max(5, intval($_POST['weekend_play_min'] ?? 60));
    $break_min = max(0, intval($_POST['break_min'] ?? 10));
    $is_free_play = isset($_POST['is_free_play']) ? 1 : 0;

    if ($slug && $name) {
        $db->upsertProfile($slug, $name, $weekday_play_min, $weekend_play_min, $break_min, $is_free_play, 1);
        $msg = 'Profil ayarları veritabanına güncellendi!';
    }
}

$profiles = $pdo->query('SELECT * FROM profiles ORDER BY id ASC')->fetchAll();
?>

<div class="container">
    <?php if ($msg): ?>
        <div style="background: rgba(27,77,62,0.6); border: 1px solid #10B981; color: #6EE7B7; padding: 0.8rem; border-radius: 12px; margin-bottom: 1rem; font-weight: bold; font-size: 0.85rem;">
            ✅ <?= htmlspecialchars($msg) ?>
        </div>
    <?php endif; ?>

    <div class="card">
        <div class="card-header"><div class="card-title"><span>📋</span> Tanımlı Profiller</div></div>
        <div style="overflow-x: auto;">
            <table class="table">
                <thead><tr><th>Profil Adı</th><th>Hafta İçi</th><th>Hafta Sonu</th><th>Mola</th><th>Serbest Oyun</th></tr></thead>
                <tbody>
                    <?php foreach ($profiles as $p): ?>
                        <tr>
                            <td style="font-weight:800;color:#F3E5AB;"><?= htmlspecialchars($p['name']) ?> <small style="color:#9CA3AF;">(<?= htmlspecialchars($p['slug']) ?>)</small></td>
                            <td><?= intval($p['weekday_play_min']) ?> dk</td>
                            <td><?= intval($p['weekend_play_min']) ?> dk</td>
                            <td><?= intval($p['break_min']) ?> dk</td>
                            <td><?= !empty($p['is_free_play']) ? '<span class="badge badge-success">✓ Serbest</span>' : '<span class="badge badge-warning">1 Ders + 1 Test</span>' ?></td>
                        </tr>
                    <?php endforeach; ?>
                </tbody>
            </table>
        </div>
    </div>

    <div class="card">
        <div class="card-header"><div class="card-title"><span>✏️</span> Profil Düzenle veya Yeni Oluştur</div></div>
        <form method="POST">
            <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken) ?>">
            <input type="hidden" name="save_profile" value="1">
            <div class="grid-2">
                <div class="form-group"><label>Profil Kodu (Slug):</label><input type="text" name="slug" class="form-control" required></div>
                <div class="form-group"><label>Profil Adı:</label><input type="text" name="name" class="form-control" required></div>
            </div>
            <div class="grid-3">
                <div class="form-group"><label>Hafta İçi (Dk):</label><input type="number" name="weekday_play_min" class="form-control" value="30" min="5" max="240"></div>
                <div class="form-group"><label>Hafta Sonu (Dk):</label><input type="number" name="weekend_play_min" class="form-control" value="60" min="5" max="300"></div>
                <div class="form-group"><label>Zorunlu Mola (Dk):</label><input type="number" name="break_min" class="form-control" value="10" min="0" max="60"></div>
            </div>
            <div style="display: flex; align-items: center; justify-content: space-between; margin-top: 1rem;">
                <label style="display: flex; align-items: center; gap: 0.5rem; font-size: 0.85rem; color: #FFF; cursor: pointer;">
                    <input type="checkbox" name="is_free_play" value="1"><span>Oyunlar serbest olsun (şartsız)</span>
                </label>
                <button type="submit" class="btn btn-primary">💾 Profili Kaydet</button>
            </div>
        </form>
    </div>
</div>
</body>
</html>
