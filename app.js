// AEGEAN WEATHER, the app: the forecast, the hour in view, the fingers and the loop. The picture itself is art.js.
import { SCHEMES, MOODS, BASIC, mixed, ART, scheme, newWorld, grid, paint, paintWall, paintDays, say, span, known, stamp, numeral, fatWide, lim } from "./art.js";

/* ---------- What you may want to change ---------- */
// The places of a first start. More are added in the panel, and each phone keeps its own list. tr: Turkish capitals (i, İ)
const PLACES = [
  { title: "Gaziemir", lat: 38.32, lon: 27.14, zone: "Europe/Istanbul", tr: true },
  { title: "Bornova", lat: 38.46, lon: 27.22, zone: "Europe/Istanbul", tr: true },
];
const FRESH = 20 * 60e3, BACK_AFTER = 60e3, DRAG_HOURS = 16; // a drag over the whole width moves this many hours

const HOUR = 3600e3, $ = id => document.getElementById(id), { floor, round, min, max, abs } = Math;
const keep = { get(k, or) { try { return JSON.parse(localStorage.getItem("aegean." + k)) ?? or; } catch { return or; } }, set(k, v) { try { localStorage.setItem("aegean." + k, JSON.stringify(v)); } catch { /* private window */ } } };
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const sound = p => p && typeof p.title === "string" && Number.isFinite(p.lat) && Number.isFinite(p.lon) && typeof p.zone === "string", kept = keep.get("places", null);
let places = Array.isArray(kept) && kept.length && kept.every(sound) ? kept : PLACES, place = (keep.get("place", 0) || 0) % places.length, set = SCHEMES[keep.get("set", "A")] ? keep.get("set", "A") : "A", far = keep.get("unit", "C") === "F";
let picks = Object.fromEntries(Object.entries(keep.get("mix", null) ?? {}).filter(([k, id]) => MOODS[k] && BASIC.includes(id))), mood = null; SCHEMES.H = mixed("Your Style", picks);   // mood: the weather that is being picked in the panel
const here = () => places[place], wx = p => `wx.${p.lat},${p.lon}`;

/* ---------- The forecast ---------- */
// WMO weather codes: [picture, words by day, words by night]
const CODES = { 0: ["clear", "Sunny", "Clear"], 1: ["clear", "Mostly sunny", "Mostly clear"], 2: ["partly", "Partly cloudy"], 3: ["cloudy", "Overcast"], 45: ["fog", "Fog"], 48: ["fog", "Icy fog"], 51: ["drizzle", "Light drizzle"], 53: ["drizzle", "Drizzle"], 55: ["drizzle", "Heavy drizzle"], 56: ["drizzle", "Icy drizzle"], 57: ["drizzle", "Icy drizzle"], 61: ["rain", "Light rain"], 63: ["rain", "Rain"], 65: ["rain", "Heavy rain"], 66: ["rain", "Freezing rain"], 67: ["rain", "Freezing rain"], 71: ["snow", "Light snow"], 73: ["snow", "Snow"], 75: ["snow", "Heavy snow"], 77: ["snow", "Snow grains"], 80: ["rain", "Light showers"], 81: ["rain", "Showers"], 82: ["rain", "Heavy showers"], 85: ["snow", "Snow showers"], 86: ["snow", "Snow showers"], 95: ["storm", "Thunderstorm"], 96: ["storm", "Hail storm"], 99: ["storm", "Hail storm"] };
const codeOf = c => CODES[c] ?? CODES[3];
let data = null, trouble = false, asking = false;

