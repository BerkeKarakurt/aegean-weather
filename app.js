// AEGEAN WEATHER, the app: the forecast, the hour in view, the fingers and the loop. The picture itself is art.js.
import { SCHEMES, ART, scheme, newWorld, grid, paint, paintWall, paintDays, say, span, stamp, numeral, fatWide, lim } from "./art.js";

/* ---------- What you may want to change ---------- */
const PLACES = [
  { name: "GAZİEMİR", title: "Gaziemir", lat: 38.32, lon: 27.14 },
  { name: "BORNOVA", title: "Bornova", lat: 38.46, lon: 27.22 },
];
const ZONE = "Europe/Istanbul", FRESH = 20 * 60e3, BACK_AFTER = 60e3, DRAG_HOURS = 16; // a drag over the whole width moves this many hours

const HOUR = 3600e3, $ = id => document.getElementById(id), { floor, round, min, max, abs } = Math;
const keep = { get(k, or) { try { return JSON.parse(localStorage.getItem("aegean." + k)) ?? or; } catch { return or; } }, set(k, v) { try { localStorage.setItem("aegean." + k, JSON.stringify(v)); } catch { /* private window */ } } };
const calm = matchMedia("(prefers-reduced-motion: reduce)");
let place = keep.get("place", 0) % PLACES.length, set = SCHEMES[keep.get("set", "A")] ? keep.get("set", "A") : "A", far = keep.get("unit", "C") === "F";

/* ---------- The forecast ---------- */
// WMO weather codes: [picture, words by day, words by night]
const CODES = { 0: ["clear", "Sunny", "Clear"], 1: ["clear", "Mostly sunny", "Mostly clear"], 2: ["partly", "Partly cloudy"], 3: ["cloudy", "Overcast"], 45: ["fog", "Fog"], 48: ["fog", "Icy fog"], 51: ["drizzle", "Light drizzle"], 53: ["drizzle", "Drizzle"], 55: ["drizzle", "Heavy drizzle"], 56: ["drizzle", "Icy drizzle"], 57: ["drizzle", "Icy drizzle"], 61: ["rain", "Light rain"], 63: ["rain", "Rain"], 65: ["rain", "Heavy rain"], 66: ["rain", "Freezing rain"], 67: ["rain", "Freezing rain"], 71: ["snow", "Light snow"], 73: ["snow", "Snow"], 75: ["snow", "Heavy snow"], 77: ["snow", "Snow grains"], 80: ["rain", "Light showers"], 81: ["rain", "Showers"], 82: ["rain", "Heavy showers"], 85: ["snow", "Snow showers"], 86: ["snow", "Snow showers"], 95: ["storm", "Thunderstorm"], 96: ["storm", "Hail storm"], 99: ["storm", "Hail storm"] };
const codeOf = c => CODES[c] ?? CODES[3];
let data = null, trouble = false, asking = false;

