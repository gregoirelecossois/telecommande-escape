const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('ecran', {
  onState: f => ipcRenderer.on('state', (_e, s) => f(s)),
  onInfo: f => ipcRenderer.on('info', (_e, i) => f(i)),
  cmd: c => ipcRenderer.send('cmd', c),
  video: () => ipcRenderer.invoke('video'),
  askInfo: () => ipcRenderer.send('info?'),
});
