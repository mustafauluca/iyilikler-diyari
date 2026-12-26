const { app, BrowserWindow, ipcMain, shell, globalShortcut, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const http = require('http');

const WWW_DIR = path.join(__dirname, 'www');
const STATE_FILE = () => path.join(app.getPath('userData'), 'kiosk_state.json');

let mainWindow = null;
let localServer = null;
let serverUrl = '';
let isAllowingQuit = false;
let kioskState = {
  locked: true,
  autoStart: true,
};

function loadState() {
  try {
    const raw = fs.readFileSync(STATE_FILE(), 'utf8');
    const parsed = JSON.parse(raw);
    if (typeof parsed.locked === 'boolean') kioskState.locked = parsed.locked;
    if (typeof parsed.autoStart === 'boolean') kioskState.autoStart = parsed.autoStart;
  } catch {
    // Use defaults
  }
}

function saveState() {
  try {
    fs.mkdirSync(path.dirname(STATE_FILE()), { recursive: true });
    fs.writeFileSync(STATE_FILE(), JSON.stringify(kioskState, null, 2), 'utf8');
  } catch {
    // Ignore write failure
  }
}

const MIME_MAP = {
  '.html': 'text/html; charset=utf-8',
  '.htm': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.mjs': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.mp3': 'audio/mpeg',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.wav': 'audio/wav',
  '.ogg': 'audio/ogg',
  '.woff2': 'font/woff2',
};

function startLocalStaticServer() {
  return new Promise((resolve, reject) => {
    const server = http.createServer((req, res) => {
      const urlPath = decodeURIComponent((req.url || '/').split('?')[0]);
      if (urlPath.startsWith('/api/') || urlPath === '/install.php' || urlPath.startsWith('/admin/')) {
        res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
        res.end(JSON.stringify({ ok: false, offline_desktop: true }));
        return;
      }

      let rel = urlPath === '/' ? 'index.html' : urlPath.replace(/^\/+/, '');
      if (rel.endsWith('index.php')) rel = rel.slice(0, -'index.php'.length) + 'index.html';
      if (rel.endsWith('/')) rel += 'index.html';

      const target = path.resolve(WWW_DIR, rel);
      if (!target.startsWith(WWW_DIR + path.sep) && target !== WWW_DIR) {
        res.writeHead(403);
        res.end('Forbidden');
        return;
      }

      fs.stat(target, (err, stat) => {
        if (!err && stat.isFile()) {
          const ext = path.extname(target).toLowerCase();
          res.writeHead(200, {
            'Content-Type': MIME_MAP[ext] || 'application/octet-stream',
            'Cache-Control': 'no-cache',
          });
          fs.createReadStream(target).pipe(res);
          return;
        }
        // Fallback to index.html for SPA routes
        const fallback = path.join(WWW_DIR, 'index.html');
        if (fs.existsSync(fallback)) {
          res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
          fs.createReadStream(fallback).pipe(res);
        } else {
          res.writeHead(404);
          res.end('Not Found');
        }
      });
    });

    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const addr = server.address();
      localServer = server;
      serverUrl = `http://127.0.0.1:${addr.port}/`;
      resolve(serverUrl);
    });
  });
}

function applyAutoStartSetting(enabled) {
  kioskState.autoStart = Boolean(enabled);
  saveState();
  try {
    if (process.platform === 'win32' || process.platform === 'darwin') {
      app.setLoginItemSettings({
        openAtLogin: kioskState.autoStart,
        openAsHidden: false,
      });
    }
  } catch {
    // Some dev environments disallow modifying login items
  }
}

function applyKioskWindowState() {
  if (!mainWindow) return;
  const locked = kioskState.locked;
  mainWindow.setKiosk(locked);
  mainWindow.setFullScreen(locked);
  mainWindow.setAlwaysOnTop(locked, locked ? 'screen-saver' : 'normal');
  mainWindow.setClosable(!locked);
  mainWindow.setMinimizable(!locked);
  mainWindow.setMaximizable(!locked);
}

