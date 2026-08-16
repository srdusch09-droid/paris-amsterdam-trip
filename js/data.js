// ---------------------------------------------------------------------------
// Trip data model + seed data
// This is the ONLY place with hardcoded trip facts. Everything the app
// renders is generated from what lives in localStorage (see storage.js),
// seeded once from SEED_TRIP below on first load.
// ---------------------------------------------------------------------------

// Category metadata: icon glyph, color, label, which "section" of the
// Overview tab it belongs in, and the start/end field labels shown in the
// add/edit form — transport gets Depart/Arrive, hotels get Check-in/
// Check-out, everything else gets a generic Date & time / End (optional).
// Flights/trains/cars share one "Transit" section (rather than Wanderlog's
// separate Flights section) since they'll all feed the same Google Maps
// routing once that integration lands.
export const CATEGORIES = {
  flight: { label: "Flight", icon: "✈️", color: "#2563eb", section: "Transit", startLabel: "Depart", endLabel: "Arrive" },
  train: { label: "Train", icon: "🚆", color: "#ea580c", section: "Transit", startLabel: "Depart", endLabel: "Arrive" },
  car: { label: "Car / Transit", icon: "🚗", color: "#ea580c", section: "Transit", startLabel: "Depart", endLabel: "Arrive" },
  hotel: { label: "Lodging", icon: "🛏️", color: "#7c3aed", section: "Hotels and lodging", startLabel: "Check-in", endLabel: "Check-out" },
  restaurant: { label: "Restaurant", icon: "🍽️", color: "#dc2626", section: "Restaurants", startLabel: "Date & time", endLabel: "Ends (optional)" },
  tour: { label: "Tour / Activity", icon: "🎟️", color: "#059669", section: "Things to do", startLabel: "Starts", endLabel: "Ends (optional)" },
  place: { label: "Place", icon: "📍", color: "#6b7280", section: "Places to visit", startLabel: "Date & time", endLabel: "Ends (optional)" },
};

// "HH:MM" (24h, local) -> "h:mm AM/PM" for display.
export function formatTime(t) {
  if (!t) return "";
  const [h, m] = t.split(":").map(Number);
  return new Date(2000, 0, 1, h, m).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });
}

// Generic trip skeleton — dates and cities only, NO real booking details.
// This file ships in a public GitHub repo, so it deliberately holds no PII.
// The real itinerary (flights, hotels, restaurants, confirmation numbers)
// lives in Supabase behind Row Level Security (see supabaseClient.js) and is
// only ever visible to signed-in, allow-listed devices. This template is
// used solely as (a) the very first row seeded into Supabase if the trip_data
// table is ever empty, and (b) the local cache shown for a fraction of a
// second before the real synced data loads.
export const SEED_TRIP = {
  trip: {
    id: "paris-amsterdam-2026",
    name: "Paris & Amsterdam 2026",
    startDate: "2026-09-02",
    endDate: "2026-09-11",
    travelers: ["Shane", "Sarah"],
    cities: [
      { name: "Paris", from: "2026-09-03", to: "2026-09-07" },
      { name: "Amsterdam", from: "2026-09-07", to: "2026-09-11" },
    ],
  },
  items: [],
};

// Returns an array of "YYYY-MM-DD" strings from trip.startDate to endDate inclusive.
export function tripDays(trip) {
  const days = [];
  const d = new Date(trip.startDate + "T00:00:00");
  const end = new Date(trip.endDate + "T00:00:00");
  while (d <= end) {
    days.push(d.toISOString().slice(0, 10));
    d.setDate(d.getDate() + 1);
  }
  return days;
}

export function formatDayLabel(isoDate) {
  const d = new Date(isoDate + "T00:00:00");
  return d.toLocaleDateString(undefined, { weekday: "short", month: "numeric", day: "numeric" });
}

export function formatDayHeading(isoDate) {
  const d = new Date(isoDate + "T00:00:00");
  return d.toLocaleDateString(undefined, { weekday: "long", month: "long", day: "numeric" });
}

// Which city (if any) the trip is in on a given day, per trip.cities ranges.
// Days before the first city (e.g. the outbound travel day) and the final
// day (departing the last city) fall outside every [from, to) range, so they
// get sensible labels instead of silently guessing the wrong city.
export function cityForDay(trip, isoDate) {
  const city = trip.cities.find((c) => isoDate >= c.from && isoDate < c.to);
  if (city) return city.name;
  const first = trip.cities[0];
  const last = trip.cities[trip.cities.length - 1];
  if (first && isoDate < first.from) return "Traveling";
  if (last && isoDate >= last.to) return `Departing ${last.name}`;
  return "Traveling";
}
