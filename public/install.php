<?php
/**
 * İyilikler Diyarı — Bağımsız PHP Kurulum Sihirbazı (SQLite 3 & MySQL/MariaDB)
 */
require_once __DIR__ . '/api/config.php';
require_once __DIR__ . '/api/database.php';

$alreadyInstalled = isPlatformInstalled();
$phpOk = version_compare(PHP_VERSION, '7.4.0', '>=');
$sqliteOk = extension_loaded('pdo_sqlite') || class_exists('SQLite3');
$mysqlOk = extension_loaded('pdo_mysql');
$dbDriverOk = $sqliteOk || $mysqlOk;
$dbWritable = is_dir(DATABASE_DIR) && is_writable(DATABASE_DIR);
$uploadsWritable = is_dir(UPLOADS_PATH) && is_writable(UPLOADS_PATH);
$allReady = $phpOk && $dbDriverOk && $dbWritable && $uploadsWritable;
?>
<!DOCTYPE html>
<html lang="tr">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>Kurulum Sihirbazı | İyilikler Diyarı</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; }
    body { background: #0E0F12 radial-gradient(circle at top, #1B4D3E 0%, #121316 70%); color: #FAF7F0; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 1.5rem; }
    .wizard { width: 100%; max-width: 740px; background: #121316; border: 2px solid #D4AF37; border-radius: 28px; padding: 2rem; box-shadow: 0 25px 60px rgba(0,0,0,0.8); }
    .header { display: flex; align-items: center; justify-content: space-between; gap: 1rem; border-bottom: 1px solid rgba(212,175,55,0.25); padding-bottom: 1rem; margin-bottom: 1.5rem; }
    .title { font-size: 1.25rem; font-weight: 900; color: #F3E5AB; }
    .subtitle { font-size: 0.8rem; color: #D4AF37; margin-top: 0.2rem; }
    .steps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 0.5rem; margin-bottom: 1.5rem; }
    .step-badge { background: #1A1C20; border: 1px solid rgba(212,175,55,0.25); border-radius: 12px; padding: 0.5rem; text-align: center; font-size: 0.72rem; font-weight: 800; color: #9CA3AF; }
    .step-badge.active { background: #1B4D3E; border-color: #D4AF37; color: #F3E5AB; }
    .card { background: #1A1C20; border: 1px solid rgba(212,175,55,0.25); border-radius: 18px; padding: 1.25rem; margin-bottom: 1.25rem; }
    .check-row { display: flex; align-items: center; justify-content: space-between; padding: 0.6rem 0; border-bottom: 1px solid rgba(255,255,255,0.06); font-size: 0.85rem; }
    .check-row:last-child { border-bottom: none; }
    .ok { color: #34D399; font-weight: 800; }
    .fail { color: #FB7185; font-weight: 800; }
    label { display: block; font-size: 0.78rem; font-weight: 800; color: #F3E5AB; margin-bottom: 0.35rem; margin-top: 0.75rem; }
    input[type="text"], input[type="password"], input[type="number"], select { width: 100%; background: #121316; border: 1px solid rgba(212,175,55,0.4); border-radius: 12px; padding: 0.65rem 0.9rem; color: #FFF; font-size: 0.85rem; outline: none; }
    input:focus, select:focus { border-color: #D4AF37; }
    .grid-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 0.85rem; }
    .grid-3 { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 0.85rem; }
    .btn { padding: 0.75rem 1.4rem; border-radius: 12px; font-weight: 900; font-size: 0.85rem; cursor: pointer; border: 1px solid #D4AF37; background: #1B4D3E; color: #F3E5AB; text-decoration: none; display: inline-flex; align-items: center; gap: 0.4rem; }
    .btn-gold { background: #D4AF37; color: #121316; }
    .btn-ghost { background: #1A1C20; color: #D4AF37; border-color: rgba(212,175,55,0.4); }
    .footer { display: flex; justify-content: space-between; align-items: center; gap: 1rem; margin-top: 1rem; }
    .alert { background: rgba(159,18,57,0.3); border: 1px solid #F43F5E; color: #FECDD3; padding: 0.75rem 1rem; border-radius: 12px; font-size: 0.8rem; font-weight: 700; margin-bottom: 1rem; display: none; }
    .hidden { display: none; }
  </style>
</head>
<body>
  <div class="wizard">
    <div class="header">
      <div>
        <div class="title">🕌 İyilikler Diyarı — Kurulum Sihirbazı</div>
        <div class="subtitle">SQLite 3 veya MySQL/MariaDB &amp; Yönetici Kurulumu</div>
      </div>
      <span style="font-size: 0.75rem; background: #1A1C20; border: 1px solid #D4AF37; color: #F3E5AB; padding: 0.35rem 0.75rem; border-radius: 10px; font-weight: 800;">PHP <?= htmlspecialchars(PHP_MAJOR_VERSION . '.' . PHP_MINOR_VERSION) ?></span>
    </div>

    <?php if ($alreadyInstalled): ?>
      <div class="card" style="text-align: center; padding: 2rem;">
        <div style="font-size: 2.5rem; margin-bottom: 0.75rem;">✅</div>
        <h2 style="color: #F3E5AB; margin-bottom: 0.5rem;">Kurulum Zaten Tamamlanmış</h2>
        <p style="font-size: 0.85rem; color: #9CA3AF; margin-bottom: 1.5rem;">
          Platform veritabanı aktif ve kilitli durumda (<?= htmlspecialchars(getConfiguredDbDriver() === 'mysql' ? 'MySQL/MariaDB' : ('database/' . getConfiguredSqliteFilename())) ?>).
        </p>
        <div style="display: flex; gap: 0.75rem; justify-content: center; flex-wrap: wrap;">
          <a href="index.php" class="btn btn-gold">📖 Platforma Git</a>
          <a href="admin/login.php" class="btn">🔑 Yönetim Paneli</a>
        </div>
      </div>
    <?php else: ?>
      <div class="steps">
        <div class="step-badge active" id="st-1">1. Sistem</div>
        <div class="step-badge" id="st-2">2. Veritabanı</div>
        <div class="step-badge" id="st-3">3. Yönetici</div>
        <div class="step-badge" id="st-4">4. Süreler</div>
      </div>

      <div id="errBox" class="alert"></div>

      <div id="pane-1" class="card">
        <h3 style="color: #F3E5AB; margin-bottom: 0.75rem; font-size: 0.95rem;">1. Sunucu ve Veritabanı Gereksinim Kontrolü</h3>
        <div class="check-row"><span>PHP 7.4+ Sürümü (<?= htmlspecialchars(PHP_VERSION) ?>)</span><span class="<?= $phpOk ? 'ok' : 'fail' ?>"><?= $phpOk ? '✓ Hazır' : '✕ Eksik' ?></span></div>
        <div class="check-row"><span>PDO SQLite Sürücüsü (pdo_sqlite)</span><span class="<?= $sqliteOk ? 'ok' : 'fail' ?>"><?= $sqliteOk ? '✓ Hazır' : '○ Yok' ?></span></div>
        <div class="check-row"><span>PDO MySQL/MariaDB Sürücüsü (pdo_mysql)</span><span class="<?= $mysqlOk ? 'ok' : 'fail' ?>"><?= $mysqlOk ? '✓ Hazır' : '○ Yok' ?></span></div>
        <div class="check-row"><span>database/ Dizini Yazma İzni</span><span class="<?= $dbWritable ? 'ok' : 'fail' ?>"><?= $dbWritable ? '✓ Yazılabilir' : '✕ İzin Gerekli' ?></span></div>
        <div class="check-row"><span>uploads/ Dizini Yazma İzni</span><span class="<?= $uploadsWritable ? 'ok' : 'fail' ?>"><?= $uploadsWritable ? '✓ Yazılabilir' : '✕ İzin Gerekli' ?></span></div>
      </div>

      <div id="pane-2" class="card hidden">
        <h3 style="color: #F3E5AB; margin-bottom: 0.5rem; font-size: 0.95rem;">2. Veritabanı Motoru Seçimi</h3>
        <label>Veritabanı Türü</label>
        <select id="dbDriver" onchange="toggleDbFields()">
          <option value="sqlite" <?= $sqliteOk ? 'selected' : '' ?>>SQLite 3 (Sıfır Kurulum — Önerilen Yerel Dosya)</option>
          <option value="mysql" <?= (!$sqliteOk && $mysqlOk) ? 'selected' : '' ?>>MySQL / MariaDB (Standart Hosting DB)</option>
        </select>

        <div id="sqliteFields">
          <label>SQLite Veritabanı Dosya Adı (.sqlite)</label>
          <input type="text" id="dbFilename" value="iyilikler_diyari.sqlite" />
        </div>

        <div id="mysqlFields" class="hidden">
          <div class="grid-2">
            <div><label>MySQL Sunucu (Host)</label><input type="text" id="mysqlHost" value="127.0.0.1" /></div>
            <div><label>Port</label><input type="number" id="mysqlPort" value="3306" /></div>
          </div>
          <div class="grid-3">
            <div><label>Veritabanı Adı</label><input type="text" id="mysqlDatabase" placeholder="iyilikler_diyari" /></div>
            <div><label>Kullanıcı Adı</label><input type="text" id="mysqlUser" placeholder="db_user" /></div>
            <div><label>Şifre</label><input type="password" id="mysqlPassword" placeholder="DB Şifresi" /></div>
          </div>
        </div>

        <label>Platform Başlığı</label>
        <input type="text" id="siteTitle" value="İyilikler Diyarı - Elif-Ba ve İslami Macera Platformu" />
        <label style="display:flex; align-items:center; gap:0.5rem; cursor:pointer; margin-top:1rem;">
          <input type="checkbox" id="seedSampleData" checked />
          <span>Örnek bayram takvimi, duyuru ve kullanım profillerini otomatik oluştur</span>
        </label>
      </div>

      <div id="pane-3" class="card hidden">
        <h3 style="color: #F3E5AB; margin-bottom: 0.5rem; font-size: 0.95rem;">3. Yönetici Hesabı Güvenliği</h3>
        <label>Yönetici Kullanıcı Adı</label>
        <input type="text" id="adminUsername" value="admin" />
        <div class="grid-2">
          <div>
            <label>Yönetici Şifresi (En az 8 karakter)</label>
            <input type="password" id="adminPassword" placeholder="Güçlü bir şifre girin" />
          </div>
          <div>
            <label>Şifre Tekrar</label>
            <input type="password" id="adminPasswordConfirm" placeholder="Şifreyi doğrulayın" />
          </div>
        </div>
      </div>

      <div id="pane-4" class="card hidden">
        <h3 style="color: #F3E5AB; margin-bottom: 0.5rem; font-size: 0.95rem;">4. Süre ve Bayram Profili Ayarları</h3>
        <div class="grid-3">
          <div><label>Hafta İçi Oyun (Dk)</label><input type="number" id="weekdayPlayMin" value="30" min="5" max="240" /></div>
          <div><label>Hafta Sonu Oyun (Dk)</label><input type="number" id="weekendPlayMin" value="60" min="5" max="300" /></div>
          <div><label>Zorunlu Mola (Dk)</label><input type="number" id="breakMin" value="10" min="0" max="60" /></div>
        </div>
        <label style="display:flex; align-items:center; gap:0.5rem; cursor:pointer; margin-top:1rem;">
          <input type="checkbox" id="bayramTatilModu" />
          <span>Başlangıçta Bayram / Tatil Modunu (ders şartsız serbest oyun) açık başlat</span>
        </label>
      </div>

      <div id="pane-done" class="card hidden" style="text-align: center; padding: 1.75rem;">
        <div style="font-size: 2.5rem; margin-bottom: 0.5rem;">🎉</div>
        <h3 style="color: #34D399; margin-bottom: 0.5rem;">Veritabanı Kuruldu!</h3>
        <p id="doneSummary" style="font-size: 0.85rem; color: #D1D5DB; margin-bottom: 1.25rem;"></p>
        <div style="display:flex; gap:0.75rem; justify-content:center; flex-wrap:wrap;">
          <a href="index.php" class="btn btn-gold">📖 Platforma Başla</a>
          <a href="admin/dashboard.php" class="btn">🔑 Yönetim Paneli</a>
        </div>
      </div>

      <div class="footer" id="navFooter">
        <button type="button" id="prevBtn" class="btn btn-ghost hidden" onclick="goStep(cur - 1)">← Geri</button>
        <div style="flex:1"></div>
        <button type="button" id="nextBtn" class="btn btn-gold" <?= $allReady ? '' : 'disabled' ?> onclick="nextOrSubmit()">İleri →</button>
      </div>
    <?php endif; ?>
  </div>

  <script>
    let cur = 1;
    function toggleDbFields() {
      const drv = document.getElementById('dbDriver').value;
      document.getElementById('sqliteFields').classList.toggle('hidden', drv !== 'sqlite');
      document.getElementById('mysqlFields').classList.toggle('hidden', drv !== 'mysql');
    }
    if (document.getElementById('dbDriver')) toggleDbFields();
    function showErr(msg) {
      const box = document.getElementById('errBox');
      box.textContent = msg || '';
      box.style.display = msg ? 'block' : 'none';
    }
    function goStep(n) {
      showErr('');
      cur = Math.max(1, Math.min(4, n));
      for (let i = 1; i <= 4; i++) {
        document.getElementById('pane-' + i).classList.toggle('hidden', i !== cur);
        document.getElementById('st-' + i).classList.toggle('active', i === cur);
      }
      document.getElementById('prevBtn').classList.toggle('hidden', cur === 1);
      document.getElementById('nextBtn').textContent = cur === 4 ? '🚀 Kurulumu Tamamla' : 'İleri →';
    }
    async function nextOrSubmit() {
      showErr('');
      if (cur === 2) {
        const drv = document.getElementById('dbDriver').value;
        if (drv === 'sqlite') {
          const fn = document.getElementById('dbFilename').value.trim();
          if (!/^[a-zA-Z0-9_-]{3,48}(\.(sqlite|db))?$/i.test(fn)) {
            return showErr('Geçersiz SQLite dosya adı. Yalnızca harf, rakam, - ve _ kullanın.');
          }
        } else {
          if (!document.getElementById('mysqlDatabase').value.trim() || !document.getElementById('mysqlUser').value.trim()) {
            return showErr('MySQL veritabanı adı ve kullanıcı adı zorunludur.');
          }
        }
      }
      if (cur === 3) {
        const p1 = document.getElementById('adminPassword').value;
        const p2 = document.getElementById('adminPasswordConfirm').value;
        if (p1.length < 8) return showErr('Yönetici şifresi en az 8 karakter olmalıdır.');
        if (p1 !== p2) return showErr('Şifreler birbiriyle eşleşmiyor.');
      }
      if (cur < 4) { goStep(cur + 1); return; }

      const btn = document.getElementById('nextBtn');
      btn.disabled = true;
      btn.textContent = 'Kuruluyor...';
      try {
        const res = await fetch('api/install.php?action=install', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            dbDriver: document.getElementById('dbDriver').value,
            dbFilename: document.getElementById('dbFilename').value,
            mysqlHost: document.getElementById('mysqlHost').value,
            mysqlPort: Number(document.getElementById('mysqlPort').value),
            mysqlDatabase: document.getElementById('mysqlDatabase').value,
            mysqlUser: document.getElementById('mysqlUser').value,
            mysqlPassword: document.getElementById('mysqlPassword').value,
            siteTitle: document.getElementById('siteTitle').value,
            seedSampleData: document.getElementById('seedSampleData').checked,
            adminUsername: document.getElementById('adminUsername').value,
            adminPassword: document.getElementById('adminPassword').value,
            adminPasswordConfirm: document.getElementById('adminPasswordConfirm').value,
            weekdayPlayMin: Number(document.getElementById('weekdayPlayMin').value),
            weekendPlayMin: Number(document.getElementById('weekendPlayMin').value),
            breakMin: Number(document.getElementById('breakMin').value),
            passRate: 0.8,
            bayramTatilModu: document.getElementById('bayramTatilModu').checked,
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.ok) {
          showErr(data.error || 'Kurulum tamamlanamadı.');
          btn.disabled = false;
          btn.textContent = '🚀 Kurulumu Tamamla';
          return;
        }
        document.getElementById('pane-4').classList.add('hidden');
        document.getElementById('navFooter').classList.add('hidden');
        document.getElementById('doneSummary').textContent = 'Aktif Veritabanı: ' + data.db_file;
        document.getElementById('pane-done').classList.remove('hidden');
      } catch (e) {
        showErr('Sunucu bağlantı hatası.');
        btn.disabled = false;
        btn.textContent = '🚀 Kurulumu Tamamla';
      }
    }
  </script>
</body>
</html>
