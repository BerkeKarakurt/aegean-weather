// AEGEAN WEATHER, the picture. One grid of square pixels, 6 inks at a time, mixed only by a 4 x 4 Bayer matrix.
// paint(world, d, S, box, clock) draws one moment. It needs no DOM: it fills an array of ink numbers, and app.js turns those into color.
//   d      the weather of the moment (see app.js, momentAt)
//   S      scheme(d, set): the 6 inks and their ramps. 0 ink, 1 dark middle, 2 accent, 3 middle, 4 light, 5 cream
//   box    where things stand (see layout in app.js)
//   clock  { t: seconds, turn: angle of the blades, still: true for no motion }
// What stands still (air, land, earth) is kept in layers and drawn again only when the light changes.

const { floor, round, min, max, abs, sin, cos, sqrt, hypot, ceil, PI } = Math;
export const lim = (v, a = 0, b = 1) => (v < a ? a : v > b ? b : v);
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);
const rnd = (x, y = 0) => { let n = Math.imul(x | 0, 374761393) + Math.imul(y | 0, 668265263) | 0; n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
const soft = (x, y = 0) => { const i = floor(x), j = floor(y), f = x - i, g = y - j, a = f * f * (3 - 2 * f), b = g * g * (3 - 2 * g), p = rnd(i, j), q = rnd(i, j + 1); return (p + (rnd(i + 1, j) - p) * a) * (1 - b) + (q + (rnd(i + 1, j + 1) - q) * a) * b; };

/* ---------- Color sets. To add one, copy a line and change the inks. ---------- */
export const SCHEMES = {
  A: { name: "Pomegranate", day: "35201c 6f7436 c4432c 7fb59c e6bb62 fff6de", dawn: "45212b 86694f c25a55 ea9c86 f8caa2 fff3e0", dusk: "2a0d18 523524 ae1b40 f0574a fbb13c fff0cf", night: "231013 4c2a29 7d2b3d 94704f cfa470 fdf1d8",
    rain: "22251a 4f5b35 a8452f 8fa384 c1c9a4 f5f3de", storm: "26121a 5f2438 ffc12f 96685a d8b996 fff3d8", snow: "4a322e 8d7a60 b95547 ceb39b ecdcc7 fffcf5", fog: "5b3a2f a18a60 cf6c48 efc097 f8e0bd fff8e8", rainN: "191a14 353c28 9c4230 65765a a3ae88 f3f0d8" },
  B: { name: "Ember bay", day: "08383a 1b6a62 d8593a 55bfb2 b0e3cb fff7df", dawn: "35122e 7a2549 be4866 ec8279 f9be9c fff1d6", dusk: "2c0d1c 5c1726 b52b2a e66a2b f8b25a fff0cb", night: "1a0d2a 3a1d58 b0447e 7d4b9b c193c0 fceFd4",
    rain: "16261f 38574a b8553c 82a083 b8cca6 f5f2da", rainN: "0e1c19 20403a a5503e 5e8670 9db996 f2eed2", storm: "1d1a24 44405a ffd35c 87947a c2c79c fbf3d2", stormN: "190d1c 3b2540 ffcf4a 7a6474 b8a99c fbf3d2", snow: "35264d 6a5590 c5567e a996c8 e0d6ee fffaf0", fog: "4b2a2b 8f5a44 c4573c dea684 f3d2ae fff5e1",
    cloudy: "17332f 3f685d c25b3f 88b09a cfdcbb fcf5de", cloudyN: "1d1026 402545 a4446a 85638a bc9fb4 faefd8" },
  C: { name: "Raspberry window", day: "143c36 1f7059 d9622f 5fb596 b9e8c6 fff5d6", dawn: "3d1a34 7d3a5c d8616b f09a78 ffcb98 fff0d0", dusk: "2a0f38 5a2266 d72f62 f4663f ffab48 ffedbd", night: "23102f 43184f d0702f 7b3a7c c987a8 ffe9b4",
    rain: "0c332d 1d5e4e df7b3a 4f9f80 a5dab2 f8f2cf", rainN: "0a2420 17493d ef9a3f 2f7d63 7cc09a ffeebf", storm: "2a1433 553057 ffb03b 8e6088 d3aea0 fff0c9", stormN: "1c0e25 3f2445 ffa838 6d4a6c b8978f fdeabd", snow: "3b2458 6f4a9c e08a4a a98ad0 e2d2f3 fff8ee", fog: "55301f 9a6334 d0622f dba65e f6e0ad fff7dc",
    cloudy: "263a22 56713a d5702f 93ab66 dbe0a8 fff4d3", cloudyN: "26122c 4a2350 d57a35 7d4c74 c096a5 ffe9c0" },
  D: { name: "Pine and ember", day: "10281a 3a6a2c d9682c 95b751 d8e08f fff8df", dawn: "1d2621 565775 c9657a dc9c94 fabf8a fff2da", dusk: "0d2018 21482f 96401f e2702a f8b94f fff1cb", night: "07170f 134030 b5603a 437e60 96b88b f6edd0",
    rain: "0e2218 265a3c c46a38 74a06c b4cc98 f5f2da", rainN: "07180f 173f30 a85a36 4c7b5b 90ae82 f2eed2", storm: "1e1529 4d3766 e9f07a 8b8c74 d2d9a4 fffadc", stormN: "150f1c 372346 e4f06a 66705a b0ba82 fbf7d6", snow: "123a30 33806b d0674a 8fcab2 d6f0e0 fffcf2", fog: "33281a 7a6236 c06a34 cfae70 f0dfb5 fff9e6",
    cloudy: "17271c 435f40 bf6a3a 9baa7d d0d3a8 fbf5dd", cloudyN: "0c1b14 274a35 a85c3a 5f7d5c a6b48a f6eed2" },
  E: { name: "Bougainvillea", day: "2b1a3a 5d6b3a e0327e 74c7c4 ffd9b8 fff8ea", dawn: "3a1c40 80508a e2559a f59ab0 ffd3b5 fff4e4", dusk: "2b0b35 6a1d6a d61f78 ff5f6d ffb56b fff0d2", night: "200c2a 47205a d0398a 8450a0 c9a5d8 fdeef6",
    rain: "1c2a30 3f5a50 d0467c 86b0a4 c4dccb f7f5e6", rainN: "12161f 2c3a40 b83a74 5a7f80 9dbfb4 f0f0e0", storm: "24112e 4f2a5a ff6fb0 8a6a94 d2b6c8 fff0ea", stormN: "160a20 3a1b48 ff62a8 6b4d78 b697b4 fbeaea", snow: "33284e 7468a0 e05a96 b4a8dc e8def6 fffaff", fog: "4a2c44 94687c d8567e e6b0ac f9dcc8 fff7ec",
    cloudy: "2a2438 625c78 d24a80 a8a8bc dccfd4 faf4ee", cloudyN: "1a1428 3c3052 bc3e7c 74688e b4a6be f6ecf0" },
  F: { name: "Mandarin", day: "0f3b3a 7d7a2a e8541e f3a53a ffd98a fff6da", dawn: "3f1f1c 8f5638 d85a3a f59a5f ffcf94 fff3dc", dusk: "240a12 5a1c14 c2281c ff6a1f ffc23d fff2c4", night: "1d0f0a 48260f c8501c 8f5a24 dca04a fff0cc",
    rain: "13262a 2f5752 d8622c 7fa89a c8d3ae f9f3d8", rainN: "0d191b 22403e c65a2a 527c72 a2b492 f5efd4", storm: "20140f 54331d ffb01f 8a7050 d6bd8c fff3d2", stormN: "150c08 3b2212 ffa61a 6e5438 b99c6a fcedc8", snow: "253a40 6d8a86 e06a36 b6cfc4 eee9d6 fffdf4", fog: "4d2f18 9d7038 d8642a eab469 fae0a8 fff9e4",
    cloudy: "28352e 6b7350 d8602c b3b78c e6d8a8 fdf6de", cloudyN: "1a140f 43321f c2562a 7f6c4c c0a878 f8edcf" },
};
const RAMPS = { rainN: ["013", "0135", "0134", "0134", "1345", "0134", "0134", 4],   // sky, sea, land, leaves, mill, cloud, roof, spars
  day: ["45", "35", "0145", "0135", "345", "345", "024", 0], dawn: ["345", "2345", "0134", "0134", "2345", "2345", "023", 0], dusk: ["2345", "2345", "0134", "0114", "2345", "2345", "023", 0], night: ["012", "0135", "0123", "0134", "12345", "0123", "0234", 4],
  cloudy: ["345", "345", "0145", "0135", "1345", "345", "024", 0], rain: ["134", "134", "0134", "0134", "1345", "134", "023", 0], storm: ["134", "0134", "0134", "0134", "1345", "0134", "013", 0], black: ["013", "0134", "0134", "0134", "1345", "0134", "0134", 4], snow: ["345", "345", "1345", "0135", "3455", "345", "024", 0], fog: ["345", "45", "1345", "1134", "345", "45", "123", 1],
};
const hex = t => [0, 2, 4].map(i => parseInt(t.slice(i, i + 2), 16));
export function scheme(d, set = "A") {
  const INKS = SCHEMES[set] ?? SCHEMES.A, { kind, sky } = d, storm = kind === "storm", wet = kind === "rain" || kind === "drizzle", grim = wet ? "rain" : INKS[kind] && kind !== "cloudy" ? kind : null, pick = n => INKS[n].split(" ").map(hex);
  const blend = (a, b, f) => a.map((p, i) => p.map((v, k) => v + (b[i][k] - v) * (storm && i === 2 ? 0 : f)));
  const night = sky === "night" ? INKS[(grim ?? kind) + "N"] : null, own = night ? pick((grim ?? kind) + "N") : kind === "cloudy" && sky === "day" && INKS.cloudy ? pick("cloudy") : null;
  let P = pick(INKS[sky] ? sky : "day"), R = RAMPS[RAMPS[sky] ? sky : "day"];
  if (grim) { P = blend(pick(grim), P, sky === "night" ? (storm ? 0.4 : 0.72) : sky === "day" ? 0 : storm ? 0.15 : 0.36); if (storm) R = RAMPS[sky === "night" ? "black" : "storm"]; else if (sky !== "night") R = RAMPS[grim]; }
  else if (kind === "cloudy") { P = blend(P, pick("rain"), 0.34); if (sky === "day") R = RAMPS.cloudy; }
  if (own) P = own;
  if (wet && sky === "night") R = RAMPS.rainN;
  P = P.map(p => p.map(round));
  const lum = P.map(p => p.reduce((s, v, i) => s + ((v / 255 + 0.055) / 1.055) ** 2.4 * [0.2126, 0.7152, 0.0722][i], 0.05));
  const [air, sea, land, leaf, , cloud] = R.map(r => (typeof r === "string" ? [...r].map(Number) : r)), veiled = !/clear|partly/.test(kind);
  return { rgb: P, key: set + (INKS.mark ?? "") + kind + sky, air, sea, land, leaf, cloud, veiled, wet: wet || storm, snow: kind === "snow", fog: kind === "fog", storm, night: sky === "night", onAir: lum[5] / lum[air[0]] > lum[air[0]] / lum[0] ? 5 : 0 };
}

/* ---------- Sets made of moods from the others ---------- */
// each mood: [its name, the weather and the light that show it]
export const MOODS = { dawn: ["Dawn", "partly", "dawn"], day: ["Sunny", "clear", "day"], dusk: ["Sunset", "clear", "dusk"], night: ["Night", "clear", "night"], cloudy: ["Overcast", "cloudy", "day"], rain: ["Rain", "rain", "day"], storm: ["Storm", "storm", "night"], snow: ["Snow", "snow", "day"], fog: ["Fog", "fog", "day"] };
export const BASIC = Object.keys(SCHEMES);
// picks: the set that each mood comes from, { dawn: "E", ... }. A mood with none comes from A. A cloudy night goes with the night, a wet one with its rain or storm
export function mixed(name, picks) {
  const from = k => (BASIC.includes(picks[k]) ? picks[k] : "A"), made = (id, kind, sky) => scheme({ kind, sky }, id).rgb.map(p => p.map(v => v.toString(16).padStart(2, "0")).join("")).join(" ");
  const S = { name, mark: Object.keys(MOODS).map(from).join("") }; for (const k in MOODS) S[k] = SCHEMES[from(k)][k];
  return { ...S, cloudy: made(from("cloudy"), "cloudy", "day"), cloudyN: made(from("night"), "cloudy", "night"), rainN: SCHEMES[from("rain")].rainN, stormN: made(from("storm"), "storm", "night") };
}
SCHEMES.G = mixed("Claude Mix", { dawn: "E", day: "A", dusk: "A", night: "B", cloudy: "A", rain: "B", storm: "B", snow: "C", fog: "A" });
SCHEMES.H = mixed("Your Style", {});   // app.js fills it with the person's own picks

/* ---------- The grid ---------- */
const NONE = 255;
export function grid(W, H, fill = 0) {
  const a = new Uint8Array(W * H).fill(fill);
  return { W, H, a,
    put(x, y, i) { x = round(x); y = round(y); if (x >= 0 && y >= 0 && x < W && y < H) a[y * W + x] = i; },
    at(x, y) { return x >= 0 && y >= 0 && x < W && y < H ? a[y * W + x] : 0; },
    tone(x, y, t, ramp) { x = round(x); y = round(y); if (x < 0 || y < 0 || x >= W || y >= H) return; const f = lim(t) * (ramp.length - 1), i = min(floor(f), ramp.length - 2); a[y * W + x] = f - i > BAYER[(y & 3) * 4 + (x & 3)] ? ramp[i + 1] : ramp[i]; },
    line(x, y, X, Y, i, wide = 1) { const n = max(1, ceil(max(abs(X - x), abs(Y - y)))); for (let k = 0; k <= n; k++) for (let q = 0; q < wide; q++) this.put(x + (X - x) * k / n + q, y + (Y - y) * k / n, i); },
    lay(b) { for (let i = 0; i < a.length; i++) if (b[i] !== NONE) a[i] = b[i]; },
  };
}

/* ---------- Lettering ---------- */
// THE FACE: a row is 1 digit of 5 bits, the left pixel counts 16.
const FACE = {}; "AciiuiiiBsiisiisCcigggicDsiiiiisEuggsgguFuggsgggGcigmiieHiiiuiiiIs88888sJ22222icKikookkiLgggggguMhrllhhhNiqqmmiiOciiiiicPsiisgggQciiiikaRsiiskiiSeggc22sTv444444UiiiiiicVhhhhaa4WhhhlllaXhha4ahhYhha4444Zu248ggu".replace(/([A-Z])([0-9a-v]{7})/g, (_, k, v) => (FACE[k] = v));
Object.assign(FACE, { a: "00c2eie", b: "ggsiiis", c: "00cgggc", d: "22eiiie", e: "00ciuge", f: "48s8888", g: "00eiiie2c", h: "ggsiiii", i: "g0ggggg", j: "80888888g", k: "ggikoki", l: "ggggggg", m: "00ullll", n: "00siiii", o: "00ciiic", p: "00siiisgg", q: "00eiiie22", r: "00koggg", s: "00egc2s", t: "88s8884", u: "00iiiie", v: "00kkkk8", w: "00hhlla", x: "00iicii", y: "00iiiie2c", z: "00u48gu", "ı": "00ggggg",
  0: "ciiiiic", 1: "8o8888s", 2: "ci248gu", 3: "s22c22s", 4: "iiiu222", 5: "uggs22s", 6: "cggsiic", 7: "u224488", 8: "ciiciic", 9: "ciie22c", "°": "8k80000", ":": "00g0g00", "-": "000s000", "−": "000s000", "–": "000u000", "—": "000u000", "%": "pq248bj", ".": "000000g", ",": "0000008g", "/": "22448gg", "'": "gg00000", "’": "gg00000", "·": "000g000", "+": "008s800", "(": "8ggggg8", ")": "g88888g", "!": "ggggg0g", "?": "ci24404" });
const MARK = { "\u0307": "08", "\u0308": "0k", "\u0306": "ic", "\u0301": "48", "\u0300": "84", "\u0302": "8k", "\u0303": "ak", "\u030a": "88", "\u030c": "k8", "\u0304": "0s" }, TAIL = /[\u0327\u0328]/;
const wideOf = k => { const f = FACE[k]; if (!f) return 2; let or = 0; for (const r of f) or |= parseInt(r, 32); for (let n = 5; n; n--) if (or & (32 >> n)) return n; return 0; };
const glyphs = t => [...String(t).normalize("NFD").replace(/i\u0307/g, "i")];
export const known = t => glyphs(t).every(k => k === " " || FACE[k] || MARK[k] || TAIL.test(k));
export const span = t => (known(t) ? glyphs(t).reduce((s, k) => s + (MARK[k] || TAIL.test(k) ? 0 : wideOf(k) + 1), -1) : 5 * String(t).length);
// Writes t with its top at y. halo: the ink laid flat around the letters, so that no dither touches them.
export function say(g, t, x, y, ink, halo, align = 0) {
  if (t == null || t === "") return 0;
  t = String(t); const w = span(t); x = round(x - w * align); y = round(y);
  const dots = []; let at = x, last = x, tall = 0;
  for (const k of glyphs(t)) {
    const m = MARK[k], f = m ?? FACE[k] ?? (k === " " ? null : FACE["?"]);
    if (TAIL.test(k)) { dots.push([last + 1, y + 7], [last + 1, y + 8], [last, y + 8]); continue; }
    if (f) [...f].forEach((r, j) => { const v = parseInt(r, 32); for (let i = 0; i < 5; i++) if (v & (16 >> i)) dots.push([(m ? last : at) + i, y + j - (m && tall ? 3 : 0)]); });
    if (!m) { last = at; at += (k === " " ? 2 : wideOf(k)) + 1; tall = /[A-Zbdfhklt]/.test(k); }
  }
  if (halo != null) for (const [i, j] of dots) for (let q = -1; q < 2; q++) for (let p = -1; p < 2; p++) g.put(i + p, j + q, halo);
  for (const [i, j] of dots) g.put(i, j, ink);
  return w;
}
const FAT = { 0: "7EFFE7E7E7E7E7E7E7E7FF7E", 1: "1C3C7C7C1C1C1C1C1C1C7F7F", 2: "7EFFE707070F1E3C78F0FFFF", 3: "7EFFE707073E3E0707E7FF7E", 4: "0E1E1E3E3E7E6EEEFFFF0E0E", 5: "FFFFE0E0FEFFE70707E7FF7E", 6: "7EFFE7E0FEFFE7E7E7E7FF7E", 7: "FFFFE7070E0E1C1C1C383838", 8: "7EFFE7E7E77E7EE7E7E7FF7E", 9: "7EFFE7E7E7E7FF7F07E7FF7E", "-": "00000000007E7E0000000000" };
function grown(p, w, h, k) {   // EPX for 2, its sister for 3
  const o = new Uint8Array(w * h * k * k), P = (x, y) => (x < 0 || y < 0 || x >= w || y >= h ? 0 : p[y * w + x]);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const e = P(x, y), u = P(x, y - 1), l = P(x - 1, y), r = P(x + 1, y), n = P(x, y + 1), on = (i, j, v) => (o[(y * k + j) * w * k + x * k + i] = v);
    for (let j = 0; j < k; j++) for (let i = 0; i < k; i++) on(i, j, e);
    if (u !== n && l !== r) { const z = k - 1; on(0, 0, l === u ? l : e); on(z, 0, u === r ? r : e); on(0, z, l === n ? l : e); on(z, z, n === r ? r : e); }
  }
  return o;
}
export const fatWide = (t, k) => [...t].reduce((s, q) => s + (q === "1" ? 7 : 8) * k + (k > 2 ? 2 : 1), -(k > 2 ? 2 : 1));
const bodies = new Map();
function bodyOf(q, k) {   // one digit, grown to k times its size, as a list of cells
  const id = q + k; if (bodies.has(id)) return bodies.get(id);
  const f = FAT[q] ?? FAT["-"]; let p = new Uint8Array(96), w = 8, h = 12;
  for (let j = 0; j < 12; j++) for (let i = 0; i < 8; i++) p[j * 8 + i] = (parseInt(f.slice(j * 2, j * 2 + 2), 16) >> (7 - i)) & 1;
  for (const by of k === 4 ? [2, 2] : k === 6 ? [3, 2] : [k]) { p = grown(p, w, h, by); w *= by; h *= by; }
  const out = []; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) if (p[j * w + i]) out.push([i, j]);
  bodies.set(id, out); return out;
}
export function numeral(g, text, x, y, k) {
  const t = String(text ?? "-").replace(/[−–]/g, "-"), body = new Set(), deep = k > 4 ? 4 : k > 2 ? 3 : 2;
  for (const q of t) { for (const [i, j] of bodyOf(q, k)) body.add((y + j) * 4096 + x + i - (q === "1" ? k >> 1 : 0)); x += (q === "1" ? 7 : 8) * k + (k > 2 ? 2 : 1); }
  for (const v of body) { const X = v % 4096, Y = floor(v / 4096); if (!body.has(v - 1)) g.put(X - 1, Y, 0); if (!body.has(v - 4096)) g.put(X, Y - 1, 0); if (!body.has(v + 1) || !body.has(v + 4096)) for (let n = 1; n <= deep; n++) { g.put(X + n, Y + n, 0); g.put(X + n, Y + n - 1, 0); g.put(X + n - 1, Y + n, 0); } }
  for (const v of body) { const X = v % 4096, Y = floor(v / 4096), f = (Y - y) / (12 * k), edge = !body.has(v + 4096) || !body.has(v + 1); g.put(X, Y, edge || f * 0.62 - 0.22 > BAYER[(Y & 3) * 4 + (X & 3)] ? 4 : 5); }
}

