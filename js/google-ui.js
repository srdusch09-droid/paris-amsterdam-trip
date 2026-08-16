// ---------------------------------------------------------------------------
// Wires the overflow menu's Google buttons (Connect, Import from Sheet,
// Sync Calendar) and the import-review panel. Mirrors the auth-ui.js /
// auth.js split: this file owns DOM/UI, googleClient.js / sheetsImport.js /
// calendarSync.js own the actual API work.
// ---------------------------------------------------------------------------
import { connectGoogle, disconnectGoogle, isConnected, onGoogleAuthChange } from "./googleClient.js";
import { findNewAccommodations, refreshIdeas } from "./sheetsImport.js";
import { pullNewEventsFromCalendar } from "./calendarSync.js";
import { addItem, getCurrentUserEmail } from "./storage.js";

function esc(s) {
  const d = document.createElement("div");
  d.textContent = s ?? "";
  return d.innerHTML;
}

const connectBtn = document.getElementById("google-connect-btn");
const importBtn = document.getElementById("import-sheet-btn");
const syncBtn = document.getElementById("calendar-sync-btn");
const menuSheet = document.getElementById("menu-sheet");
const importBackdrop = document.getElementById("import-backdrop");
const importList = document.getElementById("import-list");

function updateConnectBtn() {
  connectBtn.textContent = isConnected() ? "✅ Google connected (tap to disconnect)" : "🔗 Connect Google";
}
onGoogleAuthChange(updateConnectBtn);
updateConnectBtn();

connectBtn.addEventListener("click", async () => {
  if (isConnected()) {
    disconnectGoogle();
    return;
  }
  connectBtn.textContent = "Connecting…";
  try {
    await connectGoogle();
    refreshIdeas().catch((err) => console.warn("Ideas refresh failed", err));
  } catch (err) {
    console.error(err);
    alert("Couldn't connect to Google. Please try again.");
  } finally {
    updateConnectBtn();
  }
});

async function ensureConnected() {
  if (isConnected()) return true;
  try {
    await connectGoogle();
    return true;
  } catch {
    alert("Connect Google first (menu → Connect Google).");
    return false;
  } finally {
    updateConnectBtn();
  }
}

importBtn.addEventListener("click", async () => {
  menuSheet.classList.remove("open");
  if (!(await ensureConnected())) return;

  importList.innerHTML = "<p class='import-status'>Checking the sheet…</p>";
  importBackdrop.classList.add("open");

  try {
    const rows = await findNewAccommodations();
    if (!rows.length) {
      importList.innerHTML = "<p class='import-status'>Nothing new — everything in the sheet is already in your trip.</p>";
      return;
    }
    importList.innerHTML = "";
    rows.forEach((row) => {
      const rowEl = document.createElement("div");
      rowEl.className = "import-row";
      const sub = [row.details, row.start && row.end ? `${row.start} – ${row.end}` : row.start, row.notes]
        .filter(Boolean)
        .join(" · ");
      rowEl.innerHTML = `
        <div class="import-row-body">
          <div class="import-row-title">${esc(row.title)}</div>
          ${sub ? `<div class="import-row-sub">${esc(sub)}</div>` : ""}
        </div>
        <button type="button" class="import-row-add">Add</button>`;
      rowEl.querySelector(".import-row-add").addEventListener("click", () => {
        addItem({
          type: "place",
          title: row.title,
          startDate: "",
          startTime: "",
          location: { name: "", address: "" },
          notes: [row.details, row.start && `Sheet dates: ${row.start}${row.end ? " – " + row.end : ""}`, row.notes]
            .filter(Boolean)
            .join("\n"),
          editMe: true,
        });
        rowEl.remove();
        if (!importList.querySelector(".import-row")) {
          importList.innerHTML = "<p class='import-status'>All done!</p>";
        }
      });
      importList.appendChild(rowEl);
    });
  } catch (err) {
    console.error(err);
    importList.innerHTML = `<p class="import-status">Couldn't read the sheet: ${esc(err.message)}</p>`;
  }
});

document.getElementById("close-import").addEventListener("click", () => importBackdrop.classList.remove("open"));
importBackdrop.addEventListener("click", (e) => {
  if (e.target === importBackdrop) importBackdrop.classList.remove("open");
});

syncBtn.addEventListener("click", async () => {
  menuSheet.classList.remove("open");
  if (!(await ensureConnected())) return;

  const originalLabel = syncBtn.textContent;
  syncBtn.textContent = "Syncing…";
  try {
    const added = await pullNewEventsFromCalendar(getCurrentUserEmail(), addItem);
    alert(added ? `Pulled ${added} new event${added === 1 ? "" : "s"} from your Google Calendar.` : "Your Google Calendar is already in sync.");
  } catch (err) {
    console.error(err);
    alert("Sync failed: " + err.message);
  } finally {
    syncBtn.textContent = originalLabel;
  }
});
