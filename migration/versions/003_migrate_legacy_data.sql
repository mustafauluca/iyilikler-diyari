-- =============================================================================
-- Migration 003: Eski Verilerin Güvenli Taşınması ve Yeni Kayıtların Eklenmesi
-- Hedef: MySQL 5.7+ / MariaDB 10.3+ (UTF8MB4)
-- Prensip: Mevcut şifre hash'leri, öğrenci yıldızları, tarihler ve legacy kayıtlar
-- korunur. Yeni alanlar yalnızca NULL veya eksik olduğunda doldurulur.
-- =============================================================================

SET NAMES utf8mb4;

-- 1. Eski "pass_rate" anahtarı varsa yeni "gecme_orani" anahtarına kopyala (eskiyi silmez)
INSERT IGNORE INTO `settings` (`key_name`, `key_value`, `description`)
SELECT 'gecme_orani', `key_value`, 'Eski pass_rate ayarından taşındı'
FROM `settings`
WHERE `key_name` = 'pass_rate';

-- 2. Eksik yeni sistem ayarlarını yalnızca yoksa ekle (mevcut ayarların üzerine yazmaz)
INSERT IGNORE INTO `settings` (`key_name`, `key_value`, `description`) VALUES
('site_title', 'İyilikler Diyarı - Elif-Ba ve İslami Macera Platformu', 'Platform başlığı'),
('gecme_orani', '0.8', 'Test geçme oranı'),
('hafta_ici_oyun_suresi_dk', '30', 'Hafta içi oyun süresi'),
('hafta_sonu_oyun_suresi_dk', '60', 'Hafta sonu oyun süresi'),
('mola_suresi_dk', '10', 'Zorunlu mola süresi'),
('bayram_tatil_modu', 'false', 'Bayram/Tatil serbest oyun modu'),
('active_profile', 'normal', 'Aktif kullanım profili'),
('sound_mode', 'mp3_first_then_tts', 'Ses çalma önceliği'),
('grafik_fizik_kalitesi', '4', '3D ve fizik motoru kalite seviyesi (1-5)'),
('tema_modu', 'acik', 'Portal tema modu (acik, koyu, mushaf)'),
('oyun_sesleri', '{}', 'Oyun bazlı arka plan ses ayarları'),
('ses_ayarlari', '{"voiceVolume":1,"sfxVolume":0.22,"celebrationVolume":0.48}', 'Ses mikseri seviyeleri'),
('video_katalogu', '{"playlists":[],"videos":[]}', 'Videolar, playlistler, yaş ve saat listelemesi'),
('tv_yayini', '{"enabled":false,"channelTitle":"İyilikler Diyarı Canlı TV","description":"","streamUrl":"","backupUrl":"","posterUrl":"","streamType":"auto","scheduleNote":""}', 'Canlı TV yayın ayarları'),
('ebeveyn_kiosk', '{"enabled":false,"pinSet":false,"pinSalt":"","pinHash":"","requirePinOnStartup":true,"lockFullscreen":true,"blockOtherApps":true,"autoStartOnBoot":true,"allowPhoneCalls":true,"emergencyPhone":"112"}', 'Ebeveyn parolalı tam ekran kiosk ayarları');

-- 3. Öğrenciler tablosunda NULL/boş JSON alanlarını güvenle tamamla
UPDATE `students`
SET `completed_lessons` = '[]'
WHERE `completed_lessons` IS NULL OR TRIM(`completed_lessons`) = '';

-- 4. Skorlar tablosunda NULL hatalar alanını güvenle tamamla
UPDATE `scores`
SET `mistakes_json` = '[]'
WHERE `mistakes_json` IS NULL OR TRIM(`mistakes_json`) = '';

-- 5. Eksik kullanım profillerini ekle (mevcut profilleri değiştirmez)
INSERT IGNORE INTO `profiles` (`slug`, `name`, `weekday_play_min`, `weekend_play_min`, `break_min`, `is_free_play`, `is_active`) VALUES
('normal', 'Normal Eğitim Profili', 30, 60, 10, 0, 1),
('hafta_sonu', 'Hafta Sonu Profili', 45, 90, 10, 0, 1),
('bayram', 'Bayram Profili (Serbest Oyun)', 120, 120, 5, 1, 1),
('tatil', 'Yarıyıl & Yaz Tatili Profili', 60, 90, 10, 1, 1),
('serbest', 'Sınırsız Serbest Mod', 180, 180, 0, 1, 1);

-- 6. Tüm 26 güncel oyun kaydını eksik olanlar için ekle (eski özel kayıtlar korunur)
INSERT IGNORE INTO `games` (`slug`, `title`, `category`, `is_enabled`) VALUES
('ebabil', 'Ebabil: Kabe Muhafızları', 'tarih', 1),
('sahi-topu', 'Şahi Topu: İstanbul’un Fethi', 'tarih', 1),
('bedir', 'Bedir: Kum Fırtınası ve Kalkan', 'tarih', 1),
('uhud', 'Uhud: Okçular Tepesi Muhafızı', 'tarih', 1),
('mekke-fethi', 'Mekke’nin Fethi: Barış Yürüyüşü 3D', 'tarih', 1),
('tavaf-yardimcisi', 'Kâbe ve Çevresi 3D Gezgin', 'tarih', 1),
('kizildeniz', 'Kızıldeniz Yolculuğu: Asa Mucizesi', 'tarih', 1),
('yunus', 'Yunus’un Deniz Yolculuğu', 'tarih', 1),
('medine-postacisi', 'Medine Postacısı: Zeyd', 'kultur', 1),
('endulus', 'Endülüs Kaşifleri: Simya Atölyesi', 'kultur', 1),
('beytulhikme', 'Beytülhikme Muhafızı', 'kultur', 1),
('vaha', 'Elif-Ba Hafıza Vahası', 'kultur', 1),
('hezarfen', 'Hezarfen’in Kanatları', 'kultur', 1),
('cini-cezeri', 'Çini Ustası & El-Cezeri Atölyesi', 'kultur', 1),
('kedi-sudoku', 'Müezzâ Kedi Sudoku', 'kultur', 1),
('harf-bublet', 'Harf Bublet: Elif-Ba Baloncuk', 'kultur', 1),
('kelime-avcisi', 'İyilik Kelime Bulmaca', 'kultur', 1),
('blok-mozaik', 'Yıldız Blok Bulmaca', 'kultur', 1),
('01_hicret', 'Hicret: İyilik Kervanı 3D', '3d', 1),
('02_muezza', 'Müezzâ ile Elif-Ba Avlusu 3D', '3d', 1),
('03_kitmir', 'Kıtmir ile Dua Vahası 3D', '3d', 1),
('04_abdest', 'Şadırvan Abdest Macerası 3D', '3d', 1),
('05_zeka', 'İslami Hafıza Avlusu 3D', '3d', 1),
('06_sartlar', 'İslam & İman Bahçesi 3D', '3d', 1),
('tavaf-macerasi', 'Tavaf Macerası 3D: İlim Halkası', '3d', 1),
('saglikli-kosu', 'Sağlıklı Koşu: İyilik ve Şifa 3D', '3d', 1);
