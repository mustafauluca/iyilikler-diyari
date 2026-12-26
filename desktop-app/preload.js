const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('iyiliklerDesktop', {
  isDesktop: () => true,
  getPermissionStatus: () => ipcRenderer.invoke('kiosk:status'),
  requestKioskPermissions: () => ipcRenderer.invoke('kiosk:request-permissions'),
  setKioskLocked: (locked) => ipcRenderer.send('kiosk:set-locked', Boolean(locked)),
  setAutoStart: (enabled) => ipcRenderer.send('kiosk:set-autostart', Boolean(enabled)),
  openPhoneDialer: (number) => ipcRenderer.send('kiosk:open-phone', String(number || '')),
  openExternalUrl: (url) => ipcRenderer.send('kiosk:open-external', String(url || '')),
  exitApp: () => ipcRenderer.send('kiosk:exit-app'),
});
