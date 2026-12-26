<?php
$pageTitle = 'Canlı TV Yayın Ayarları';
require_once __DIR__ . '/header.php';
require_once __DIR__ . '/../api/database.php';

$db = Database::getInstance();
$pdo = $db->getPDO();
$stmt = $pdo->prepare('SELECT key_value FROM settings WHERE key_name = ? LIMIT 1');
$stmt->execute(['tv_yayini']);
$row = $stmt->fetch();
$tv = $row ? (json_decode($row['key_value'], true) ?: []) : [];

$message = '';
$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verifyCsrfToken($_POST['csrf_token'] ?? '');
    $streamUrl = trim(strval($_POST['streamUrl'] ?? ''));
    $backupUrl = trim(strval($_POST['backupUrl'] ?? ''));
    $lowerStream = strtolower($streamUrl);
    if ($streamUrl && (strpos($lowerStream, 'javascript:') === 0 || strpos($lowerStream, 'data:') === 0)) {
        $error = 'Güvenli olmayan yayın bağlantısı reddedildi.';
    } else {
        $tv = [
            'enabled' => !empty($_POST['enabled']),
            'channelTitle' => substr(trim(strval($_POST['channelTitle'] ?? 'İyilikler Diyarı Canlı TV')), 0, 120),
            'description' => substr(trim(strval($_POST['description'] ?? '')), 0, 480),
            'streamUrl' => substr($streamUrl, 0, 2048),
            'backupUrl' => substr($backupUrl, 0, 2048),
            'posterUrl' => substr(trim(strval($_POST['posterUrl'] ?? '')), 0, 2048),
            'streamType' => in_array($_POST['streamType'] ?? '', ['auto', 'youtube', 'vimeo', 'direct', 'hls', 'embed'], true) ? $_POST['streamType'] : 'auto',
            'scheduleNote' => substr(trim(strval($_POST['scheduleNote'] ?? '')), 0, 240),
        ];
        $db->upsertSetting('tv_yayini', json_encode($tv, JSON_UNESCAPED_UNICODE));
        $message = 'Canlı TV yayın ayarları kaydedildi.';
    }
}
?>
<div class="container">
    <div class="card">
        <div class="card-header">
            <div class="card-title">📺 Canlı TV Yayın Ayarları</div>
        </div>
        <?php if ($message): ?><p style="color:#6EE7B7;font-weight:800;margin-bottom:1rem;"><?= htmlspecialchars($message) ?></p><?php endif; ?>
        <?php if ($error): ?><p style="color:#FDA4AF;font-weight:800;margin-bottom:1rem;"><?= htmlspecialchars($error) ?></p><?php endif; ?>
        <form method="post">
            <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken) ?>">
            <div class="form-group">
                <label><input type="checkbox" name="enabled" value="1" <?= !empty($tv['enabled']) ? 'checked' : '' ?>> Canlı TV Yayınını Aç</label>
            </div>
            <div class="grid-2">
                <div class="form-group">
                    <label>Kanal Başlığı</label>
                    <input class="form-control" name="channelTitle" value="<?= htmlspecialchars($tv['channelTitle'] ?? 'İyilikler Diyarı Canlı TV') ?>">
                </div>
                <div class="form-group">
                    <label>Yayın Türü</label>
                    <select class="form-control" name="streamType">
                        <?php foreach (['auto' => 'Otomatik', 'youtube' => 'YouTube Canlı', 'vimeo' => 'Vimeo Canlı', 'hls' => 'HLS (.m3u8)', 'direct' => 'Doğrudan Video', 'embed' => 'Iframe'] as $k => $lbl): ?>
                        <option value="<?= $k ?>" <?= ($tv['streamType'] ?? 'auto') === $k ? 'selected' : '' ?>><?= $lbl ?></option>
                        <?php endforeach; ?>
                    </select>
                </div>
            </div>
            <div class="form-group">
                <label>Canlı Yayın URL’si</label>
                <input class="form-control" name="streamUrl" value="<?= htmlspecialchars($tv['streamUrl'] ?? '') ?>" placeholder="https://youtube.com/live/... veya https://.../live.m3u8">
            </div>
            <div class="grid-2">
                <div class="form-group">
                    <label>Yedek Yayın URL (opsiyonel)</label>
                    <input class="form-control" name="backupUrl" value="<?= htmlspecialchars($tv['backupUrl'] ?? '') ?>">
                </div>
                <div class="form-group">
                    <label>Poster URL (opsiyonel)</label>
                    <input class="form-control" name="posterUrl" value="<?= htmlspecialchars($tv['posterUrl'] ?? '') ?>">
                </div>
            </div>
            <div class="form-group">
                <label>Açıklama</label>
                <textarea class="form-control" rows="2" name="description"><?= htmlspecialchars($tv['description'] ?? '') ?></textarea>
            </div>
            <div class="form-group">
                <label>Yayın Akışı Notu</label>
                <input class="form-control" name="scheduleNote" value="<?= htmlspecialchars($tv['scheduleNote'] ?? '') ?>">
            </div>
            <button type="submit" class="btn btn-primary">Ayarları Kaydet</button>
        </form>
    </div>
</div>
</body></html>
