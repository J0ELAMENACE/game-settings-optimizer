const { app, BrowserWindow, session, protocol } = require('electron');
const path = require('node:path');
const { DEV_URL, INDEX_FILE, isAppUrl } = require('./app-url.cjs');
const { createCoverCache, registerCoverScheme, handleCoverProtocol } = require('./cover-cache.cjs');

registerCoverScheme(protocol);
// Regroupe la fenêtre sous l'icône de l'app dans la barre des tâches (et non sous celle d'Electron).
app.setAppUserModelId('com.louis.gamesettingsoptimizer');

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#0b0d12',
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'icon.ico'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      webSecurity: true,
      webviewTag: false,
      devTools: !app.isPackaged,
    },
  });

  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  win.webContents.on('will-navigate', (e, url) => {
    if (!isAppUrl(url)) e.preventDefault();
  });
  win.webContents.on('will-redirect', (e, url) => {
    if (!isAppUrl(url)) e.preventDefault();
  });

  if (DEV_URL) win.loadURL(DEV_URL);
  else win.loadFile(INDEX_FILE);
}

app.on('web-contents-created', (_e, contents) => {
  contents.on('will-attach-webview', (e) => e.preventDefault());
});

app.whenReady().then(() => {
  session.defaultSession.setPermissionRequestHandler((_wc, _perm, cb) => cb(false));
  session.defaultSession.setPermissionCheckHandler(() => false);
  const { isKnownSteamAppid } = require('./ipc.cjs').registerIpc();
  handleCoverProtocol(protocol, createCoverCache(path.join(app.getPath('userData'), 'covers'), fetch, { isAllowed: isKnownSteamAppid }));
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