/* ---------- Small pictures ---------- */
// THE SMALL PICTURES. c chalk, s straw, j cool, r red, o olive, k ink
const CLOUD = ["...ccc...", "..ccccc..", ".ccccccc.", "ccccccccs", ".sssssss."], ART = {
  sun: ["....s....", ".s.....s.", "...ccc...", "..ccccc..", "s.ccccc.s", "..ccccc..", "...ccc...", ".s.....s.", "....s...."],
  moon: ["...ccc...", "..ccc....", ".ccc.....", ".ccc.....", ".ccc...c.", "..cccccc.", "...cccc.."],
  partly: [".....s...", "..s.sss..", "...sssss.", "..cccsss.", ".cccccss.", "ccccccccs", ".sssssss."], cloudy: [...CLOUD], fog: ["..ccccc..", ".........", "ccccccc..", ".........", "..sssssss", ".........", ".sssss..."],
  drizzle: [...CLOUD, "..c...c..", "....c...."], rain: [...CLOUD, ".c..c..c.", ".c..c..c.", "c..c..c.."], snow: [...CLOUD, ".c..c..c.", ".........", "...c..c.."], storm: [...CLOUD, "...ss....", "..sss....", "...s....."],
  drop: ["...c...", "...c...", "..ccc..", ".ccccc.", ".ccccs.", ".cccss.", "..sss.."],
  poppy: ["..rrr..", ".rrrrr.", ".rrkrr.", ".rrkrr.", "..rrr.."], bud: ["..r.r..", ".rrrrr.", ".rrrrr.", "..rrr..", "...o..."], thistle: ["j..j..j", ".jjcjj.", "..jjj..", ".koook.", "kosook.", "kosook.", ".kook.."],
  goat: ["..kk...........", ".k..k..........", "kcc.k..........", "ccccc..........", "cccccc........k", ".k.ccccccccccck", ".k.cccccccccccc", "...ccccccccccs.", "...cccssssccss.", "...cs.....scs..", "...ck.....ck.k.", "...k......k..k."],
};
const TONE = { c: 5, s: 4, j: 3, r: 2, o: 1, k: 0 };
ART.back = ["...c.....", "..cc.....", ".cccccc..", "..cc...c.", "...c....c", "........c", ".......c.", "...cccc.."];
export { ART };
export const stamp = (g, rows, x, y, as = TONE, flip = false) => rows.forEach((r, j) => [...r].forEach((k, i) => k !== "." && g.put(flip ? x + r.length - 1 - i : x + i, y + j, as[k])));

