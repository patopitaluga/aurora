import { app, BrowserWindow, ipcMain, screen } from 'electron';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { startWebServer } from '../lib/web-server.js';

const __dirname = dirname(fileURLToPath(import.meta.url));

const WINDOW_HEIGHT = 112;
const WINDOW_WIDTH = 640;
const SERVER_PORT = Number(process.env.AURORA_PORT) || 3000;

let mainWindow = null;
let serverInfo = null;

function placeAtBottom(window) {
  const { workArea } = screen.getPrimaryDisplay();
  const width = Math.min(WINDOW_WIDTH, workArea.width - 16);
  const x = workArea.x + Math.round((workArea.width - width) / 2);
  const y = workArea.y + workArea.height - WINDOW_HEIGHT;

  window.setBounds({ x, y, width, height: WINDOW_HEIGHT });
}

function createWindow(url) {
  mainWindow = new BrowserWindow({
    width: WINDOW_WIDTH,
    height: WINDOW_HEIGHT,
    minWidth: 320,
    minHeight: WINDOW_HEIGHT,
    maxHeight: 280,
    show: false,
    frame: false,
    transparent: true,
    resizable: true,
    alwaysOnTop: true,
    skipTaskbar: false,
    hasShadow: true,
    vibrancy: 'under-window',
    visualEffectState: 'active',
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      preload: join(__dirname, 'preload.cjs'),
    },
  });

  placeAtBottom(mainWindow);
  mainWindow.loadURL(url);

  mainWindow.once('ready-to-show', () => {
    mainWindow.show();
    mainWindow.focus();
  });

  mainWindow.on('closed', () => {
    mainWindow = null;
  });

  mainWindow.on('resize', () => {
    const bounds = mainWindow.getBounds();
    const { workArea } = screen.getPrimaryDisplay();
    const x = workArea.x + Math.round((workArea.width - bounds.width) / 2);
    const y = workArea.y + workArea.height - bounds.height;
    mainWindow.setBounds({ ...bounds, x, y });
  });
}

async function bootstrap() {
  serverInfo = await startWebServer(SERVER_PORT);
  createWindow(serverInfo.url);
}

ipcMain.on('close-window', () => {
  mainWindow?.close();
});

app.whenReady().then(bootstrap);

app.on('window-all-closed', () => {
  app.quit();
});

app.on('before-quit', () => {
  serverInfo?.server.close();
});

app.on('activate', () => {
  if (mainWindow === null && serverInfo) {
    createWindow(serverInfo.url);
  }
});
