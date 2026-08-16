// ---------------------------------------------------------------------------
// Storage layer — Supabase is the source of truth, synced in real time
// between every signed-in device. A localStorage cache makes the app open
// instantly (showing last-known data) and keeps working read-only if you
// lose signal; writes made offline are NOT queued/retried in this version —
// reconnect before editing again.
// ---------------------------------------------------------------------------
import { supabase, TRIP_ID } from "./supabaseClient.js";
import { SEED_TRIP } from "./data.js";

const CACHE_KEY = "trip-app-cache-v2";

function loadCache() {
  const raw = localStorage.getItem(CACHE_KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function saveCache(s) {
  localStorage.setItem(CACHE_KEY, JSON.stringify(s));
}

let state = loadCache() || structuredClone(SEED_TRIP);
let currentUserEmail = null;
let realtimeChannel = null;
const listeners = new Set();

function notify() {
  listeners.forEach((fn) => fn(state));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function getState() {
  return state;
}

export function getTrip() {
  return state.trip;
}

export function getItems() {
  return state.items;
}

export function getCurrentUserEmail() {
  return currentUserEmail;
}

// Call once after sign-in: loads the shared row from Supabase (creating it
// from SEED_TRIP if this is the very first run for anyone), then subscribes
// to live changes so edits from the other person show up automatically.
export async function initRemote(userEmail) {
  currentUserEmail = userEmail;

  const { data, error } = await supabase.from("trip_data").select("trip, items").eq("id", TRIP_ID).maybeSingle();

  if (error) {
    console.error("Failed to load trip_data, using local cache", error);
  } else if (data) {
    state = { trip: data.trip, items: data.items };
    saveCache(state);
  } else {
    // First run ever: seed the shared row from the local template.
    state = structuredClone(SEED_TRIP);
    await supabase.from("trip_data").insert({
      id: TRIP_ID,
      trip: state.trip,
      items: state.items,
      updated_by: userEmail,
    });
    saveCache(state);
  }

  notify();
  subscribeRealtime();
}

function subscribeRealtime() {
  if (realtimeChannel) supabase.removeChannel(realtimeChannel);
  realtimeChannel = supabase
    .channel("trip_data_" + TRIP_ID)
    .on(
      "postgres_changes",
      { event: "UPDATE", schema: "public", table: "trip_data", filter: `id=eq.${TRIP_ID}` },
      (payload) => {
        state = { trip: payload.new.trip, items: payload.new.items };
        saveCache(state);
        notify();
      }
    )
    .subscribe();
}

// Fire-and-forget push to Supabase. Local state + UI update immediately
// (optimistic); the realtime echo-back for our own write is a harmless no-op
// since state already matches.
async function persist() {
  saveCache(state);
  notify();
  if (!currentUserEmail) return;
  const { error } = await supabase
    .from("trip_data")
    .update({
      trip: state.trip,
      items: state.items,
      updated_at: new Date().toISOString(),
      updated_by: currentUserEmail,
    })
    .eq("id", TRIP_ID);
  if (error) console.error("Sync failed (saved locally, will retry on next edit)", error);
}

export function addItem(item) {
  const id = "item-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7);
  // item.editMe (if the caller set one, e.g. an unreviewed Sheet/Calendar
  // import) wins over the default; id always wins over anything passed in.
  state.items.push({ editMe: false, ...item, id });
  persist();
  return id;
}

export function updateItem(id, patch) {
  const idx = state.items.findIndex((i) => i.id === id);
  if (idx === -1) return;
  state.items[idx] = { ...state.items[idx], ...patch, editMe: false };
  persist();
}

// Low-level merge patch that does NOT force editMe:false — used for internal
// bookkeeping (e.g. tagging an item with its Google Calendar event id) where
// the user-facing "needs review" flag shouldn't be disturbed as a side effect.
export function patchItem(id, patch) {
  const idx = state.items.findIndex((i) => i.id === id);
  if (idx === -1) return;
  state.items[idx] = { ...state.items[idx], ...patch };
  persist();
}

export function deleteItem(id) {
  state.items = state.items.filter((i) => i.id !== id);
  persist();
}

export function updateTrip(patch) {
  state.trip = { ...state.trip, ...patch };
  persist();
}

export function exportJSON() {
  return JSON.stringify(state, null, 2);
}

export function importJSON(json) {
  const parsed = JSON.parse(json);
  if (!parsed.trip || !parsed.items) throw new Error("Invalid trip file");
  state = parsed;
  persist();
}