/* ---------- The world ---------- */
export const newWorld = (W, H) => ({ W, H, out: grid(W, H), sky: grid(W, H, NONE), land: grid(W, H, NONE), earth: grid(W, H, NONE), key: "", earthKey: "" });

function frame(d, S, o, W) {   // the measures that everything shares
  const tall = o.foot - o.top, hz = round(o.top + tall * 0.47), s = o.size, base = round(hz + tall * 0.09 + 1), mx = round(o.mx), t = d.sun ?? d.moon ?? 0.5, alt = sin(PI * lim(t)) ** 0.75, r = 7.5 * max(s, 0.75);
  const dx = W * (0.08 + 0.84 * t), dy = hz - 1 - alt * max(0, hz - 1 - o.top - r);
  return { W, tall, hz, s, base, mx, alt, r, dx, dy, deep: ceil(tall * 0.13), shine: S.veiled ? 0 : S.night ? 0.75 : 1, way: lim((mx - dx) / (0.32 * W), -1.7, 1.7), long: (0.55 + 1.25 * (1 - alt)) * tall * 0.52, side: lim((dx - mx) / (0.3 * W), -1, 1), unit: W / 200 };
}
const ridgeOf = (o, m) => x => { const q = max(0, abs(x - m.mx) - 15 * m.s) / max(1, m.unit); return m.base + (q * (x < m.mx ? 0.27 : 0.2) + (q / 200) ** 2 * 26) * (m.tall / 97) ** 0.5 + (soft(x / 13 + 3) - 0.5) * 2; };
const wallsOf = (m, ridge) => [0.13, 0.36, 0.66].map((v, i) => x => ridge(x) * 0.86 + m.base * 0.14 + m.tall * v * 0.62 + 2.2 * m.s * sin(x / (17 + i * 5) + i * 2) + 1);

