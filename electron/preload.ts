import { contextBridge, ipcRenderer } from 'electron';

contextBridge.exposeInMainWorld('electronAPI', {
  openFolder: () => ipcRenderer.invoke('dialog:openFolder'),
  saveFile: (filePath: string, buffer: ArrayBuffer) =>
    ipcRenderer.invoke('fs:saveFile', filePath, buffer),
  showItemInFolder: (filePath: string) =>
    ipcRenderer.invoke('shell:showItemInFolder', filePath),
});
