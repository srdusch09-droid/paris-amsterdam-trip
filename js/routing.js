// ---------------------------------------------------------------------------
// Free, key-less walking distance/time between two points — via the public
// OSRM routing server run by OpenStreetMap Germany (FOSSGIS), the same
// no-signup/no-billing philosophy as Leaflet+OSM tiles and Nominatim
// geocoding elsewhere in this app. Results are cached forever in
// localStorage (a route between two fixed points never changes) and
// requests are queued at ~1/sec to be a good citizen of the free service.
// ---------------------------------------------------------------------------
const CACHE_KEY = "trip-route-cache-v1";
let cache = loadCache();
let queue = Promise.resolve();

function loadCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY)) || {};
  } catch {
    return {};
  }
}

function saveCache() {
  localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
}

// Round to ~11m precision — plenty for caching a walking route, and keeps
// the cache from growing a fresh entry for every tiny geocoding jitter.
function round(n) {
  return Math.round(n * 10000) / 10000;
}

function keyFor(from, to) {
  return `${round(from.lat)},${round(from.lng)}|${round(to.lat)},${round(to.lng)}`;
}

async function lookup(from, to) {
  const url = `https://routing.openstreetmap.de/routed-foot/route/v1/foot/${from.lng},${from.lat};${to.lng},${to.lat}?overview=false`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Routing failed: ${res.status}`);
  const data = await res.json();
  const route = data.routes?.[0];
  return route ? { meters: route.distance, seconds: route.duration } : null;
}

// Walking distance + time between two {lat, lng} points, as
// {meters, seconds}, or null if either point is missing or no route could
// be found. Cached forever after the first lookup.
export function walkingRoute(from, to) {
  if (!from || !to) return Promise.resolve(null);
  const key = keyFor(from, to);
  if (key in cache) return Promise.resolve(cache[key]);
  const run = queue.then(async () => {
    let result = null;
    try {
      result = await lookup(from, to);
    } catch (err) {
      console.error("Routing failed for", key, err);
    }
    cache[key] = result;
    saveCache();
    return result;
  });
  queue = run.catch(() => {}).then(() => new Promise((r) => setTimeout(r, 1000)));
  return run;
}

export function formatDistance(meters) {
  if (meters == null) return "";
  if (meters < 1000) return `${Math.round(meters / 10) * 10} m`;
  return `${(meters / 1000).toFixed(1)} km`;
}

export function formatDuration(seconds) {
  if (seconds == null) return "";
  const mins = Math.round(seconds / 60);
  if (mins < 1) return "<1 min";
  if (mins < 60) return `${mins} min`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return `${h} hr${m ? ` ${m} min` : ""}`;
}