function registerShortcutGuards() {
  globalShortcut.unregisterAll();
  if (!kioskState.locked) return;
  const blocked = ['Alt+F4', 'CommandOrControl+W', 'CommandOrControl+Q', 'F11', 'CommandOrControl+Shift+I'];
  for (const combo of blocked) {
    try {
      globalShortcut.register(combo, () => {
        if (mainWindow) {
          mainWindow.webContents.executeJavaScript(
            "window.dispatchEvent(new CustomEvent('iyilikler:kiosk-pin-request'));"
          ).catch(() => {});
        }
      });
    } catch {
      // Ignore shortcuts reserved by OS
    }
  }
}

function createWindow() {
  Menu.setApplicationMenu(null);
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 800,
    kiosk: kioskState.locked,
    fullscreen: kioskState.locked,
    alwaysOnTop: kioskState.locked,
    autoHideMenuBar: true,
    backgroundColor: '#121316',
    title: 'İyilikler Diyarı',
    icon: fs.existsSync(path.join(__dirname, 'build', 'icon.png'))
      ? path.join(__dirname, 'build', 'icon.png')
      : undefined,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.loadURL(serverUrl);

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (typeof url === 'string' && url.startsWith('tel:')) {
      shell.openExternal(url).catch(() => {});
      return { action: 'deny' };
    }
    if (!kioskState.locked && /^https?:\/\//i.test(url)) {
      shell.openExternal(url).catch(() => {});
    }
    return { action: 'deny' };
  });

  mainWindow.webContents.on('will-navigate', (event, targetUrl) => {
    if (targetUrl.startsWith(serverUrl)) return;
    if (targetUrl.startsWith('tel:')) {
      event.preventDefault();
      shell.openExternal(targetUrl).catch(() => {});
      return;
    }
    event.preventDefault();
    if (!kioskState.locked && /^https?:\/\//i.test(targetUrl)) {
      shell.openExternal(targetUrl).catch(() => {});
    }
  });

  mainWindow.on('close', (event) => {
    if (kioskState.locked && !isAllowingQuit) {
      event.preventDefault();
      mainWindow.webContents.executeJavaScript(
        "window.dispatchEvent(new CustomEvent('iyilikler:kiosk-pin-request'));"
      ).catch(() => {});
    }
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  registerShortcutGuards();
}

const gotSingleInstance = app.requestSingleInstanceLock();
if (!gotSingleInstance) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    loadState();
    applyAutoStartSetting(kioskState.autoStart);
    await startLocalStaticServer();
    createWindow();
  });

  ipcMain.handle('kiosk:status', () => ({
    platform: 'windows',
    isLocked: kioskState.locked,
    autoStartSupported: true,
    autoStartEnabled: kioskState.autoStart,
    overlayGranted: true,
    isDefaultHome: kioskState.locked,
    screenPinningActive: kioskState.locked,
    phoneCallsAvailable: true,
  }));

  ipcMain.handle('kiosk:request-permissions', () => {
    applyAutoStartSetting(true);
    kioskState.locked = true;
    saveState();
    applyKioskWindowState();
    registerShortcutGuards();
    return {
      platform: 'windows',
      isLocked: kioskState.locked,
      autoStartSupported: true,
      autoStartEnabled: kioskState.autoStart,
      overlayGranted: true,
      isDefaultHome: kioskState.locked,
      screenPinningActive: kioskState.locked,
      phoneCallsAvailable: true,
    };
  });

  ipcMain.on('kiosk:set-locked', (_event, locked) => {
    kioskState.locked = Boolean(locked);
    saveState();
    applyKioskWindowState();
    registerShortcutGuards();
  });

  ipcMain.on('kiosk:set-autostart', (_event, enabled) => {
    applyAutoStartSetting(Boolean(enabled));
  });

  ipcMain.on('kiosk:open-phone', (_event, rawNumber) => {
    const clean = String(rawNumber || '').replace(/[^0-9+*#]/g, '').slice(0, 20);
    shell.openExternal(`tel:${clean}`).catch(() => {});
  });

  ipcMain.on('kiosk:open-external', (_event, url) => {
    if (!kioskState.locked && typeof url === 'string' && /^https?:\/\//i.test(url)) {
      shell.openExternal(url).catch(() => {});
    }
  });

  ipcMain.on('kiosk:exit-app', () => {
    isAllowingQuit = true;
    globalShortcut.unregisterAll();
    app.quit();
  });

  app.on('will-quit', () => {
    globalShortcut.unregisterAll();
    if (localServer) {
      localServer.close();
      localServer = null;
    }
  });

  app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
      app.quit();
    }
  });
}
