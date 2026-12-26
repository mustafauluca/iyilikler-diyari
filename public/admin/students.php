<?php
$pageTitle = 'Öğrenci Yönetimi & Karneler';
require_once __DIR__ . '/header.php';
require_once __DIR__ . '/../api/config.php';
require_once __DIR__ . '/../api/database.php';

$pdo = Database::getInstance()->getPDO();

if (isset($_POST['reset_student'])) {
    if (!verifyCsrfToken($_POST['csrf_token'] ?? '')) {
        http_response_code(403);
        exit('Güvenlik doğrulaması başarısız.');
    }
    $rId = intval($_POST['reset_student']);
    $stmt = $pdo->prepare("UPDATE students SET total_stars = 0, completed_lessons = '[]' WHERE id = ?");
    $stmt->execute([$rId]);
    header('Location: students.php?msg=reset');
    exit;
}

$students = $pdo->query('SELECT * FROM students ORDER BY total_stars DESC, id DESC')->fetchAll();
?>

<div class="container">
    <?php if (isset($_GET['msg']) && $_GET['msg'] === 'reset'): ?>
        <div style="background: rgba(27,77,62,0.6); border: 1px solid #10B981; color: #6EE7B7; padding: 0.8rem; border-radius: 12px; margin-bottom: 1rem; font-weight: bold; font-size: 0.85rem;">
            ✅ Öğrenci ilerlemesi ve yıldızları sıfırlandı.
        </div>
    <?php endif; ?>

    <div class="card">
        <div class="card-header"><div class="card-title"><span>📋</span> Kayıtlı Öğrenciler (<?= count($students) ?> Öğrenci)</div></div>
        <div style="overflow-x: auto;">
            <table class="table">
                <thead><tr><th>Öğrenci Adı</th><th>Yıldızlar</th><th>Tamamlanan Ders</th><th>Son Aktivite</th><th>İşlem</th></tr></thead>
                <tbody>
                    <?php if (empty($students)): ?>
                        <tr><td colspan="5" style="text-align: center; color: #9CA3AF;">Henüz kayıtlı öğrenci yok.</td></tr>
                    <?php else: foreach ($students as $s): $completed = json_decode($s['completed_lessons'] ?? '[]', true) ?: []; ?>
                        <tr>
                            <td style="font-weight:800;color:#F3E5AB;">👤 <?= htmlspecialchars($s['name']) ?></td>
                            <td><span style="color:#FCD34D;font-weight:900;">⭐ <?= intval($s['total_stars']) ?></span></td>
                            <td><span class="badge badge-success"><?= count($completed) ?> Ders</span></td>
                            <td style="font-size:0.75rem;color:#9CA3AF;"><?= htmlspecialchars($s['last_active'] ?? $s['created_at'] ?? '-') ?></td>
                            <td>
                                <form method="POST" style="display:inline;">
                                    <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken) ?>">
                                    <input type="hidden" name="reset_student" value="<?= intval($s['id']) ?>">
                                    <button type="submit" class="btn btn-danger" style="padding:0.3rem 0.6rem;font-size:0.75rem;">Sıfırla</button>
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
