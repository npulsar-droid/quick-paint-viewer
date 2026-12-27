const { app, BrowserWindow, ipcMain, shell, dialog, clipboard, Menu } = require('electron');
const path = require('path');
const fs = require('fs/promises');

let win = null;
let lastSaveDir = null;

function setupAppMenu() {
  const isMac = process.platform === 'darwin';
  const template = [
    ...(isMac
      ? [
          {
            label: app.name,
            submenu: [
              { role: 'about' },
              { type: 'separator' },
              { role: 'hide' },
              { role: 'hideOthers' },
              { role: 'unhide' },
              { type: 'separator' },
              { role: 'quit' },
            ],
          },
        ]
      : []),
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' },
        { role: 'selectAll' },
      ],
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'toggleDevTools' },
        { type: 'separator' },
        { role: 'togglefullscreen' },
      ],
    },
    {
      label: 'Window',
      submenu: [{ role: 'minimize' }, { role: 'zoom' }, ...(isMac ? [{ role: 'close' }] : [])],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function createWindow() {
  win = new BrowserWindow({
    width: 1280,
    height: 850,
    minWidth: 800,
    minHeight: 600,
    title: 'QuickPaintViewer',
    titleBarStyle: 'default',
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  const devServerUrl = process.env.VITE_DEV_SERVER_URL;
  const distIndexPath = path.join(__dirname, '../dist/index.html');

  if (devServerUrl) {
    win.loadURL(devServerUrl);
  } else {
    win.loadFile(distIndexPath).catch((err) => {
      console.warn('Failed to loadFile dist/index.html, falling back to localhost:', err);
      win.loadURL('http://127.0.0.1:5173');
    });
  }
}

ipcMain.handle('shell:showItemInFolder', async (_, filePath) => {
  if (!filePath || typeof filePath !== 'string') return false;
  try {
    shell.showItemInFolder(filePath);
    return true;
  } catch (err) {
    console.error('Failed to show item in folder:', err);
    return false;
  }
});

ipcMain.handle('dialog:openFolder', async () => {
  if (!win) return null;
  const result = await dialog.showOpenDialog(win, {
    properties: ['openDirectory'],
  });
  if (result.canceled || result.filePaths.length === 0) return null;
  return result.filePaths[0];
});

ipcMain.handle('fs:saveFile', async (_, filePath, buffer) => {
  if (!filePath || typeof filePath !== 'string') {
    throw new Error('Invalid filePath');
  }
  await fs.writeFile(filePath, Buffer.from(buffer));
  return true;
});

ipcMain.handle('clipboard:readImage', async () => {
  try {
    const img = clipboard.readImage();
    if (!img || img.isEmpty()) return null;
    return img.toPNG();
  } catch (err) {
    console.error('Failed to read clipboard image:', err);
    return null;
  }
});

ipcMain.handle('dialog:saveImage', async (_, defaultFilename, buffer) => {
  if (!win) return { canceled: true };
  if (!buffer) throw new Error('Missing image buffer');

  const nodeBuffer = Buffer.from(buffer);
  if (nodeBuffer.byteLength === 0) {
    throw new Error('Empty image buffer');
  }

  const rawName =
    typeof defaultFilename === 'string' && defaultFilename.trim().length > 0
      ? defaultFilename.trim()
      : 'screenshot.png';
  const safeName = path.basename(rawName);
  const baseDir = lastSaveDir || app.getPath('desktop');

  const result = await dialog.showSaveDialog(win, {
    title: '画像を保存',
    defaultPath: path.join(baseDir, safeName),
    filters: [{ name: 'PNG Image', extensions: ['png'] }],
  });

  if (result.canceled || !result.filePath) {
    return { canceled: true };
  }

  const targetPath = result.filePath.toLowerCase().endsWith('.png')
    ? result.filePath
    : `${result.filePath}.png`;

  await fs.writeFile(targetPath, nodeBuffer);
  lastSaveDir = path.dirname(targetPath);

  return {
    canceled: false,
    filePath: targetPath,
    fileName: path.basename(targetPath),
  };
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});

app.whenReady().then(() => {
  setupAppMenu();
  createWindow();
});
