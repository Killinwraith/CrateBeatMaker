// Crate's desktop shell: one window showing the files in app/, with no access to Node from the page.
const {app, BrowserWindow, Menu, net, protocol, session, shell, systemPreferences} = require('electron');
const path = require('node:path');
const {pathToFileURL} = require('node:url');
const smokeTest = require('./smoke-test');

const APP_DIR = path.join(__dirname, '..', 'app');
const HOME = 'crate://app/index.html';
const TESTING = process.argv.includes('--smoke-test');
let win;

// A fixed address of our own keeps saved songs in one place, wherever the app is installed.
protocol.registerSchemesAsPrivileged([{scheme: 'crate', privileges: {standard: true, secure: true, supportFetchAPI: true}}]);

function serveAppFiles() {
  protocol.handle('crate', request => {
    const {host, pathname} = new URL(request.url);
    const file = path.normalize(path.join(APP_DIR, decodeURIComponent(pathname)));
    if (host !== 'app' || !file.startsWith(APP_DIR + path.sep)) return new Response('Not found', {status: 404});
    return net.fetch(pathToFileURL(file).toString());
  });
}

function limitPermissions() {
  const ours = url => String(url).startsWith('crate://app');
  const ses = session.defaultSession;
  ses.setPermissionCheckHandler((_, permission, origin, details) => ours(origin) && (permission === 'midi' || (permission === 'media' && details.mediaType !== 'video')));
  ses.setPermissionRequestHandler(async (_, permission, done, details) => {
    if (!ours(details.requestingUrl)) return done(false);
    if (permission === 'midi') return done(true);
    if (permission !== 'media' || details.mediaTypes?.includes('video')) return done(false);
    done(process.platform === 'darwin' ? await systemPreferences.askForMediaAccess('microphone') : true);
  });
}

function createWindow() {
  win = new BrowserWindow({
    width: 1440, height: 900, minWidth: 760, minHeight: 560, show: false,
    title: 'Crate', backgroundColor: '#0e1014', autoHideMenuBar: true,
    icon: process.platform === 'linux' ? path.join(__dirname, '..', 'build', 'icon.png') : undefined,
    webPreferences: {contextIsolation: true, sandbox: true, nodeIntegration: false, spellcheck: false, backgroundThrottling: false}
  });
  // Links open in the normal browser; the window itself never leaves the app.
  win.webContents.setWindowOpenHandler(({url}) => { if (url.startsWith('https://')) shell.openExternal(url); return {action: 'deny'}; });
  win.webContents.on('will-navigate', event => event.preventDefault());
  win.once('ready-to-show', () => { if (!TESTING) win.show(); });
  win.on('closed', () => { win = null; });
  return win.loadURL(HOME);
}

function buildMenu() {
  const mac = process.platform === 'darwin';
  Menu.setApplicationMenu(Menu.buildFromTemplate([
    ...(mac ? [{role: 'appMenu'}] : [{label: 'File', submenu: [{role: 'quit'}]}]),
    {label: 'Edit', submenu: [{role: 'cut'}, {role: 'copy'}, {role: 'paste'}, {role: 'selectAll'}]},
    {label: 'View', submenu: [{role: 'resetZoom'}, {role: 'zoomIn'}, {role: 'zoomOut'}, {type: 'separator'}, {role: 'togglefullscreen'}]},
    {role: 'windowMenu'},
    {role: 'help', submenu: [{label: 'Crate on GitHub', click: () => shell.openExternal('https://github.com/Killinwraith/CrateBeatMaker')}]}
  ]));
}

if (TESTING) {
  app.setPath('userData', path.join(app.getPath('temp'), `crate-test-${process.pid}`)); // never touch real songs
  app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
}

if (!TESTING && !app.requestSingleInstanceLock()) app.quit();
else {
  app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
  app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
  app.whenReady().then(async () => {
    serveAppFiles(); limitPermissions(); buildMenu();
    await createWindow();
    if (TESTING) return app.exit(await smokeTest(win) ? 0 : 1);
    app.on('activate', () => { if (!win) createWindow(); });
  }).catch(error => { console.error(error); app.exit(1); });
}
