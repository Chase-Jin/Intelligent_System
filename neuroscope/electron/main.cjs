const { app, BrowserWindow, ipcMain, dialog, Menu, protocol, net } = require('electron');
const path = require('node:path');
const fs = require('node:fs/promises');
const { pathToFileURL } = require('node:url');

protocol.registerSchemesAsPrivileged([{ scheme: 'neuroscope', privileges: { standard: true, secure: true, supportFetchAPI: true, corsEnabled: true } }]);
let mainWindow;
const MAX_BYTES = 10 * 1024 * 1024;
function validateSender(event) {
  if (!mainWindow || event.sender !== mainWindow.webContents || event.senderFrame !== mainWindow.webContents.mainFrame || !event.senderFrame.url.startsWith('neuroscope://app/')) throw new Error('不可信的请求来源');
}
function createWindow() {
  mainWindow = new BrowserWindow({
    title: 'NeuroScope · 神经网络结构实验室', width: 1440, height: 980, minWidth: 760, minHeight: 600,
    backgroundColor: '#f7f8fa', autoHideMenuBar: true,
    webPreferences: { preload: path.join(__dirname, 'preload.cjs'), nodeIntegration: false, contextIsolation: true, sandbox: true, webSecurity: true },
  });
  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
  mainWindow.webContents.on('will-navigate', event => event.preventDefault());
  mainWindow.webContents.session.setPermissionRequestHandler((_contents, _permission, callback) => callback(false));
  mainWindow.loadURL('neuroscope://app/index.html');
  mainWindow.on('closed', () => { mainWindow = null; });
}
app.whenReady().then(() => {
  const dist = path.resolve(__dirname, '../dist');
  protocol.handle('neuroscope', request => {
    const url = new URL(request.url);
    if (url.hostname !== 'app' || request.method !== 'GET') return new Response('Forbidden', { status: 403 });
    let filename;
    try { filename = path.resolve(dist, `.${decodeURIComponent(url.pathname)}`); } catch { return new Response('Bad path', { status: 400 }); }
    if (!filename.startsWith(dist + path.sep)) return new Response('Forbidden', { status: 403 });
    return net.fetch(pathToFileURL(filename).href);
  });
  ipcMain.handle('sources:open', async event => {
    validateSender(event);
    const result = await dialog.showOpenDialog(mainWindow, { title: '导入网络源文件', properties: ['openFile', 'multiSelections'], filters: [{ name: 'Python / Jupyter Notebook', extensions: ['py', 'ipynb'] }] });
    if (result.canceled) return [];
    if (result.filePaths.length > 30) throw new Error('每次最多导入 30 个文件');
    const files = [];
    for (const filename of result.filePaths) {
      if (!/\.(py|ipynb)$/i.test(filename)) throw new Error('文件类型不受支持');
      const handle = await fs.open(filename, 'r');
      try {
        const stat = await handle.stat();
        if (!stat.isFile() || stat.size > MAX_BYTES) throw new Error('仅支持不超过 10 MB 的普通文件');
        const buffer = Buffer.alloc(Math.min(stat.size + 1, MAX_BYTES + 1));
        const { bytesRead } = await handle.read(buffer, 0, buffer.length, 0);
        if (bytesRead > MAX_BYTES) throw new Error('文件过大');
        files.push({ name: path.basename(filename), text: buffer.subarray(0, bytesRead).toString('utf8') });
      } finally { await handle.close(); }
    }
    return files;
  });
  ipcMain.handle('report:save', async (event, data) => {
    validateSender(event);
    if (!data || !['json', 'csv'].includes(data.format) || typeof data.content !== 'string' || Buffer.byteLength(data.content) > MAX_BYTES) throw new Error('报告格式无效');
    const result = await dialog.showSaveDialog(mainWindow, { title: '导出结构对比报告', defaultPath: `neuroscope-comparison.${data.format}`, filters: [{ name: data.format.toUpperCase(), extensions: [data.format] }] });
    if (result.canceled || !result.filePath) return { canceled: true };
    await fs.writeFile(result.filePath, data.content, 'utf8');
    return { canceled: false };
  });
  const template = [
    ...(process.platform === 'darwin' ? [{ role: 'appMenu' }] : []),
    { label: '文件', submenu: [{ role: 'close' }] },
    { label: '编辑', submenu: [{ role: 'undo' }, { role: 'redo' }, { type: 'separator' }, { role: 'cut' }, { role: 'copy' }, { role: 'paste' }, { role: 'selectAll' }] },
    { label: '视图', submenu: [{ role: 'reload' }, { role: 'resetZoom' }, { role: 'zoomIn' }, { role: 'zoomOut' }, { role: 'togglefullscreen' }] },
    { role: 'windowMenu' },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
  createWindow();
  app.on('activate', () => { if (!BrowserWindow.getAllWindows().length) createWindow(); });
});
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
