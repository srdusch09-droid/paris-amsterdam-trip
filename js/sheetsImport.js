// ---------------------------------------------------------------------------
// Reads from the "Paris Amsterdam 2026" Google Sheet (read-only). Two tabs
// are useful to the app:
//   - "Accomodations": a structured table (title, details, dates, notes) —
//     used for one-off "import anything new" (e.g. a boarding reservation
//     that was only ever added to the sheet, not the app).
//   - "Ideas": a City/Thing bucket list with no dates — shown as a simple
//     read-only list on the Overview tab, not turned into itinerary items.
// The third tab ("Calendar") is just a hand-formatted weekly grid mirroring
// what's already booked — not structured data, not worth parsing.
// ---------------------------------------------------------------------------
import { apiFetch } from "./googleClient.js";
import { getItems } from "./storage.js";

const SPREADSHEET_ID = "1G-ux2IyXc1rVXuGBhU5omwg2H-_1jkUIhBfUzkzXv-8";
const IDEAS_CACHE_KEY = "trip-ideas-cache-v1";

function sheetUrl(range) {
  return `https://sheets.googleapis.com/v4/spreadsheets/${SPREADSHEET_ID}/values/${encodeURIComponent(range)}`;
}

function normalizeTitle(s) {
  return (s || "").toLowerCase().replace(/[^a-z0-9]/g, "");
}

export async function fetchAccommodationsRows() {
  const data = await apiFetch(sheetUrl("Accomodations!A2:E50"));
  return (data.values || [])
    .filter((row) => row[0])
    .map((row) => ({
      title: (row[0] || "").trim(),
      details: (row[1] || "").trim(),
      start: (row[2] || "").trim(),
      end: (row[3] || "").trim(),
      notes: (row[4] || "").trim(),
    }));
}

// Rows whose title doesn't (fuzzily) match anything already in the trip —
// the only ones worth surfacing for a manual "Add" tap.
export async function findNewAccommodations() {
  const rows = await fetchAccommodationsRows();
  const existingTitles = new Set(getItems().map((i) => normalizeTitle(i.title)));
  return rows.filter((r) => !existingTitles.has(normalizeTitle(r.title)));
}

// ---- Ideas (City / Thing), cached in localStorage so they show up on
// reload without needing to reconnect every time. ----
function loadIdeasCache() {
  try {
    return JSON.parse(localStorage.getItem(IDEAS_CACHE_KEY)) || [];
  } catch {
    return [];
  }
}

let ideasCache = loadIdeasCache();
const listeners = new Set();
function notify() {
  listeners.forEach((fn) => fn(ideasCache));
}

export function onIdeasChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getIdeas() {
  return ideasCache;
}

export async function refreshIdeas() {
  const data = await apiFetch(sheetUrl("Ideas!A2:C200"));
  ideasCache = (data.values || [])
    .filter((row) => row[0] && row[1])
    .map((row) => ({ city: row[0].trim(), thing: row[1].trim(), note: (row[2] || "").trim() }));
  localStorage.setItem(IDEAS_CACHE_KEY, JSON.stringify(ideasCache));
  notify();
  return ideasCache;
}
