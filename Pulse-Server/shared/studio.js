// Eigene Cosmetics: prüft einen Entwurf aus dem Studio und macht daraus ein fertiges Cosmetic.
// Launcher und Server benutzen dieselbe Datei. Was hier nicht erlaubt ist, kommt nicht ins Spiel.
const SLOTS = { hat: 'head', wings: 'body', aura: 'root', pet: 'root', cape: 'body' }, HEX = /^#[0-9a-f]{6}$/i;
const MOVES = { still: 'Bewegt sich nicht', schweben: 'Schwebt auf und ab', drehen: 'Dreht sich', flattern: 'Schlägt wie Flügel', pulsieren: 'Pulsiert', wackeln: 'Wackelt' }, SPARKS = { keine: 'Keine', rise: 'Steigen auf', fall: 'Fallen herab', orbit: 'Kreisen', helix: 'Spirale' };
const LIMIT = { boxes: 120, name: 30, png: 16000 };
const bad = t => { throw Object.assign(new Error(t), { code: 400 }); };
const num = (v, a, b, t) => { v = Number(v); if (!Number.isFinite(v) || v < a || v > b) bad(`${t} muss zwischen ${a} und ${b} liegen.`); return Math.round(v * 100) / 100; };
function pngSize(buf) { if (buf.length < 33 || buf.readUInt32BE(0) !== 0x89504e47 || buf.toString('latin1', 12, 16) !== 'IHDR') bad('Das Bild ist kein PNG.'); return [buf.readUInt32BE(16), buf.readUInt32BE(20)]; }
function build(d, id = 'u_0') {
  if (!d || typeof d !== 'object' || Array.isArray(d)) bad('Der Entwurf ist leer.'); const slot = String(d.slot); if (!Object.hasOwn(SLOTS, slot)) bad('Wähle eine Art aus.');
  const name = String(d.name ?? '').replace(/[^\p{L}\p{N} .\-!]/gu, '').trim().slice(0, LIMIT.name); if (name.length < 3) bad('Der Name braucht mindestens 3 Zeichen.');
  const out = { id, slot, name, rarity: 'episch', price: 0, desc: 'Von einem Spieler gemacht.', user: true, parts: [], particles: [] };
  if (slot === 'cape') { const raw = String(d.cape || ''); if (raw.length > LIMIT.png || !/^[A-Za-z0-9+/=]+$/.test(raw)) bad('Male oder lade zuerst ein Bild für den Umhang.'); const [w, h] = pngSize(Buffer.from(raw, 'base64')); if (w !== 40 || h !== 64) bad('Das Umhang-Bild muss 40 mal 64 Pixel haben.'); out.cape = { frames: 1, fps: 1, w: 40, h: 64, data: raw }; return out; }
  const list = Array.isArray(d.boxes) ? d.boxes : []; if (!list.length) bad('Setze mindestens einen Block.'); if (list.length > LIMIT.boxes) bad(`Höchstens ${LIMIT.boxes} Blöcke sind erlaubt.`);
  const move = Object.hasOwn(MOVES, d.move) ? d.move : 'still', speed = num(d.speed ?? 1, .2, 3, 'Das Tempo'), mirror = !!d.mirror; const A = (k, a, f, p = 0, m = 'sin') => ({ k, a, f: f * speed, p, m });
  const anim = s => ({ still: [], schweben: [A('py', .7, 1.8)], drehen: [A('ry', 1, 1.2, 0, 'lin')], flattern: [A('ry', s * .38, 2.4), A('rz', s * .14, 2.4, .8)], pulsieren: [A('s', .09, 3)], wackeln: [A('rz', .10, 5), A('rx', .06, 4)] })[move];
  const boxes = list.map(b => { const w = num(b.w, .25, 24, 'Die Breite'), h = num(b.h, .25, 40, 'Die Höhe'), t = num(b.d, .25, 24, 'Die Tiefe'), x = num(b.x, -28, 28, 'Die Position'), y = num(b.y, -28, 44, 'Die Position'), z = num(b.z, -28, 28, 'Die Position'); if (!HEX.test(b.c)) bad('Eine Farbe stimmt nicht.'); return { x, y, z, w, h, d: t, c: String(b.c).toLowerCase(), g: b.g ? 1 : 0, a: b.a === undefined ? 1 : num(b.a, .2, 1, 'Die Deckkraft'), r: [b.rx, b.ry, b.rz].map(v => num(v ?? 0, -180, 180, 'Die Drehung') * Math.PI / 180) }; });
  const pos = { hat: [0, 8, 0], wings: [0, -4, -2.6], aura: [0, 0, 0], pet: [-14, 22, 0] }[slot];
  const side = s => ({ bone: SLOTS[slot], pos, rot: [0, 0, 0], boxes: [], anim: anim(s), children: boxes.map(b => ({ pos: [s * b.x, b.y, b.z], rot: [b.r[0], s * b.r[1], s * b.r[2]], boxes: [[-b.w / 2, -b.h / 2, -b.d / 2, b.w, b.h, b.d, b.c, b.g, b.a]], anim: [], children: [] })) });
  out.parts = mirror ? [side(1), side(-1)] : [side(1)]; const s = d.sparks || {}; if (s.type && s.type !== 'keine') { if (!Object.hasOwn(SPARKS, s.type) || !HEX.test(s.c1) || !HEX.test(s.c2)) bad('Die Funken stimmen nicht.'); out.particles.push({ type: s.type, bone: SLOTS[slot], at: slot === 'aura' ? [0, 2, 0] : pos, r: slot === 'aura' ? 16 : 9, h: slot === 'aura' ? 30 : 14, n: Math.round(num(s.n ?? 16, 4, 40, 'Die Anzahl der Funken')), size: .7, life: 2.4, colors: [s.c1.toLowerCase(), s.c2.toLowerCase()], swirl: s.type === 'helix' ? 6 : 1.5 }); }
  return out;
}
module.exports = { build, SLOTS, MOVES, SPARKS, LIMIT };
