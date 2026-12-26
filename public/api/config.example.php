<?php
/**
 * İyilikler Diyarı — Örnek Yerel Yapılandırma Dosyası
 * Üretim sunucusunda MySQL/MariaDB kullanmak için bu dosyayı "config.local.php" adıyla kopyalayıp doldurun.
 * SQLite 3 (sıfır kurulum) kullanıyorsanız bu dosyayı oluşturmanıza gerek yoktur; /install.php otomatik kurar.
 */

return [
    // 'sqlite' veya 'mysql'
    'driver' => 'mysql',

    // SQLite kullanılıyorsa dosya adı (database/ klasöründe saklanır)
    'db_filename' => 'iyilikler_diyari.sqlite',

    // MySQL / MariaDB bağlantı ayarları (gerçek şifreleri sadece sunucuda tutun)
    'mysql' => [
        'host' => '127.0.0.1',
        'port' => 3306,
        'database' => 'iyilikler_diyari_db',
        'username' => 'DB_KULLANICI_ADI',
        'password' => 'DB_SIFRESI',
        'charset' => 'utf8mb4',
    ],
];