function paintSky(g, d, S, o, m) {
  const { W, hz, r, dx, dy, shine } = m, calm = o.calm, most = 1 - 0.7 / (S.air.length - 1);
  for (let y = 0; y <= o.foot; y++) {
    const f = lim((y - calm) / (hz - calm)), base = f ** 1.35 * (S.night ? 0.8 : 0.78), near = lim((y - o.top + 6) / 8), veil = 0.3 + 0.4 * lim((y - o.top) / 10);
    for (let x = 0; x < W; x++) {
      if (shine) { const q = max(0, hypot(x - dx, (y - dy) * 1.15) - r) / (r * 1.5); g.tone(x, y, min(q < 6 ? base + shine * (S.night ? 0.55 : 0.6) * Math.exp(-q) * near : base, most), S.air); }
      else g.tone(x, y, S.veiled ? base + (soft(x / 21, y / 6) - 0.5) * veil : base, S.air);
    }
  }
}
function paintDisc(g, d, S, m) {
  const { r, dx, dy } = m, R = ceil(r) + 1;
  for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
    const q = hypot(i, j), X = round(dx) + i, Y = round(dy) + j; if (q > r) continue;
    if (!S.night) { g.put(X, Y, 5); continue; }
    const p = d.phase ?? 0.5, limb = sqrt(max(0, r * r - j * j)), edge = cos(2 * PI * p) * limb, lit = p < 0.5 ? i > edge : i < -edge;
    if (lit) g.tone(X, Y, 1 - 0.55 * (soft(i / 2.6 + 9, j / 2.6 + 4) > 0.62) - 0.1 * (q / r), [3, 4, 5]); else g.tone(X, Y, 0.35 + 0.25 * q / r, [0, 1, 2]);
  }
}
function paintClouds(g, d, S, o, m, t) {
  const { W, hz, s, dx, dy, r } = m, lane = hz - o.top, K = max(s, 0.55), wrap = W + 70 * K, blow = 0.35 + (d.wind ?? 8) * 0.05;
  const cloud = (cx, cy, k, low = 0, pace = 1) => {
    if (pace) cx = ((cx + 35 * K + t * blow * pace) % wrap + wrap) % wrap - 35 * K;
    cx = round(cx); cy = round(cy);
    const balls = [[-15, 0, 5], [-8, -4, 8], [2, -8, 10], [11, -3, 8], [18, 0, 5], [-2, 0, 7]], ly = cy > dy ? -0.75 : 0.1, lx = lim((dx - cx) / 40, -0.6, 0.6);
    for (let y = floor(cy - 19 * k); y <= cy + 3 * k; y++) for (let x = max(0, floor(cx - 21 * k)); x <= min(W - 1, cx + 24 * k); x++) {
      let z = -1, n = 0;
      for (const [bx, by, br] of balls) { const p = (x - cx - bx * k) / (br * k), q = (y - cy - by * k) / (br * k), e = p * p + q * q; if (e < 1 && (1 - e) * br > z) { z = (1 - e) * br; n = p * lx + q * ly; } }
      if (z >= 0) g.tone(x, y, 0.58 + n * 0.62 - low - 0.22 * lim((y - cy + 4 * k) / (6 * k)), S.cloud);
    }
  };
  if (o.top > 60 && (d.kind === "partly" || (S.veiled && !S.fog))) {   // behind the words too: darker there when the words are light, so that they stay clear
    const low = S.onAir === 5 ? 0.34 : 0, few = d.kind === "partly";
    cloud(W * 0.8, o.top * 0.42, (few ? 0.5 : 0.95) * K, low, 0.6); if (!few) { cloud(W * 0.2, o.top * 0.66, 0.85 * K, low, 0.75); cloud(W * 0.55, o.top * 0.95, 0.9 * K, low * 0.7, 0.85); }
  }
  if (d.kind === "partly") { cloud(W * 0.3, o.top + lane * 0.52, 0.62 * K, 0, 1); cloud(W * 0.93, o.top + lane * 0.36, 0.5 * K, 0, 0.7); cloud(W * 0.64, o.top + lane * 0.7, 0.42 * K, 0, 0.5); cloud(dx + (dx > W / 2 ? -1 : 1) * r * 2.3 + 3 * sin(t / 9), dy + r * 0.3, 0.46 * K, 0, 0); }
  else if (S.veiled && !S.fog) { cloud(W * 0.12, o.top + lane * 0.42, 1.05 * K, 0.1, 1); cloud(W * 0.88, o.top + lane * 0.5, 1.15 * K, 0.12, 0.8); cloud(W * 0.42, o.top + lane * 0.58, 0.9 * K, 0.05, 1.2); cloud(W * 0.66, o.top + lane * 0.3, 0.95 * K, 0.05, 0.9); if (W > 280) cloud(W * 0.26, o.top + lane * 0.3, 0.9 * K, 0.08, 0.7); }
}
function paintBolt(g, o, m, n) {   // n: which bolt, so that each one falls elsewhere
  const lane = m.hz - o.top, K = max(m.s, 0.55); let x = m.W * (0.15 + 0.6 * rnd(n, 5)), y = o.top + lane * 0.2;
  for (let i = 0; y < m.hz + 1; i++) { const X = x + (i % 2 ? 5 : -3 - 3 * rnd(n, i)) * K, Y = y + (i % 2 ? 2 : 7) * K; g.line(x - 1, y, X - 1, Y, 2, 4); g.line(x, y, X, Y, 5, 2); if (i === 2) g.line(x, y, x + 9 * K, y + 7 * K, 2); x = X; y = Y; }
}
function paintSea(g, S, m, t) {
  const { W, hz, r, dx, deep, shine, s, side } = m, beat = floor(t * 1.6);
  for (let j = 0; j < deep; j++) for (let x = 0; x < W; x++) {
    const path = shine * Math.exp(-(((x - dx) / (3 + r * 0.6 + j * 0.9)) ** 2)), wave = rnd(floor((x + j * 5) / 3), j * 7 + 1 + (rnd(floor((x + j * 5) / 3), j) > 0.6 ? beat + j : 0) * 31);
    g.tone(x, hz + j, 0.2 + (j === 0 ? 0.16 : 0) + path * (wave > 0.35 ? 0.85 : 0.25) + (wave > 0.86 ? 0.3 : 0) - (j / deep) * 0.12, S.sea);
  }
  for (const [ix, iw, ih] of [[W * 0.2, 13, 6], [W * 0.36, 7, 3.4]]) { const w = iw * max(1, s * 0.85); for (let x = -ceil(w); x <= w; x++) { const top = ih * max(s, 0.7) * max(0, 1 - (x / w) ** 2) ** 0.7 * (0.75 + 0.5 * soft(x / 3 + ix)); for (let y = 0; y < top; y++) g.tone(ix + x, hz + 1 - y, 0.42 + 0.3 * side * (x / w) + 0.15 * (y > top - 2), S.land.slice(0, 3)); } }
}
function paintLand(g, S, o, m) {
  const { W, tall, hz, s, base, mx, shine, way, long, side, unit } = m, ridge = ridgeOf(o, m), walls = wallsOf(m, ridge), wallHigh = [4, 5, 7].map(v => max(3, round(v * max(0.6, s))));
  const farTop = x => hz + tall * 0.075 + 3 * s - 9 * s * lim((abs(x / W - 0.3) - 0.2) * 2.6) * (0.6 + 0.6 * soft(x / 17 + 5)) + 2 * soft(x / 9) + tall * 0.04 * lim(1 - abs(x / W - 0.3) * 5);
  for (let x = 0; x < W; x++) { const top = farTop(x), slope = farTop(x + 2) - farTop(x - 2), end = min(o.foot, ridge(x) + 2); for (let y = ceil(top); y <= end; y++) g.tone(x, y, 0.36 + slope * 0.1 * side - (soft(x / 3, y / 1.6) > 0.74 ? 0.2 : 0) + (y - top < 1 ? 0.25 : 0) + (S.snow ? 0.3 : 0), S.land); }
  const shades = (x, y) => {
    if (!shine) return 0;
    let v = (y - base) / long; if (v > -0.03 && v < 1.1 && abs(x - mx - way * v * long * 1.1) < 1.9 * s) return 0.44;
    for (const [tx, ty, k] of [o.big, ...o.far]) { v = (y - ty) / (long * 0.55 * k); if (v > 0 && v < 1.5 && ((v < 0.7 && abs(x - tx - way * (y - ty)) < 1.6 * k) || hypot((x - tx - way * (y - ty)) / 13, (v - 0.95) / 0.42 * k) < k)) return 0.42; }
    return 0;
  };
  for (let x = 0; x < W; x++) {
    const top = round(ridge(x)), lines = walls.map(f => round(f(x)));
    for (let y = top; y <= o.foot + 5; y++) {
      const dark = shades(x, y), N = S.land; let v = 0.66 + side * 0.08 * lim((x - mx) / (45 * s), -1, 1) - (soft(x / 9, y / 2.6) - 0.5) * 0.3 - (y - top) / tall * 0.2, ink = null;
      if (y - top < 2) v += 0.22;
      if (rnd(x >> 1, y) > 0.975) v -= 0.4;
      for (let i = 0; i < 3; i++) {
        const q = y - lines[i], high = wallHigh[i];
        if (q >= 0 && q < high) {   // the capstones, then courses of flat stones with dark joints
          const course = q >> 1, len = 5 + (i > 0), jx = x + course * 3 + 60, one = rnd(floor(jx / len), course + i * 9);
          ink = q === 0 ? (dark ? N.at(-2) : one > 0.3 ? 5 : N.at(-1)) : jx % len === 0 || (q % 2 === 1 && one > 0.55) ? N[dark ? 0 : 1] : dark ? N[1] : one > 0.35 ? N.at(-1) : N.at(-2);
        } else if (q === high) ink = N[0]; else if (q === high + 1 && rnd(x, i) > 0.4) ink = N[1]; else if (q < 0 && q > -3 && rnd(x >> 1, i) > 0.62) ink = N[1];
      }
      if (S.snow && ink === null) v = 0.86 + (v - 0.6) * 0.45;
      if (ink === null) g.tone(x, y, v - dark, N); else g.put(x, y, ink);
    }
  }
  for (const [fx, f] of [[0.07, 0.3], [0.25, 0.42], [0.9, 0.2], [0.8, 0.45], ...(unit > 1.4 ? [[0.45, 0.3], [0.7, 0.35]] : [])]) { const y = ridge(W * fx) + tall * f * 0.3; for (let j = floor(-4 * s); j <= 0; j++) for (let i = floor(-4 * s); i <= 4 * s; i++) if (i * i / 16 + j * j / 9 < s * s) g.tone(W * fx + i, y + j, 0.42 - j * 0.07 + rnd(i, j) * 0.3, S.leaf); }
}
function paintTree(g, S, m, wind, tx, ty, k) {
  const { side, shine } = m, lean = wind * 9 * k, high = 22 * k;
  for (let j = 0; j <= high; j++) { const f = j / high, sway = sin(f * 5.5 + tx) * 1.9 * k + lean * f * f * 0.5; for (const [p, w] of [[-1, 2.1], [1, 1.8]]) { const cx = tx + sway + p * k * (f < 0.4 ? 1.7 * (1 - f * 1.7) : 0.5 + (f - 0.4) * 12), wd = max(0.5, w * k * (1.3 - f)); for (let i = -wd; i <= wd; i++) g.put(cx + i, ty - j, i * (side || 1) > wd * 0.4 && j % 4 ? (shine ? 4 : 2) : 0); } }
  for (const p of [-3, -2, 3, 4]) g.put(tx + p * k, ty, 0);
  const heads = [[-14, -20, 6], [-7, -27, 8], [4, -30, 8.5], [14, -23, 7], [0, -23, 6], [9, -20, 4]].map(b => b.map(v => v * k));
  for (let y = floor(-40 * k); y < -11 * k; y++) { const push = lean * lim((-y / k - 12) / 20) ** 1.4; for (let x = floor(-22 * k + min(0, lean)); x < 23 * k + max(0, lean); x++) {
    if (tx + x < -1 || tx + x > m.W) continue;
    const X = x - push, seed = round(x - push); let z = -1, n = 0;
    for (const [bx, by, br] of heads) { const p = (X - bx) / br, q = (y - by) / br, e = p * p + q * q + (rnd(seed + 99, y) - 0.5) * 0.36; if (e < 1 && (1 - e) * br > z) { z = (1 - e) * br; n = p * side * 0.42 - q * 0.42; } }
    if (z < 0) continue; const leaf = rnd(seed, y + 40);
    if (leaf > 0.05) g.tone(tx + x, ty + y, (S.night || !shine ? 0.36 : 0.42) + n * 1.05 + (leaf - 0.5) * 0.3 + (S.snow && n > 0.12 ? 0.5 : 0), S.leaf);
  } }
}
export function paintTurbine(g, S, m, tx, ty, k, a0, lid = -999) {
  const high = 37 * k, hy = ty - high, r = min(25 * k, hy - lid), dim = S.night || S.veiled ? 4 : 5, back = S.night ? 1 : 0, lit = m.side >= 0 ? 1 : -1, near = k > 0.5;
  for (let y = 0; y <= high; y++) {
    const hw = max(0.5, (2.3 - 1.25 * y / high) * k);
    if (near) { g.put(tx - lit * (hw + 1), ty - y, back); for (let x = -hw; x <= hw; x += 0.5) { const n = x / hw * lit; g.put(tx + x, ty - y, n > -0.1 ? dim : n > -0.62 ? 4 : 3); } }
    else { g.put(tx - lit, ty - y, back); g.put(tx, ty - y, dim); }
  }
  if (near) for (let j = -2; j <= 1; j++) for (let i = -2; i <= 3; i++) g.put(tx - i * lit, hy + j, j === 1 ? back : dim);
  for (let b = 0; b < 3; b++) {
    const a = a0 + b * 2 * PI / 3, ux = cos(a), uy = sin(a), wide = q => (near ? (q < 0.18 ? 1 + q * 9 : 2.6 * (1 - q) + 0.7) * k : 0.4), step = 0.35 / r;
    if (near) for (let q = 0; q <= 1; q += step) for (const e of [-1, wide(q) + 0.7]) g.put(tx + ux * r * q - uy * e, hy + uy * r * q + ux * e, back);
    for (let q = 0; q <= 1; q += step) { const w = wide(q), red = q > 0.78 && q < 0.9 && near; for (let e = 0; e < w; e += 0.5) g.put(tx + ux * r * q - uy * e, hy + uy * r * q + ux * e, red ? 2 : e > w * 0.6 && near ? 4 : dim); }
  }
  for (let j = -3; j <= 3; j++) for (let i = -3; i <= 3; i++) if (hypot(i, j) <= (near ? 2.2 * k : 0.8)) g.put(tx + i, hy + j, hypot(i, j) > 1.5 * max(1, k) ? back : 5);
}
const lip = x => (soft(x / 11 + 2) - 0.5) * 5 + (soft(x / 3) - 0.5) * 1.5;
function paintEarth(g, foot) {
  for (let x = 0; x < g.W; x++) { const top = round(foot + lip(x)); for (let y = top; y < g.H; y++) g.tone(x, y, y - top < 1 ? 0.7 : 0.34 - (y - top) * 0.055 + (soft(x / 3, y / 2) - 0.5) * 0.4 * lim(1 - (y - top) / 7), [0, 1, 4]); }
}
function paintGrass(g, S, foot, k, gust) {   // grass, poppies and thistles on the lip of the dark earth
  const bend = (x, y, h, i, more = 0) => { const w = gust(x) * 9 + more; for (let j = 0; j <= h; j++) g.put(x + (j / 8) ** 2 * w, y - j, i); return [round(x + (h / 8) ** 2 * w), y - h]; };
  for (let x = 0; x < g.W; x++) { const q = rnd(x, 77); if (q > 0.42) bend(x, round(foot + lip(x)), (2 + q * q * 7) * k, q > 0.86 ? 4 : q > 0.66 ? 1 : 0, (rnd(x, 5) - 0.5) * 3); }
  for (let i = 0; i < g.W / 13; i++) {
    const x = floor((i + 0.25 + 0.5 * rnd(i, 21)) * 13), y = round(foot + lip(x)), q = rnd(i, 32), h = round((6 + 8 * rnd(i, 41)) * k); if (q > 0.85) continue;
    const [X, Y] = bend(x, y, h, 1); if (q < 0.6) for (let j = -3; j < 4; j++) for (let i = -3; i < 4; i++) if (hypot(i, j) < 4) g.put(X + i, Y + j - 3, 1);
    stamp(g, ART[q < 0.36 ? "poppy" : q < 0.6 ? "bud" : "thistle"], X - 3, Y - 5);
    if (q >= 0.6) for (const [p, r] of [[-1, 3], [-2, 2], [1, 5], [2, 4]]) g.put(X + p, Y + r, 1);
    if (S.snow) for (const p of [-2, -1, 1, 2]) g.put(X + p, Y - 5, 5);
  }
}
function paintFalling(g, d, S, top, foot, t, words) {   // above the line `words` it falls behind the lettering, in a darker ink when the letters are light
  if (!S.wet && !S.snow) return;
  const high = foot - top, n = g.W * high / (S.storm ? 88 : d.kind === "drizzle" ? 150 : S.snow ? 62 : 80), slant = S.storm ? 0.8 : 0.34, len = S.storm ? 6 : d.kind === "drizzle" ? 3 : 5;
  for (let i = 0; i < n; i++) {
    const pace = S.snow ? 9 + 7 * rnd(i, 61) : (S.storm ? 150 : d.kind === "drizzle" ? 70 : 110) * (0.85 + 0.3 * rnd(i, 61)), fall = rnd(i, 53) * high + t * pace, y = top + floor(fall % high), turn = floor(fall / high);
    const x = S.snow ? rnd(i, 51 + turn) * g.W + 4 * sin(t * 0.9 + i) : ((rnd(i, 51 + turn) * g.W - (y - top) * slant) % g.W + g.W) % g.W;
    const dim = y < words && S.onAir === 5, c = dim ? 3 : 5;
    if (S.snow) { g.put(x, y, c); if (rnd(i, 57) > 0.6) { g.put(x + 1, y, c); g.put(x, y + 1, c); g.put(x + 1, y + 1, c); } }
    else for (let j = 0; j < len; j++) g.put(x - j * slant, y + j, dim ? 3 : S.storm || i % 3 ? 5 : 4);
  }
}
function paintFog(g, m, o, t) {
  for (let y = max(0, m.hz - 12); y <= o.foot; y++) for (let x = 0; x < g.W; x++) { const a = 0.95 - abs((y - m.hz - m.tall * 0.12) / (m.tall * 0.3)) + (soft(x / 26 + y / 9 - t * 0.12, y / 4) - 0.5) * 1.1; if (a > BAYER[(y & 3) * 4 + (x & 3)]) g.put(x, y, a > 0.95 ? 5 : 4); }
}
function paintGoat(g, S, m, o, walls, t) {   // it strolls along the middle wall, stops to look, and sleeps on its feet at night
  const x0 = o.goat[0], room = o.goat[1], lap = 64, p = (t % lap) / lap, go = S.night || S.storm ? 0.1 : p < 0.35 ? p / 0.35 : p < 0.5 ? 1 : p < 0.85 ? 1 - (p - 0.5) / 0.35 : 0, walks = !(S.night || S.storm) && (p < 0.35 || (p > 0.5 && p < 0.85)), right = p < 0.5 && !(S.night || S.storm);
  const x = round(x0 + go * room), y = round(walls[1](x + 7)), rows = [...ART.goat];
  if (walks && floor(t * 5) % 2) { rows[10] = "....k....k..k.."; rows[11] = "....k.....kk..."; }
  for (let i = 1; i < 14; i++) g.put(x + i, y, 4);
  stamp(g, rows, x, y - 12, TONE, right);
}

