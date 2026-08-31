// ---------------------------------------------------------------------------
// Rendering — Overview tab (grouped by category, like Wanderlog's sections)
// and Itinerary tab (day-by-day, with route links).
// ---------------------------------------------------------------------------
import { CATEGORIES, tripDays, formatDayLabel, formatDayHeading, cityForDay, formatTime } from "./data.js";
import { getTrip, getItems } from "./storage.js";
import { hasLocation, directionsUrl, directionsBetweenUrl, multiStopUrl, searchUrl, searchUrlFor } from "./maps.js";
import { openModal } from "./modal.js";
import { getIdeas } from "./sheetsImport.js";
import { geocode } from "./geocode.js";
import { walkingRoute, formatDistance, formatDuration } from "./routing.js";

function esc(s) {
  const d = document.createElement("div");
  d.textContent = s ?? "";
  return d.innerHTML;
}

// Builds the time chip(s) for a card: "Depart 6:10 PM" / "Arrive 9:20 AM Thu 9/3"
// for transport, "Check-in 3:00 PM" / "Check-out 12:00 PM" for hotels, or a
// plain time (+ optional end time) for everything else. Only shows what's
// actually filled in.
function timeChips(item) {
  const cat = CATEGORIES[item.type] || CATEGORIES.place;
  const chips = [];
  if (item.startTime) {
    chips.push(`${esc(cat.startLabel)} ${esc(formatTime(item.startTime))}`);
  }
  if (item.endTime) {
    const crossesDay = item.endDate && item.endDate !== item.startDate;
    const suffix = crossesDay ? ` ${esc(formatDayLabel(item.endDate))}` : "";
    chips.push(`${esc(cat.endLabel.replace(" (optional)", ""))} ${esc(formatTime(item.endTime))}${suffix}`);
  }
  return chips.map((c) => `<span class="chip">${c}</span>`).join("");
}

