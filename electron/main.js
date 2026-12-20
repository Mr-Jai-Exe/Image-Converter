// Image Converter — Electron main process

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { convertBuffer } = require('./convert.js');

ipcMain.handle('convert-image', async (event, { buffer, format, quality }) => {
  try {
    const result = await convertBuffer(Buffer.from(buffer), format, quality);
    return { ok: true, data: Array.from(result) };
  } catch (err) {
    return { ok: false, error: err.message };
  }
});

function createWindow() {
  const win = new BrowserWindow({
    width: 980,
    height: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
  });
  win.loadFile(path.join(__dirname, '..', 'app', 'index.html'));
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
