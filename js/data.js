// ---------------------------------------------------------------------------
// Trip data model + seed data
// This is the ONLY place with hardcoded trip facts. Everything the app
// renders is generated from what lives in localStorage (see storage.js),
// seeded once from SEED_TRIP below on first load.
// ---------------------------------------------------------------------------

// Category metadata: icon glyph, color, label, and which "section" of the
// Overview tab it belongs in. Flights/trains/cars share one "Transit"
// section (rather than Wanderlog's separate Flights section) since they'll
// all feed the same Google Maps routing once that integration lands.
export const CATEGORIES = {
  flight: { label: "Flight", icon: "✈️", color: "#2563eb", section: "Transit" },
  train: { label: "Train", icon: "🚆", color: "#ea580c", section: "Transit" },
  car: { label: "Car / Transit", icon: "🚗", color: "#ea580c", section: "Transit" },
  hotel: { label: "Lodging", icon: "🛏️", color: "#7c3aed", section: "Hotels and lodging" },
  restaurant: { label: "Restaurant", icon: "🍽️", color: "#dc2626", section: "Restaurants" },
  tour: { label: "Tour / Activity", icon: "🎟️", color: "#059669", section: "Things to do" },
  place: { label: "Place", icon: "📍", color: "#6b7280", section: "Places to visit" },
};

// Trip skeleton confirmed by the user (2026-08-16 conversation):
// Chicago -> Paris 9/2 (depart) - 9/3 (arrive), few days in Paris,
// train to Amsterdam 9/7, fly Amsterdam -> Chicago 9/11.
// Flights/trains/hotels/some restaurants are already booked in real life —
// the entries below are PLACEHOLDERS marked editMe:true so the UI visibly
// prompts you to swap in the real confirmation details rather than pretending
// this is real booking data.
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
  items: [
    {
      id: "seed-flight-out",
      type: "flight",
      title: "Chicago ✈ Paris",
      subtitle: "Add airline + flight number",
      date: "2026-09-02",
      endDate: "2026-09-03",
      startTime: "",
      endTime: "",
      location: { name: "O'Hare International Airport (ORD)", address: "" },
      confirmation: "",
      notes: "",
      editMe: true,
    },
    {
      id: "seed-train",
      type: "train",
      title: "Paris ✈ Amsterdam",
      subtitle: "Add train line + booking ref (Thalys/Eurostar)",
      date: "2026-09-07",
      startTime: "",
      endTime: "",
      location: { name: "Paris Gare du Nord", address: "" },
      confirmation: "",
      notes: "",
      editMe: true,
    },
    {
      id: "seed-flight-back",
      type: "flight",
      title: "Amsterdam ✈ Chicago",
      subtitle: "Add airline + flight number",
      date: "2026-09-11",
      startTime: "",
      endTime: "",
      location: { name: "Amsterdam Airport Schiphol (AMS)", address: "" },
      confirmation: "",
      notes: "",
      editMe: true,
    },
    {
      id: "seed-hotel-paris",
      type: "hotel",
      title: "Paris hotel — tap to edit",
      subtitle: "Add hotel name + address",
      date: "2026-09-03",
      endDate: "2026-09-07",
      location: { name: "", address: "" },
      confirmation: "",
      notes: "",
      editMe: true,
    },
    {
      id: "seed-hotel-ams",
      type: "hotel",
      title: "Amsterdam hotel — tap to edit",
      subtitle: "Add hotel name + address",
      date: "2026-09-07",
      endDate: "2026-09-11",
      location: { name: "", address: "" },
      confirmation: "",
      notes: "",
      editMe: true,
    },
  ],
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
