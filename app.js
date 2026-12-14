/* Paris trip PWA – no build step, no frameworks, works offline. */
"use strict";

const $ = (sel, el = document) => el.querySelector(sel);
const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const view = $("#view");

/* ---------- Time helpers (always Paris time) ---------- */
function parisParts(d = new Date()) {
  const f = new Intl.DateTimeFormat("en-CA", {
    timeZone: TRIP.tz, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hourCycle: "h23",
  });
  const p = Object.fromEntries(f.formatToParts(d).map((x) => [x.type, x.value]));
  return { date: `${p.year}-${p.month}-${p.day}`, minutes: +p.hour * 60 + +p.minute, hm: `${p.hour}:${p.minute}` };
}
const toMin = (hm) => { const [h, m] = hm.split(":").map(Number); return h * 60 + m; };
const fmtTime = (d) => new Intl.DateTimeFormat("en-GB", { timeZone: TRIP.tz, hour: "2-digit", minute: "2-digit" }).format(d);
const dayLabel = (iso, opts = { weekday: "short", day: "numeric", month: "short" }) =>
  new Intl.DateTimeFormat("en-GB", { ...opts, timeZone: "UTC" }).format(new Date(iso + "T12:00:00Z"));
const daysBetween = (a, b) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);

/* ---------- Sun times, computed offline (sunrise equation) ---------- */
function sunTimes(iso, lat = TRIP.lat, lng = TRIP.lng) {
  const rad = Math.PI / 180;
  const jd = Date.parse(iso + "T12:00:00Z") / 864e5 + 2440587.5;
  const n = Math.round(jd - 2451545.0 + 0.0008);
  const Js = n - lng / 360;
  const M = (357.5291 + 0.98560028 * Js) % 360;
  const C = 1.9148 * Math.sin(M * rad) + 0.02 * Math.sin(2 * M * rad) + 0.0003 * Math.sin(3 * M * rad);
  const L = (M + C + 180 + 102.9372) % 360;
  const Jt = 2451545 + Js + 0.0053 * Math.sin(M * rad) - 0.0069 * Math.sin(2 * L * rad);
  const dec = Math.asin(Math.sin(L * rad) * Math.sin(23.4397 * rad));
  const at = (h) => {
    const cosW = (Math.sin(h * rad) - Math.sin(lat * rad) * Math.sin(dec)) / (Math.cos(lat * rad) * Math.cos(dec));
    const w = Math.acos(Math.max(-1, Math.min(1, cosW))) / rad;
    const toDate = (j) => new Date((j - 2440587.5) * 864e5);
    return [toDate(Jt - w / 360), toDate(Jt + w / 360)];
  };
  const [rise, set] = at(-0.833);
  const [dawn, dusk] = at(-6);
  const dayMin = Math.round((set - rise) / 6e4);
  return { rise, set, dawn, dusk, noon: new Date((Jt - 2440587.5) * 864e5), length: `${Math.floor(dayMin / 60)}h ${dayMin % 60}m` };
}

/* ---------- Maps ---------- */
function mapLinks(placeKey) {
  const p = PLACES[placeKey];
  if (!p) return "";
  const q = encodeURIComponent(p.q);
  const geo = p.lat ? `geo:${p.lat},${p.lng}?q=${p.lat},${p.lng}(${encodeURIComponent(p.name)})` : `geo:0,0?q=${q}`;
  const web = `https://www.openstreetmap.org/search?query=${q}`;
  return `<a class="btn small ghost" href="${geo}">📍 Map</a><a class="btn small ghost" href="${web}" target="_blank" rel="noopener">OSM</a>`;
}

/* ---------- IndexedDB document store ---------- */
const DB = {
  _db: null,
  open() {
    if (this._db) return Promise.resolve(this._db);
    return new Promise((res, rej) => {
      const r = indexedDB.open("paris-trip", 1);
      r.onupgradeneeded = () => r.result.createObjectStore("docs", { keyPath: "id" });
      r.onsuccess = () => res((this._db = r.result));
      r.onerror = () => rej(r.error);
    });
  },
  async tx(mode, fn) {
    const db = await this.open();
    return new Promise((res, rej) => {
      const t = db.transaction("docs", mode);
      const store = t.objectStore("docs");
      let out;
      Promise.resolve(fn(store)).then((v) => (out = v));
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error);
    });
  },
  all() {
    return this.tx("readonly", (s) => new Promise((res) => { const r = s.getAll(); r.onsuccess = () => res(r.result); }));
  },
  put(doc) { return this.tx("readwrite", (s) => s.put(doc)); },
  del(id) { return this.tx("readwrite", (s) => s.delete(id)); },
  async get(id) {
    return this.tx("readonly", (s) => new Promise((res) => { const r = s.get(id); r.onsuccess = () => res(r.result); }));
  },
};
let DOCS = [];
async function loadDocs() {
  try { DOCS = (await DB.all()).sort((a, b) => a.added - b.added); } catch (e) { DOCS = []; console.warn(e); }
}
const catOf = (id) => DOC_CATS.find((c) => c.id === id) || DOC_CATS[DOC_CATS.length - 1];
const docsFor = (cat) => DOCS.filter((d) => d.cat === cat);

