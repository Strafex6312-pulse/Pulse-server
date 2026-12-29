// Welche Fassung von Pulse startet: die installierte oder ein geladenes Update? Launcher und Server entscheiden beide hiermit.
// Diese Datei läuft immer aus der Installation und muss auch mit späteren Updates klarkommen. Deshalb bleibt sie klein.
const fs = require('node:fs'), path = require('node:path'); const VERSUCHE = 3;
const lies = f => { try { return JSON.parse(fs.readFileSync(f, 'utf8')); } catch { return null; } };
const schreib = (f, d) => { fs.mkdirSync(path.dirname(f), { recursive: true }); const t = `${f}.${process.pid}.tmp`; const s = JSON.stringify(d, null, 2); try { fs.writeFileSync(t, s); fs.renameSync(t, f); } catch { fs.writeFileSync(f, s); fs.rmSync(t, { force: true }); } }; // Hält ein Virenscanner die Datei kurz fest, wird sie direkt geschrieben
const zahlen = v => String(v).split('.').map(n => parseInt(n, 10) || 0);
const neuer = (a, b) => { const x = zahlen(a), y = zahlen(b); for (let i = 0; i < 3; i++) if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) > (y[i] || 0); return false; };
const ordner = (daten, variante) => path.join(daten, 'version', variante), datei = (daten, variante) => path.join(ordner(daten, variante), 'stand.json');
const stand = (daten, variante) => lies(datei(daten, variante)) || {}, merke = (daten, variante, s) => schreib(datei(daten, variante), s);
const fertig = (daten, variante, v) => lies(path.join(ordner(daten, variante), v, 'fertig.json'))?.version === v;
// Eine Fassung, die nicht hochkommt, wird nie wieder benutzt. Es geht mit der letzten guten weiter.
function schlecht(daten, variante, v) { const s = stand(daten, variante); s.schlecht = [...new Set([...(s.schlecht || []), v])].slice(-30); if (s.version === v) Object.assign(s, { version: s.vorher && s.vorher !== v ? s.vorher : null, vorher: null, gut: true, versuche: 0 }); merke(daten, variante, s); return s; }
// basis: { dir, version, variante } ist die Installation
function waehle(daten, basis) {
  let s = stand(daten, basis.variante); if (s.version && !s.gut && (s.versuche || 0) >= VERSUCHE) s = schlecht(daten, basis.variante, s.version);
  if (!s.version || !neuer(s.version, basis.version) || (s.schlecht || []).includes(s.version) || !fertig(daten, basis.variante, s.version)) return { dir: basis.dir, version: basis.version };
  if (!s.gut) { s.versuche = (s.versuche || 0) + 1; merke(daten, basis.variante, s); } return { dir: path.join(ordner(daten, basis.variante), s.version), version: s.version, frisch: !s.gut && s.versuche === 1 };
}
// Die Oberfläche steht: Diese Fassung ist gut
function gut(daten, variante, v) { const s = stand(daten, variante); if (s.version === v && !s.gut) merke(daten, variante, { ...s, gut: true, versuche: 0 }); }
module.exports = { waehle, gut, schlecht, stand, merke, ordner, fertig, neuer };
