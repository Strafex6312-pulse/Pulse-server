// Aufsicht über den Pulse-Server. Verteilen die Owner ein Update mit neuem Server, startet er hier in der neuen Fassung.
// Kommt sie dreimal nicht hoch, läuft die alte weiter. So muss niemand mehr Dateien von Hand hochladen.
const { spawn } = require('node:child_process'), path = require('node:path'); const wahl = require('../shared/wahl');
const HIER = path.join(__dirname, '..'), DATEN = path.resolve(process.env.PULSE_DATEN || path.join(__dirname, 'daten')), VERSION = (() => { try { return require('../package.json').version; } catch { return '0.0.0'; } })();
let kind, ende = false, pech = 0;
function los() {
  let f = { dir: HIER, version: VERSION }; try { f = wahl.waehle(DATEN, { ...f, variante: 'server' }); } catch (e) { console.error('Stand nicht lesbar:', e.message); } if (f.dir !== HIER) console.log(`Update ${f.version} wird benutzt`);
  const seit = Date.now(); let ruhe; kind = spawn(process.execPath, [path.join(f.dir, 'server', 'pulse-server.js')], { stdio: ['ignore', 'inherit', 'inherit', 'ipc'], env: { ...process.env, PULSE_DATEN: DATEN } });
  // Erst wenn er eine Weile läuft, gilt die neue Fassung als gut
  kind.on('message', m => { if (m?.laeuft) ruhe = setTimeout(() => { pech = 0; wahl.gut(DATEN, 'server', f.version); }, +process.env.PULSE_PROBE || 20000); if (m?.neustart) { console.log('Neue Fassung ist da, Server startet neu'); pech = 0; kind.neu = true; kind.kill('SIGTERM'); } });
  kind.on('error', e => console.error('Server startet nicht:', e.message));
  kind.on('exit', code => { clearTimeout(ruhe); if (ende) return process.exit(0); if (kind.neu) return los(); pech = Date.now() - seit > 60000 ? 1 : pech + 1; if (pech > 12) { console.error('Der Server kommt nicht hoch.'); process.exit(1); } console.error(`Server beendet (${code}), neuer Versuch`); setTimeout(los, Math.min(15000, 400 * pech)); });
}
for (const g of ['SIGTERM', 'SIGINT']) process.on(g, () => { ende = true; if (!kind || kind.exitCode !== null) process.exit(0); kind.kill('SIGTERM'); setTimeout(() => process.exit(0), 6000).unref(); });
los();
