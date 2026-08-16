# Paris & Amsterdam 2026 — Trip App

A installable-on-iPhone trip planner, built as a plain HTML/CSS/JS Progressive
Web App (no Node, no Xcode, no Apple Developer account required). Install via
Safari → Share → **Add to Home Screen** and it behaves like a native app
(icon, full-screen, offline-capable shell).

## Status: v1 shell (local-only)

What works right now:
- **Itinerary tab** — day-by-day view (9/2–9/11), numbered stops, category
  icons, hotel banner for whichever hotel you're staying at that day.
- **Overview tab** — everything grouped by type (Flights, Transit, Hotels and
  lodging, Restaurants, Things to do, Places to visit), like Wanderlog's
  Overview page.
- **Optimize route** — for any day with 2+ stops that have addresses, opens
  Google Maps with all of them queued as a multi-stop route (Maps itself
  handles sequencing/optimizing and gives you live drive/walk/transit times).
  No API key needed for this.
- **Add / edit / delete** any flight, train, hotel, restaurant, tour, or
  place via the ＋ button or by tapping a card.
- **Data persistence** — saved to the phone's local storage. Export/Import
  JSON backup available from the ⋯ menu (useful until real sync is wired up).

What's seeded: your confirmed trip skeleton (Chicago→Paris 9/2–9/3, Paris
days, train to Amsterdam 9/7, fly home 9/11) with **placeholder** flights/
train/hotels marked "tap to edit" — swap in your real confirmation numbers,
flight numbers, and hotel names/addresses.

## Not built yet (needs your input / an account you create)

These need something only you can do — I can't create accounts on your
behalf. Once you've done the one-time setup below, tell me and I'll wire up
the corresponding feature:

1. **Cross-device sync with Sarah** — needs a [Supabase](https://supabase.com)
   project (free tier). Sign up, and I'll add auth + realtime sync so you
   both see the same live trip data instead of two separate local copies.
2. **A stable URL** (instead of your Mac's local IP, which only works on
   your home Wi-Fi) — needs a static host. Easiest no-CLI option: a free
   [GitHub](https://github.com) account, I push this folder to a repo, you
   flip on GitHub Pages. Gives a permanent `https://` URL you can each
   install from anywhere.
3. **Google Calendar / Gmail / Sheets sync** — needs a
   [Google Cloud Console](https://console.cloud.google.com) project with
   OAuth credentials (free). I'll walk you through creating it when we get
   there; you approve the consent screen, I never see your password.
4. **Google Maps saved lists** — no API exists for personal starred lists.
   Export via Google Takeout when ready and I'll build an importer.
5. **Live route timing/mileage inline** (like Wanderlog's "1 hr 24 min,
   35.6 mi" shown directly in the UI) — needs a Google Maps Platform API key
   (Distance Matrix API), which has a generous free tier but does need a
   Google Cloud billing-enabled project.

## Running it locally

```
cd "Travel App"
python3 -m http.server 8420
```

Then visit `http://localhost:8420` on this Mac, or `http://<your-mac-IP>:8420`
from your iPhone on the same Wi-Fi.

## File structure

```
index.html        App shell, tab bar, add/edit modal markup
manifest.json      PWA install metadata (name, icons, colors)
sw.js              Offline app-shell cache (service worker)
css/styles.css     All styling (light + dark mode)
js/data.js         Trip data model, seed data, date helpers
js/storage.js      Persistence layer (localStorage today, Supabase later)
js/maps.js         Google Maps directions/route link builders
js/render.js       Overview + Itinerary rendering
js/modal.js        Add/edit item form logic
js/app.js          Bootstrapping, tabs, menu, service worker registration
icons/             Generated app icons (apple-touch-icon, PWA icons)
```
