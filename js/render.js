// ---------------------------------------------------------------------------
// Rendering — Overview tab (grouped by category, like Wanderlog's sections)
// and Itinerary tab (day-by-day, with route links).
// ---------------------------------------------------------------------------
import { CATEGORIES, tripDays, formatDayLabel, formatDayHeading, cityForDay, formatTime } from "./data.js";
import { getTrip, getItems } from "./storage.js";
import { hasLocation, directionsUrl, multiStopUrl, searchUrl, searchUrlFor, embedUrl } from "./maps.js";
import { openModal } from "./modal.js";
import { getIdeas } from "./sheetsImport.js";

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

export function renderItinerary(container) {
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
          const connector =
            idx < dayItems.length - 1
              ? `<div class="connector"><span>·</span></div>`
              : "";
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
// Maps tab — a key-less embedded map per city plus every address the trip
// knows about (itinerary items with a location, and Sheet "Ideas" resolved
// by name+city search). Real Google Maps "Saved" lists from the Maps app
// aren't reachable through any API — Google doesn't expose that data —
// so they don't show up here automatically; a Google Takeout export of
// those lists could be folded in as more rows later.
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

function cityMapSection(trip, items, ideas, city) {
  const cityItems = items.filter((i) => hasLocation(i) && cityForDay(trip, i.startDate) === city.name);
  const cityIdeas = ideas.filter((idea) => (idea.city || "").trim().toLowerCase() === city.name.toLowerCase());
  const embed = embedUrl(city.name);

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

  return `
    <section class="section">
      <div class="section-header"><h2>${esc(city.name)}</h2></div>
      ${embed ? `<iframe class="map-embed" src="${embed}" loading="lazy" referrerpolicy="no-referrer-when-downgrade" title="Map of ${esc(city.name)}"></iframe>` : ""}
      ${rows ? `<div class="map-rows">${rows}</div>` : `<div class="empty-hint">Nothing with a place name yet.</div>`}
    </section>`;
}

export function renderMaps(container) {
  const trip = getTrip();
  const items = getItems();
  const ideas = getIdeas();
  const sections = trip.cities.map((city) => cityMapSection(trip, items, ideas, city)).join("");
  container.innerHTML = sections;
}