export function paint(w, d, S, o, clock) {
  const { t, turn, still } = clock, g = w.out, m = frame(d, S, o, w.W), breeze = lim((d.wind ?? 8) / 55), T = still ? 0 : t;
  const key = [S.key, round((d.sun ?? 0) * 150), round((d.moon ?? 0) * 150), o.foot, o.top].join();
  const ridge = ridgeOf(o, m), walls = wallsOf(m, ridge);
  if (w.key !== key) { w.key = key; w.land.a.fill(NONE); paintSky(w.sky, d, S, o, m); paintLand(w.land, S, o, m); }
  if (w.earthKey !== o.foot) { w.earthKey = o.foot; w.earth.a.fill(NONE); paintEarth(w.earth, o.foot); }
  g.a.set(w.sky.a);
  if (S.night && !S.veiled) for (let i = 0; i < w.W * 0.6; i++) {
    const x = floor(rnd(i, 7) * w.W), y = floor(rnd(i, 9) ** 1.2 * m.hz * 0.94), lit = rnd(i, 3), blink = sin(T * (0.6 + rnd(i, 4)) + i * 2) > 0.82; if (hypot(x - m.dx, y - m.dy) < m.r * 2) continue;
    g.put(x, y, blink ? 1 : lit > 0.6 ? 5 : 3); if (lit > 0.94 && !blink) for (const [p, q] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) g.put(x + p, y + q, 3);
  }
  if (!S.veiled) paintDisc(g, d, S, m);
  paintClouds(g, d, S, o, m, T);
  if (S.storm && (still || (t % 7) < 0.45)) paintBolt(g, o, m, still ? 1 : floor(t / 7));
  paintSea(g, S, m, T);
  g.lay(w.land.a);
  const sway = (x, more = 1) => (S.storm ? 0.8 : breeze * 0.55) + (0.05 + breeze * 0.28) * more * sin(T * (1.3 + breeze * 2.4) - x / 24);
  for (const [x, y, k] of o.far) paintTree(g, S, m, sway(x), x, y, k);
  for (const [f, k, q] of [[0.985, 0.3, 0.5], [0.86, 0.42, 1.3], [0.4, 0.36, 0.9], [0.27, 0.27, 1.7]]) paintTurbine(g, S, m, round(w.W * f), round(ridge(w.W * f) + 1), k * max(m.s, 0.8), turn * (1 + (0.4 - k)) + q);
  paintTurbine(g, S, m, m.mx, m.base + 1, m.s, turn + 0.4, o.lid);
  if (S.night && (still || t % 2.4 < 1.2)) for (const i of [1, 2]) for (const j of [3, 4]) g.put(m.mx + i, m.base + 1 - 37 * m.s - j, 2);
  if (o.goat) paintGoat(g, S, m, o, walls, T);
  if (S.fog) paintFog(g, m, o, T);
  paintTree(g, S, m, sway(o.big[0]), ...o.big);
  paintFalling(g, d, S, 0, o.foot - 2, T, o.top - 6);
  g.lay(w.earth.a);
  paintGrass(g, S, o.foot, max(m.s, 0.6) ** 0.8, x => sway(x, 1.3));
  return g;
}

