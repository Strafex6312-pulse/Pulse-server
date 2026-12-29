// Sticker im Chat: :gg: wird zum Bild. Die Liste baut tools/sticker.mjs.
const ALLE = require('./sticker.json'), NACH = Object.fromEntries(ALLE.flatMap(s => [s.id, ...s.w].map(n => [n, s])));
const OHNE = 'Du hast nicht die Pro-Version, also kannst du diesen Sticker nicht benutzen.';
const finde = t => [...String(t).matchAll(/:([a-z0-9_]{2,20})(?=:)/gi)].map(m => NACH[m[1].toLowerCase()]).filter(Boolean);
// Enthält der Text einen Sticker, den es nur mit Pro gibt?
const nurPro = t => finde(t).some(s => s.pro);
// Gegen Spam: höchstens drei je Nachricht, danach 5 Sekunden Pause. Nach drei Sticker-Nachrichten in einer Minute sind es 10.
const MAX = 3, PAUSE = 5000, LANG = 10000;
const wartet = (zeiten, jetzt) => { const l = zeiten.filter(z => jetzt - z < 60000), a = l.at(-1); return a === undefined ? 0 : Math.max(0, a + (l.length >= 3 ? LANG : PAUSE) - jetzt); };
// Leer heißt: darf raus. Sonst der Hinweis für den Absender.
function pruefe(t, pro, zeiten, jetzt) { const n = finde(t).length; if (!n) return ''; if (!pro && nurPro(t)) return OHNE; if (n > MAX) return `Höchstens ${MAX} Sticker in einer Nachricht.`; const s = Math.ceil(wartet(zeiten, jetzt) / 1000); return s ? s === 1 ? 'Warte noch 1 Sekunde bis zum nächsten Sticker.' : `Warte noch ${s} Sekunden bis zum nächsten Sticker.` : ''; }
module.exports = { ALLE, OHNE, MAX, finde, nurPro, wartet, pruefe };
