// ---------------------------------------------------------------------------
// Two-way Google Calendar sync. Each signed-in person gets their own trip
// calendar ("Paris & Amsterdam 2026") created in their own Google account —
// there's no such thing as one Google Calendar shared by object reference,
// so each item tracks its Google Calendar event id per-person in
// item.googleEventIds = { "you@x.com": "eventId123", ... }, stored in the
// shared Supabase row alongside everything else.
//
// Direction 1 (push): every add/edit/delete made in the app is mirrored to
// the current user's trip calendar (see modal.js).
// Direction 2 (pull): "Sync Calendar now" looks for events on that calendar
// that aren't tracked on any item yet (i.e. created directly in Google
// Calendar) and adds them as new app items, flagged for review.
//
// This is deliberately NOT continuous background sync — there's no server
// to run it, so it happens on connect, after each local edit, and on
// explicit "Sync now".
// ---------------------------------------------------------------------------
import { apiFetch, isConnected } from "./googleClient.js";
import { getItems, patchItem } from "./storage.js";

const CAL_ID_KEY = "trip-google-calendar-id";
const CAL_SUMMARY = "Paris & Amsterdam 2026";
const BASE = "https://www.googleapis.com/calendar/v3";
const TZ = Intl.DateTimeFormat().resolvedOptions().timeZone;

export async function ensureTripCalendar() {
  const cached = localStorage.getItem(CAL_ID_KEY);
  if (cached) return cached;

  const list = await apiFetch(`${BASE}/users/me/calendarList?minAccessRole=owner`);
  const existing = (list.items || []).find((c) => c.summary === CAL_SUMMARY);
  if (existing) {
    localStorage.setItem(CAL_ID_KEY, existing.id);
    return existing.id;
  }

  const created = await apiFetch(`${BASE}/calendars`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ summary: CAL_SUMMARY }),
  });
  localStorage.setItem(CAL_ID_KEY, created.id);
  return created.id;
}

function eventBody(item) {
  const location = [item.location?.name, item.location?.address].filter(Boolean).join(", ");
  const description = [item.subtitle, item.confirmation && `Confirmation #${item.confirmation}`, item.notes]
    .filter(Boolean)
    .join("\n");
  const body = { summary: item.title, location, description };

  if (item.startTime) {
    const endDate = item.endDate || item.startDate;
    const endTime = item.endTime || item.startTime;
    body.start = { dateTime: `${item.startDate}T${item.startTime}:00`, timeZone: TZ };
    body.end = { dateTime: `${endDate}T${endTime}:00`, timeZone: TZ };
  } else {
    // All-day event; Calendar's "end.date" is exclusive, so a same-day
    // event needs end = start + 1 day.
    const start = item.startDate;
    const end = item.endDate && item.endDate !== item.startDate ? item.endDate : nextDay(item.startDate);
    body.start = { date: start };
    body.end = { date: end };
  }
  return body;
}

function nextDay(isoDate) {
  const d = new Date(isoDate + "T00:00:00");
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

// Best-effort, fire-and-forget: failures are logged, never thrown at the UI,
// since calendar sync should never block saving the item locally/Supabase.
export async function pushItemToCalendar(item, userEmail) {
  if (!isConnected() || !userEmail || !item.startDate) return;
  try {
    const calId = await ensureTripCalendar();
    const body = eventBody(item);
    const existingId = item.googleEventIds?.[userEmail];
    let event;
    if (existingId) {
      try {
        event = await apiFetch(`${BASE}/calendars/${encodeURIComponent(calId)}/events/${existingId}`, {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      } catch {
        // Event may have been deleted on the Calendar side — recreate it.
        event = await apiFetch(`${BASE}/calendars/${encodeURIComponent(calId)}/events`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        });
      }
    } else {
      event = await apiFetch(`${BASE}/calendars/${encodeURIComponent(calId)}/events`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
    }
    patchItem(item.id, { googleEventIds: { ...(item.googleEventIds || {}), [userEmail]: event.id } });
  } catch (err) {
    console.error("Calendar push failed", err);
  }
}

export async function deleteItemFromCalendar(item, userEmail) {
  if (!isConnected() || !userEmail) return;
  const existingId = item.googleEventIds?.[userEmail];
  if (!existingId) return;
  try {
    const calId = await ensureTripCalendar();
    await apiFetch(`${BASE}/calendars/${encodeURIComponent(calId)}/events/${existingId}`, { method: "DELETE" });
  } catch (err) {
    console.error("Calendar delete failed", err);
  }
}

// Finds events on the trip calendar that no item is tracking yet (created
// directly in Google Calendar) and adds each as a new app item via
// addItemFn, flagged editMe so it's obvious it needs a proper category.
// Returns the number of items added.
export async function pullNewEventsFromCalendar(userEmail, addItemFn) {
  if (!isConnected() || !userEmail) return 0;
  const calId = await ensureTripCalendar();
  const trackedIds = new Set(getItems().flatMap((i) => (i.googleEventIds ? Object.values(i.googleEventIds) : [])));
  const data = await apiFetch(`${BASE}/calendars/${encodeURIComponent(calId)}/events?singleEvents=true&maxResults=250`);

  let added = 0;
  for (const ev of data.items || []) {
    if (ev.status === "cancelled" || trackedIds.has(ev.id)) continue;
    const startDate = ev.start?.date || ev.start?.dateTime?.slice(0, 10);
    if (!startDate) continue;
    const startTime = ev.start?.dateTime ? ev.start.dateTime.slice(11, 16) : "";
    const rawEndDate = ev.end?.date || ev.end?.dateTime?.slice(0, 10);
    const endDate = rawEndDate && rawEndDate !== startDate ? rawEndDate : undefined;
    const endTime = ev.end?.dateTime ? ev.end.dateTime.slice(11, 16) : "";

    addItemFn({
      type: "place",
      title: ev.summary || "Untitled event",
      startDate,
      startTime,
      endDate,
      endTime,
      location: { name: ev.location || "", address: "" },
      notes: ev.description || "",
      editMe: true,
      googleEventIds: { [userEmail]: ev.id },
    });
    added++;
  }
  return added;
}
