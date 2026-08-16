import { getTrip, subscribe, exportJSON, importJSON } from "./storage.js";
import { renderOverview, renderItinerary, renderMaps } from "./render.js";
import { openModal } from "./modal.js";
import { onIdeasChange } from "./sheetsImport.js";

const tabs = ["overview", "itinerary", "maps"];
let activeTab = "itinerary";

const tripNameEl = document.getElementById("trip-name");
const contentEl = document.getElementById("content");
const tabBar = document.getElementById("tab-bar");

function render() {
  tripNameEl.textContent = getTrip().name;
  tabBar.querySelectorAll("button").forEach((b) => b.classList.toggle("active", b.dataset.tab === activeTab));
  if (activeTab === "overview") renderOverview(contentEl);
  else if (activeTab === "itinerary") renderItinerary(contentEl);
  else renderMaps(contentEl);
}

tabBar.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-tab]");
  if (!btn) return;
  activeTab = btn.dataset.tab;
  render();
});

document.getElementById("fab-add").addEventListener("click", () => openModal({}));

// Overflow menu: export / import (local JSON backup tools — independent of
// Supabase sync, handy before a trip with spotty signal). There is no
// "reset to template" here on purpose: this app has one shared, synced trip
// and no safe placeholder data to reset to — see SEED_TRIP in data.js.
const menuBtn = document.getElementById("menu-btn");
const menuSheet = document.getElementById("menu-sheet");
menuBtn.addEventListener("click", () => menuSheet.classList.toggle("open"));
document.getElementById("export-btn").addEventListener("click", () => {
  const blob = new Blob([exportJSON()], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "trip-backup.json";
  a.click();
  URL.revokeObjectURL(url);
  menuSheet.classList.remove("open");
});
document.getElementById("import-input").addEventListener("change", (e) => {
  const file = e.target.files[0];
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      importJSON(reader.result);
      menuSheet.classList.remove("open");
    } catch (err) {
      alert("That file doesn't look like a valid trip backup.");
    }
  };
  reader.readAsText(file);
});
subscribe(render);
onIdeasChange(render);
render();

// Register service worker for installability / offline shell
if ("serviceWorker" in navigator) {
  window.addEventListener("load", () => {
    navigator.serviceWorker.register("./sw.js").catch((err) => console.warn("SW registration failed", err));
  });
}