/* ---------- Small UI helpers ---------- */
function toast(msg, ms = 2400) {
  const t = document.createElement("div");
  t.className = "toast"; t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.remove(), ms);
}
const store = {
  get(k, d) { try { const v = localStorage.getItem(k); return v === null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};

/* ---------- Weather (Open-Meteo, cached) ---------- */
const WMO = {
  0: ["☀️", "Clear"], 1: ["🌤️", "Mostly clear"], 2: ["⛅", "Partly cloudy"], 3: ["☁️", "Cloudy"],
  45: ["🌫️", "Fog"], 48: ["🌫️", "Icy fog"], 51: ["🌦️", "Light drizzle"], 53: ["🌦️", "Drizzle"], 55: ["🌧️", "Heavy drizzle"],
  56: ["🌧️", "Freezing drizzle"], 57: ["🌧️", "Freezing drizzle"], 61: ["🌦️", "Light rain"], 63: ["🌧️", "Rain"], 65: ["🌧️", "Heavy rain"],
  66: ["🌧️", "Freezing rain"], 67: ["🌧️", "Freezing rain"], 71: ["🌨️", "Light snow"], 73: ["🌨️", "Snow"], 75: ["❄️", "Heavy snow"],
  77: ["🌨️", "Snow grains"], 80: ["🌦️", "Showers"], 81: ["🌧️", "Showers"], 82: ["⛈️", "Heavy showers"],
  85: ["🌨️", "Snow showers"], 86: ["❄️", "Snow showers"], 95: ["⛈️", "Thunderstorm"], 96: ["⛈️", "Thunderstorm"], 99: ["⛈️", "Thunderstorm"],
};
const wmo = (c) => WMO[c] || ["🌡️", "—"];

async function getWeather(force = false) {
  const cached = store.get("wx", null);
  const fresh = cached && Date.now() - cached.at < 60 * 60 * 1000;
  if (cached && fresh && !force) return cached;
  if (!navigator.onLine) return cached;
  const today = parisParts().date;
  // Forecast window: from today (or trip start) to trip end, max 16 days ahead.
  const startD = today > TRIP.start ? today : TRIP.start;
  const span = daysBetween(today, TRIP.end);
  const url = new URL("https://api.open-meteo.com/v1/forecast");
  url.search = new URLSearchParams({
    latitude: TRIP.lat, longitude: TRIP.lng, timezone: TRIP.tz,
    current: "temperature_2m,apparent_temperature,weather_code,wind_speed_10m",
    daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,wind_speed_10m_max,sunrise,sunset",
    hourly: "temperature_2m,precipitation_probability,weather_code",
    ...(span >= 0 && span <= 15 ? { start_date: startD <= TRIP.end ? startD : today, end_date: TRIP.end } : { forecast_days: 7 }),
  });
  try {
    const r = await fetch(url, { cache: "no-store" });
    if (!r.ok) throw new Error(r.status);
    const data = await r.json();
    const out = { at: Date.now(), data };
    store.set("wx", out);
    return out;
  } catch (e) {
    console.warn("weather", e);
    return cached;
  }
}

/* ---------- Currency (open.er-api.com, cached) ---------- */
async function getRates(force = false) {
  const cached = store.get("fx", null);
  if (cached && !force && Date.now() - cached.at < 12 * 3600 * 1000) return cached;
  if (!navigator.onLine) return cached || { at: 0, rates: FALLBACK_RATES, fallback: true };
  try {
    const r = await fetch("https://open.er-api.com/v6/latest/EUR", { cache: "no-store" });
    const j = await r.json();
    if (j.result !== "success") throw new Error("fx");
    const rates = {};
    CURRENCIES.forEach((c) => (rates[c.code] = j.rates[c.code]));
    const out = { at: Date.now(), rates, source: j.time_last_update_utc };
    store.set("fx", out);
    return out;
  } catch (e) {
    console.warn("fx", e);
    return cached || { at: 0, rates: FALLBACK_RATES, fallback: true };
  }
}

/* ---------- Views ---------- */
function itemState(day, item, idx, now) {
  if (now.date < day.date) return "";
  if (now.date > day.date) return "past";
  const start = toMin(item.time);
  const next = day.items[idx + 1] ? toMin(day.items[idx + 1].time) : start + 90;
  if (now.minutes >= next) return "past";
  if (now.minutes >= start) return "now";
  const firstFuture = day.items.findIndex((it) => toMin(it.time) > now.minutes);
  return firstFuture === idx ? "next" : "";
}

function altHTML(alt) {
  return `<details class="meal alt"><summary>🔀 ${esc(alt.title)}</summary>
    <ul class="timeline">${alt.steps.map(([t, title, note, q]) => `<li class="tl-item"><div class="tl-time">${t}</div><div>
      <div class="tl-title">${esc(title)}</div>${note ? `<div class="tl-note">${esc(note)}</div>` : ""}
      ${q ? `<div class="tl-actions"><a class="btn small ghost" href="geo:0,0?q=${encodeURIComponent(q)}">📍 Map</a></div>` : ""}</div></li>`).join("")}</ul></details>`;
}

function guideHTML(g) {
  return `<details class="meal"><summary>🧭 ${esc(g.title)}</summary>
    <ol class="guide">${g.steps.map(([t, n]) => `<li><b>${esc(t)}</b><div class="muted small">${esc(n)}</div></li>`).join("")}</ol>
    ${g.tips ? `<ul class="guide-tips">${g.tips.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : ""}</details>`;
}

function mealHTML(opts) {
  return `<details class="meal"><summary>🍽️ Suggestions (${opts.length})</summary>${opts.map((o) => `
    <div class="meal-opt"><div><b>${esc(o.name)}</b><div class="muted small">${esc(o.note)}</div></div>
    <a class="btn small ghost" href="geo:0,0?q=${encodeURIComponent(o.q)}">📍</a></div>`).join("")}
    <div class="muted small">Halal: look for an AVS / Achahada certificate at the door.</div></details>`;
}

function timelineHTML(day, now) {
  return `<ul class="timeline">${day.items.map((it, i) => {
    const st = itemState(day, it, i, now);
    const docBtn = it.doc && docsFor(it.doc).length
      ? `<button class="btn small gold" data-open-cat="${it.doc}">${catOf(it.doc).icon} Show ${esc(catOf(it.doc).label)}</button>` : "";
    const linkBtn = it.link ? `<a class="btn small ghost" href="${esc(it.link.url)}" target="_blank" rel="noopener">🔗 ${esc(it.link.label)}</a>` : "";
    const actions = [docBtn, linkBtn, it.place ? mapLinks(it.place) : ""].join("");
    return `<li class="tl-item ${st}">
      <div class="tl-time">${it.time}</div>
      <div>
        ${st === "now" ? '<div class="tag">Now</div>' : st === "next" ? '<div class="tag">Next</div>' : ""}
        <div class="tl-title">${esc(it.title)}</div>
        ${it.note ? `<div class="tl-note">${esc(it.note)}</div>` : ""}
        ${actions ? `<div class="tl-actions">${actions}</div>` : ""}
        ${it.guide && typeof GUIDES !== "undefined" && GUIDES[it.guide] ? guideHTML(GUIDES[it.guide]) : ""}
        ${it.meal && MEALS[it.meal] ? mealHTML(MEALS[it.meal]) : ""}
      </div></li>`;
  }).join("")}</ul>`;
}

function sunCard(iso) {
  const s = sunTimes(iso);
  return `<div class="card"><div class="grid4">
    <div><div class="muted small">Sunrise</div><b>🌅 ${fmtTime(s.rise)}</b></div>
    <div><div class="muted small">Sunset</div><b>🌇 ${fmtTime(s.set)}</b></div>
    <div><div class="muted small">Dark by</div><b>🌃 ${fmtTime(s.dusk)}</b></div>
    <div><div class="muted small">Daylight</div><b>${s.length}</b></div>
  </div></div>`;
}

async function renderToday(fromRoute = false) {
  const now = parisParts();
  const inTrip = now.date >= TRIP.start && now.date <= TRIP.end;
  let html = "";
  if (now.date < TRIP.start) {
    const d = daysBetween(now.date, TRIP.start);
    html += `<div class="card hero"><div class="muted">Paris starts in</div><div class="big">${d} day${d === 1 ? "" : "s"}</div>
      <div class="muted">${dayLabel(TRIP.start, { weekday: "long", day: "numeric", month: "long" })} – ${dayLabel(TRIP.end, { weekday: "long", day: "numeric", month: "long" })}</div></div>`;
    const todo = store.get("checklist", null);
    const items = todo || CHECKLIST_DEFAULT.map((t) => ({ t, done: false }));
    const left = items.filter((i) => !i.done).length;
    html += `<a class="card" href="#more" style="display:block;text-decoration:none"><div class="spread"><div><h3>Before you go</h3><div class="muted small">${left} of ${items.length} still to do</div></div><span class="pill">Checklist →</span></div></a>`;
    html += `<h2>First day · ${dayLabel(DAYS[0].date)}</h2>${sunCard(DAYS[0].date)}<div class="card">${timelineHTML(DAYS[0], now)}</div>`;
  } else if (inTrip) {
    const day = DAYS.find((d) => d.date === now.date);
    const idx = DAYS.indexOf(day);
    html += `<div class="card hero"><div class="muted">Day ${idx + 1} of ${DAYS.length} · ${dayLabel(day.date, { weekday: "long", day: "numeric", month: "long" })}</div>
      <div class="big">${esc(day.title)}</div><div id="today-wx" class="muted"></div></div>`;
    html += sunCard(day.date);
    html += `<div class="card">${timelineHTML(day, now)}${day.alt ? altHTML(day.alt) : ""}</div>`;
  } else {
    html += `<div class="card hero"><div class="big">Bon retour ! 👋</div><div class="muted">Hope Paris was wonderful.</div></div>`;
  }
  html += quickDocsHTML();
  view.innerHTML = html;
  if (inTrip && fromRoute) {
    const cur = view.querySelector(".tl-item.now, .tl-item.next");
    if (cur) cur.scrollIntoView({ block: "center" });
  }
  if (inTrip) {
    const w = await getWeather();
    const box = $("#today-wx");
    if (w && box) {
      const c = w.data.current;
      const di = w.data.daily.time.indexOf(now.date);
      const [ic, label] = wmo(c.weather_code);
      box.innerHTML = `${ic} ${Math.round(c.temperature_2m)}°C now (feels ${Math.round(c.apparent_temperature)}°) · ${label}` +
        (di >= 0 ? ` · ${Math.round(w.data.daily.temperature_2m_min[di])}° / ${Math.round(w.data.daily.temperature_2m_max[di])}° · rain ${w.data.daily.precipitation_probability_max[di] ?? "–"}%` : "");
    }
  }
}

function quickDocsHTML() {
  const key = ["visa", "passport", "flight", "hotel"];
  const have = key.filter((k) => docsFor(k).length);
  if (!have.length) {
    return `<a class="card" href="#docs" style="display:block;text-decoration:none"><h3>🎫 Add your documents</h3><div class="muted small">Visa, passports, flights, tickets – kept offline on this phone only.</div></a>`;
  }
  return `<h2>Quick documents</h2><div class="row">${have.map((k) => `<button class="btn ghost" data-open-cat="${k}">${catOf(k).icon} ${esc(catOf(k).label)}</button>`).join("")}</div>`;
}

function renderPlan() {
  const now = parisParts();
  view.innerHTML = `<h1>The plan</h1>` + DAYS.map((d, i) => `
    <div class="card" id="day-${d.date}">
      <div class="spread"><div><div class="tag">Day ${i + 1} · ${dayLabel(d.date)}</div><h3>${esc(d.title)}</h3></div>
      <span class="pill">🌇 ${fmtTime(sunTimes(d.date).set)}</span></div>
      ${timelineHTML(d, now)}
      ${d.alt ? altHTML(d.alt) : ""}
    </div>`).join("");
  const today = $(`#day-${now.date}`);
  if (today) today.scrollIntoView({ block: "start" });
}

async function renderDocs() {
  await loadDocs();
  const groups = DOC_CATS.map((c) => ({ c, list: docsFor(c.id) })).filter((g) => g.list.length);
  let est = "";
  try {
    if (navigator.storage?.estimate) {
      const e = await navigator.storage.estimate();
      const persisted = navigator.storage.persisted ? await navigator.storage.persisted() : false;
      est = `${(e.usage / 1048576).toFixed(1)} MB used · ${persisted ? "🔒 protected from auto-cleanup" : "⚠️ not yet protected"}`;
    }
  } catch {}
  view.innerHTML = `
    <h1>Documents</h1><div class="row" style="margin-bottom:8px">${SEL.on ? "" : `<button class="btn gold" id="add-btn">＋ Add</button><label class="btn ghost" style="margin:0;color:inherit">📦 Bulk import<input type="file" id="bulk-file" accept=".zip,application/zip,application/pdf,image/*" multiple hidden></label>`}${DOCS.length ? `<button class="btn ghost" id="sel-btn">${SEL.on ? "✕ Done" : "☑️ Select"}</button>` : ""}</div>
    <p class="muted small">Stored only on this phone (offline). Never uploaded – the GitHub page has no access to them. ${est}</p>
    ${groups.length ? groups.map((g) => `
      <div class="spread"><h2>${g.c.icon} ${esc(g.c.label)}</h2>${SEL.on ? `<button class="btn small ghost" data-selcat="${g.c.id}">${g.list.every((d) => SEL.ids.has(d.id)) ? "Clear" : "All"}</button>` : ""}</div>
      ${g.list.map((d) => `
        <div class="card doc ${SEL.on ? "selectable" : ""} ${SEL.ids.has(d.id) ? "picked" : ""}" ${SEL.on ? `data-pick="${d.id}"` : ""}>
          ${SEL.on ? `<input type="checkbox" class="pick" ${SEL.ids.has(d.id) ? "checked" : ""} tabindex="-1" aria-label="Select">` : ""}
          <div class="doc-thumb" data-open="${d.id}">${d.type.startsWith("image/") ? `<img alt="" data-thumb="${d.id}">` : "📄"}</div>
          <div class="doc-main" data-open="${d.id}">
            <div class="doc-name">${esc(d.label || d.name)}</div>
            <div class="muted small">${esc(d.name)} · ${(d.size / 1024).toFixed(0)} KB</div>
          </div>
          ${SEL.on ? "" : `<button class="btn small ghost" data-share="${d.id}" aria-label="Share">📤</button>
          <button class="btn small ghost" data-del="${d.id}" aria-label="Delete">🗑️</button>`}
        </div>`).join("")}`).join("")
    : `<div class="card empty">No documents yet.<br><b>📦 Bulk import</b> a .zip prepared on your laptop (one folder per category: visa, passport, flight, hotel, eiffel, cruise, louvre, arc, notredame, insurance, esim) – or tap <b>＋ Add</b> for single files.</div>`}
    ${SEL.on ? "" : `<h2>Backup</h2>
    <div class="card">
      <p class="small muted">Export everything to one file (save it to your phone storage) – handy if you ever reinstall the browser.</p>
      <div class="row"><button class="btn ghost" id="export-btn">⬇️ Export backup</button>
      <label class="btn ghost" style="margin:0;color:inherit">⬆️ Import backup<input type="file" id="import-file" accept="application/json,.json" hidden></label></div>
    </div>`}`;
  renderSelBar();
  // thumbnails
  view.querySelectorAll("img[data-thumb]").forEach((img) => {
    const d = DOCS.find((x) => x.id === img.dataset.thumb);
    if (d) { img.src = URL.createObjectURL(d.blob); img.onload = () => URL.revokeObjectURL(img.src); }
  });
  if ($("#sel-btn")) $("#sel-btn").onclick = () => { SEL.on = !SEL.on; SEL.ids.clear(); renderDocs(); };
  if (SEL.on) return;
  $("#add-btn").onclick = openAddDoc;
  $("#bulk-file").onchange = (e) => bulkImport(e.target.files);
  $("#export-btn").onclick = exportBackup;
  $("#import-file").onchange = (e) => importBackup(e.target.files[0]);
}

/* ---------- Multi-select (Docs) ---------- */
const SEL = { on: false, ids: new Set() };
function renderSelBar() {
  let bar = $("#selbar");
  const show = SEL.on && (location.hash || "#today") === "#docs";
  if (!show) { if (bar) bar.remove(); return; }
  if (!bar) { bar = document.createElement("div"); bar.id = "selbar"; bar.className = "selbar"; document.body.appendChild(bar); }
  const n = SEL.ids.size;
  bar.innerHTML = `<span><b>${n}</b> selected</span>
    <button class="btn small ghost" id="sel-all">${n === DOCS.length ? "None" : "All"}</button>
    <button class="btn small gold" id="sel-share" ${n ? "" : "disabled"}>📤 Share</button>
    <button class="btn small danger" id="sel-del" ${n ? "" : "disabled"}>🗑️</button>`;
  $("#sel-all").onclick = () => { if (SEL.ids.size === DOCS.length) SEL.ids.clear(); else DOCS.forEach((d) => SEL.ids.add(d.id)); renderDocs(); };
  $("#sel-share").onclick = () => shareMany([...SEL.ids]);
  $("#sel-del").onclick = async () => {
    const ids = [...SEL.ids];
    if (!ids.length || !confirm(`Delete ${ids.length} document${ids.length > 1 ? "s" : ""} from this phone? This can't be undone (unless you have a backup).`)) return;
    for (const id of ids) await DB.del(id);
    SEL.ids.clear(); SEL.on = false; toast(`Deleted ${ids.length}`); route();
  };
}
async function shareMany(ids) {
  const docs = ids.map((id) => DOCS.find((d) => d.id === id)).filter(Boolean);
  if (!docs.length) return;
  const files = docs.map((d) => new File([d.blob], d.name, { type: d.type }));
  if (navigator.canShare && navigator.canShare({ files })) {
    try { await navigator.share({ files, title: `${files.length} documents` }); }
    catch (e) { if (e.name !== "AbortError") toast("Couldn't share: " + e.message, 3500); }
    return;
  }
  // Fallback: save each file
  docs.forEach((d, i) => setTimeout(() => {
    const a = document.createElement("a"); a.href = URL.createObjectURL(d.blob); a.download = d.name; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  }, i * 300));
  toast("Sharing several files isn't supported here – files saved instead", 3500);
}

function openAddDoc() {
  const dlg = $("#adddoc");
  $("#add-cat").innerHTML = DOC_CATS.map((c) => `<option value="${c.id}">${c.icon} ${esc(c.label)}</option>`).join("");
  $("#adddoc-form").reset();
  dlg.showModal();
}
$("#adddoc").addEventListener("close", async () => {
  const dlg = $("#adddoc");
  if (dlg.returnValue !== "ok") return;
  const files = [...$("#add-files").files];
  const cat = $("#add-cat").value;
  const label = $("#add-label").value.trim();
  if (!files.length) return;
  for (const [i, f] of files.entries()) {
    await DB.put({
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + i),
      cat, label: label ? (files.length > 1 ? `${label} (${i + 1})` : label) : "",
      name: f.name, type: f.type || "application/octet-stream", size: f.size, added: Date.now() + i, blob: f,
    });
  }
  try { if (navigator.storage?.persist) await navigator.storage.persist(); } catch {}
  toast(`Saved ${files.length} file${files.length > 1 ? "s" : ""}`);
  route();
});

/* ---------- Bulk import: a .zip (folders = categories) or many files at once ---------- */
const CAT_WORDS = [ // specific first, generic (flight/hotel) last
  ["visa", ["visa", "schengen"]],
  ["passport", ["passport", "passports", "pasaport", "jawaz"]],
  ["eiffel", ["eiffel", "toureiffel"]],
  ["cruise", ["cruise", "bateaux", "vedettes", "seine", "boat"]],
  ["louvre", ["louvre"]],
  ["arc", ["arc", "triomphe"]],
  ["notredame", ["notre", "notredame"]],
  ["insurance", ["insurance", "assurance", "tameen"]],
  ["esim", ["esim", "sim", "orange"]],
  ["flight", ["flight", "flights", "boarding", "airline", "eticket", "saudia", "flynas", "itinerary"]],
  ["hotel", ["hotel", "apartment", "maison", "booking", "reservation", "accommodation"]],
];
function guessCat(path) {
  const p = path.toLowerCase().replace(/\\/g, "/");
  const parts = p.split("/");
  // Folder names win over file names; check from the closest folder outward, then the file name.
  const candidates = [...parts.slice(0, -1).reverse(), parts[parts.length - 1]];
  for (const part of candidates) {
    const direct = DOC_CATS.find((c) => part === c.id);
    if (direct) return direct.id;
    for (const [id, words] of CAT_WORDS) if (words.some((w) => part.split(/[^a-z0-9]+/).includes(w) || part.includes(w) && w.length > 4)) return id;
  }
  return "other";
}
const MIME = { pdf: "application/pdf", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", heic: "image/heic", gif: "image/gif" };
const extOf = (n) => (n.split(".").pop() || "").toLowerCase();

async function unzip(file) {
  const buf = new Uint8Array(await file.arrayBuffer());
  const dv = new DataView(buf.buffer);
  let eocd = -1;
  for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
  if (eocd < 0) throw new Error("Not a valid zip file");
  const count = dv.getUint16(eocd + 10, true);
  let p = dv.getUint32(eocd + 16, true);
  const out = [];
  const dec = new TextDecoder();
  for (let n = 0; n < count; n++) {
    if (dv.getUint32(p, true) !== 0x02014b50) break;
    const flags = dv.getUint16(p + 8, true), method = dv.getUint16(p + 10, true);
    const csize = dv.getUint32(p + 20, true);
    const nlen = dv.getUint16(p + 28, true), xlen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true);
    const local = dv.getUint32(p + 42, true);
    const nameBytes = buf.subarray(p + 46, p + 46 + nlen);
    const name = dec.decode(nameBytes).replace(/\\/g, "/"); // PowerShell zips use backslashes
    p += 46 + nlen + xlen + clen;
    if (name.endsWith("/") || name.includes("__MACOSX") || name.split("/").pop().startsWith(".")) continue;
    const lstart = local + 30 + dv.getUint16(local + 26, true) + dv.getUint16(local + 28, true);
    const data = buf.subarray(lstart, lstart + csize);
    let bytes;
    if (method === 0) bytes = data;
    else if (method === 8) bytes = new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer());
    else continue;
    out.push({ path: name, blob: new Blob([bytes], { type: MIME[extOf(name)] || "application/octet-stream" }) });
  }
  return out;
}

