<?php
/**
 * İyilikler Diyarı — Çift Motorlu PDO Veritabanı Katmanı (SQLite 3 & MySQL/MariaDB)
 */

require_once __DIR__ . '/config.php';

class Database {
    private static $instance = null;
    private $pdo = null;
    private $driver = 'sqlite';
    private $dbPath = '';
    private $dbName = '';

    private function __construct($customPathOrConfig = null) {
        $cfg = getDbConfig();
        if (is_array($customPathOrConfig)) {
            $cfg = array_merge($cfg, $customPathOrConfig);
        } elseif (is_string($customPathOrConfig) && $customPathOrConfig !== '') {
            $cfg['driver'] = 'sqlite';
            $this->dbPath = $customPathOrConfig;
        }

        $this->driver = ($cfg['driver'] ?? 'sqlite') === 'mysql' ? 'mysql' : 'sqlite';

        if ($this->driver === 'mysql') {
            $m = $cfg['mysql'] ?? [];
            $host = $m['host'] ?? '127.0.0.1';
            $port = intval($m['port'] ?? 3306);
            $dbname = $m['database'] ?? '';
            $user = $m['username'] ?? '';
            $pass = $m['password'] ?? '';
            $charset = $m['charset'] ?? 'utf8mb4';
            $this->dbName = $dbname;

            $dsn = sprintf('mysql:host=%s;port=%d;dbname=%s;charset=%s', $host, $port, $dbname, $charset);
            $this->pdo = new PDO($dsn, $user, $pass, [
                PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                PDO::ATTR_EMULATE_PREPARES => false,
            ]);
            $this->pdo->exec("SET NAMES {$charset}");
            return;
        }

        if ($this->dbPath === '') {
            $this->dbPath = getSqliteDbPath($cfg['db_filename'] ?? null);
        }
        $dir = dirname($this->dbPath);
        if (!is_dir($dir)) {
            @mkdir($dir, 0755, true);
        }
        $this->pdo = new PDO('sqlite:' . $this->dbPath, null, null, [
            PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
            PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
            PDO::ATTR_EMULATE_PREPARES => false,
        ]);
        $this->pdo->exec('PRAGMA journal_mode = WAL;');
        $this->pdo->exec('PRAGMA busy_timeout = 5000;');
        $this->pdo->exec('PRAGMA foreign_keys = ON;');
    }

    public static function getInstance() {
        if (self::$instance === null) {
            self::$instance = new self();
        }
        return self::$instance;
    }

    public static function resetInstance($customPathOrConfig = null) {
        self::$instance = new self($customPathOrConfig);
        return self::$instance;
    }

    public function getPDO() {
        return $this->pdo;
    }

    public function getDriver() {
        return $this->driver;
    }

    public function isMysql() {
        return $this->driver === 'mysql';
    }

    public function getDbPath() {
        return $this->dbPath;
    }

    public function getDbLabel() {
        return $this->isMysql()
            ? ('MySQL/MariaDB: ' . $this->dbName)
            : ('database/' . basename($this->dbPath ?: getConfiguredSqliteFilename()));
    }

    public function initializeSchema() {
        if ($this->isMysql()) {
            $schemaPath = DATABASE_DIR . '/tables.sql';
            if (file_exists($schemaPath)) {
                $sql = file_get_contents($schemaPath);
                $this->executeSqlStatements($sql);
            }
            return;
        }

        $schemaPath = DATABASE_DIR . '/schema_sqlite.sql';
        if (file_exists($schemaPath)) {
            $sql = file_get_contents($schemaPath);
            $this->pdo->exec($sql);
        }
    }

    private function executeSqlStatements($sql) {
        $lines = preg_split('/\R/', $sql);
        $cleanLines = [];
        foreach ($lines as $line) {
            $trimmed = ltrim($line);
            if (strpos($trimmed, '--') === 0 || $trimmed === '') {
                continue;
            }
            $cleanLines[] = $line;
        }
        $statements = preg_split('/;\s*(?:\R|$)/', implode("\n", $cleanLines));
        foreach ($statements as $stmtSql) {
            $stmtSql = trim($stmtSql);
            if ($stmtSql !== '') {
                $this->pdo->exec($stmtSql);
            }
        }
    }

    public function upsertAdmin($username, $passwordHash, $email = null) {
        if ($this->isMysql()) {
            $stmt = $this->pdo->prepare(
                'INSERT INTO admins (username, password_hash, email) VALUES (?, ?, ?)
                 ON DUPLICATE KEY UPDATE password_hash = VALUES(password_hash), email = COALESCE(VALUES(email), email)'
            );
            $stmt->execute([$username, $passwordHash, $email]);
            return;
        }
        $stmt = $this->pdo->prepare(
            'INSERT INTO admins (username, password_hash, email) VALUES (?, ?, ?)
             ON CONFLICT(username) DO UPDATE SET password_hash = excluded.password_hash, email = COALESCE(excluded.email, admins.email)'
        );
        $stmt->execute([$username, $passwordHash, $email]);
    }