/* ---------- The day as a dry-stone wall: 24 stacks from x, on the line y ---------- */
export function paintWall(g, d, S, b) {
  const { x: X, y, high, pitch } = b, all = d.bars, heightOf = q => (q?.v == null ? 2 : 5 + round(q.v * (high - 5))), left = i => round(X + i * pitch);
  all.forEach((q, i) => {
    const h = heightOf(q), x = left(i), w = left(i + 1) - x - 1, on = i === d.at, course = high > 26 ? 4 : 3;
    for (let j = 0; j < h; j++) for (let k = 0; k < w; k++) {
      const row = floor(j / course), seam = j % course === course - 1 && j < h - 1, split = k === 1 + floor(rnd(i, row) * (w - 2)) && w > 3 && rnd(row, i) > 0.45;
      g.put(x + k, y - 1 - j, q?.v == null ? 1 : on ? (seam || split ? 4 : 5) : q.wet ? (seam || split ? 0 : j === h - 1 ? 5 : 3) : seam || split ? (seam ? 0 : 1) : j === h - 1 ? 4 : k === w - 1 ? 2 : rnd(k + i * 9, j) > 0.86 ? 2 : 4);
    }
    if (q?.wet && !on) { g.put(x + 2, y - h - 5, 5); for (const p of [1, 2, 3]) { g.put(x + p, y - h - 4, 5); g.put(x + p, y - h - 3, 5); } }
    if (i === d.nowAt && !on) for (let k = 0; k < 5; k++) for (let j = 0; j < 3; j++) if (abs(k - 2) <= j) g.put(x + k + 0.5, y - h - (q?.wet ? 10 : 4) + (2 - j), 2);
  });
  const h = heightOf(all[d.at]), cx = left(d.at) + round(pitch / 2 - 0.5), pic = ART[S.wet ? "drop" : /clear|partly/.test(d.kind) ? (S.night ? "moon" : "sun") : d.kind === "snow" ? "snow" : d.kind === "fog" ? "fog" : "cloudy"], pw = pic[0].length, px = round(cx - pw / 2), py = y - h - pic.length - 1;
  for (let j = -1; j <= pic.length; j++) for (let i = -1; i <= pw; i++) if (g.at(px + i, py + j) !== 0) g.put(px + i, py + j, 0);
  stamp(g, pic, px, py);
  const w = span(d.atLabel), roof = (a, c) => max(...all.map((q, i) => (left(i + 1) > a && left(i) < c ? heightOf(q) + (q?.wet ? 6 : 0) : 0))), R = [px + pw + 3, px + pw + 3 + w], L = [px - 3 - w, px - 3], right = R[1] < X + 24 * pitch && (L[0] < X || roof(...R) <= roof(...L)), [a, c] = right ? R : L;
  say(g, d.atLabel, a, y - max(roof(a, c), h) - 9, 5, 0);
  d.hours.forEach((t, i) => say(g, t, left(i * 4), y + 4, i === floor(d.at / 4) ? 5 : 4, 0));
}
export function paintDays(g, d, b) {   // b: x, y, wide (of one day)
  d.days.forEach((q, i) => {
    const mid = b.x + (i + 0.5) * b.wide, on = i === d.day, pic = ART[q.kind === "clear" ? "sun" : q.kind] ?? ART.cloudy;
    say(g, q.label, mid, b.y, on ? 5 : 4, 0, 0.5); stamp(g, pic, round(mid - 4.5), b.y + 11);
    say(g, q.high, mid + 1, b.y + 24, 5, 0, 0.5); say(g, q.low, mid + 1, b.y + 34, 4, 0, 0.5);
    if (on) for (let k = -8; k <= 8; k++) for (const j of [44, 45]) g.put(mid + k, b.y + j, 2);
  });
}