async function bulkImport(fileList) {
  const files = [...fileList];
  if (!files.length) return;
  let entries = [];
  try {
    for (const f of files) {
      if (extOf(f.name) === "zip" || f.type.includes("zip")) entries.push(...(await unzip(f)));
      else entries.push({ path: f.webkitRelativePath || f.name, blob: f });
    }
  } catch (e) { return toast("Import failed: " + e.message, 4000); }
  entries = entries.filter((e) => MIME[extOf(e.path)]);
  if (!entries.length) return toast("No PDFs or photos found", 3000);
  const existing = new Set(DOCS.map((d) => d.name + "|" + d.size));
  let added = 0, skipped = 0;
  const counts = {};
  for (const [i, e] of entries.entries()) {
    const name = e.path.split("/").pop();
    if (existing.has(name + "|" + e.blob.size)) { skipped++; continue; }
    const cat = guessCat(e.path);
    counts[cat] = (counts[cat] || 0) + 1;
    await DB.put({
      id: crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + i),
      cat, label: name.replace(/\.[^.]+$/, "").replace(/[_-]+/g, " "),
      name, type: e.blob.type, size: e.blob.size, added: Date.now() + i, blob: e.blob,
    });
    added++;
  }
  try { if (navigator.storage?.persist) await navigator.storage.persist(); } catch {}
  const summary = Object.entries(counts).map(([c, n]) => `${catOf(c).icon}${n}`).join(" ");
  toast(`Imported ${added}${skipped ? `, skipped ${skipped} duplicate${skipped > 1 ? "s" : ""}` : ""} ${summary}`, 4500);
  route();
}