// hours: t (ms), temp, code, rain, wind. days: code, high, low, up (sunrise), down (sunset). The first hour is midnight of the first day
async function ask(p) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code,precipitation_probability,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&timeformat=unixtime&timezone=${encodeURIComponent(ZONE)}&forecast_days=7`;
  const r = await fetch(url, { signal: AbortSignal.timeout?.(15000) }); if (!r.ok) throw new Error("Open-Meteo " + r.status);
  const j = await r.json(), h = j.hourly, d = j.daily, c = j.current;
  return { at: Date.now(), now: { temp: c.temperature_2m, code: c.weather_code, wind: c.wind_speed_10m },
    hours: h.time.map((t, i) => ({ t: t * 1000, temp: h.temperature_2m[i], code: h.weather_code[i], rain: h.precipitation_probability?.[i] ?? null, wind: h.wind_speed_10m[i] })).filter(x => x.temp != null),
    days: d.time.map((t, i) => ({ code: d.weather_code[i], high: d.temperature_2m_max[i], low: d.temperature_2m_min[i], up: d.sunrise[i] * 1000, down: d.sunset[i] * 1000 })) };
}
// Shown only when there is neither a connection nor an earlier forecast, and then it says so
function sample() {
  const now = Date.now(), off = 3 * HOUR, start = floor((now + off) / 864e5) * 864e5 - off, sky = [[1, 1, 2, 2, 1, 0, 1, 2], [3, 3, 61, 63, 65, 63, 61, 3], [80, 95, 95, 3, 2, 80, 95, 95], [2, 2, 1, 0, 0, 0, 0, 0], [45, 45, 45, 2, 2, 1, 1, 45], [3, 71, 73, 73, 75, 73, 71, 3], [0, 0, 0, 0, 1, 1, 0, 0]], warm = [15, 13, 13, 17, 12, 1, 9];
  const hours = Array.from({ length: 168 }, (_, i) => { const d = floor(i / 24), h = i % 24, code = sky[d][floor(h / 3)]; return { t: start + i * HOUR, temp: warm[d] - 4 + 4 * Math.cos((h - 14.5) / 12 * Math.PI) * (d === 5 ? 0.5 : 1), code, rain: code > 90 ? 90 : code > 50 ? 70 : code === 3 ? 25 : 5, wind: code > 90 ? 48 : 10 + 9 * Math.sin(i / 7) ** 2 }; });
  return { at: now, sample: true, now: null, hours, days: warm.map((w, d) => { const of = hours.slice(d * 24, d * 24 + 24).map(x => x.temp); return { code: sky[d][4], high: max(...of), low: min(...of), up: start + d * 864e5 + 8.4 * HOUR, down: start + d * 864e5 + 17.95 * HOUR }; }) };
}
const live = d => d && d.hours?.length > 24 && d.hours[0].t <= Date.now() && d.hours.at(-1).t > Date.now();
async function refresh(force) {
  if (asking || (!force && data && !data.sample && !trouble && Date.now() - data.at < FRESH)) return;
  asking = true; const p = place;
  try { const got = await ask(PLACES[p]); keep.set("wx." + p, got); if (p === place) { data = got; trouble = false; } } catch (e) { console.warn(String(e)); if (p === place) trouble = true; }
  asking = false; if (p !== place) return refresh(true);
  if (!data) data = sample(); if (sel === null) view = Date.now(); wake();
}
function open(p) { place = p; keep.set("place", p); const old = keep.get("wx." + p, null); data = live(old) ? old : null; trouble = false; refresh(true); wake(); }

/* ---------- One moment ---------- */
const clock24 = !new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12;
const fmt = o => { const f = new Intl.DateTimeFormat("en-GB", { timeZone: ZONE, ...o }); return t => f.format(t); };
const weekday = fmt({ weekday: "short" }), date = fmt({ weekday: "short", day: "numeric", month: "short" }), hourNo = fmt({ hour: "2-digit", hourCycle: "h23" }), minuteNo = fmt({ minute: "2-digit" });
const clockOf = (t, full = true) => { const h = Number(hourNo(t)), m = String(minuteNo(t)).padStart(2, "0"); return clock24 ? String(h).padStart(2, "0") + ":" + m : (h % 12 || 12) + (full ? ":" + m : "") + (h < 12 ? " AM" : " PM"); };
const deg = c => String(round(far ? c * 9 / 5 + 32 : c)).replace("-0", "0");
const moonPhase = t => (((t - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530588853) % 1 + 1) % 1;

function momentAt(t) {
  const H = data.hours, first = H[0].t, i = lim(floor((t - first) / HOUR), 0, H.length - 1), a = H[i], b = H[min(i + 1, H.length - 1)], f = lim((t - a.t) / HOUR), day = min(floor(i / 24), data.days.length - 1), D = data.days[day];
  const isNow = abs(t - Date.now()) < 60e3 && data.now && Date.now() - data.at < HOUR, code = isNow ? data.now.code : a.code, temp = isNow ? data.now.temp : a.temp + (b.temp - a.temp) * f, wind = (isNow ? data.now.wind : a.wind) ?? 8;
  const m = 60e3, night = t < D.up - 30 * m || t > D.down + 30 * m, sky = night ? "night" : t < D.up + 60 * m ? "dawn" : t > D.down - 60 * m ? "dusk" : "day", [kind, byDay, byNight] = codeOf(code), light = t >= D.up && t < D.down;
  const set0 = t < D.up ? (data.days[day - 1]?.down ?? D.down - 864e5) : D.down, rise = t < D.up ? D.up : (data.days[day + 1]?.up ?? D.up + 864e5), all = H.map(x => x.temp), lo = min(...all), wide = max(8, max(...all) - lo);
  const now = floor((Date.now() - first) / HOUR);
  return { t, day, kind, sky, word: light ? byDay : byNight ?? byDay, temp: deg(temp), sun: night ? null : lim((t - D.up) / (D.down - D.up)), moon: night ? lim((t - set0) / (rise - set0)) : null, phase: moonPhase(t), wind, rain: a.rain,
    high: deg(max(D.high, isNow ? temp : -99)) + "°", low: deg(min(D.low, isNow ? temp : 99)) + "°", at: i % 24, nowAt: floor(now / 24) === day ? now % 24 : -1, atLabel: sel === null ? "Now" : clockOf(t),
    bars: H.slice(day * 24, day * 24 + 24).map(x => ({ v: (x.temp - lo) / wide, wet: x.code > 48 })), hours: [0, 4, 8, 12, 16, 20].map(h => clockOf(first + (day * 24 + h) * HOUR, false)),
    days: data.days.map((q, k) => ({ label: k === floor(now / 24) ? "Today" : weekday(first + (k * 24 + 12) * HOUR), kind: codeOf(q.code)[0], high: deg(q.high) + "°", low: deg(q.low) + "°" })) };
}

/* ---------- The sheet of pixels ---------- */
const canvas = $("sky"), pen = canvas.getContext("2d", { alpha: false });
let L = null, world = null, image = null, inks = null;
function layout() {
  const dpr = devicePixelRatio || 1, wide = max(1, round(innerWidth * dpr)), high = max(1, round(innerHeight * dpr)), upright = high > wide * 1.05, inset = getComputedStyle($("inset"));
  const cell = max(1, floor(min(wide / 196, high / (upright ? 330 : 250)))), W = Math.ceil(wide / cell), H = Math.ceil(high / cell), css = cell / dpr, topIn = Math.ceil((parseFloat(inset.paddingTop) || 0) / css), low = Math.ceil((parseFloat(inset.paddingBottom) || 0) / css);
  canvas.width = W; canvas.height = H; canvas.style.width = W * css + "px"; canvas.style.height = H * css + "px";
  const x = 12, y = topIn + 11; let o;
  if (upright) {
    const k = H > 430 ? 6 : H > 370 ? 4 : 3, numY = y + 27, words = numY + 12 * k + 10, top = words + 35, daysY = H - low - 56, wallHigh = round(lim((H - 330) * 0.16 + 19, 19, 40)), wallY = daysY - 24, foot = wallY - wallHigh - 21, s = lim((foot - top) / 97, 0.5, 1.6);
    o = { k, x, y, numX: x, numY, wordX: x, words, wall: { x, y: wallY, high: wallHigh, pitch: (W - 2 * x) / 24 }, days: { x: x - 5, y: daysY, wide: (W - 2 * x + 10) / 7 }, box: { top, lid: top - 4, calm: top - 10, foot, mx: W * 0.61, size: s, big: [W * 0.15, foot + 2, s * 1.2], far: [[W * 0.9, foot - 17 * s, s * 0.68]], goat: s > 0.6 ? [W * 0.27, W * 0.17] : null } };
  } else {
    const k = 4, numY = y + 25, side = W > 380, daysY = H - low - 56, wallHigh = 26, wallY = side ? H - low - 24 : daysY - 22, foot = wallY - wallHigh - 21, top = max(y + 6, foot - 170), s = lim((foot - top) / 97, 0.5, 1.6), half = side ? W * 0.5 : W;
    o = { k, x, y, numX: x, numY, wordX: x, words: numY + 12 * k + 9, wall: { x, y: wallY, high: wallHigh, pitch: (half - 2 * x) / 24 }, days: side ? { x: W * 0.53, y: daysY, wide: (W * 0.47 - x) / 7 } : { x, y: daysY, wide: (W - 2 * x) / 7 }, box: { top, lid: top - 2, calm: 0, foot, mx: W * 0.66, size: s, big: [W * 0.36, foot + 2, s], far: [[W * 0.92, foot - 17 * s, s * 0.68]], goat: s > 0.6 ? [W * 0.45, W * 0.12] : null } };
  }
  L = { W, H, css, ...o }; world = newWorld(W, H); image = pen.createImageData(W, H); L.word = new Uint32Array(image.data.buffer);
  $("place").title = "";
  put("place", x - 5, y - 8, 90, 22); put("menu", W - 34, y - 12, 34, 34); put("temp", o.numX, o.numY, 120, 12 * o.k); put("hour", o.wall.x, o.wall.y - o.wall.high, 24 * o.wall.pitch, o.wall.high + 14);
  document.documentElement.style.setProperty("--px", css + "px");
}
const put = (id, x, y, w, h) => Object.assign($(id).style, { left: x * L.css + "px", top: y * L.css + "px", width: w * L.css + "px", height: h * L.css + "px" });
const packed = rgb => rgb.map(([r, g, b]) => (255 << 24 | b << 16 | g << 8 | r) >>> 0);
const MIX = Array.from({ length: 64 }, (_, i) => { let v = 0, x = i & 7, y = i >> 3; for (let b = 0; b < 3; b++) v = v * 4 + [[0, 2], [3, 1]][y >> b & 1][x >> b & 1]; return (v + 0.5) / 64; });

let shown = null, turn = 0, last = 0;
function draw(ms) {
  const d = momentAt(view), S = scheme(d, set), g = paint(world, d, S, L.box, { t: ms / 1000, turn, still: calm.matches }), ink = S.onAir, halo = S.air[0], P = PLACES[place];
  const w = say(g, P.name, L.x, L.y, ink, halo), note = data.sample ? "Sample weather" : Date.now() - data.at > 3 * HOUR ? floor((Date.now() - data.at) / HOUR) + "h old" : trouble ? "Offline" : "";
  if (note) say(g, "· " + note, L.x + w + 4, L.y, ink, halo);
  const when = say(g, sel === null ? date(view) + ", " + clockOf(view) : date(view) + ", " + clockOf(view), L.x, L.y + 13, ink, halo);
  $("back").hidden = sel === null;
  if (sel !== null) { const bx = L.x + when + 9; for (let j = -2; j < 10; j++) for (let i = -3; i < span("Now") + 15; i++) g.put(bx + i, L.y + 13 + j, (j === -2 || j === 9) && (i === -3 || i === span("Now") + 14) ? halo : ink); stamp(g, ART.back, bx, L.y + 13, { c: halo }); say(g, "Now", bx + 12, L.y + 13, halo); put("back", bx - 8, L.y + 4, span("Now") + 30, 26); }
  const mx = L.W - L.x - 13; for (let j = 0; j < 13; j++) for (let i = 0; i < 13; i++) g.put(mx + i, L.y - 1 + j, ink);   // the paint box: 4 of the inks in view
  [2, 4, 3, 1].forEach((c, n) => { for (let j = 0; j < 5; j++) for (let i = 0; i < 5; i++) g.put(mx + 1 + (n % 2) * 6 + i, L.y + floor(n / 2) * 6 + j, c); });
  let k = L.k; while (fatWide(d.temp, k) + 24 > L.W - 2 * L.x) k = k > 4 ? 4 : k - 1;
  numeral(g, d.temp, L.numX, L.numY, k); say(g, "°" + (far ? "F" : "C"), L.numX + fatWide(d.temp, k) + 6, L.numY, ink, halo);
  say(g, d.word, L.wordX, L.words, ink, halo);
  const row = (all, y) => { let x = L.wordX; for (const [a, b] of all) { x += say(g, a + " " + b, x, y, ink, halo) + 8; } };
  row([["High", d.high], ["Low", d.low], ...(d.rain != null ? [["Rain", d.rain + "%"]] : [])], L.words + 12); row([["Wind", round(d.wind) + " km/h"]], L.words + 24);
  paintWall(g, d, S, L.wall); paintDays(g, d, L.days);
  color(g, S, ms);
  if (S.key !== shown?.key || shown.day !== d.day || shown.at !== d.at || shown.sel !== (sel === null) || (!sweep && shown.min !== floor(view / 6e5))) { shown = { key: S.key, day: d.day, at: d.at, sel: sel === null, min: floor(view / 6e5) }; tell(d, S); }
  return d;
}
let from = null, to = null, since = 0;
function color(g, S, ms) {   // a new set of inks arrives as a dithered front, never as a fade
  if (to?.key !== S.key) { from = to && !calm.matches ? inks : null; to = { key: S.key }; since = ms; }
  inks = packed(S.rgb); if (S.storm && !calm.matches && (ms / 1000 % 7) < 0.09) inks = packed(S.rgb.map((p, i) => p.map(v => v + (255 - v) * (i < 4 ? 0.16 : 0))));
  const f = (ms - since) / 480, a = g.a, out = L.word, W = L.W; if (f >= 1) from = null;
  if (!from) for (let i = 0; i < a.length; i++) out[i] = inks[a[i]];
  else for (let y = 0, i = 0; y < L.H; y++) { const p = f * 1.6 - 0.6 * (y / L.H); for (let x = 0; x < W; x++, i++) out[i] = (MIX[(y & 7) * 8 + (x & 7)] < p ? inks : from)[a[i]]; }
  pen.putImageData(image, 0, 0);
}
function tell(d, S) {   // for screen readers, the bars of the phone and the panel
  const c = i => `rgb(${S.rgb[i]})`, st = document.documentElement.style; $("theme").content = c(S.air[0]); st.setProperty("--ink", c(0)); st.setProperty("--mid", c(1)); st.setProperty("--hot", c(2)); st.setProperty("--pale", c(4)); st.setProperty("--cream", c(5));
  $("hour").setAttribute("aria-valuenow", d.day * 24 + d.at); $("hour").setAttribute("aria-valuetext", `${date(view)}, ${clockOf(view)}: ${d.word}, ${d.temp} degrees`);
  $("place").setAttribute("aria-label", `${PLACES[place].title}. Show ${PLACES[(place + 1) % PLACES.length].title}`); $("temp").setAttribute("aria-label", `${d.temp} degrees ${far ? "Fahrenheit" : "Celsius"}. Change the unit`);
  $("days").replaceChildren(...d.days.map((q, i) => { const b = document.createElement("button"); b.setAttribute("aria-label", `${q.label}: high ${q.high}, low ${q.low}`); if (i === d.day) b.setAttribute("aria-current", "date"); Object.assign(b.style, { left: (L.days.x + i * L.days.wide) * L.css + "px", top: (L.days.y - 5) * L.css + "px", width: L.days.wide * L.css + "px", height: 52 * L.css + "px" }); b.onclick = () => pickDay(i); return b; }));
}

/* ---------- The hour in view ---------- */
let sel = null, view = Date.now(), sweep = null, touched = 0;
const edge = t => lim(t, data.hours[0].t, data.hours.at(-1).t);
function go(t, slow = true) {   // t: a moment, or null for now
  const end = t === null ? Date.now() : edge(t); touched = performance.now();
  if (slow && !calm.matches && abs(end - view) > 5 * 60e3) { sweep = { a: view, b: end, t0: performance.now(), long: min(1500, 420 + abs(end - view) / HOUR * 26), now: t === null }; sel = end; } else { sweep = null; sel = t === null ? null : end; view = end; }
  wake();
}
function pickDay(i) { const today = floor((Date.now() - data.hours[0].t) / 864e5); if (i === today) return go(null); go(data.hours[0].t + (i * 24 + (sel === null ? 13 : floor((view - data.hours[0].t) / HOUR) % 24)) * HOUR); }

/* ---------- Fingers and keys ---------- */
let drag = null;
canvas.addEventListener("pointerdown", e => {
  if (!data || (e.pointerType === "mouse" && e.button)) return;
  const x = e.clientX / L.css, y = e.clientY / L.css, b = L.wall, onWall = y > b.y - b.high - 18 && y < b.y + 15 && x < b.x + 24 * b.pitch + 8;
  drag = { x, y, id: e.pointerId, view, onWall, moved: false }; try { canvas.setPointerCapture(e.pointerId); } catch { /* gone */ }
  if (onWall) scrub(x);
});
const scrub = x => { const day = floor((drag.view - data.hours[0].t) / 864e5), h = lim((x - L.wall.x) / L.wall.pitch, 0, 23.99); go(data.hours[0].t + day * 864e5 + round(h * 6) * 10 * 60e3, !drag.moved); };
canvas.addEventListener("pointermove", e => {
  if (!drag || e.pointerId !== drag.id) return; const x = e.clientX / L.css, y = e.clientY / L.css;
  if (!drag.moved && abs(x - drag.x) < 3) return; if (!drag.moved) { drag.moved = true; drag.x = drag.onWall ? drag.x : x; drag.view = drag.onWall ? drag.view : view; }
  if (drag.onWall) scrub(x); else go(round((drag.view + (x - drag.x) / L.W * DRAG_HOURS * HOUR) / 6e5) * 6e5, false);
});
for (const n of ["pointerup", "pointercancel"]) canvas.addEventListener(n, () => { drag = null; touched = performance.now(); });
canvas.addEventListener("dblclick", () => go(null));
$("hour").addEventListener("keydown", e => { const by = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 24, PageDown: -24 }[e.key]; if (by) { e.preventDefault(); go(floor(view / HOUR) * HOUR + by * HOUR, abs(by) > 1); } });
addEventListener("keydown", e => { if (e.key === "Escape" && !$("panel").open) go(null); });
$("back").onclick = () => go(null);
$("place").onclick = () => { open((place + 1) % PLACES.length); fill(); };
$("temp").onclick = () => { far = !far; keep.set("unit", far ? "F" : "C"); shown = null; fill(); wake(); };

/* ---------- The panel: colors, place, unit ---------- */
function words(text, size = 1) { const c = document.createElement("canvas"), n = [text].flat(); c.width = span(text) + 2; c.height = 12; c.className = "word"; c.style.setProperty("--w", c.width * size); c.style.setProperty("--h", 12 * size); const g = grid(c.width, 12, 9); say(g, n[0], 1, 3, 5); const x = c.getContext("2d"); x.fillStyle = "#fff"; for (let i = 0; i < g.a.length; i++) if (g.a[i] === 5) x.fillRect(i % c.width, floor(i / c.width), 1, 1); c.setAttribute("aria-hidden", "true"); return c; }
function choice(text, on, run, picture) { const b = document.createElement("button"); b.className = "choice"; b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", text); if (picture) b.append(picture); b.append(words(text)); b.onclick = run; return b; }
function thumb(id) {
  const W = 104, H = 62, d = momentAt(view), S = scheme(d, id), g = paint(newWorld(W, H), d, S, { top: 6, lid: 2, calm: 0, foot: H - 4, mx: 66, size: 0.55, big: [18, H - 2, 0.55], far: [], goat: null }, { t: 3, turn: 0.2, still: false }), c = document.createElement("canvas"), x = c.getContext("2d"); c.width = W; c.height = H; const im = x.createImageData(W, H), out = new Uint32Array(im.data.buffer), ink = packed(S.rgb); for (let i = 0; i < out.length; i++) out[i] = ink[g.a[i]]; x.putImageData(im, 0, 0); c.className = "thumb"; c.setAttribute("aria-hidden", "true"); return c;
}
function fill() {
  if (!$("panel").open || !data) return;
  $("sets").replaceChildren(...Object.entries(SCHEMES).map(([id, s]) => choice(s.name, id === set, () => { set = id; keep.set("set", id); fill(); wake(); }, thumb(id))));
  $("places").replaceChildren(...PLACES.map((p, i) => choice(p.title, i === place, () => { open(i); fill(); })));
  $("units").replaceChildren(...["C", "F"].map(u => choice("°" + u, far === (u === "F"), () => { far = u === "F"; keep.set("unit", u); shown = null; fill(); wake(); })));
}
$("menu").onclick = () => { $("panel").showModal(); fill(); };
$("done").onclick = () => $("panel").close();
$("panel").addEventListener("click", e => { if (e.target === $("panel")) $("panel").close(); });
for (const h of document.querySelectorAll("[data-word]")) h.append(words(h.dataset.word, h.dataset.size ?? 1));

/* ---------- The loop: 12 pictures a second, as a small game would, more while the hour moves ---------- */
let queued = false, due = 0;
function wake() { due = 0; if (!queued) { queued = true; requestAnimationFrame(tick); } }
function tick(ms) {
  queued = false; if (document.hidden || !data) return;
  if (sweep) { const f = lim((ms - sweep.t0) / sweep.long), e = f < 0.5 ? 4 * f ** 3 : 1 - (2 - 2 * f) ** 3 / 2; view = sweep.a + ((sweep.now ? Date.now() : sweep.b) - sweep.a) * e; if (f >= 1) { if (sweep.now) { sel = null; view = Date.now(); } sweep = null; } }
  else if (sel === null) view = Date.now(); else if (!drag && !$("panel").open && ms - touched > BACK_AFTER) return go(null);
  if (ms >= due) {
    const d = draw(ms), dt = min(0.2, (ms - last) / 1000); last = ms; if (!calm.matches) turn += dt * lim(0.25 + d.wind * 0.055, 0.2, 2.8);
    due = ms + (sweep || drag?.moved || from ? 30 : 78);
  }
  if (!calm.matches || sweep || drag) { queued = true; requestAnimationFrame(tick); } else setTimeout(wake, 20e3);
}
addEventListener("resize", () => { layout(); shown = null; wake(); });
document.addEventListener("visibilitychange", () => { if (!document.hidden) { if (performance.now() - touched > BACK_AFTER) { sel = null; sweep = null; } refresh(); wake(); } });
addEventListener("online", () => refresh(true));
setInterval(() => refresh(), 5 * 60e3);

layout();
{ const old = keep.get("wx." + place, null); if (live(old)) { data = old; wake(); } }
refresh(true);
if ("serviceWorker" in navigator && isSecureContext && self === top) navigator.serviceWorker.register("./sw.js").catch(() => {});
