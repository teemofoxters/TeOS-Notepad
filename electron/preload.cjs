const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('teosNote', {
  getAppInfo: () => ipcRenderer.invoke('app:info'),
  loadSession: () => ipcRenderer.invoke('session:load'),
  saveSession: data => ipcRenderer.invoke('session:save', data),
  openDialog: () => ipcRenderer.invoke('file:open-dialog'),
  readFile: filePath => ipcRenderer.invoke('file:read', filePath),
  saveFile: payload => ipcRenderer.invoke('file:save', payload),
  saveAs: payload => ipcRenderer.invoke('file:save-as', payload),
  revealFile: filePath => ipcRenderer.invoke('file:reveal', filePath),
  openExternal: url => ipcRenderer.invoke('shell:open-external', url),
  print: () => ipcRenderer.invoke('app:print'),
  showLegacyError: () => ipcRenderer.invoke('legacy:unsupported'),
  tabContextMenu: payload => ipcRenderer.send('tab:context-menu', payload),
  onTabAction: cb => ipcRenderer.on('notepad:tab-action', (_e, payload) => cb(payload))
});
