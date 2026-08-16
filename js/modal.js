// ---------------------------------------------------------------------------
// Add/Edit item modal — one form, reused for every category. The start/end
// section labels change based on the selected type (Depart/Arrive for
// transport, Check-in/Check-out for hotels, generic otherwise) so the same
// two date+time pairs make sense for every category.
// ---------------------------------------------------------------------------
import { CATEGORIES } from "./data.js";
import { addItem, updateItem, deleteItem, getCurrentUserEmail } from "./storage.js";
import { isConnected } from "./googleClient.js";
import { pushItemToCalendar, deleteItemFromCalendar } from "./calendarSync.js";

const backdrop = document.getElementById("modal-backdrop");
const form = document.getElementById("item-form");
const startLabelEl = document.getElementById("start-section-label");
const endLabelEl = document.getElementById("end-section-label");
let editingId = null;
let editingItem = null;

function updateSectionLabels() {
  const cat = CATEGORIES[form.type.value] || CATEGORIES.place;
  startLabelEl.textContent = cat.startLabel;
  endLabelEl.textContent = cat.endLabel;
}

form.type.addEventListener("change", updateSectionLabels);

export function openModal({ item = null, defaultDate = null, defaultType = "place" } = {}) {
  editingId = item ? item.id : null;
  editingItem = item;
  form.reset();
  form.type.value = item?.type || defaultType;
  form.title.value = item?.title || "";
  form.startDate.value = item?.startDate || defaultDate || "";
  form.startTime.value = item?.startTime || "";
  form.endDate.value = item?.endDate || "";
  form.endTime.value = item?.endTime || "";
  form.locationName.value = item?.location?.name || "";
  form.address.value = item?.location?.address || "";
  form.confirmation.value = item?.confirmation || "";
  form.notes.value = item?.notes || "";

  updateSectionLabels();
  document.getElementById("modal-title").textContent = item ? "Edit item" : "Add to trip";
  document.getElementById("delete-btn").style.display = item ? "block" : "none";
  backdrop.classList.add("open");
  form.title.focus();
}

export function closeModal() {
  backdrop.classList.remove("open");
  editingId = null;
  editingItem = null;
}

document.getElementById("close-modal").addEventListener("click", closeModal);
backdrop.addEventListener("click", (e) => {
  if (e.target === backdrop) closeModal();
});

document.getElementById("delete-btn").addEventListener("click", () => {
  if (editingId && confirm("Remove this from your trip?")) {
    if (editingItem && isConnected()) {
      deleteItemFromCalendar(editingItem, getCurrentUserEmail());
    }
    deleteItem(editingId);
    closeModal();
  }
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const payload = {
    type: form.type.value,
    title: form.title.value.trim() || CATEGORIES[form.type.value].label,
    startDate: form.startDate.value,
    startTime: form.startTime.value,
    endDate: form.endDate.value || undefined,
    endTime: form.endTime.value || undefined,
    location: { name: form.locationName.value.trim(), address: form.address.value.trim() },
    confirmation: form.confirmation.value.trim(),
    notes: form.notes.value.trim(),
  };
  if (!payload.startDate) {
    alert("Please pick a date.");
    return;
  }
  let savedItem;
  if (editingId) {
    updateItem(editingId, payload);
    savedItem = { ...editingItem, ...payload, id: editingId };
  } else {
    const id = addItem(payload);
    savedItem = { ...payload, id };
  }
  // Best-effort mirror to Google Calendar — never blocks saving locally.
  if (isConnected()) {
    pushItemToCalendar(savedItem, getCurrentUserEmail());
  }
  closeModal();
});
