// ---------------------------------------------------------------------------
// Free, key-less geocoding via OpenStreetMap's Nominatim service — turns a
// place name/address into a {lat, lng} pair so it can be pinned on the
// Leaflet map. Results are cached in localStorage forever (place names
// don't move), and lookups are queued one-at-a-time with a 1-second gap
// between requests to respect Nominatim's usage policy for free/public use
// (see https://operations.osmfoundation.org/policies/nominatim/).
// ---------------------------------------------------------------------------

const CACHE_KEY = "trip-geocode-cache-v1";

function loadCache() {
  try {
    return JSON.parse(localStorage.getItem(CACHE_KEY)) || {};
  } catch {
    return {};
  }
}

let cache = loadCache();

function saveCache() {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify(cache));
  } catch {
    // Storage full or unavailable — just skip caching this round; each
    // lookup still resolves, it just won't be free on the next visit.
  }
}

async function lookup(query) {
  const url = `https://nominatim.openstreetmap.org/search?format=jsonv2&limit=1&q=${encodeURIComponent(query)}`;
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Nominatim ${res.status}`);
  const data = await res.json();
  if (!data.length) return null;
  return { lat: parseFloat(data[0].lat), lng: parseFloat(data[0].lon) };
}

let queue = Promise.resolve();

// Returns {lat, lng} or null (place not found / lookup failed). Safe to
// call for the same query many times — after the first resolution
// (success or "not found"), every later call is instant from cache.
export function geocode(query) {
  if (!query) return Promise.resolve(null);
  if (query in cache) return Promise.resolve(cache[query]);

  const run = queue.then(async () => {
    let result = null;
    try {
      result = await lookup(query);
    } catch (err) {
      console.error("Geocoding failed for", query, err);
    }
    cache[query] = result;
    saveCache();
    return result;
  });
  // Chain the next queued lookup 1s after this one *starts*, not after it
  // resolves, so a slow/failed request doesn't stall the whole queue.
  queue = run.catch(() => {}).then(() => new Promise((r) => setTimeout(r, 1000)));
  return run;
}