// hours: t (ms), temp, code, rain, wind. days: code, high, low, up (sunrise), down (sunset). The first hour is midnight of the first day
async function ask(p) {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${p.lat}&longitude=${p.lon}&current=temperature_2m,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code,precipitation_probability,wind_speed_10m&daily=weather_code,temperature_2m_max,temperature_2m_min,sunrise,sunset&timeformat=unixtime&timezone=${encodeURIComponent(p.zone)}&forecast_days=7`;
  const r = await fetch(url, { signal: AbortSignal.timeout?.(15000) }); if (!r.ok) throw new Error("Open-Meteo " + r.status);
  const j = await r.json(), h = j.hourly, d = j.daily, c = j.current;
  return { at: Date.now(), now: { temp: c.temperature_2m, code: c.weather_code, wind: c.wind_speed_10m },
    hours: h.time.map((t, i) => ({ t: t * 1000, temp: h.temperature_2m[i], code: h.weather_code[i], rain: h.precipitation_probability?.[i] ?? null, wind: h.wind_speed_10m[i] })).filter(x => x.temp != null),
    days: d.time.map((t, i) => ({ code: d.weather_code[i], high: d.temperature_2m_max[i], low: d.temperature_2m_min[i], ...light(t * 1000, d.sunrise[i] * 1000, d.sunset[i] * 1000) })) };
}
// Near the poles a day can have no sunrise: then a minute of sun at noon stands for the dark day. A day with no sunset runs from midnight to midnight
const light = (day, up, down) => (down > up ? { up, down } : { up: day + 12 * HOUR, down: day + 12 * HOUR + 60e3 });
// Shown only when there is neither a connection nor an earlier forecast, and then it says so
function sample() {
  const now = Date.now(), off = offset(now), start = floor((now + off) / 864e5) * 864e5 - off, sky = [[1, 1, 2, 2, 1, 0, 1, 2], [3, 3, 61, 63, 65, 63, 61, 3], [80, 95, 95, 3, 2, 80, 95, 95], [2, 2, 1, 0, 0, 0, 0, 0], [45, 45, 45, 2, 2, 1, 1, 45], [3, 71, 73, 73, 75, 73, 71, 3], [0, 0, 0, 0, 1, 1, 0, 0]], warm = [15, 13, 13, 17, 12, 1, 9];
  const hours = Array.from({ length: 168 }, (_, i) => { const d = floor(i / 24), h = i % 24, code = sky[d][floor(h / 3)]; return { t: start + i * HOUR, temp: warm[d] - 4 + 4 * Math.cos((h - 14.5) / 12 * Math.PI) * (d === 5 ? 0.5 : 1), code, rain: code > 90 ? 90 : code > 50 ? 70 : code === 3 ? 25 : 5, wind: code > 90 ? 48 : 10 + 9 * Math.sin(i / 7) ** 2 }; });
  return { at: now, sample: true, now: null, hours, days: warm.map((w, d) => { const of = hours.slice(d * 24, d * 24 + 24).map(x => x.temp); return { code: sky[d][4], high: max(...of), low: min(...of), up: start + d * 864e5 + 8.4 * HOUR, down: start + d * 864e5 + 17.95 * HOUR }; }) };
}
const live = d => d && d.hours?.length > 24 && d.hours[0].t <= Date.now() && d.hours.at(-1).t > Date.now();
async function refresh(force) {
  if (asking || (!force && data && !data.sample && !trouble && Date.now() - data.at < FRESH)) return;
  asking = true; const p = here();
  try { const got = await ask(p); if (places.includes(p)) keep.set(wx(p), got); if (p === here()) { data = got; trouble = false; } } catch (e) { console.warn(String(e)); if (p === here()) trouble = true; }
  asking = false; if (p !== here()) return refresh(true);
  if (!data) data = sample(); if (sel === null) view = Date.now(); wake();
}
function open(p) { place = p; keep.set("place", p); const old = keep.get(wx(here()), null); data = live(old) ? old : null; trouble = false; sel = null; sweep = null; view = Date.now(); shown = null; refresh(true); wake(); }

/* ---------- One moment ---------- */
const clock24 = !new Intl.DateTimeFormat(undefined, { hour: "numeric" }).resolvedOptions().hour12;
const fmt = o => { const all = {}; return t => (all[here().zone] ??= new Intl.DateTimeFormat("en-GB", { timeZone: here().zone, ...o })).format(t); };   // in the time zone of the place in view
const offset = t => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-GB", { timeZone: here().zone, year: "numeric", month: "numeric", day: "numeric", hour: "numeric", minute: "numeric", hourCycle: "h23" }).formatToParts(t).map(q => [q.type, +q.value])); return round((Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute) - t) / 9e5) * 9e5; };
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
  const d = momentAt(view), S = scheme(d, set), g = paint(world, d, S, L.box, { t: ms / 1000, turn, still: calm.matches }), ink = S.onAir, halo = S.air[0];
  const note = data.sample ? "Sample weather" : Date.now() - data.at > 3 * HOUR ? floor((Date.now() - data.at) / HOUR) + "h old" : trouble ? "Offline" : "";
  const w = say(g, fitted(capitals(here()), L.W - 2 * L.x - 21 - (note ? span("· " + note) + 4 : 0)), L.x, L.y, ink, halo); if (L.named !== w) { L.named = w; put("place", L.x - 5, L.y - 8, max(60, w + 14), 22); }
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
  $("place").setAttribute("aria-label", here().title + (places.length > 1 ? ". Show " + places[(place + 1) % places.length].title : ". Change the place")); $("temp").setAttribute("aria-label", `${d.temp} degrees ${far ? "Fahrenheit" : "Celsius"}. Change the unit`);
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
$("place").onclick = () => { if (places.length > 1) open((place + 1) % places.length); else $("menu").click(); };
$("temp").onclick = () => { far = !far; keep.set("unit", far ? "F" : "C"); shown = null; fill(); wake(); };

/* ---------- Names in the pixel face ---------- */
const PLAIN = { ß: "ss", ø: "o", Ø: "O", ł: "l", Ł: "L", đ: "d", Đ: "D", ð: "d", Ð: "D", æ: "ae", Æ: "AE", œ: "oe", Œ: "OE", þ: "th", Þ: "Th", "‘": "'", "ʻ": "'", "ʼ": "'", "`": "'" };
const plain = t => [...t].map(k => PLAIN[k] ?? k).filter(k => k === " " || known(k)).join("").replace(/ +/g, " ").trim() || "Place";
const capitals = p => (p.tr ? plain(p.title.toLocaleUpperCase("tr")) : plain(p.title).toUpperCase());
const fitted = (t, room) => { if (span(t) <= room) return t; while (t.length > 1 && span(t + "..") > room) t = t.slice(0, -1).trimEnd(); return t + ".."; };

/* ---------- The panel: colors, place, unit ---------- */
function words(text, size = 1) { const c = document.createElement("canvas"), n = [text].flat(); c.width = span(text) + 2; c.height = 12; c.className = "word"; c.style.setProperty("--w", c.width * size); c.style.setProperty("--h", 12 * size); const g = grid(c.width, 12, 9); say(g, n[0], 1, 3, 5); const x = c.getContext("2d"); x.fillStyle = "#fff"; for (let i = 0; i < g.a.length; i++) if (g.a[i] === 5) x.fillRect(i % c.width, floor(i / c.width), 1, 1); c.setAttribute("aria-hidden", "true"); return c; }
function choice(text, on, run, picture) { const b = document.createElement("button"); b.className = "choice"; b.setAttribute("aria-pressed", on); b.setAttribute("aria-label", text); if (picture) b.append(picture); b.append(words(text)); b.onclick = run; return b; }
function thumb(id, show) {   // show: a weather of MOODS, else the moment in view
  const W = 104, H = 62, d = show ? { ...momentAt(view), kind: MOODS[show][1], sky: MOODS[show][2], sun: { dawn: 0.05, dusk: 0.95, night: null }[MOODS[show][2]] ?? (MOODS[show][2] === "night" ? null : 0.4), moon: MOODS[show][2] === "night" ? 0.35 : null } : momentAt(view), S = scheme(d, id), g = paint(newWorld(W, H), d, S, { top: 6, lid: 2, calm: 0, foot: H - 4, mx: 66, size: 0.55, big: [18, H - 2, 0.55], far: [], goat: null }, { t: 3, turn: 0.2, still: false }), c = document.createElement("canvas"), x = c.getContext("2d"); c.width = W; c.height = H; const im = x.createImageData(W, H), out = new Uint32Array(im.data.buffer), ink = packed(S.rgb); for (let i = 0; i < out.length; i++) out[i] = ink[g.a[i]]; x.putImageData(im, 0, 0); c.className = "thumb"; c.setAttribute("aria-hidden", "true"); return c;
}
function blank() { const c = document.createElement("canvas"), x = c.getContext("2d"); c.width = 104; c.height = 62; c.className = "thumb blank"; x.fillStyle = "#fff"; x.fillRect(46, 30, 12, 2); x.fillRect(51, 25, 2, 12); c.setAttribute("aria-hidden", "true"); return c; }
function fillMix() {   // Your Style: the nine weathers, or the six sets for the one that was tapped
  const box = $("mix"), show = () => { fill(); $("mix").scrollIntoView({ block: "nearest" }); }; box.hidden = set !== "H"; if (box.hidden) return;
  $("mixof").replaceChildren(words(mood ? MOODS[mood][0] : "Your Style")); $("mixof").setAttribute("aria-label", mood ? MOODS[mood][0] : "Your Style"); $("mixback").hidden = !mood; $("mixback").onclick = () => { mood = null; show(); };
  $("mixtip").textContent = mood ? (picks[mood] ? "Tap the chosen style again to empty it." : "Pick a style for this weather.") : "Tap a weather to pick its style. Empty ones use Pomegranate."; $("moods").className = mood ? "two" : "three";
  $("moods").replaceChildren(...(mood ? BASIC.map(id => choice(SCHEMES[id].name, picks[mood] === id, () => { const { [mood]: was, ...rest } = picks; picks = was === id ? rest : { ...rest, [mood]: id }; keep.set("mix", picks); SCHEMES.H = mixed("Your Style", picks); mood = null; show(); wake(); }, thumb(id, mood)))
    : Object.entries(MOODS).map(([k, [name]]) => { const b = choice(name, false, () => { mood = k; show(); }, picks[k] ? thumb(picks[k], k) : blank()); b.removeAttribute("aria-pressed"); b.setAttribute("aria-label", name + ", " + (picks[k] ? SCHEMES[picks[k]].name : "empty")); return b; })));
}
function fill() {
  if (!$("panel").open || !data) return;
  $("sets").replaceChildren(...Object.entries(SCHEMES).map(([id, s]) => choice(s.name, id === set, () => { set = id; mood = null; keep.set("set", id); fill(); if (id === "H") $("mix").scrollIntoView({ block: "nearest" }); wake(); }, id === "H" && !Object.keys(picks).length ? blank() : thumb(id))));
  fillMix();
  $("places").replaceChildren(...places.map((p, i) => {
    const row = document.createElement("div"), pick = choice(p.title, i === place, () => { open(i); fill(); }); row.className = "row"; pick.lastChild.replaceWith(words(fitted(plain(p.title), 130))); row.append(pick);
    if (places.length > 1) { const x = document.createElement("button"); x.className = "drop"; x.setAttribute("aria-label", "Remove " + p.title); x.append(words("Remove", 0.8)); x.onclick = () => drop(i); row.append(x); }
    return row;
  }));
  $("units").replaceChildren(...["C", "F"].map(u => choice("°" + u, far === (u === "F"), () => { far = u === "F"; keep.set("unit", u); shown = null; fill(); wake(); })));
}
/* ---------- Any place in the world: Open-Meteo's free search ---------- */
const FIND = "https://geocoding-api.open-meteo.com/v1/";
let typing = 0, looking = null;
function drop(i) { const was = here(), gone = places[i]; places = places.filter(p => p !== gone); try { localStorage.removeItem("aegean." + wx(gone)); } catch { /* private window */ } keep.set("places", places); if (gone === was) open(min(i, places.length - 1)); else { place = places.indexOf(was); keep.set("place", place); shown = null; wake(); } fill(); }
async function add(r) {
  let title = r.name; const tr = r.country_code === "TR";
  if (tr) try { title = (await (await fetch(`${FIND}get?id=${r.id}&language=tr`, { signal: AbortSignal.timeout?.(4000) })).json()).name || title; } catch { /* the English name will do */ }
  const p = { title, lat: round(r.latitude * 100) / 100, lon: round(r.longitude * 100) / 100, zone: r.timezone, tr }; if (!sound(p)) return say2("That place has no forecast.");
  let i = places.findIndex(q => q.lat === p.lat && q.lon === p.lon); if (i < 0) { i = places.length; places = [...places, p]; keep.set("places", places); }
  $("find").value = ""; say2(""); $("panel").close(); open(i);
}
const say2 = t => { $("found").replaceChildren(); $("told").textContent = t; };
async function look() {
  clearTimeout(typing); looking?.abort(); const q = $("find").value.trim(); if (q.length < 2) return say2(""); const own = looking = new AbortController(), late = setTimeout(() => own.abort("late"), 10000);
  try {
    const r = await fetch(`${FIND}search?name=${encodeURIComponent(q)}&count=6&language=en&format=json`, { signal: own.signal }); if (!r.ok) throw new Error("search " + r.status);
    const all = ((await r.json()).results ?? []).filter(x => x.timezone); if (own !== looking) return; say2(all.length ? "" : "No place found. Try another spelling.");
    $("found").replaceChildren(...all.map(x => { const b = document.createElement("button"), small = document.createElement("small"); small.textContent = [x.admin1, x.country].filter(Boolean).join(", "); b.className = "choice"; b.setAttribute("aria-label", "Add " + [x.name, small.textContent].filter(Boolean).join(", ")); b.append(words(fitted(plain(x.name), 150)), small); b.onclick = () => add(x); return b; }));
  } catch { if (own === looking) say2("The search needs a connection. Try again."); } finally { clearTimeout(late); }
}
$("find").addEventListener("input", () => { clearTimeout(typing); typing = setTimeout(look, 350); });
$("search").addEventListener("submit", e => { e.preventDefault(); look(); });
$("menu").onclick = () => { mood = null; $("panel").showModal(); fill(); };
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
{ const old = keep.get(wx(here()), null); if (live(old)) { data = old; wake(); } }
refresh(true);
if ("serviceWorker" in navigator && isSecureContext && self === top) navigator.serviceWorker.register("./sw.js").catch(() => {});