    public function upsertSetting($keyName, $keyValue, $description = null) {
        if ($this->isMysql()) {
            $stmt = $this->pdo->prepare(
                'INSERT INTO settings (key_name, key_value, description, updated_at) VALUES (?, ?, ?, NOW())
                 ON DUPLICATE KEY UPDATE key_value = VALUES(key_value), description = COALESCE(VALUES(description), description), updated_at = NOW()'
            );
            $stmt->execute([$keyName, $keyValue, $description]);
            return;
        }
        $stmt = $this->pdo->prepare(
            "INSERT INTO settings (key_name, key_value, description, updated_at) VALUES (?, ?, ?, datetime('now'))
             ON CONFLICT(key_name) DO UPDATE SET key_value = excluded.key_value, description = COALESCE(excluded.description, settings.description), updated_at = datetime('now')"
        );
        $stmt->execute([$keyName, $keyValue, $description]);
    }

    public function upsertProfile($slug, $name, $weekdayMin, $weekendMin, $breakMin, $isFreePlay, $isActive = 1) {
        if ($this->isMysql()) {
            $stmt = $this->pdo->prepare(
                'INSERT INTO profiles (slug, name, weekday_play_min, weekend_play_min, break_min, is_free_play, is_active)
                 VALUES (?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE name = VALUES(name), weekday_play_min = VALUES(weekday_play_min), weekend_play_min = VALUES(weekend_play_min), break_min = VALUES(break_min), is_free_play = VALUES(is_free_play), is_active = VALUES(is_active)'
            );
            $stmt->execute([$slug, $name, $weekdayMin, $weekendMin, $breakMin, $isFreePlay, $isActive]);
            return;
        }
        $stmt = $this->pdo->prepare(
            'INSERT INTO profiles (slug, name, weekday_play_min, weekend_play_min, break_min, is_free_play, is_active)
             VALUES (?, ?, ?, ?, ?, ?, ?)
             ON CONFLICT(slug) DO UPDATE SET name = excluded.name, weekday_play_min = excluded.weekday_play_min, weekend_play_min = excluded.weekend_play_min, break_min = excluded.break_min, is_free_play = excluded.is_free_play, is_active = excluded.is_active'
        );
        $stmt->execute([$slug, $name, $weekdayMin, $weekendMin, $breakMin, $isFreePlay, $isActive]);
    }

    public function upsertStudent($name, $stars, $completedLessonsJson) {
        if ($this->isMysql()) {
            $stmt = $this->pdo->prepare(
                'INSERT INTO students (name, total_stars, completed_lessons, last_active)
                 VALUES (?, ?, ?, NOW())
                 ON DUPLICATE KEY UPDATE total_stars = VALUES(total_stars), completed_lessons = VALUES(completed_lessons), last_active = NOW()'
            );
            $stmt->execute([$name, $stars, $completedLessonsJson]);
            return;
        }
        $stmt = $this->pdo->prepare(
            "INSERT INTO students (name, total_stars, completed_lessons, last_active)
             VALUES (?, ?, ?, datetime('now'))
             ON CONFLICT(name) DO UPDATE SET total_stars = excluded.total_stars, completed_lessons = excluded.completed_lessons, last_active = datetime('now')"
        );
        $stmt->execute([$name, $stars, $completedLessonsJson]);
    }

    public function upsertGame($slug, $title, $category, $isEnabled = 1) {
        if ($this->isMysql()) {
            $stmt = $this->pdo->prepare(
                'INSERT INTO games (slug, title, category, is_enabled) VALUES (?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE title = VALUES(title), category = VALUES(category)'
            );
            $stmt->execute([$slug, $title, $category, $isEnabled]);
            return;
        }
        $stmt = $this->pdo->prepare(
            'INSERT INTO games (slug, title, category, is_enabled) VALUES (?, ?, ?, ?)
             ON CONFLICT(slug) DO UPDATE SET title = excluded.title, category = excluded.category'
        );
        $stmt->execute([$slug, $title, $category, $isEnabled]);
    }

    public function getTableStats() {
        $tables = ['admins', 'settings', 'profiles', 'calendar_rules', 'announcements', 'students', 'scores', 'games'];
        $stats = [];
        foreach ($tables as $t) {
            try {
                $row = $this->pdo->query("SELECT COUNT(*) AS cnt FROM {$t}")->fetch();
                $stats[$t] = intval($row['cnt'] ?? 0);
            } catch (Exception $e) {
                $stats[$t] = 0;
            }
        }
        return $stats;
    }
}
