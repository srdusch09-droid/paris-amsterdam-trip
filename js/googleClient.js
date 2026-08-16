// ---------------------------------------------------------------------------
// Google OAuth — Google Identity Services "token client" flow. No backend
// needed: the browser gets a short-lived access token directly, good for
// ~1hr, used to call the Sheets and Calendar REST APIs straight from here.
// Token lives in memory only (not persisted) — reconnect after a reload or
// once it expires. Client ID is public/safe to ship (same as an app's
// bundle id); it has no power without the user's own consent each time.
// ---------------------------------------------------------------------------
const CLIENT_ID = "273085149625-fvu8b4u7k9l359ifbitk19drf2n8qil4.apps.googleusercontent.com";
const SCOPES = "https://www.googleapis.com/auth/spreadsheets.readonly https://www.googleapis.com/auth/calendar";

let tokenClient = null;
let accessToken = null;
let tokenExpiresAt = 0;
let pendingResolve = null;
let pendingReject = null;

const listeners = new Set();
function notify() {
  listeners.forEach((fn) => fn(isConnected()));
}

export function onGoogleAuthChange(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}

export function isConnected() {
  return !!accessToken && Date.now() < tokenExpiresAt;
}

function loadGis() {
  return new Promise((resolve, reject) => {
    if (window.google?.accounts?.oauth2) return resolve();
    const script = document.createElement("script");
    script.src = "https://accounts.google.com/gsi/client";
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Failed to load Google Identity Services"));
    document.head.appendChild(script);
  });
}

async function ensureTokenClient() {
  await loadGis();
  if (!tokenClient) {
    tokenClient = google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID,
      scope: SCOPES,
      callback: (resp) => {
        if (resp.error) {
          pendingReject?.(resp);
        } else {
          accessToken = resp.access_token;
          // expires_in is seconds; back off 60s so we refresh before it's
          // actually dead mid-request.
          tokenExpiresAt = Date.now() + (resp.expires_in - 60) * 1000;
          notify();
          pendingResolve?.(resp);
        }
        pendingResolve = null;
        pendingReject = null;
      },
    });
  }
  return tokenClient;
}

// Prompts the Google consent popup (only shows full consent UI the first
// time or after a scope change; subsequent calls are near-silent).
export async function connectGoogle() {
  const client = await ensureTokenClient();
  return new Promise((resolve, reject) => {
    pendingResolve = resolve;
    pendingReject = reject;
    client.requestAccessToken({ prompt: accessToken ? "" : "consent" });
  });
}

export function disconnectGoogle() {
  if (accessToken && window.google?.accounts?.oauth2) {
    google.accounts.oauth2.revoke(accessToken, () => {});
  }
  accessToken = null;
  tokenExpiresAt = 0;
  notify();
}

export async function apiFetch(url, opts = {}) {
  if (!isConnected()) throw new Error("Not connected to Google");
  const res = await fetch(url, {
    ...opts,
    headers: { ...(opts.headers || {}), Authorization: `Bearer ${accessToken}` },
  });
  if (!res.ok) {
    const body = await res.text().catch(() => "");
    throw new Error(`Google API ${res.status}: ${body.slice(0, 200)}`);
  }
  return res.status === 204 ? null : res.json();
}
