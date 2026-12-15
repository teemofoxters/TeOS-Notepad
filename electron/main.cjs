const { app, BrowserWindow, ipcMain, dialog, Menu, shell } = require('electron');
const path = require('node:path');
const fs = require('node:fs');
const packageInfo = require('../package.json');

const PRODUCT_NAME = 'TeOS Notepad';
const DISPLAY_VERSION = packageInfo.displayVersion || '0.2 Release';
const BUILD_CODENAME = 'linosNEVERcomeback';

app.setName(PRODUCT_NAME);
if (process.platform === 'win32') app.setAppUserModelId('com.teos.notepad');

let win = null;
const sessionFile = () => path.join(app.getPath('userData'), 'teos-notepad.json');

function detectEol(text) {
  if (text.includes('\r\n')) return 'CRLF';
  if (text.includes('\r') && !text.includes('\n')) return 'CR';
  return 'LF';
}

function readTextFile(filePath) {
  const buf = fs.readFileSync(filePath);
  let encoding = 'UTF-8';
  let text = '';
  if (buf.length >= 2 && buf[0] === 0xff && buf[1] === 0xfe) {
    encoding = 'UTF-16 LE';
    text = buf.slice(2).toString('utf16le');
  } else if (buf.length >= 3 && buf[0] === 0xef && buf[1] === 0xbb && buf[2] === 0xbf) {
    encoding = 'UTF-8 BOM';
    text = buf.slice(3).toString('utf8');
  } else {
    text = buf.toString('utf8');
  }
  const eol = detectEol(text);
  const normalized = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  return { path: filePath, name: path.basename(filePath), content: normalized, encoding, eol };
}

function writeTextFile(filePath, content, encoding = 'UTF-8', eol = 'LF') {
  const sep = eol === 'CRLF' ? '\r\n' : eol === 'CR' ? '\r' : '\n';
  const out = String(content ?? '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/\n/g, sep);
  let buf;
  if (encoding === 'UTF-16 LE') {
    buf = Buffer.concat([Buffer.from([0xff, 0xfe]), Buffer.from(out, 'utf16le')]);
  } else if (encoding === 'UTF-8 BOM') {
    buf = Buffer.concat([Buffer.from([0xef, 0xbb, 0xbf]), Buffer.from(out, 'utf8')]);
  } else {
    buf = Buffer.from(out, 'utf8');
  }
  fs.writeFileSync(filePath, buf);
  return { ok: true, path: filePath, name: path.basename(filePath) };
}

function createWindow() {
  win = new BrowserWindow({
    width: 1180,
    height: 780,
    minWidth: 740,
    minHeight: 500,
    title: PRODUCT_NAME,
    backgroundColor: '#1e1e1e',
    titleBarStyle: process.platform === 'darwin' ? 'hiddenInset' : 'default',
    ...(process.platform === 'darwin' ? { trafficLightPosition: { x: 16, y: 15 } } : {}),
    webPreferences: {
      preload: path.join(__dirname, 'preload.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  });
  win.loadFile(path.join(__dirname, 'index.html'));
  win.on('closed', () => { win = null; });
}

app.whenReady().then(() => {
  createWindow();
  app.on('activate', () => { if (BrowserWindow.getAllWindows().length === 0) createWindow(); });
});

app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });

ipcMain.handle('app:info', () => ({
  productName: PRODUCT_NAME,
  version: DISPLAY_VERSION,
  semver: packageInfo.version,
  platform: process.platform,
  codename: BUILD_CODENAME
}));

ipcMain.handle('session:load', () => {
  try {
    const file = sessionFile();
    if (fs.existsSync(file)) return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {}
  return null;
});

ipcMain.handle('session:save', (_event, data) => {
  try {
    const file = sessionFile();
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, JSON.stringify(data));
    return true;
  } catch { return false; }
});

ipcMain.handle('file:open-dialog', async () => {
  if (!win) return [];
  const res = await dialog.showOpenDialog(win, {
    properties: ['openFile', 'multiSelections'],
    filters: [
      { name: 'Все текстовые и код', extensions: ['txt', 'md', 'js', 'mjs', 'cjs', 'ts', 'tsx', 'jsx', 'html', 'htm', 'css', 'scss', 'json', 'py', 'c', 'cpp', 'h', 'java', 'rs', 'go', 'sql', 'sh', 'zsh', 'xml', 'yaml', 'yml', 'ini', 'log', 'csv'] },
      { name: 'Все файлы', extensions: ['*'] }
    ]
  });
  if (res.canceled || !res.filePaths.length) return [];
  const files = [];
  for (const p of res.filePaths) {
    try { files.push(readTextFile(p)); } catch {}
  }
  return files;
});

ipcMain.handle('file:read', (_event, filePath) => {
  try { return readTextFile(filePath); } catch (e) { return { error: e.message }; }
});

ipcMain.handle('file:save', (_event, { path: filePath, content, encoding, eol }) => {
  try { return writeTextFile(filePath, content, encoding, eol); } catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('file:save-as', async (_event, { defaultName, content, encoding, eol }) => {
  if (!win) return { canceled: true };
  const res = await dialog.showSaveDialog(win, {
    defaultPath: defaultName || 'Untitled.txt',
    filters: [
      { name: 'Text / Markdown / Code', extensions: ['txt', 'md', 'html', 'js', 'json', 'css', 'py', 'xml'] },
      { name: 'All Files', extensions: ['*'] }
    ]
  });
  if (res.canceled || !res.filePath) return { canceled: true };
  try { return writeTextFile(res.filePath, content, encoding, eol); } catch (e) { return { ok: false, error: e.message }; }
});

ipcMain.handle('file:reveal', (_event, filePath) => {
  if (filePath && fs.existsSync(filePath)) shell.showItemInFolder(filePath);
});

ipcMain.handle('shell:open-external', (_event, url) => {
  if (/^https?:\/\//.test(String(url || ''))) shell.openExternal(url);
});

ipcMain.handle('app:print', () => {
  if (win && !win.isDestroyed()) win.webContents.print();
});

ipcMain.handle('legacy:unsupported', async () => {
  if (!win || win.isDestroyed()) return;
  await dialog.showMessageBox(win, {
    type: 'error',
    title: 'TeOS Legacy — Ошибка совместимости',
    message: 'TeOS Notepad не существовал в эпоху linOS 1.0',
    detail: 'Это приложение вышло позже эпохи linOS («One System. Every Era»). Интерфейс будет сброшен на стандартную тему Light Design (гибрид Notepad++ / TextEdit).',
    buttons: ['OK']
  });
});

ipcMain.on('tab:context-menu', (_event, { id, hasPath, canCloseOthers }) => {
  if (!win) return;
  const send = action => win?.webContents.send('notepad:tab-action', { action, id });
  Menu.buildFromTemplate([
    { label: 'Сохранить', click: () => send('save') },
    { label: 'Сохранить как…', click: () => send('save-as') },
    { label: 'Показать в папке', enabled: !!hasPath, click: () => send('reveal') },
    { type: 'separator' },
    { label: 'Дублировать вкладку', click: () => send('duplicate') },
    { label: 'Закрыть другие вкладки', enabled: !!canCloseOthers, click: () => send('close-others') },
    { label: 'Закрыть вкладку', click: () => send('close') }
  ]).popup({ window: win });
});