function itemCard(item, { showDate = false } = {}) {
  const cat = CATEGORIES[item.type] || CATEGORIES.place;
  const dir = hasLocation(item) ? directionsUrl(item) : null;
  const editFlag = item.editMe ? `<span class="badge badge-editme">tap to edit</span>` : "";
  const dateLine =
    showDate && item.startDate
      ? `<div class="card-date">${esc(formatDayLabel(item.startDate))}${item.endDate && item.endDate !== item.startDate ? " – " + esc(formatDayLabel(item.endDate)) : ""}</div>`
      : "";
  return `
    <div class="card" data-id="${item.id}">
      <div class="card-icon" style="background:${cat.color}22;color:${cat.color}">${cat.icon}</div>
      <div class="card-body">
        <div class="card-title-row">
          <div class="card-title">${esc(item.title)}</div>
          ${editFlag}
        </div>
        ${item.subtitle ? `<div class="card-subtitle">${esc(item.subtitle)}</div>` : ""}
        ${item.location?.name || item.location?.address ? `<div class="card-location">📍 ${esc(item.location.name || item.location.address)}</div>` : ""}
        ${item.confirmation ? `<div class="card-conf">Confirmation # <strong>${esc(item.confirmation)}</strong></div>` : ""}
        ${item.notes ? `<div class="card-notes">${esc(item.notes)}</div>` : ""}
        ${dateLine}
        <div class="card-actions">
          ${timeChips(item)}
          ${dir ? `<a class="chip chip-link" href="${dir}" target="_blank" rel="noopener">Directions ↗</a>` : ""}
        </div>
      </div>
    </div>`;
}

// Read-only "bucket list" pulled from the Sheet's Ideas tab (City / Thing,
// no dates) — grouped by city, shown below the itinerary sections. Empty
// until Google is connected at least once (see google-ui.js).
function ideasSectionHtml() {
  const ideas = getIdeas();
  if (!ideas.length) return "";
  const byCity = {};
  ideas.forEach((idea) => {
    (byCity[idea.city] = byCity[idea.city] || []).push(idea);
  });
  const groups = Object.entries(byCity)
    .map(
      ([city, cityIdeas]) => `
        <div class="idea-group">
          <div class="idea-city">${esc(city)}</div>
          <div class="idea-list">${cityIdeas
            .map(
              (idea) =>
                `<span class="idea-chip"${idea.note ? ` title="${esc(idea.note)}"` : ""}>${esc(idea.thing)}</span>`
            )
            .join("")}</div>
        </div>`
    )
    .join("");
  return `
    <section class="section">
      <div class="section-header"><h2>Ideas</h2></div>
      ${groups}
    </section>`;
}

export function renderOverview(container) {
  const trip = getTrip();
  const items = getItems();
  const bySection = {};
  Object.entries(CATEGORIES).forEach(([type, meta]) => {
    bySection[meta.section] = bySection[meta.section] || { types: [], items: [] };
    bySection[meta.section].types.push(type);
  });
  items.forEach((item) => {
    const section = (CATEGORIES[item.type] || CATEGORIES.place).section;
    bySection[section].items.push(item);
  });

  const sectionsHtml = Object.entries(bySection)
    .map(([section, { types, items: secItems }]) => {
      secItems.sort((a, b) => (a.startDate || "").localeCompare(b.startDate || ""));
      const cards = secItems.map((i) => itemCard(i, { showDate: true })).join("");
      const primaryType = types[0];
      return `
        <section class="section">
          <div class="section-header">
            <h2>${esc(section)}</h2>
          </div>
          ${cards || `<div class="empty-hint">Nothing added yet.</div>`}
          <button class="add-inline" data-add-type="${primaryType}">+ Add to ${esc(section)}</button>
        </section>`;
    })
    .join("");

  container.innerHTML = `
    <div class="trip-summary">
      <div class="trip-summary-dates">${esc(formatDayLabel(trip.startDate))} – ${esc(formatDayLabel(trip.endDate))}</div>
      <div class="trip-summary-cities">${trip.cities.map((c) => esc(c.name)).join("  →  ")}</div>
    </div>
    ${sectionsHtml}
    ${ideasSectionHtml()}
  `;

  container.querySelectorAll(".card").forEach((el) => {
    el.addEventListener("click", () => {
      const item = getItems().find((i) => i.id === el.dataset.id);
      if (item) openModal({ item });
    });
  });
  container.querySelectorAll("[data-add-type]").forEach((btn) => {
    btn.addEventListener("click", () => openModal({ defaultType: btn.dataset.addType }));
  });
}

let selectedDay = null;

// Bumped on every renderItinerary() call; async connector resolution below
// checks this before touching the DOM so a rapid day-switch (or leaving the
// Itinerary tab) doesn't let a late geocode/routing response overwrite a
// connector that belongs to a different day's now-rendered markup.
let itineraryRenderToken = 0;

// Placeholder markup for the walking-time connector between two stops.
// Filled in asynchronously by resolveConnectors() once both ends are
// geocoded and routed — kept as a plain "·" for pairs missing a location,
// since there's nothing to route between.
function connectorHtml(fromItem, toItem, idx) {
  if (!hasLocation(fromItem) || !hasLocation(toItem)) {
    return `<div class="connector"><span>·</span></div>`;
  }
  return `<div class="connector connector-route" data-connector="${idx}"><span class="connector-route-text">···</span></div>`;
}

// Geocodes + routes each consecutive pair of stops that both have a
// location, then fills in that pair's connector with walking time/distance
// and a "Directions ↗" link straight between those two addresses. Runs
// after the day's markup is already on screen — nothing here blocks the
// initial render, results just pop in over a second or two (faster once
// geocode/route results are cached).
function resolveConnectors(container, token, dayItems) {
  dayItems.forEach((item, idx) => {
    const next = dayItems[idx + 1];
    if (!next || !hasLocation(item) || !hasLocation(next)) return;
    (async () => {
      const [fromCoords, toCoords] = await Promise.all([
        geocode(item.location.address || item.location.name),
        geocode(next.location.address || next.location.name),
      ]);
      if (token !== itineraryRenderToken) return;
      const dirUrl = directionsBetweenUrl(item, next);
      const el = container.querySelector(`[data-connector="${idx}"]`);
      if (!fromCoords || !toCoords) {
        if (el) el.innerHTML = dirUrl ? `<a href="${dirUrl}" target="_blank" rel="noopener">Directions ↗</a>` : `<span>·</span>`;
        return;
      }
      const route = await walkingRoute(fromCoords, toCoords);
      if (token !== itineraryRenderToken) return;
      const el2 = container.querySelector(`[data-connector="${idx}"]`);
      if (!el2) return;
      if (route) {
        el2.innerHTML = `<span class="connector-route-text">🚶 ${esc(formatDuration(route.seconds))} · ${esc(formatDistance(route.meters))}</span>${
          dirUrl ? ` <a class="connector-route-link" href="${dirUrl}" target="_blank" rel="noopener">↗</a>` : ""
        }`;
      } else {
        el2.innerHTML = dirUrl ? `<a href="${dirUrl}" target="_blank" rel="noopener">Directions ↗</a>` : `<span>·</span>`;
      }
    })();
  });
}

export function renderItinerary(container) {
  itineraryRenderToken++;
  const renderToken = itineraryRenderToken;
  const trip = getTrip();
  const items = getItems();
  const days = tripDays(trip);
  if (!selectedDay || !days.includes(selectedDay)) selectedDay = days[0];

  const pills = days
    .map(
      (d) =>
        `<button class="day-pill ${d === selectedDay ? "active" : ""}" data-day="${d}">${esc(formatDayLabel(d))}</button>`
    )
    .join("");

  // Active lodging spanning this day
  const hotel = items.find(
    (i) =>
      i.type === "hotel" &&
      i.startDate <= selectedDay &&
      (i.endDate ? selectedDay < i.endDate : i.startDate === selectedDay)
  );

  // Items that start on this day (flights/trains/hotels-that-start-today count once)
  const dayItems = items
    .filter((i) => i.startDate === selectedDay)
    .sort((a, b) => (a.startTime || "99:99").localeCompare(b.startTime || "99:99"));

  const routeable = dayItems.filter(hasLocation);
  const routeUrl = routeable.length >= 2 ? multiStopUrl(routeable) : null;

  const stopsHtml = dayItems.length
    ? dayItems
        .map((item, idx) => {
          const connector = idx < dayItems.length - 1 ? connectorHtml(item, dayItems[idx + 1], idx) : "";
          return `${numberedStop(item, idx + 1)}${connector}`;
        })
        .join("")
    : `<div class="empty-hint">Nothing planned yet for this day.</div>`;

  container.innerHTML = `
    <div class="day-pills">${pills}</div>
    <div class="day-heading-row">
      <div>
        <h2 class="day-heading">${esc(formatDayHeading(selectedDay))}</h2>
        <div class="day-city">${esc(cityForDay(trip, selectedDay) || "")}</div>
      </div>
    </div>
    ${
      routeUrl
        ? `<a class="optimize-route" href="${routeUrl}" target="_blank" rel="noopener">🧭 Optimize route (${routeable.length} stops) ↗</a>`
        : `<div class="optimize-route-hint">Add addresses to 2+ stops to enable route optimization.</div>`
    }
    ${hotel ? `<div class="hotel-banner">🛏️ Staying at <strong>${esc(hotel.title)}</strong></div>` : ""}
    <div class="stops">${stopsHtml}</div>
    <button class="add-inline add-day" data-add-day="${selectedDay}">+ Add to this day</button>
  `;

  container.querySelectorAll(".day-pill").forEach((el) => {
    el.addEventListener("click", () => {
      selectedDay = el.dataset.day;
      renderItinerary(container);
    });
  });
  container.querySelectorAll(".card").forEach((el) => {
    el.addEventListener("click", () => {
      const item = getItems().find((i) => i.id === el.dataset.id);
      if (item) openModal({ item });
    });
  });
  container.querySelector("[data-add-day]")?.addEventListener("click", (e) => {
    openModal({ defaultDate: e.target.dataset.addDay });
  });

  // The day-pill strip above is rebuilt from scratch every render (it's
  // all one innerHTML assignment), which resets its scroll position to 0
  // — without this, picking a day scrolled out to the right snaps the
  // strip straight back to the leftmost day instead of staying put.
  container.querySelector(".day-pill.active")?.scrollIntoView({ block: "nearest", inline: "center" });

  resolveConnectors(container, renderToken, dayItems);
}

function numberedStop(item, n) {
  const cat = CATEGORIES[item.type] || CATEGORIES.place;
  return `
    <div class="stop">
      <div class="stop-number" style="background:${cat.color}">${n}</div>
      ${itemCard(item)}
    </div>`;
}

// ---------------------------------------------------------------------------
// Maps tab — a real interactive map per city (Leaflet + OpenStreetMap tiles:
// free, key-less, genuinely zoomable/pannable — unlike a Google Maps
// "output=embed" iframe) with a pin for every place the trip knows about
// (itinerary items with a location, and Sheet "Ideas" resolved by
// name+city search), plus the same list of tappable rows below for quick
// one-tap directions. Pins are placed by geocoding each place's name via
// OpenStreetMap's free Nominatim service (see geocode.js) — this happens
// gradually in the background (rate-limited to be a good citizen of that
// free service), so pins pop in over a few seconds on a city's first-ever
// visit and are instant after that (geocoding results are cached forever).
// Real Google Maps "Saved" lists from the Maps app aren't reachable through
// any API — Google doesn't expose that data — so they don't show up here
// automatically; a Google Takeout export of those lists could be folded in
// as more rows/pins later.
// ---------------------------------------------------------------------------
function mapRow({ icon, color, title, sub, link }) {
  if (!link) return "";
  return `
    <a class="map-row" href="${link}" target="_blank" rel="noopener">
      <span class="map-row-icon" ${color ? `style="background:${color}22;color:${color}"` : ""}>${icon}</span>
      <span class="map-row-body">
        <span class="map-row-title">${esc(title)}</span>
        ${sub ? `<span class="map-row-sub">${esc(sub)}</span>` : ""}
      </span>
      <span class="map-row-go">↗</span>
    </a>`;
}

function citySlug(name) {
  return (name || "city").toLowerCase().replace(/[^a-z0-9]+/g, "-");
}

// Leaflet map instances currently on screen — torn down before every
// re-render so switching tabs back and forth doesn't leak map instances
// (each holds window-level listeners Leaflet won't clean up on its own
// once its container is discarded via innerHTML replacement).
let activeLeafletMaps = [];

function teardownMaps() {
  activeLeafletMaps.forEach((m) => m.remove());
  activeLeafletMaps = [];
}

// Pins a city's map: centers on the city itself once geocoded, then adds a
// marker per place as each one resolves, fitting the view to all pins once
// they're all in. Runs after the map is already visible with tiles loading,
// so nothing blocks on network before the user sees *something*.
function yieldToLayout() {
  // requestAnimationFrame is the "correct" way to wait for a layout/paint
  // pass, but it's suspended indefinitely in a backgrounded tab — a
  // macrotask via setTimeout always fires (even if occasionally throttled)
  // and is enough to let the browser flush layout after the innerHTML
  // assignment just above.
  return new Promise((resolve) => setTimeout(resolve, 0));
}

async function populateCityMap(map, city, pins) {
  // The container was just inserted into the DOM this same tick (tab
  // switch), so Leaflet's very first size measurement can happen before
  // the browser has actually laid it out — it then caches a 0×0 size and
  // every setView/fitBounds below silently computes a wrong (usually
  // maximally zoomed-out) view forever after. When every geocode() call
  // below resolves from cache (no real network wait), nothing else forces
  // a yield back to the browser, so this is what makes the invalidateSize()
  // calls below see the map's true, laid-out size.
  await yieldToLayout();
  map.invalidateSize();

  const cityCoords = await geocode(city.name);
  if (cityCoords) map.setView([cityCoords.lat, cityCoords.lng], 13);

  const markers = [];
  await Promise.all(
    pins.map(async (pin) => {
      const coords = await geocode(pin.query);
      if (!coords) return;
      const marker = L.marker([coords.lat, coords.lng]).addTo(map);
      const popup = `<strong>${esc(pin.title)}</strong>${pin.sub ? `<br>${esc(pin.sub)}` : ""}${
        pin.link ? `<br><a href="${pin.link}" target="_blank" rel="noopener">Open in Google Maps ↗</a>` : ""
      }`;
      marker.bindPopup(popup);
      markers.push(marker);
    })
  );

  if (markers.length) {
    map.invalidateSize();
    map.fitBounds(L.featureGroup(markers).getBounds().pad(0.2), { maxZoom: 16 });
  }
}

function cityMapSection(trip, items, ideas, city) {
  const cityItems = items.filter((i) => hasLocation(i) && cityForDay(trip, i.startDate) === city.name);
  const cityIdeas = ideas.filter((idea) => (idea.city || "").trim().toLowerCase() === city.name.toLowerCase());

  const itemRows = cityItems
    .map((i) => {
      const cat = CATEGORIES[i.type] || CATEGORIES.place;
      return mapRow({
        icon: cat.icon,
        color: cat.color,
        title: i.title,
        sub: i.location.name || i.location.address,
        link: searchUrl(i),
      });
    })
    .join("");

  const ideaRows = cityIdeas
    .map((idea) =>
      mapRow({ icon: "💡", title: idea.thing, sub: idea.note, link: searchUrlFor(`${idea.thing}, ${city.name}`) })
    )
    .join("");

  const rows = itemRows + ideaRows;
  const mapId = `leaflet-map-${citySlug(city.name)}`;

  const pins = [
    ...cityItems.map((i) => ({
      query: i.location.address || i.location.name,
      title: i.title,
      sub: i.location.name || i.location.address,
      link: searchUrl(i),
    })),
    ...cityIdeas.map((idea) => ({
      query: `${idea.thing}, ${city.name}`,
      title: idea.thing,
      sub: idea.note,
      link: searchUrlFor(`${idea.thing}, ${city.name}`),
    })),
  ];

  return {
    html: `
      <section class="section">
        <div class="section-header"><h2>${esc(city.name)}</h2></div>
        <div class="leaflet-map" id="${mapId}"></div>
        ${rows ? `<div class="map-rows">${rows}</div>` : `<div class="empty-hint">Nothing with a place name yet.</div>`}
      </section>`,
    mapId,
    city,
    pins,
  };
}

export function renderMaps(container) {
  teardownMaps();

  const trip = getTrip();
  const items = getItems();
  const ideas = getIdeas();
  const sections = trip.cities.map((city) => cityMapSection(trip, items, ideas, city));

  container.innerHTML = sections.map((s) => s.html).join("");

  sections.forEach(({ mapId, city, pins }) => {
    const el = document.getElementById(mapId);
    if (!el || typeof L === "undefined") return;
    const map = L.map(el, { scrollWheelZoom: false }).setView([20, 0], 2);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);
    activeLeafletMaps.push(map);
    populateCityMap(map, city, pins);
  });
}