/* Viewer */
let pdfjsReady = null;
function loadPdfJs() {
  if (pdfjsReady) return pdfjsReady;
  pdfjsReady = new Promise((res, rej) => {
    const s = document.createElement("script");
    s.src = "vendor/pdf.min.js";
    s.onload = () => { window.pdfjsLib.GlobalWorkerOptions.workerSrc = "vendor/pdf.worker.min.js"; res(window.pdfjsLib); };
    s.onerror = () => { pdfjsReady = null; rej(new Error("pdf.js failed to load")); };
    document.head.appendChild(s);
  });
  return pdfjsReady;
}

async function shareDoc(dOrId) {
  const d = typeof dOrId === "string" ? (DOCS.find((x) => x.id === dOrId) || (await DB.get(dOrId))) : dOrId;
  if (!d) return;
  const file = new File([d.blob], d.name, { type: d.type });
  if (navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: d.label || d.name }); }
    catch (e) { if (e.name !== "AbortError") toast("Couldn't share: " + e.message); }
    return;
  }
  // Fallback (desktop browsers etc.): save the file so it can be sent from there.
  const a = document.createElement("a");
  a.href = URL.createObjectURL(d.blob); a.download = d.name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  toast("Sharing not supported here – file saved instead");
}

async function openDoc(id) {
  const d = DOCS.find((x) => x.id === id) || (await DB.get(id));
  if (!d) return;
  const dlg = $("#viewer");
  const body = $("#viewer-body");
  $("#viewer-title").textContent = d.label || d.name;
  body.innerHTML = '<p class="muted">Loading…</p>';
  const shareBtn = $("#viewer-share");
  shareBtn.hidden = false;
  shareBtn.onclick = () => shareDoc(d);
  dlg.showModal();
  if (d.type.startsWith("image/")) {
    const url = URL.createObjectURL(d.blob);
    body.innerHTML = `<img alt="${esc(d.name)}" src="${url}">`;
  } else if (d.type === "application/pdf" || d.name.toLowerCase().endsWith(".pdf")) {
    try {
      const pdfjs = await loadPdfJs();
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(await d.blob.arrayBuffer()) }).promise;
      body.innerHTML = "";
      const width = Math.min(body.clientWidth - 16, 900);
      for (let p = 1; p <= pdf.numPages; p++) {
        const page = await pdf.getPage(p);
        const base = page.getViewport({ scale: 1 });
        const scale = (width / base.width) * Math.min(window.devicePixelRatio || 1, 3);
        const vp = page.getViewport({ scale });
        const canvas = document.createElement("canvas");
        canvas.width = vp.width; canvas.height = vp.height;
        canvas.style.width = width + "px";
        body.appendChild(canvas);
        await page.render({ canvasContext: canvas.getContext("2d"), viewport: vp }).promise;
      }
    } catch (e) {
      console.warn(e);
      body.innerHTML = `<p>Couldn't render this PDF here.</p><p><a class="btn" href="${URL.createObjectURL(d.blob)}" download="${esc(d.name)}">Open / save the file</a></p>`;
    }
  } else {
    body.innerHTML = `<p><a class="btn" href="${URL.createObjectURL(d.blob)}" download="${esc(d.name)}">Open / save the file</a></p>`;
  }
}
$("#viewer").addEventListener("click", (e) => { if (e.target.closest("[data-close]")) $("#viewer").close(); });
$("#viewer").addEventListener("close", () => { $("#viewer-body").innerHTML = ""; });

async function openCat(cat) {
  const list = docsFor(cat);
  if (list.length === 1) return openDoc(list[0].id);
  location.hash = "#docs";
}

