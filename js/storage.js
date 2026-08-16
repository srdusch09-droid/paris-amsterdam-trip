// ---------------------------------------------------------------------------
// Storage layer — localStorage for now, Supabase later.
//
// Everything the rest of the app needs goes through this module's functions
// (getState/saveTrip/addItem/updateItem/deleteItem). When we wire up Supabase
// for cross-device sync with Sarah, only this file needs to change — app.js
// and itinerary.js just call these same functions.
// ---------------------------------------------------------------------------
import { SEED_TRIP } from "./data.js";

const KEY = "trip-app-state-v1";

function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) {
    save(SEED_TRIP);
    return structuredClone(SEED_TRIP);
  }
  try {
    return JSON.parse(raw);
  } catch (e) {
    console.error("Corrupt trip state, reseeding", e);
    save(SEED_TRIP);
    return structuredClone(SEED_TRIP);
  }
}

function save(state) {
  localStorage.setItem(KEY, JSON.stringify(state));
}

let state = load();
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

export function addItem(item) {
  const id = "item-" + Date.now() + "-" + Math.random().toString(36).slice(2, 7);
  state.items.push({ ...item, id, editMe: false });
  save(state);
  notify();
  return id;
}

export function updateItem(id, patch) {
  const idx = state.items.findIndex((i) => i.id === id);
  if (idx === -1) return;
  state.items[idx] = { ...state.items[idx], ...patch, editMe: false };
  save(state);
  notify();
}

export function deleteItem(id) {
  state.items = state.items.filter((i) => i.id !== id);
  save(state);
  notify();
}

export function updateTrip(patch) {
  state.trip = { ...state.trip, ...patch };
  save(state);
  notify();
}

export function resetToSeed() {
  state = structuredClone(SEED_TRIP);
  save(state);
  notify();
}

export function exportJSON() {
  return JSON.stringify(state, null, 2);
}

export function importJSON(json) {
  const parsed = JSON.parse(json);
  if (!parsed.trip || !parsed.items) throw new Error("Invalid trip file");
  state = parsed;
  save(state);
  notify();
}
