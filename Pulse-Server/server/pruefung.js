// Prüft hochgeladene Mods, bevor ein Mensch sie freigibt. Findet Verdächtiges, ersetzt aber keine echte Prüfung.
const AdmZip = require('adm-zip');
// Bekannte Cheat-Mods (Mod-IDs). Gilt für den Upload und für Pulse Guard im Launcher.
const CHEATS = ['meteor-client', 'meteor-rejects', 'wurst', 'liquidbounce', 'aristois', 'bleachhack', 'mathax', 'thunderhack', 'coffee-client', 'kami-blue', 'salhack', 'rusherhack', 'xray', 'advanced-xray-fabric', 'advanced_xray', 'xray-fabric', 'cheatutils', 'baritone', 'baritone-meteor', 'autoclicker', 'killaura', 'triggerbot', 'pulse-remake', 'inertia', 'sakura-client'];
// Manche Cheats ändern ihre Mod-ID. Ihre Programm-Ordner verraten sie trotzdem.
const ORDNER = [['meteordevelopment/meteorclient/', 'meteor-client'], ['net/wurstclient/', 'wurst'], ['net/ccbluex/liquidbounce/', 'liquidbounce'], ['org/bleachhack/', 'bleachhack'], ['me/bleachhack/', 'bleachhack'], ['thunder/hack/', 'thunderhack'], ['mathax/client/', 'mathax'], ['baritone/launch/', 'baritone'], ['org/rusherhack/', 'rusherhack']];
const VERDACHT = [['java/lang/Runtime', 'startet vielleicht fremde Programme'], ['java/lang/ProcessBuilder', 'startet fremde Programme'], ['java/net/URLClassLoader', 'lädt Code aus dem Internet nach'], ['discord.com/api/webhooks', 'schickt Daten an Discord'], ['discordapp.com/api/webhooks', 'schickt Daten an Discord'], ['getAccessToken', 'liest den Login-Schlüssel'], ['method_1674', 'liest den Login-Schlüssel'], ['Login Data', 'sucht nach Browser-Passwörtern'], ['leveldb', 'sucht nach Discord- oder Browserdaten'], ['sun/misc/Unsafe', 'greift direkt auf den Speicher zu'], ['defineClass', 'erzeugt Code zur Laufzeit']];
function readJar(buf, light = false) {
  let zip; try { zip = new AdmZip(buf); } catch { throw Object.assign(new Error('Das ist keine gültige .jar-Datei.'), { code: 400 }); }
  const out = { ids: [], name: '', version: '', loader: '', warnings: [], nested: 0 }; let total = 0;
  for (const e of zip.getEntries()) {
    if (e.isDirectory) continue; total += e.header.size; if (total > 300e6) throw Object.assign(new Error('Der Inhalt der Datei ist zu groß.'), { code: 400 });
    if (e.entryName.includes('..')) out.warnings.push(`Seltsamer Dateipfad: ${e.entryName.slice(0, 80)}`);
    for (const [d, id] of ORDNER) if (e.entryName.startsWith(d) && !out.ids.includes(id)) out.ids.push(id);
    if (/\.(exe|dll|bat|cmd|ps1|vbs|scr)$/i.test(e.entryName)) out.warnings.push(`Enthält ein Programm: ${e.entryName.slice(0, 80)}`);
    if (e.entryName === 'fabric.mod.json' || e.entryName === 'quilt.mod.json') { try { const j = JSON.parse(e.getData().toString('utf8').replace(/[\r\n\t]/g, ' ')), q = j.quilt_loader; out.ids.push(String(j.id || q?.id || '').toLowerCase()); out.name ||= String(j.name || q?.metadata?.name || ''); out.version ||= String(j.version || q?.version || ''); out.loader ||= q ? 'quilt' : 'fabric'; for (const p of j.provides || []) if (typeof p === 'string') out.ids.push(p.toLowerCase()); } catch { out.warnings.push('fabric.mod.json ist nicht lesbar'); } }
    if (/^META-INF\/(neoforge\.)?mods\.toml$/.test(e.entryName)) { const t = e.getData().toString('utf8'); for (const m of t.matchAll(/^\s*modId\s*=\s*["']([^"']+)/gm)) if (!['minecraft', 'forge', 'neoforge'].includes(m[1])) { out.ids.push(m[1].toLowerCase()); break; } out.loader ||= e.entryName.includes('neoforge') ? 'neoforge' : 'forge'; out.name ||= /displayName\s*=\s*["']([^"']+)/.exec(t)?.[1] || ''; }
    if (/\.jar$/i.test(e.entryName)) { out.nested++; if (out.nested <= 40 && e.header.size < 30e6) try { const n = readJar(e.getData(), light); out.nestedIds = [...(out.nestedIds || []), ...n.ids, ...(n.nestedIds || [])]; } catch { } }
    if (!light && e.entryName.endsWith('.class')) { const s = e.getData().toString('latin1'); for (const [k, w] of VERDACHT) if (s.includes(k)) { const line = `${w} (${e.entryName.split('/').pop()})`; if (!out.warnings.some(x => x.startsWith(w))) out.warnings.push(line); } }
  }
  out.ids = [...new Set(out.ids.filter(Boolean))]; out.cheats = [...new Set([...out.ids, ...(out.nestedIds || [])].filter(i => CHEATS.includes(i)))]; return out;
}
module.exports = { readJar, CHEATS };
