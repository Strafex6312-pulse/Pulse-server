// Wortfilter gegen Beleidigungen. Dieselbe Regel gibt es im Spiel in Java (Zensur.java).
const DATA = require('./zensur.json');
const LEET = { '4': 'a', '@': 'a', '3': 'e', '€': 'e', '1': 'i', '!': 'i', '|': 'i', '0': 'o', '5': 's', '$': 's', '7': 't', '+': 't', '8': 'b', 'ß': 's', 'ä': 'a', 'ö': 'o', 'ü': 'u' };
// klein schreiben, Zahlen zu Buchstaben, doppelte Buchstaben zu einem: "H4rrd" wird "hard"
const norm = s => { let o = ''; for (const c of s.toLowerCase()) { const x = LEET[c] || c; if (/[a-z]/.test(x) && x !== o[o.length - 1]) o += x; } return o; };
class Filter {
  constructor(extra = []) { const n = l => l.map(norm).filter(x => x.length > 2); this.part = n(DATA.teil); this.exact = new Set([...n(DATA.genau), ...n(extra)]); this.ok = new Set(n(DATA.erlaubt)); }
  bad(w) { const n = norm(w), end = norm(w.replace(/[!|+€$@]+$/, '')); return n.length > 2 && !this.ok.has(n) && (this.exact.has(n) || this.exact.has(end) || this.part.some(p => n.includes(p))); }
  // Ersetzt Beleidigungen durch Sternchen. Auch "f i c k" mit Leerzeichen dazwischen.
  clean(s) {
    let hits = 0; const mask = w => { hits++; return w[0] + '*'.repeat(Math.max(2, w.length - 1)); }; const W = /[\p{L}\p{N}@$!|€+]+/gu;
    let out = String(s).replace(W, w => this.bad(w) ? mask(w) : w); out = out.replace(/(?<![\p{L}\p{N}])(?:[\p{L}\p{N}@$!][ ._\-]){2,}[\p{L}\p{N}@$!](?![\p{L}\p{N}])/gu, w => this.bad(w.replace(/[ ._\-]/g, '')) ? mask(w) : w);
    const l = out.split(/(\s+)/); for (let i = 0; i + 2 < l.length; i += 2) if (l[i] && !l[i].includes('*') && this.bad(l[i] + l[i + 2]) && norm(l[i]).length < 9 && this.part.includes(norm(l[i] + l[i + 2]))) { l[i] = mask(l[i]); l[i + 2] = l[i + 2][0] + '*'.repeat(Math.max(2, l[i + 2].length - 1)); }
    return { text: l.join(''), hits };
  }
}
module.exports = { Filter, norm };
