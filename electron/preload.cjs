const { contextBridge, ipcRenderer, webUtils } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
  showItemInFolder: (filePath) => ipcRenderer.invoke('shell:showItemInFolder', filePath),
  openFolder: () => ipcRenderer.invoke('dialog:openFolder'),
  saveFile: (filePath, buffer) => ipcRenderer.invoke('fs:saveFile', filePath, buffer),
  readClipboardImage: () => ipcRenderer.invoke('clipboard:readImage'),
  saveImageDialog: (defaultFilename, buffer) =>
    ipcRenderer.invoke('dialog:saveImage', defaultFilename, buffer),
  getPathForFile: (file) => {
    try {
      if (!file) return '';
      return webUtils.getPathForFile(file) || '';
    } catch (err) {
      console.warn('[preload] webUtils.getPathForFile failed:', err);
      return '';
    }
  },
});