/* Backup */
const blobToDataURL = (b) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(b); });
async function exportBackup() {
  await loadDocs();
  const items = await Promise.all(DOCS.map(async (d) => ({ ...d, blob: undefined, data: await blobToDataURL(d.blob) })));
  const blob = new Blob([JSON.stringify({ app: "paris-trip", v: 1, at: new Date().toISOString(), checklist: store.get("checklist", null), docs: items })], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `paris-trip-backup-${parisParts().date}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
async function importBackup(file) {
  if (!file) return;
  try {
    const j = JSON.parse(await file.text());
    if (j.app !== "paris-trip") throw new Error("Not a Paris trip backup");
    for (const d of j.docs || []) {
      const blob = await (await fetch(d.data)).blob();
      const { data, ...rest } = d;
      await DB.put({ ...rest, blob });
    }
    if (j.checklist) store.set("checklist", j.checklist);
    toast(`Restored ${j.docs?.length || 0} documents`);
    route();
  } catch (e) { toast("Import failed: " + e.message); }
}

async function renderWeather(force = false) {
  view.innerHTML = `<div class="spread"><h1>Weather & sun</h1><button class="btn small ghost" id="wx-refresh">↻ Refresh</button></div><div id="wx">Loading…</div>`;
  $("#wx-refresh").onclick = () => renderWeather(true);
  const w = await getWeather(force);
  const box = $("#wx");
  const sunOnly = DAYS.map((d) => d.date);
  let html = "";
  if (w) {
    const D = w.data.daily, H = w.data.hourly, C = w.data.current;
    const [ic, lab] = wmo(C.weather_code);
    html += `<div class="card hero"><div class="muted">Paris now</div><div class="row"><span class="wx-icon">${ic}</span><span class="big">${Math.round(C.temperature_2m)}°C</span></div>
      <div class="muted">${lab} · feels ${Math.round(C.apparent_temperature)}° · wind ${Math.round(C.wind_speed_10m)} km/h</div></div>`;
    const tripDays = D.time.filter((t) => t >= TRIP.start && t <= TRIP.end);
    if (!tripDays.length) html += `<div class="card muted small">The forecast for your trip dates appears within 16 days of travel. Showing the coming week in Paris instead.</div>`;
    const showDays = tripDays.length ? tripDays : D.time;
    html += showDays.map((t) => {
      const i = D.time.indexOf(t);
      const [dic, dlab] = wmo(D.weather_code[i]);
      const s = sunTimes(t);
      const hours = H.time.map((ht, hi) => ({ ht, hi })).filter((x) => x.ht.startsWith(t) && +x.ht.slice(11, 13) >= 8 && +x.ht.slice(11, 13) <= 21 && +x.ht.slice(11, 13) % 2 === 0);
      return `<div class="card">
        <div class="wx-day"><div><div class="tag">${dayLabel(t)}${DAYS.find((d) => d.date === t) ? " · " + esc(DAYS.find((d) => d.date === t).title) : ""}</div>
          <div>${dlab} · rain ${D.precipitation_probability_max[i] ?? "–"}% · wind ${Math.round(D.wind_speed_10m_max[i])} km/h</div>
          <div class="muted small">🌅 ${fmtTime(s.rise)} · 🌇 ${fmtTime(s.set)} · dark ${fmtTime(s.dusk)}</div></div>
          <div style="text-align:right"><div class="wx-icon">${dic}</div><div class="wx-temp">${Math.round(D.temperature_2m_max[i])}°<span class="muted" style="font-size:16px"> / ${Math.round(D.temperature_2m_min[i])}°</span></div></div>
        </div>
        ${hours.length ? `<div class="hours" style="margin-top:10px">${hours.map(({ ht, hi }) => `<div class="hour">${ht.slice(11, 16)}<b>${wmo(H.weather_code[hi])[0]}</b>${Math.round(H.temperature_2m[hi])}°<div class="muted">${H.precipitation_probability[hi] ?? 0}%</div></div>`).join("")}</div>` : ""}
      </div>`;
    }).join("");
    html += `<p class="muted small">Updated ${new Date(w.at).toLocaleString("en-GB", { timeZone: TRIP.tz, dateStyle: "short", timeStyle: "short" })} Paris time · Open-Meteo${navigator.onLine ? "" : " · offline (cached)"}</p>`;
  } else {
    html += `<div class="card muted">No weather yet – connect once and it will be cached for offline use.</div>`;
  }
  html += `<h2>Sun times (work offline)</h2>` + sunOnly.map((t) => {
    const s = sunTimes(t);
    return `<div class="card spread"><b>${dayLabel(t)}</b><span>🌅 ${fmtTime(s.rise)} · 🌇 ${fmtTime(s.set)} · 🌃 ${fmtTime(s.dusk)}</span></div>`;
  }).join("");
  html += `<p class="muted small">🗼 The Eiffel Tower sparkles for 5 minutes on the hour after dark.</p>`;
  box.innerHTML = html;
}

async function renderMore() {
  const list = store.get("checklist", null) || CHECKLIST_DEFAULT.map((t) => ({ t, done: false }));
  view.innerHTML = `
    <h1>More</h1>
    <h2>💱 Currency</h2>
    <div class="card" id="fx">
      ${CURRENCIES.map((c) => `<div class="fx-row"><span class="fx-code">${c.flag} ${c.code}</span><input inputmode="decimal" data-cur="${c.code}" aria-label="${c.name}"></div>`).join("")}
      <div class="spread"><span class="muted small" id="fx-src">Loading rates…</span><button class="btn small ghost" id="fx-refresh">↻</button></div>
    </div>

    <h2>✅ Checklist</h2>
    <div class="card" id="check">
      ${list.map((x, i) => `<label class="check ${x.done ? "done" : ""}"><input type="checkbox" data-i="${i}" ${x.done ? "checked" : ""}><span>${esc(x.t)}</span></label>`).join("")}
      <form id="check-add" class="row" style="margin-top:8px"><input id="check-new" placeholder="Add item…" style="flex:1;margin:0"><button class="btn small">Add</button></form>
    </div>

    <h2>🏠 Apartment</h2>
    <div class="card">
      <h3>${esc(TRIP.home.name)}</h3>
      <div>${esc(TRIP.home.address)}</div>
      <div class="muted small" style="margin:6px 0">${esc(TRIP.home.notes)}</div>
      <div class="row"><a class="btn small" href="tel:${TRIP.home.phone}">📞 ${TRIP.home.phoneLabel}</a>
      <a class="btn small ghost" href="mailto:${TRIP.home.email}">✉️ Email</a>${mapLinks("home")}</div>
    </div>

    <h2>🛒 Food shopping</h2>
    <div class="card small">
      <p><b>🧀 Halal check on cheese labels</b> (ingredients / "ingrédients"):</p>
      <ul class="guide-tips" style="color:inherit;font-size:14px">
        <li>✅ <b>coagulant microbien</b>, <b>enzyme coagulante d'origine microbienne</b>, <b>présure végétale</b> → microbial / vegetable</li>
        <li>⚠️ <b>présure</b> alone → animal rennet</li>
        <li>✅ Usually rennet-free: <b>mascarpone</b>, <b>brousse</b>, many <b>fromage frais</b> / <b>chèvre frais</b> (check the label)</li>
        <li>Aged AOP cheeses (Comté, Beaufort, Roquefort, Cantal) are made with calf rennet</li>
        <li>No need to ask: kosher shops (K Market, Kasher Shop – 16e/17e, closed Fri pm & Sat) or Turkish grocers (Faubourg-Saint-Denis) with a halal logo</li>
      </ul>
      <p><b>🍞 Wholegrain bread words</b></p>
      <ul class="guide-tips" style="color:inherit;font-size:14px">
        <li><b>Pain complet</b> = wholewheat · <b>pain intégral</b> = 100% whole grain</li>
        <li><b>Pain de seigle</b> = rye (≥65% rye) – not "au seigle" (only 10%)</li>
        <li>Higher flour "T" = more whole: T150 whole, T80 semi (Poilâne), T55/65 white</li>
        <li>Say: <i>"Vous avez du pain complet au levain ? Tranché, s'il vous plaît."</i></li>
      </ul>
      <p><b>Shops near the apartment</b></p>
      ${SHOPS.map((x) => `<div class="spread" style="padding:6px 0;border-bottom:1px dashed var(--line)"><div><b>${esc(x.name)}</b><div class="muted small">${esc(x.note)}</div></div><a class="btn small ghost" href="geo:0,0?q=${encodeURIComponent(x.q)}">📍</a></div>`).join("")}
    </div>

    <h2>🎁 Surprises & hidden gems</h2>
    <div class="card small">
      ${((x) => `${x.map((g) => `<div class="spread" style="padding:7px 0;border-bottom:1px dashed var(--line);align-items:flex-start"><div><b>${esc(g.name)}</b><div class="muted small">${esc(g.note)}</div></div><a class="btn small ghost" style="flex:none" href="geo:0,0?q=${encodeURIComponent(g.q)}">📍</a></div>`).join("")}`)(GEMS)}
      <p style="margin-top:10px"><b>☕ Hot chocolate for kids</b></p>
      <ul class="guide-tips" style="color:inherit;font-size:14px">${COCOA_TIPS.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>
    </div>

    <h2>🧸 Toy shops</h2>
    <div class="card small">${TOYS.map((g) => `<div class="spread" style="padding:7px 0;border-bottom:1px dashed var(--line);align-items:flex-start"><div><b>${esc(g.name)}</b><div class="muted small">${esc(g.note)}</div></div><a class="btn small ghost" style="flex:none" href="geo:0,0?q=${encodeURIComponent(g.q)}">📍</a></div>`).join("")}</div>

    <div class="card small"><b>🧱 Lego-like / German & French brands</b><ul style="margin:6px 0 0;padding-left:18px">${TOY_TIPS.map((t)=>`<li>${esc(t)}</li>`).join("")}</ul></div>

    <h2>🎁 Souvenirs</h2>
    <div class="card small">${SOUVENIRS.map((g) => `<div class="spread" style="padding:7px 0;border-bottom:1px dashed var(--line);align-items:flex-start"><div><b>${esc(g.name)}</b><div class="muted small">${esc(g.note)}</div></div>${g.q ? `<a class="btn small ghost" style="flex:none" href="geo:0,0?q=${encodeURIComponent(g.q)}">📍</a>` : ""}</div>`).join("")}
      <b style="display:block;margin-top:10px">Fair prices</b>
      <table style="width:100%;margin-top:4px">${SOUVENIR_PRICES.map(([k,v])=>`<tr><td>${esc(k)}</td><td style="text-align:right">${esc(v)}</td></tr>`).join("")}</table>
    </div>

    <h2>🧴 Skincare (French pharmacy creams)</h2>
    <div class="card small">
      <p class="muted">La Roche-Posay, Avène, Bioderma, Nuxe, Caudalie – much cheaper than at home. Spend €100+ in one shop → ask for the <b>détaxe</b> form (bring passport).</p>
      ${((x) => `${x.map((g) => `<div class="spread" style="padding:7px 0;border-bottom:1px dashed var(--line);align-items:flex-start"><div><b>${esc(g.name)}</b><div class="muted small">${esc(g.note)}</div></div><a class="btn small ghost" style="flex:none" href="geo:0,0?q=${encodeURIComponent(g.q)}">📍</a></div>`).join("")}`)(SKINCARE)}
    </div>

    <h2>💊 Pharmacies & hospitals</h2>
    <div class="card small">
      <p class="muted">Pharmacy = green cross. Emergency: call <b>15</b> (medical) or <b>112</b>. Sunday / night pharmacy on duty: <b>monpharmacien-idf.fr</b> or call <b>3237</b>.</p>
      ${HEALTH.map((x) => `<div class="spread" style="padding:7px 0;border-bottom:1px dashed var(--line);align-items:flex-start"><div><b>${esc(x.name)}</b><div class="muted small">${esc(x.note)}</div></div>
        <div class="row" style="flex:none;gap:6px">${x.tel ? `<a class="btn small ghost" href="tel:${x.tel}">📞</a>` : ""}<a class="btn small ghost" href="geo:0,0?q=${encodeURIComponent(x.q)}">📍</a></div></div>`).join("")}
    </div>

    <h2>🆘 Emergency</h2>
    <div class="card">
      ${EMERGENCY.map((e) => `<div class="spread" style="padding:6px 0"><span>${esc(e.label)}</span><a class="btn small danger" href="tel:${e.number}">📞 ${e.number}</a></div>`).join("")}
      <div style="padding:6px 0"><b>Saudi Embassy, Paris</b><div class="small">92 rue de Courcelles, 75008 · fremb@mofa.gov.sa</div>
      <div class="row" style="margin-top:6px"><a class="btn small ghost" href="tel:+33146794000">📞 +33 1 46 79 40 00</a>${mapLinks("embassy")}</div>
      <div class="muted small">Number from embassy directories – confirm before you need it.</div></div>
      <div class="muted small">Pharmacies: green cross sign. Lost passport → police report (commissariat), then the embassy.</div>
    </div>

    <h2>🚇 Metro tickets</h2>
    <div class="card small">
      <p><b>Rule:</b> every person needs their <b>own Navigo Easy card</b> (€2) and taps it at the gate – one card can't be used for two people. Each card is <b>loaded separately</b>, and a card holds either full-fare or child tickets, never both.</p>
      <table class="fare"><tr><th>Card</th><th>Load</th><th>Cost</th></tr>
        <tr><td>Dad · Mum · 12-yr-old (3 cards)</td><td>6 × full metro ticket</td><td>3 × (€2 + €15.30)</td></tr>
        <tr><td>9-yr-old · 5-yr-old (2 cards)</td><td>6 × child metro ticket</td><td>2 × (€2 + €7.80)</td></tr>
        <tr><td colspan="2"><b>Total for the family</b></td><td><b>≈ €71.50</b></td></tr></table>
      <p>Metro ticket €2.55 full / €1.30 child (4–9). Bus/tram is a different ticket (€2.05 / €1.05) – only buy if you'll use buses. Funicular = metro ticket.</p>
      <p><b>At the machine (École Militaire, Wed):</b> 1) choose English → 2) buy a Navigo Easy card (or get them at the ticket desk if staffed – easier for 5) → 3) put a card on the reader → <i>Load / Recharger</i> → <i>Ticket Métro-Train-RER</i> → full or <b>reduced</b> → quantity 6 → pay by card → 4) take the card off, <b>repeat for the next card</b>.</p>
      <p><b>Tip:</b> mark the two child cards (sticker or marker) so they don't get mixed up, and keep the kids' passport photos in Docs in case an inspector asks about the child fare. Top up any card at any machine later.</p>
      <p><b>📱 Your Pixel (GrapheneOS):</b> phone tickets aren't supported on Pixel phones → use the cards.<br>
      <b>📱 Wife's iPhone:</b> Wallet → <b>＋</b> → Transit card → <b>Navigo</b> → buy with Apple Pay (her trips only) – then she doesn't need a plastic card.</p>
      <p><b>5 people + luggage</b> → <b>Uber Van</b> or <b>G7 Van</b>; normal taxis take 4. <b>Home stations:</b> École Militaire / La Tour-Maubourg (line 8).</p>
    </div>

    <h2>📱 Useful apps</h2>
    <div class="card">
      ${APPS.map((x, i) => `<div class="spread" style="padding:8px 0;border-bottom:1px dashed var(--line);align-items:flex-start">
        <div><b>${i + 1}. ${esc(x.name)}</b><div class="muted small">${esc(x.why)}</div></div>
        <div class="row" style="flex:none;gap:6px">
          <a class="btn small ghost" href="https://play.google.com/store/search?q=${encodeURIComponent(x.q)}&c=apps" target="_blank" rel="noopener" title="Android">▶ Play</a>
          <a class="btn small ghost" href="https://apps.apple.com/search?term=${encodeURIComponent(x.q)}" target="_blank" rel="noopener" title="iPhone"> iPhone</a>
        </div></div>`).join("")}
      <div class="muted small" style="margin-top:6px">Install & sign in at home on Wi-Fi. On GrapheneOS, Uber / G7 work best with sandboxed Google Play installed.</div>
    </div>

    <h2>🗣️ French phrases</h2>
    <div class="card">${PHRASES.map(([fr, say, en], i) => `<div class="phrase"><div><div class="fr">${esc(fr)}</div><div class="muted small">${esc(say)} · ${esc(en)}</div></div><button class="btn small ghost" data-say="${i}" aria-label="Speak">🔊</button></div>`).join("")}</div>

    <h2>🔌 Plugs</h2>
    <div class="card small">France uses <b>Type E/F</b> (two round pins), 230 V. Saudi Type G plugs need a <b>UK→EU adapter</b>; no voltage converter needed.</div>

    <p class="muted small" style="text-align:center;margin-top:20px">Works offline · your documents never leave this phone<br><button class="btn small ghost" id="update-btn" style="margin-top:8px">Check for app update</button></p>`;

  // Checklist
  const save = (l) => store.set("checklist", l);
  view.querySelectorAll("#check input[type=checkbox]").forEach((cb) => (cb.onchange = () => {
    list[+cb.dataset.i].done = cb.checked; save(list); cb.closest(".check").classList.toggle("done", cb.checked);
  }));
  $("#check-add").onsubmit = (e) => { e.preventDefault(); const v = $("#check-new").value.trim(); if (!v) return; list.push({ t: v, done: false }); save(list); renderMore(); };

  // Phrases
  view.querySelectorAll("[data-say]").forEach((b) => (b.onclick = () => {
    if (!("speechSynthesis" in window)) return toast("Speech not available on this phone");
    const u = new SpeechSynthesisUtterance(PHRASES[+b.dataset.say][0]);
    u.lang = "fr-FR"; u.rate = 0.85;
    const v = speechSynthesis.getVoices().find((x) => x.lang?.startsWith("fr"));
    if (v) u.voice = v; else if (!speechSynthesis.getVoices().length) toast("No French voice installed – showing pronunciation only");
    speechSynthesis.cancel(); speechSynthesis.speak(u);
  }));

  // Currency
  const inputs = [...view.querySelectorAll("#fx input")];
  let fx = await getRates();
  const fmt = (n) => (Math.abs(n) >= 100 ? n.toFixed(0) : n.toFixed(2));
  const recalc = (src) => {
    const v = parseFloat(String(src.value).replace(",", "."));
    if (isNaN(v)) { inputs.forEach((i) => i !== src && (i.value = "")); return; }
    const eur = v / fx.rates[src.dataset.cur];
    inputs.forEach((i) => { if (i !== src) i.value = fmt(eur * fx.rates[i.dataset.cur]); });
    store.set("fx-last", { cur: src.dataset.cur, v: src.value });
  };
  const showSrc = () => {
    $("#fx-src").textContent = fx.fallback ? "Approximate rates (offline) – connect to update"
      : `Rates ${new Date(fx.at).toLocaleDateString("en-GB")} · 1 € = ${fx.rates.SAR.toFixed(2)} SAR`;
  };
  inputs.forEach((i) => (i.oninput = () => recalc(i)));
  const last = store.get("fx-last", { cur: "EUR", v: "10" });
  const startInput = inputs.find((i) => i.dataset.cur === last.cur) || inputs[0];
  startInput.value = last.v; recalc(startInput); showSrc();
  $("#fx-refresh").onclick = async () => { fx = await getRates(true); showSrc(); recalc(inputs.find((i) => i.value) || inputs[0]); };

  $("#update-btn").onclick = async () => {
    const reg = await navigator.serviceWorker?.getRegistration();
    if (!reg) return toast("Offline support not active");
    await reg.update(); toast("Checked – reopen the app to apply any update");
  };
}

/* ---------- Expenses (kept only on this phone, localStorage "expenses") ---------- */
const EXP_CATS = [
  { id: "flight", icon: "✈️", label: "Flights" },
  { id: "visa", icon: "🛂", label: "Visa" },
  { id: "stay", icon: "🏠", label: "Accommodation" },
  { id: "tickets", icon: "🎟️", label: "Tickets & tours" },
  { id: "transport", icon: "🚕", label: "Transport" },
  { id: "food", icon: "🍽️", label: "Food & cafés" },
  { id: "groceries", icon: "🛒", label: "Groceries" },
  { id: "shopping", icon: "🎁", label: "Shopping & gifts" },
  { id: "pharmacy", icon: "💊", label: "Pharmacy & skincare" },
  { id: "phone", icon: "📱", label: "eSIM & phone" },
  { id: "insurance", icon: "🛡️", label: "Insurance" },
  { id: "other", icon: "📦", label: "Other" },
];
const expCat = (id) => EXP_CATS.find((c) => c.id === id) || EXP_CATS[EXP_CATS.length - 1];
const EXP = {
  all() { return store.get("expenses", []); },
  save(list) { store.set("expenses", list); },
};
const parseAmt = (s) => { const n = parseFloat(String(s).replace(/\s/g, "").replace(",", ".")); return isFinite(n) ? n : NaN; };
const money = (v, cur = "EUR", whole = false) => {
  const digits = whole || cur === "TRY" || cur === "MAD" ? 0 : 2;
  return new Intl.NumberFormat("en-GB", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(v) + " " + (cur === "EUR" ? "€" : cur);
};
let EXP_EDIT = null;

async function renderSpend() {
  const fx = await getRates();
  const sar = fx.rates.SAR || FALLBACK_RATES.SAR;
  const list = EXP.all().sort((x, y) => (y.date + (y.t || 0)).localeCompare(x.date + (x.t || 0)) || (y.t || 0) - (x.t || 0));
  const sum = (arr) => arr.reduce((s, e) => s + e.eur, 0);
  const total = sum(list);
  const before = sum(list.filter((e) => e.date < TRIP.start));
  const during = total - before;
  const cash = sum(list.filter((e) => e.pay === "cash"));

  const byCat = EXP_CATS.map((c) => ({ c, v: sum(list.filter((e) => e.cat === c.id)) })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v);
  const max = byCat[0]?.v || 1;

  const groups = new Map();
  list.forEach((e) => {
    const k = e.date < TRIP.start ? "before" : e.date;
    if (!groups.has(k)) groups.set(k, []);
    groups.get(k).push(e);
  });
  const keys = [...groups.keys()].sort((x, y) => (x === "before" ? 1 : y === "before" ? -1 : y.localeCompare(x)));

  const row = (e) => {
    const c = expCat(e.cat);
    return `<div class="exp-row" data-exp="${e.id}">
      <div class="exp-ico">${c.icon}</div>
      <div class="exp-mid"><b>${esc(e.note || c.label)}</b><span class="muted small">${esc(c.label)} · ${e.pay === "cash" ? "💶 cash" : "💳 card"}${groups.has("before") && e.date < TRIP.start ? " · " + dayLabel(e.date) : ""}</span></div>
      <div class="exp-amt-r"><b>${money(e.amount, e.cur)}</b>${e.cur !== "EUR" ? `<span class="muted small">≈ ${money(e.eur)}</span>` : ""}</div>
    </div>`;
  };

  view.innerHTML = `
    <div class="spread"><h1 style="margin:4px 0 12px">Expenses</h1>
      <button class="btn small gold" data-exp-add>＋ Add</button></div>
    <div class="card">
      <div class="muted small">Total so far</div>
      <div class="exp-total">${money(total, "EUR", true)}</div>
      <div class="muted">≈ ${money(total * sar, "SAR", true)}</div>
      <div class="exp-sub">
        <div><span class="muted small">Before trip</span><b>${money(before)}</b></div>
        <div><span class="muted small">In Paris</span><b>${money(during)}</b></div>
        <div><span class="muted small">Cash</span><b>${money(cash)}</b></div>
      </div>
      <div class="muted small" style="margin-top:8px">${fx.fallback ? "Approx. rates (offline)" : "Rate"}: 1 € = ${sar.toFixed(2)} SAR · other currencies converted to € when entered</div>
    </div>
    ${list.length ? "" : `<div class="card small"><b>Nothing yet.</b> Tap <b>＋</b> to add the visa, flights, apartment and tickets you've already paid, then add things day by day in Paris. Everything stays on this phone only.</div>`}
    ${byCat.length ? `<h2>By category</h2><div class="card small">${byCat.map(({ c, v }) => `<div class="exp-cat"><div class="spread"><span>${c.icon} ${esc(c.label)}</span><b>${money(v)}</b></div><div class="exp-bar" style="width:${Math.max(3, (v / max) * 100)}%"></div></div>`).join("")}</div>` : ""}
    ${keys.map((k) => {
      const items = groups.get(k);
      const title = k === "before" ? "Before the trip" : dayLabel(k, { weekday: "long", day: "numeric", month: "short" });
      return `<h2 class="exp-day"><span style="display:flex;justify-content:space-between"><span>${title}</span><span class="muted" style="font-size:15px">${money(sum(items))}</span></span></h2>
        <div class="card" style="padding:6px 16px">${items.map(row).join("")}</div>`;
    }).join("")}
    <h2>Backup & share</h2>
    <div class="card small">
      <p style="margin-top:0">Expenses are saved on this phone only. Export now and then as a backup, or send the file to your wife – she can import it on her phone (duplicates are skipped).</p>
      <div class="row"><button class="btn small" data-exp-export>📤 Export CSV</button><button class="btn small ghost" data-exp-importbtn>📥 Import CSV</button></div>
    </div>
    <div style="height:72px"></div>
    <button class="fab" data-exp-add aria-label="Add expense">＋</button>`;
}

function openExpense(id) {
  const dlg = $("#expdlg");
  const e = id ? EXP.all().find((x) => x.id === id) : null;
  EXP_EDIT = e;
  $("#exp-title").textContent = e ? "Edit expense" : "Add expense";
  $("#exp-cur").innerHTML = CURRENCIES.map((c) => `<option value="${c.code}">${c.flag} ${c.code}</option>`).join("");
  $("#exp-cat").innerHTML = EXP_CATS.map((c) => `<option value="${c.id}">${c.icon} ${esc(c.label)}</option>`).join("");
  const last = store.get("exp-last", { cur: "EUR", cat: "food", pay: "card" });
  $("#exp-amount").value = e ? String(e.amount) : "";
  $("#exp-cur").value = e ? e.cur : last.cur;
  $("#exp-cat").value = e ? e.cat : last.cat;
  $("#exp-pay").value = e ? e.pay : last.pay;
  $("#exp-note").value = e ? e.note || "" : "";
  $("#exp-date").value = e ? e.date : parisParts().date;
  $("#exp-del").hidden = !e;
  updateExpConv();
  dlg.showModal();
  if (!e) setTimeout(() => $("#exp-amount").focus(), 50);
}
function updateExpConv() {
  const cur = $("#exp-cur").value, n = parseAmt($("#exp-amount").value);
  if (!isFinite(n) || n <= 0) { $("#exp-conv").innerHTML = "&nbsp;"; return; }
  const r = (store.get("fx", null) || { rates: FALLBACK_RATES }).rates;
  const eur = n / (r[cur] || 1);
  $("#exp-conv").textContent = cur === "EUR" ? `≈ ${money(eur * r.SAR, "SAR")}` : `≈ ${money(eur)} · ${money(eur * r.SAR, "SAR")}`;
}
$("#exp-amount").addEventListener("input", updateExpConv);
$("#exp-cur").addEventListener("change", updateExpConv);
$("#expdlg").addEventListener("close", async () => {
  const dlg = $("#expdlg"), v = dlg.returnValue;
  const list = EXP.all();
  if (v === "delete" && EXP_EDIT) {
    if (!confirm("Delete this expense?")) return;
    EXP.save(list.filter((x) => x.id !== EXP_EDIT.id)); toast("Deleted"); return renderSpend();
  }
  if (v !== "ok") return;
  const amount = parseAmt($("#exp-amount").value);
  if (!isFinite(amount) || amount <= 0) return toast("Enter an amount");
  const cur = $("#exp-cur").value, cat = $("#exp-cat").value, pay = $("#exp-pay").value;
  const date = $("#exp-date").value || parisParts().date;
  const note = $("#exp-note").value.trim();
  let rate = 1;
  if (cur !== "EUR") {
    const same = EXP_EDIT && EXP_EDIT.cur === cur && EXP_EDIT.rate;
    rate = same ? EXP_EDIT.rate : (await getRates()).rates[cur] || FALLBACK_RATES[cur] || 1;
  }
  const rec = { id: EXP_EDIT ? EXP_EDIT.id : "e" + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    t: EXP_EDIT ? EXP_EDIT.t : Date.now(), date, amount, cur, rate, eur: Math.round((amount / rate) * 100) / 100, cat, note, pay };
  EXP.save(EXP_EDIT ? list.map((x) => (x.id === rec.id ? rec : x)) : [...list, rec]);
  store.set("exp-last", { cur, cat, pay });
  toast(EXP_EDIT ? "Updated" : `Added ${money(amount, cur)}`);
  renderSpend();
});
$("#exp-form").addEventListener("submit", (e) => {
  if (e.submitter?.value === "ok" && !(parseAmt($("#exp-amount").value) > 0)) { e.preventDefault(); toast("Enter an amount"); }
});

const csvCell = (v) => { const s = String(v ?? ""); return /[",\n;]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
function expToCSV(list) {
  const head = ["date", "category", "note", "amount", "currency", "eur", "payment", "rate", "id"];
  const rows = list.slice().sort((a, b) => a.date.localeCompare(b.date) || (a.t || 0) - (b.t || 0))
    .map((e) => [e.date, expCat(e.cat).label, e.note, e.amount, e.cur, e.eur.toFixed(2), e.pay, e.rate, e.id].map(csvCell).join(","));
  return "﻿" + [head.join(","), ...rows].join("\r\n");
}
function parseCSV(text) {
  const rows = []; let row = [], cell = "", q = false;
  text = text.replace(/^﻿/, "");
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (q) { if (ch === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; } else cell += ch; }
    else if (ch === '"') q = true;
    else if (ch === ",") { row.push(cell); cell = ""; }
    else if (ch === "\n" || ch === "\r") { if (ch === "\r" && text[i + 1] === "\n") i++; row.push(cell); rows.push(row); row = []; cell = ""; }
    else cell += ch;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows.filter((r) => r.some((c) => c.trim()));
}
async function exportExpenses() {
  const list = EXP.all();
  if (!list.length) return toast("Nothing to export yet");
  const name = `paris-expenses-${parisParts().date}.csv`;
  const file = new File([expToCSV(list)], name, { type: "text/csv" });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file], title: "Paris expenses" }); return; }
    catch (e) { if (e.name === "AbortError") return; }
  }
  const url = URL.createObjectURL(file);
  const a = Object.assign(document.createElement("a"), { href: url, download: name });
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  toast("Saved to Downloads");
}
$("#exp-import").addEventListener("change", async (ev) => {
  const f = ev.target.files[0]; ev.target.value = "";
  if (!f) return;
  const rows = parseCSV(await f.text());
  const head = (rows.shift() || []).map((h) => h.trim().toLowerCase());
  const col = (n) => head.indexOf(n);
  if (col("date") < 0 || col("amount") < 0) return toast("Not an expenses CSV");
  const list = EXP.all();
  const key = (e) => e.id || `${e.date}|${e.amount}|${e.cur}|${e.note}`;
  const seen = new Set(list.flatMap((e) => [e.id, `${e.date}|${e.amount}|${e.cur}|${e.note}`]));
  let added = 0, skipped = 0;
  rows.forEach((r, i) => {
    const g = (n) => (col(n) >= 0 ? (r[col(n)] || "").trim() : "");
    const amount = parseAmt(g("amount")); if (!(amount > 0)) return;
    const cur = (g("currency") || "EUR").toUpperCase();
    const catLabel = g("category").toLowerCase();
    const cat = (EXP_CATS.find((c) => c.label.toLowerCase() === catLabel || c.id === catLabel) || expCat("other")).id;
    const eurIn = parseAmt(g("eur"));
    const rate = parseAmt(g("rate")) || (cur === "EUR" ? 1 : FALLBACK_RATES[cur] || 1);
    const e = { id: g("id") || "i" + Date.now().toString(36) + i, t: Date.now() + i, date: g("date"), amount, cur, rate,
      eur: isFinite(eurIn) ? eurIn : Math.round((amount / rate) * 100) / 100, cat, note: g("note"), pay: g("payment") === "cash" ? "cash" : "card" };
    if (!/^\d{4}-\d{2}-\d{2}$/.test(e.date)) return;
    if (seen.has(e.id) || seen.has(`${e.date}|${e.amount}|${e.cur}|${e.note}`)) { skipped++; return; }
    seen.add(key(e)); list.push(e); added++;
  });
  EXP.save(list);
  toast(`Imported ${added}${skipped ? ` · ${skipped} already there` : ""}`);
  if (location.hash === "#spend") renderSpend();
});
document.addEventListener("click", (e) => {
  if (location.hash !== "#spend") return;
  if (e.target.closest("[data-exp-add]")) return openExpense(null);
  const r = e.target.closest("[data-exp]"); if (r) return openExpense(r.dataset.exp);
  if (e.target.closest("[data-exp-export]")) return exportExpenses();
  if (e.target.closest("[data-exp-importbtn]")) return $("#exp-import").click();
});

/* ---------- Router & global events ---------- */
const ROUTES = { today: renderToday, plan: renderPlan, docs: renderDocs, spend: renderSpend, weather: () => renderWeather(false), more: renderMore };
async function route() {
  const tab = (location.hash || "#today").slice(1);
  const fn = ROUTES[tab] || renderToday;
  document.querySelectorAll(".tabs a").forEach((a) => a.classList.toggle("active", a.dataset.tab === tab));
  await loadDocs();
  await fn(true);
  view.focus({ preventScroll: true });
}
window.addEventListener("hashchange", () => { SEL.on = false; SEL.ids.clear(); renderSelBar(); window.scrollTo(0, 0); route(); });

view.addEventListener("click", async (e) => {
  const pick = SEL.on && e.target.closest("[data-pick]");
  const selcat = e.target.closest("[data-selcat]");
  if (selcat) {
    const list = docsFor(selcat.dataset.selcat);
    const all = list.every((d) => SEL.ids.has(d.id));
    list.forEach((d) => (all ? SEL.ids.delete(d.id) : SEL.ids.add(d.id)));
    return renderDocs();
  }
  if (pick) {
    e.preventDefault();
    const id = pick.dataset.pick;
    SEL.ids.has(id) ? SEL.ids.delete(id) : SEL.ids.add(id);
    pick.classList.toggle("picked", SEL.ids.has(id));
    const cb = pick.querySelector(".pick"); if (cb) cb.checked = SEL.ids.has(id);
    const h = [...view.querySelectorAll("[data-selcat]")];
    h.forEach((b) => (b.textContent = docsFor(b.dataset.selcat).every((d) => SEL.ids.has(d.id)) ? "Clear" : "All"));
    return renderSelBar();
  }
  const open = e.target.closest("[data-open]");
  const openCatBtn = e.target.closest("[data-open-cat]");
  const del = e.target.closest("[data-del]");
  const share = e.target.closest("[data-share]");
  if (share) return shareDoc(share.dataset.share);
  if (open) openDoc(open.dataset.open);
  else if (openCatBtn) openCat(openCatBtn.dataset.openCat);
  else if (del) {
    const d = DOCS.find((x) => x.id === del.dataset.del);
    if (d && confirm(`Delete "${d.label || d.name}" from this phone?`)) { await DB.del(d.id); toast("Deleted"); route(); }
  }
});

function tick() {
  const p = parisParts();
  $("#clock").innerHTML = `Paris ${p.hm}<br><span style="opacity:.75">${dayLabel(p.date)}</span>`;
}
function netState() { $("#net").classList.toggle("off", !navigator.onLine); $("#net").title = navigator.onLine ? "Online" : "Offline"; }
window.addEventListener("online", netState);
window.addEventListener("offline", netState);

let lastMinute = -1;
setInterval(() => {
  tick();
  const m = parisParts().minutes;
  if (m !== lastMinute) { lastMinute = m; if (["#today", ""].includes(location.hash) && !document.querySelector("dialog[open]")) renderToday(); }
}, 20000);

tick(); netState(); route();

if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => navigator.serviceWorker.register("sw.js").catch((e) => console.warn("SW", e)));
}
