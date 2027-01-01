// Opens the real app, uses it, and reports whether the main features work. Run with: npm test
const fs = require('node:fs');
const path = require('node:path');

const CHECKS = {
  'starter song opens': `document.querySelectorAll('.tr').length >= 7 && document.querySelectorAll('.clip').length > 20`,
  'page has no access to Node': `typeof require === 'undefined' && typeof process === 'undefined'`,
  'font is bundled': `document.fonts.load('600 16px Figtree').then(f => f.length > 0)`,
  'song renders to audio': `crateTest.bounce('song').then(b => { let peak = 0; for (const x of b.getChannelData(0)) { if (!isFinite(x)) return false; peak = Math.max(peak, Math.abs(x)); } return b.duration > 20 && peak > .2 && peak <= 1; })`,
  'every effect runs': `(async () => { const c = crateTest.P.ch[4]; for (const k in crateTest.DEV) { c.fx = [crateTest.mkDev(k)]; const d = (await crateTest.bounce('loop', c.id)).getChannelData(0); if (!d.every(isFinite) || !d.some(x => Math.abs(x) > .01)) return false; } c.fx = []; return true; })()`,
  'songs are saved': `(async () => { const n = document.getElementById('name'); n.value = 'Smoke test'; n.dispatchEvent(new Event('change')); await new Promise(r => setTimeout(r, 1200)); const db = await new Promise((ok, no) => { const r = indexedDB.open('crate-studio'); r.onsuccess = () => ok(r.result); r.onerror = no; }); const v = await new Promise(ok => { const r = db.transaction('kv').objectStore('kv').get('project'); r.onsuccess = () => ok(r.result); }); return JSON.parse(v).name === 'Smoke test'; })()`
};

module.exports = async win => {
  const lines = [], errors = [];
  win.webContents.on('console-message', e => { if (e.level === 'error') errors.push(e.message); });
  await new Promise(r => setTimeout(r, 2500));
  let ok = true;
  const say = (pass, name, note = '') => { ok &&= pass; lines.push(`${pass ? 'ok  ' : 'FAIL'} ${name}${note && ' - ' + note}`); };
  for (const [name, code] of Object.entries(CHECKS)) try { say(await win.webContents.executeJavaScript(code) === true, name); } catch (error) { say(false, name, String(error)); }
  // Exporting must produce a real file
  try {
    const file = await new Promise((resolve, reject) => {
      const timer = setTimeout(() => reject(Error('no file after 90 seconds')), 90000);
      win.webContents.session.once('will-download', (_, item) => { const to = path.join(require('electron').app.getPath('temp'), `crate-export-${process.pid}.zip`); item.setSavePath(to); item.once('done', (_, state) => { clearTimeout(timer); state === 'completed' ? resolve(to) : reject(Error(state)); }); });
      win.webContents.executeJavaScript(`document.getElementById('export').click(); document.querySelector('[data-x1="pattern"]').click()`, true).catch(reject);
    });
    const head = fs.readFileSync(file); say(head.length > 1e5 && head.toString('latin1', 0, 2) === 'PK', 'export saves a zip'); fs.rmSync(file);
  } catch (error) { say(false, 'export saves a zip', String(error)); }
  say(errors.length === 0, 'no errors on the page', errors.join(' | '));
  console.log(lines.join('\n'));
  if (process.env.CRATE_TEST_LOG) fs.writeFileSync(process.env.CRATE_TEST_LOG, lines.join('\n') + '\n');
  return ok;
};
