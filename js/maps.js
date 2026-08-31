// ---------------------------------------------------------------------------
// Maps helpers — no API key required. Builds universal Google Maps links
// that hand off to the Google Maps app (or Apple Maps, if the user picks it
// in the iOS share sheet) for real turn-by-turn directions and multi-stop
// route sequencing. This is what powers "Optimize route". The inline
// duration/distance estimate between consecutive itinerary stops (like
// Wanderlog's "1 hr 24 mins, 35.6 mi") is computed key-lessly via routing.js
// (OSRM) rather than Google's billed Distance Matrix API.
// ---------------------------------------------------------------------------

function locationQuery(loc) {
  if (!loc) return "";
  return encodeURIComponent(loc.address || loc.name || "");
}

export function hasLocation(item) {
  return !!(item.location && (item.location.address || item.location.name));
}

// Single-destination directions link.
export function directionsUrl(item) {
  const q = locationQuery(item.location);
  if (!q) return null;
  return `https://www.google.com/maps/dir/?api=1&destination=${q}`;
}

// Multi-stop route: Google Maps will sequence/optimize between the given
// waypoints. `items` should already be in your preferred day order; Google
// Maps lets you drag to reorder / optimize once it opens.
export function multiStopUrl(items) {
  const stops = items.filter(hasLocation);
  if (stops.length < 2) return null;
  const origin = locationQuery(stops[0].location);
  const destination = locationQuery(stops[stops.length - 1].location);
  const waypoints = stops
    .slice(1, -1)
    .map((i) => locationQuery(i.location))
    .join("|");
  let url = `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}`;
  if (waypoints) url += `&waypoints=${waypoints}`;
  return url;
}

// Directions between two specific stops (rather than from the user's
// current location) — powers the inline travel-time connector between
// consecutive itinerary items.
export function directionsBetweenUrl(fromItem, toItem, mode = "walking") {
  const origin = locationQuery(fromItem.location);
  const destination = locationQuery(toItem.location);
  if (!origin || !destination) return null;
  return `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&travelmode=${mode}`;
}

export function searchUrl(item) {
  const q = locationQuery(item.location);
  if (!q) return null;
  return `https://www.google.com/maps/search/?api=1&query=${q}`;
}

// Same as searchUrl(item), but for plain text rather than an item's
// location object — used for Sheet "Ideas" rows, which only have a name +
// city, no exact address. Google Maps search resolves well-known place
// names without one.
export function searchUrlFor(text) {
  if (!text) return null;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(text)}`;
}

// Key-less embeddable map for a place/area name, using Google's plain
// "output=embed" URL (distinct from the official, billing-gated Maps
// Embed API) — no API key or Cloud billing required.
export function embedUrl(text) {
  if (!text) return null;
  return `https://maps.google.com/maps?q=${encodeURIComponent(text)}&output=embed`;
}
