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

// Trip skeleton confirmed by the user (2026-08-16 conversation), then filled
// in with real bookings pulled from Gmail (labeled "Trip/ParisAmsterdam") on
// 2026-08-16: Chicago -> Paris 9/2 (depart) - 9/3 (arrive), Paris through
// 9/7, train to Amsterdam, Amsterdam through 9/11, fly home.
// One confirmed gap found while reading email: no Paris hotel is booked yet
// (only Expedia "still interested?" remarketing for a hotel that was
// searched but never reserved) — that item is still flagged editMe:true.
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
      subtitle: "United Airlines UA987 · Economy",
      date: "2026-09-02",
      endDate: "2026-09-03",
      startTime: "18:10",
      location: { name: "O'Hare International Airport (ORD)", address: "" },
      confirmation: "IHSNXX",
      notes: "Arrives Thu 9/3 9:20 AM at CDG. Seats: Shane 38J, Sarah 38F.",
      editMe: false,
    },
    {
      id: "seed-train",
      type: "train",
      title: "Paris ✈ Amsterdam",
      subtitle: "Eurostar train 9329",
      date: "2026-09-07",
      startTime: "10:55",
      location: { name: "Paris Gare du Nord", address: "" },
      confirmation: "NJ7D46",
      notes: "Arrives Amsterdam Centraal 2:20 PM. Shane: Coach 18, Seat 93 — double-check Sarah has a separate ticket/seat under the same reference.",
      editMe: false,
    },
    {
      id: "seed-flight-back",
      type: "flight",
      title: "Amsterdam ✈ Chicago",
      subtitle: "United Airlines UA908 · Economy",
      date: "2026-09-11",
      startTime: "12:00",
      location: { name: "Amsterdam Airport Schiphol (AMS)", address: "" },
      confirmation: "IHSNXX",
      notes: "Arrives 1:50 PM at ORD. Seats: Shane 52B, Sarah 52C.",
      editMe: false,
    },
    {
      id: "seed-hotel-paris",
      type: "hotel",
      title: "Hôtel Bourg Tibourg - Paris Marais",
      subtitle: "Chambre Double, climatisée · 1 queen or 2 twin beds",
      date: "2026-09-03",
      endDate: "2026-09-07",
      location: { name: "Hôtel Bourg Tibourg", address: "19 Rue Du Bourg Tibourg, 75004 Paris, France" },
      confirmation: "1028271090",
      notes: "Booked via Chase Travel (Trip ID 1020469531), primary guest Sarah Estok. Check-in 3:00 PM, check-out 12:00 PM. Free cancellation until 8/27 12:00 AM local time. Paid with points + card — call 1-866-331-0773 for changes.",
      editMe: false,
    },
    {
      id: "seed-hotel-ams",
      type: "hotel",
      title: "Mr. Jordaan",
      subtitle: "Boutique hotel, Amsterdam",
      date: "2026-09-07",
      endDate: "2026-09-11",
      location: { name: "Mr. Jordaan", address: "Bloemgracht 102, 1015 TN Amsterdam, Netherlands" },
      confirmation: "1028286410",
      notes: "Booked via Priceline (trip #112-885-466-26). Phone +31 20 626 5801. Check-in after 3:00 PM, check-out by 11:00 AM. 2 adults, Room 1.",
      editMe: false,
    },
    {
      id: "seed-restaurant-verjus",
      type: "restaurant",
      title: "Restaurant Verjus",
      subtitle: "Dinner",
      date: "2026-09-03",
      startTime: "18:30",
      location: { name: "Restaurant Verjus", address: "52 Rue de Richelieu, 75001 Paris, France" },
      confirmation: "",
      notes: "2 people. Phone +33 1 42 97 54 40. Free cancellation until 9/2 6:30 PM CET, or the credit-card hold is charged.",
      editMe: false,
    },
    {
      id: "seed-restaurant-enfants-rouges",
      type: "restaurant",
      title: "Les Enfants Rouges",
      subtitle: "Dinner (booked via UNIITI)",
      date: "2026-09-04",
      startTime: "19:30",
      location: { name: "Les Enfants Rouges", address: "9 Rue de Beauce, 75003 Paris, France" },
      confirmation: "",
      notes: "2 people, table \"Salle\".",
      editMe: false,
    },
    {
      id: "seed-tour-le-marais",
      type: "tour",
      title: "Le Marais Food Tour",
      subtitle: "Secret Food Tours · Booking #BK-16WCQ",
      date: "2026-09-04",
      startTime: "10:30",
      location: { name: "Meeting point: outside Saint Paul Metro Station", address: "" },
      confirmation: "BK-16WCQ",
      notes: "2 tickets. Meet by the merry-go-round — guide carries an orange umbrella. Arrive 15 min early; tours wait max 5 min for late arrivals. Contact: contact@secrettours.com / WhatsApp +1-332-230-4892.",
      editMe: false,
    },
    {
      id: "seed-tour-montmartre-drink",
      type: "tour",
      title: "Montmartre Drink Upgrade",
      subtitle: "Add-on to the Le Marais Food Tour · Booking #BK-16WCV",
      date: "2026-09-04",
      startTime: "10:30",
      location: { name: "", address: "" },
      confirmation: "BK-16WCV",
      notes: "Same tour/time as the Le Marais Food Tour — this is the drink-upgrade add-on, not a separate stop.",
      editMe: false,
    },
    {
      id: "seed-restaurant-le-bon-georges",
      type: "restaurant",
      title: "Le Bon Georges",
      subtitle: "Lunch",
      date: "2026-09-06",
      startTime: "12:00",
      location: { name: "Le Bon Georges", address: "45 Rue Saint-Georges, 75009 Paris, France" },
      confirmation: "",
      notes: "2 people, seated inside (\"Intérieur\"). Phone +33 1 48 78 40 30. Free cancellation until 9/6 4:00 AM CET, or the credit-card hold is charged. One main dish per person required.",
      editMe: false,
    },
    {
      id: "seed-louvre",
      type: "tour",
      title: "Louvre Museum tickets",
      subtitle: "Ordered — exact entry time still needs checking",
      date: "",
      location: { name: "Musée du Louvre", address: "" },
      confirmation: "V260781723331",
      notes: "Order #C262150001062, ticket.louvre.fr. The order confirmation email doesn't show the entry time slot — check the attached ticket PDF, then set the date/time here to slot it into a day (Paris days are 9/3–9/7).",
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
