import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { GAME_AUDIO_CATALOG } from './portalPreferencesLogic';

const ROOT = process.cwd();
const RELEASE_DIR = path.join(ROOT, 'release');
const MIGRATION_DIR = path.join(ROOT, 'migration');
const ANDROID_DIR = path.join(ROOT, 'android-clone');

function walkFiles(dir: string, out: string[] = []): string[] {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(full, out);
    } else {
      out.push(full);
    }
  }
  return out;
}

test('Release directory contains FTP-ready production files and zero forbidden artifacts', () => {
  const required = [
    'index.php',
    'index.html',
    'install.php',
    'admin.php',
    'rapor.php',
    '.htaccess',
    'robots.txt',
    'sitemap.xml',
    'manifest.webmanifest',
    'ayarlar.json',
    'ayarlar.example.json',
    'RELEASE_VERSION.txt',
    'RELEASE_NOTES.txt',
    'INSTALL.txt',
    'api/config.php',
    'api/config.example.php',
    'api/database.php',
    'api/install.php',
    'api/settings.php',
    'database/.htaccess',
    'database/schema_sqlite.sql',
    'database/tables.sql',
    'database/db_config.example.json',
    'uploads/.htaccess',
  ];

  for (const rel of required) {
    assert.ok(fs.existsSync(path.join(RELEASE_DIR, rel)), `Missing release file: ${rel}`);
  }

  const allFiles = walkFiles(RELEASE_DIR);
  assert.ok(allFiles.length > 50, 'Release folder must contain built site assets');

  for (const file of allFiles) {
    const rel = path.relative(RELEASE_DIR, file);
    const lower = rel.toLowerCase();
    assert.ok(!lower.includes('node_modules'), `Unexpected node_modules in release: ${rel}`);
    assert.ok(!lower.includes('.git'), `Unexpected .git in release: ${rel}`);
    assert.ok(!lower.endsWith('.test.ts') && !lower.endsWith('.test.js'), `Unexpected test file in release: ${rel}`);
    assert.ok(!lower.endsWith('.sqlite') && !lower.endsWith('.sqlite-wal') && !lower.endsWith('.db'), `Unexpected runtime DB in release: ${rel}`);
    assert.ok(!lower.endsWith('installed.lock') && !lower.endsWith('db_config.json') && !lower.endsWith('config.local.php'), `Unexpected runtime lock/config in release: ${rel}`);
    assert.ok(!lower.endsWith('.zip'), `Unexpected archive inside release webroot: ${rel}`);
    assert.ok(!lower.endsWith('.csv'), `Unexpected CSV inside release: ${rel}`);
    assert.ok(!lower.startsWith('araclar'), `Unexpected build helper dir inside release: ${rel}`);
    assert.ok(path.basename(lower) !== 'admin.txt' && path.basename(lower) !== 'readme.md', `Unexpected file inside release: ${rel}`);
  }

  // Every one of the 26 portal games must exist in release/oyunlar/
  for (const g of GAME_AUDIO_CATALOG) {
    assert.ok(
      fs.existsSync(path.join(RELEASE_DIR, 'oyunlar', g.slug, 'index.html')),
      `Missing modular game entry in release/oyunlar/${g.slug}`
    );
  }
});

test('Migration suite is complete, non-destructive, and covers all 26 games', () => {
  const required = [
    'MIGRATION_VERSION.txt',
    'MIGRATION_README.txt',
    'migration.sql',
    'migrate.php',
    'versions/001_add_new_columns.sql',
    'versions/002_create_new_tables.sql',
    'versions/003_migrate_legacy_data.sql',
    'versions/004_add_indexes.sql',
  ];
  for (const rel of required) {
    assert.ok(fs.existsSync(path.join(MIGRATION_DIR, rel)), `Missing migration file: ${rel}`);
  }

  const sqlFiles = [
    'migration.sql',
    'versions/001_add_new_columns.sql',
    'versions/002_create_new_tables.sql',
    'versions/003_migrate_legacy_data.sql',
    'versions/004_add_indexes.sql',
  ];

  for (const rel of sqlFiles) {
    const rawSql = fs.readFileSync(path.join(MIGRATION_DIR, rel), 'utf8');
    const executableSql = rawSql
      .split(/\r?\n/)
      .filter((line) => !line.trimStart().startsWith('--'))
      .join('\n')
      .toUpperCase();
    assert.ok(!executableSql.includes('DROP DATABASE'), `Forbidden DROP DATABASE in ${rel}`);
    assert.ok(!executableSql.includes('DROP TABLE'), `Forbidden DROP TABLE in ${rel}`);
    assert.ok(!executableSql.includes('TRUNCATE'), `Forbidden TRUNCATE in ${rel}`);
    assert.ok(!/\bDELETE\s+FROM\b/.test(executableSql), `Forbidden DELETE FROM in ${rel}`);
  }

  const seedSql = fs.readFileSync(path.join(MIGRATION_DIR, 'versions/003_migrate_legacy_data.sql'), 'utf8');
  for (const g of GAME_AUDIO_CATALOG) {
    assert.ok(seedSql.includes(`'${g.slug}'`), `Game ${g.slug} missing from 003_migrate_legacy_data.sql`);
  }
});

