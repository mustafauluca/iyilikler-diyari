<?php
$pageTitle = 'Videolar & Playlist Yönetimi';
require_once __DIR__ . '/header.php';
require_once __DIR__ . '/../api/database.php';

$db = Database::getInstance();
$pdo = $db->getPDO();
$stmt = $pdo->prepare('SELECT key_value FROM settings WHERE key_name = ? LIMIT 1');
$stmt->execute(['video_katalogu']);
$row = $stmt->fetch();
$catalog = $row ? (json_decode($row['key_value'], true) ?: ['playlists' => [], 'videos' => []]) : ['playlists' => [], 'videos' => []];
if (!isset($catalog['playlists']) || !is_array($catalog['playlists'])) $catalog['playlists'] = [];
if (!isset($catalog['videos']) || !is_array($catalog['videos'])) $catalog['videos'] = [];

$message = '';
$error = '';

if ($_SERVER['REQUEST_METHOD'] === 'POST') {
    verifyCsrfToken($_POST['csrf_token'] ?? '');
    $action = $_POST['action'] ?? '';
    if ($action === 'add_video') {
        $title = trim(strval($_POST['title'] ?? ''));
        $url = trim(strval($_POST['url'] ?? ''));
        $sourceType = in_array($_POST['sourceType'] ?? '', ['server', 'youtube', 'vimeo', 'direct'], true) ? $_POST['sourceType'] : 'direct';
        $ageGroup = in_array($_POST['ageGroup'] ?? '', ['tumu', '3-5', '6-8', '9-12', '13+'], true) ? $_POST['ageGroup'] : 'tumu';
        $timeSlot = in_array($_POST['timeSlot'] ?? '', ['tumu', 'sabah', 'ogle', 'aksam', 'gece'], true) ? $_POST['timeSlot'] : 'tumu';
        $lowerUrl = strtolower($url);
        if (!$title || !$url || strpos($lowerUrl, 'javascript:') === 0 || strpos($lowerUrl, 'data:') === 0 || strpos($url, '..') !== false) {
            $error = 'Geçerli bir başlık ve güvenli video URL’si girin.';
        } else {
            $catalog['videos'][] = [
                'id' => 'vid-' . time() . '-' . bin2hex(random_bytes(2)),
                'title' => substr($title, 0, 140),
                'description' => substr(trim(strval($_POST['description'] ?? '')), 0, 480),
                'sourceType' => $sourceType,
                'url' => substr($url, 0, 2048),
                'thumbnailUrl' => '',
                'durationLabel' => substr(trim(strval($_POST['durationLabel'] ?? '')), 0, 20),
                'playlistId' => substr(trim(strval($_POST['playlistId'] ?? '')), 0, 64),
                'ageGroup' => $ageGroup,
                'timeSlot' => $timeSlot,
                'startHour' => preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $_POST['startHour'] ?? '') ? $_POST['startHour'] : '',
                'endHour' => preg_match('/^([01]\d|2[0-3]):[0-5]\d$/', $_POST['endHour'] ?? '') ? $_POST['endHour'] : '',
                'enabled' => true,
                'order' => count($catalog['videos']) + 1,
            ];
            $db->upsertSetting('video_katalogu', json_encode($catalog, JSON_UNESCAPED_UNICODE));
            $message = 'Video eklendi.';
        }
    } elseif ($action === 'delete_video') {
        $delId = strval($_POST['id'] ?? '');
        $catalog['videos'] = array_values(array_filter($catalog['videos'], function ($v) use ($delId) {
            return ($v['id'] ?? '') !== $delId;
        }));
        $db->upsertSetting('video_katalogu', json_encode($catalog, JSON_UNESCAPED_UNICODE));
        $message = 'Video silindi.';
    }
}
?>
<div class="container">
    <div class="card">
        <div class="card-header">
            <div class="card-title">🎬 Yeni Video Ekle (Sunucu / YouTube / Vimeo / Doğrudan URL)</div>
        </div>
        <?php if ($message): ?><p style="color:#6EE7B7;font-weight:800;margin-bottom:1rem;"><?= htmlspecialchars($message) ?></p><?php endif; ?>
        <?php if ($error): ?><p style="color:#FDA4AF;font-weight:800;margin-bottom:1rem;"><?= htmlspecialchars($error) ?></p><?php endif; ?>
        <form method="post">
            <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken) ?>">
            <input type="hidden" name="action" value="add_video">
            <div class="grid-2">
                <div class="form-group">
                    <label>Video Başlığı</label>
                    <input class="form-control" name="title" required maxlength="140">
                </div>
                <div class="form-group">
                    <label>Kaynak Türü</label>
                    <select class="form-control" name="sourceType">
                        <option value="youtube">YouTube</option>
                        <option value="vimeo">Vimeo</option>
                        <option value="server">Sunucu (uploads/videolar/...)</option>
                        <option value="direct">Doğrudan URL (.mp4/.m3u8)</option>
                    </select>
                </div>
            </div>
            <div class="form-group">
                <label>Video URL’si veya Sunucu Yolu</label>
                <input class="form-control" name="url" required placeholder="https://youtu.be/... veya uploads/videolar/ders1.mp4">
            </div>
            <div class="grid-3">
                <div class="form-group">
                    <label>Yaş Grubu</label>
                    <select class="form-control" name="ageGroup">
                        <option value="tumu">Tüm Yaşlar</option>
                        <option value="3-5">3–5 Yaş</option>
                        <option value="6-8">6–8 Yaş</option>
                        <option value="9-12">9–12 Yaş</option>
                        <option value="13+">13+ Yaş</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Günün Saati</label>
                    <select class="form-control" name="timeSlot">
                        <option value="tumu">Tüm Gün</option>
                        <option value="sabah">Sabah (06–12)</option>
                        <option value="ogle">Öğle (12–17)</option>
                        <option value="aksam">Akşam (17–21)</option>
                        <option value="gece">Gece (21–06)</option>
                    </select>
                </div>
                <div class="form-group">
                    <label>Süre (opsiyonel)</label>
                    <input class="form-control" name="durationLabel" placeholder="05:30">
                </div>
            </div>
            <div class="grid-2">
                <div class="form-group">
                    <label>Özel Başlangıç (HH:MM)</label>
                    <input class="form-control" type="time" name="startHour">
                </div>
                <div class="form-group">
                    <label>Özel Bitiş (HH:MM)</label>
                    <input class="form-control" type="time" name="endHour">
                </div>
            </div>
            <div class="form-group">
                <label>Açıklama</label>
                <input class="form-control" name="description" maxlength="480">
            </div>
            <button type="submit" class="btn btn-primary">Videoyu Kaydet</button>
        </form>
    </div>

    <div class="card">
        <div class="card-header">
            <div class="card-title">📋 Kayıtlı Videolar (<?= count($catalog['videos']) ?>)</div>
        </div>
        <table class="table">
            <thead>
                <tr><th>Başlık</th><th>Kaynak</th><th>Yaş</th><th>Saat</th><th>İşlem</th></tr>
            </thead>
            <tbody>
                <?php foreach ($catalog['videos'] as $v): ?>
                <tr>
                    <td><?= htmlspecialchars($v['title'] ?? '') ?></td>
                    <td><?= htmlspecialchars($v['sourceType'] ?? '') ?></td>
                    <td><?= htmlspecialchars($v['ageGroup'] ?? 'tumu') ?></td>
                    <td><?= htmlspecialchars(($v['startHour'] ?? '') && ($v['endHour'] ?? '') ? ($v['startHour'] . '–' . $v['endHour']) : ($v['timeSlot'] ?? 'tumu')) ?></td>
                    <td>
                        <form method="post" style="display:inline;">
                            <input type="hidden" name="csrf_token" value="<?= htmlspecialchars($csrfToken) ?>">
                            <input type="hidden" name="action" value="delete_video">
                            <input type="hidden" name="id" value="<?= htmlspecialchars($v['id'] ?? '') ?>">
                            <button type="submit" class="btn btn-danger">Sil</button>
                        </form>
                    </td>
                </tr>
                <?php endforeach; ?>
            </tbody>
        </table>
    </div>
</div>
</body></html>
