// Image Converter — Electron preload script

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('convertImageAPI', {
  convert: ({ buffer, format, quality }) =>
    ipcRenderer.invoke('convert-image', { buffer, format, quality }),
});