test('Android 5+ (API 21) clone has Gradle project, Java bridge, PNG icons, ES2015 bundle, and zero PHP files', () => {
  const required = [
    'build.gradle',
    'settings.gradle',
    'gradle.properties',
    'README_ANDROID.txt',
    'app/build.gradle',
    'app/proguard-rules.pro',
    'app/src/main/AndroidManifest.xml',
    'app/src/main/java/net/iyiliklerdiyari/android/MainActivity.java',
    'app/src/main/res/values/styles.xml',
    'app/src/main/res/values/strings.xml',
    'app/src/main/res/values/colors.xml',
    'app/src/main/res/mipmap-mdpi/ic_launcher.png',
    'app/src/main/res/mipmap-hdpi/ic_launcher.png',
    'app/src/main/res/mipmap-xhdpi/ic_launcher.png',
    'app/src/main/res/mipmap-xxhdpi/ic_launcher.png',
    'app/src/main/assets/www/index.html',
    'app/src/main/assets/www/assets/android5-polyfills.js',
    'app/src/main/assets/www/assets/app.android5.js',
    'app/src/main/assets/www/assets/app.android5.css',
  ];
  for (const rel of required) {
    assert.ok(fs.existsSync(path.join(ANDROID_DIR, rel)), `Missing android-clone file: ${rel}`);
  }

  const appGradle = fs.readFileSync(path.join(ANDROID_DIR, 'app/build.gradle'), 'utf8');
  assert.ok(appGradle.includes('android5to9'), 'Android clone must define android5to9 flavor');
  assert.ok(appGradle.includes('android9to13'), 'Android clone must define android9to13 flavor');
  assert.ok(appGradle.includes('android13plus'), 'Android clone must define android13plus flavor');
  assert.ok(appGradle.includes('minSdk 21'), 'Android 5-9 flavor must target minSdk 21');
  assert.ok(
    fs.existsSync(path.join(ANDROID_DIR, 'app/src/main/java/net/iyiliklerdiyari/android/BootReceiver.java')),
    'Android kiosk BootReceiver.java must exist'
  );
  const stringsXml = fs.readFileSync(path.join(ANDROID_DIR, 'app/src/main/res/values/strings.xml'), 'utf8');
  assert.ok(!stringsXml.includes('name="app_name"'), 'strings.xml must not duplicate flavor resValue app_name');

  const androidIndex = fs.readFileSync(path.join(ANDROID_DIR, 'app/src/main/assets/www/index.html'), 'utf8');
  assert.ok(!androidIndex.includes('type="module"'), 'Android 5 WebView entrypoint must use classic script instead of ESM');

  const wwwFiles = walkFiles(path.join(ANDROID_DIR, 'app/src/main/assets/www'));
  for (const f of wwwFiles) {
    assert.ok(!f.endsWith('.php'), `PHP script should not exist in offline Android www/: ${f}`);
  }
});

test('Desktop EXE kiosk project and GitHub Actions automated workflow are present and complete', () => {
  const desktopDir = path.join(ROOT, 'desktop-app');
  for (const rel of ['package.json', 'main.js', 'preload.js', 'README_DESKTOP.txt']) {
    assert.ok(fs.existsSync(path.join(desktopDir, rel)), `Missing desktop-app file: ${rel}`);
  }
  const desktopPkg = JSON.parse(fs.readFileSync(path.join(desktopDir, 'package.json'), 'utf8'));
  assert.ok(desktopPkg.devDependencies?.electron, 'desktop-app must declare electron');
  assert.ok(desktopPkg.devDependencies?.['electron-builder'], 'desktop-app must declare electron-builder');

  const rootPkg = JSON.parse(fs.readFileSync(path.join(ROOT, 'package.json'), 'utf8'));
  assert.equal(rootPkg.dependencies?.electron, undefined, 'root package.json must stay free of electron');
  assert.equal(rootPkg.devDependencies?.electron, undefined, 'root package.json must stay free of electron');

  const wfPath = path.join(ROOT, '.github/workflows/build-apps.yml');
  assert.ok(fs.existsSync(wfPath), 'GitHub Actions workflow must exist');
  const wf = fs.readFileSync(wfPath, 'utf8');
  assert.ok(wf.includes('assembleAndroid5to9Release'), 'Workflow must build android5to9 APK');
  assert.ok(wf.includes('assembleAndroid9to13Release'), 'Workflow must build android9to13 APK');
  assert.ok(wf.includes('assembleAndroid13plusRelease'), 'Workflow must build android13plus APK');
  assert.ok(wf.includes('windows-latest'), 'Workflow must build Windows EXE on windows-latest');
  assert.ok(wf.includes('softprops/action-gh-release'), 'Workflow must publish GitHub Release');
});
