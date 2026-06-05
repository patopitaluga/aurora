const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('auroraShell', {
  isElectron: true,
  close: () => ipcRenderer.send('close-window'),
});
