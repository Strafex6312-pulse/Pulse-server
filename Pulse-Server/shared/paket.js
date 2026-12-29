// Ein Update von Pulse ist eine Liste aller Dateien mit Prüfsummen, unterschrieben mit dem Schlüssel aus dem Owner-Launcher.
// Launcher und Server prüfen beide damit, dass ein Update wirklich vom Pulse-Team kommt und unterwegs nichts verändert wurde.
const crypto = require('node:crypto'), zlib = require('node:zlib'); const { neuer } = require('./wahl'); const OEFFENTLICH = require('./update-schluessel.json').oeffentlich;
const sha = b => crypto.createHash('sha256').update(b).digest('hex');
const SHA = /^[0-9a-f]{64}$/, VERSION = /^\d{1,4}\.\d{1,4}\.\d{1,4}$/, NAME = /^[\w@+.\- ]+(\/[\w@+.\- ]+)*$/;
const pfadOk = p => typeof p === 'string' && p.length < 240 && NAME.test(p) && !p.split('/').some(t => /^\.+$/.test(t) || /[. ]$/.test(t));
const unterschreiben = (text, geheim) => crypto.sign(null, Buffer.from(text), crypto.createPrivateKey({ key: Buffer.from(geheim, 'base64'), format: 'der', type: 'pkcs8' })).toString('base64');
const echt = (text, sig, key = OEFFENTLICH) => { try { return crypto.verify(null, Buffer.from(String(text)), crypto.createPublicKey({ key: Buffer.from(key, 'base64'), format: 'der', type: 'spki' }), Buffer.from(String(sig), 'base64')); } catch { return false; } };
// Liest ein Update. Alles, was nicht genau passt, wird abgelehnt.
function lesen(text, sig, key) {
  if (typeof text !== 'string' || text.length > 2e6 || !echt(text, sig, key)) throw new Error('Dieses Update ist nicht vom Pulse-Team unterschrieben.');
  const m = JSON.parse(text), l = m && m.dateien && typeof m.dateien === 'object' ? Object.entries(m.dateien) : []; const zahl = (n, max) => Number.isInteger(n) && n >= 0 && n <= max;
  if (m?.art !== 'pulse' || !VERSION.test(m.version) || m.basis && !VERSION.test(m.basis) || !l.length || l.length > 6000 || !l.every(([p, e]) => pfadOk(p) && SHA.test(e?.h) && SHA.test(e.b) && zahl(e.g, 6e7) && zahl(e.n, 6e7))) throw new Error('Dieses Update ist beschädigt.');
  return { ...m, neu: (Array.isArray(m.neu) ? m.neu : []).map(t => String(t).slice(0, 300)).slice(0, 20) };
}
// Text wird kleiner verschickt, Bilder und Töne sind es schon
function packen(roh) { const z = zlib.gzipSync(roh, { level: 9 }); return z.length < roh.length * .9 ? { teil: z, z: 1 } : { teil: roh, z: 0 }; }
function auspacken(teil, e) { if (sha(teil) !== e.b) throw new Error('Eine Datei kam beschädigt an.'); const roh = e.z ? zlib.gunzipSync(teil, { maxOutputLength: e.g + 1 }) : teil; if (roh.length !== e.g || sha(roh) !== e.h) throw new Error('Eine Datei kam beschädigt an.'); return roh; }
module.exports = { sha, neuer, lesen, unterschreiben, echt, packen, auspacken, pfadOk, SHA };
