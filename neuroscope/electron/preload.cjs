const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('neuroscope', {
  openSources: () => ipcRenderer.invoke('sources:open'),
  saveReport: data => ipcRenderer.invoke('report:save', data),
  platform: process.platform,
});
