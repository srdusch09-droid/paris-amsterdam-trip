// ---------------------------------------------------------------------------
// Add/Edit item modal — one form, reused for every category.
// ---------------------------------------------------------------------------
import { CATEGORIES } from "./data.js";
import { addItem, updateItem, deleteItem } from "./storage.js";

const backdrop = document.getElementById("modal-backdrop");
const form = document.getElementById("item-form");
let editingId = null;

export function openModal({ item = null, defaultDate = null, defaultType = "place" } = {}) {
  editingId = item ? item.id : null;
  form.reset();
  form.type.value = item?.type || defaultType;
  form.title.value = item?.title || "";
  form.date.value = item?.date || defaultDate || "";
  form.endDate.value = item?.endDate || "";
  form.startTime.value = item?.startTime || "";
  form.locationName.value = item?.location?.name || "";
  form.address.value = item?.location?.address || "";
  form.confirmation.value = item?.confirmation || "";
  form.notes.value = item?.notes || "";

  document.getElementById("modal-title").textContent = item ? "Edit item" : "Add to trip";
  document.getElementById("delete-btn").style.display = item ? "block" : "none";
  backdrop.classList.add("open");
  form.title.focus();
}

export function closeModal() {
  backdrop.classList.remove("open");
  editingId = null;
}

document.getElementById("close-modal").addEventListener("click", closeModal);
backdrop.addEventListener("click", (e) => {
  if (e.target === backdrop) closeModal();
});

document.getElementById("delete-btn").addEventListener("click", () => {
  if (editingId && confirm("Remove this from your trip?")) {
    deleteItem(editingId);
    closeModal();
  }
});

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const payload = {
    type: form.type.value,
    title: form.title.value.trim() || CATEGORIES[form.type.value].label,
    date: form.date.value,
    endDate: form.endDate.value || undefined,
    startTime: form.startTime.value,
    location: { name: form.locationName.value.trim(), address: form.address.value.trim() },
    confirmation: form.confirmation.value.trim(),
    notes: form.notes.value.trim(),
  };
  if (!payload.date) {
    alert("Please pick a date.");
    return;
  }
  if (editingId) {
    updateItem(editingId, payload);
  } else {
    addItem(payload);
  }
  closeModal();
});
