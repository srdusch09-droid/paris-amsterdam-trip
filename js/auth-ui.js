// ---------------------------------------------------------------------------
// Wires the sign-in gate (#auth-gate) to Supabase auth, and reveals #app
// once a session exists for one of the allow-listed emails. app.js and the
// rest of the app don't know or care about auth — they just render whatever
// storage.getState() has, and get called again once initRemote() finishes.
// ---------------------------------------------------------------------------
import { onAuthChange, sendMagicLink, isAllowedEmail, signOut } from "./auth.js";
import { initRemote } from "./storage.js";

const gate = document.getElementById("auth-gate");
const appEl = document.getElementById("app");
const form = document.getElementById("auth-form");
const emailInput = document.getElementById("auth-email");
const submitBtn = document.getElementById("auth-submit");
const statusEl = document.getElementById("auth-status");

function showGate(message = "") {
  gate.hidden = false;
  appEl.hidden = true;
  statusEl.textContent = message;
}

function showApp() {
  gate.hidden = true;
  appEl.hidden = false;
}

let initialized = false;

onAuthChange(async (session) => {
  const email = session?.user?.email;

  if (!email) {
    showGate();
    return;
  }

  if (!isAllowedEmail(email)) {
    statusEl.textContent = `${email} isn't on the trip's guest list. Signed in as the wrong account?`;
    gate.hidden = false;
    appEl.hidden = true;
    return;
  }

  if (initialized) return; // avoid re-running initRemote on token refresh
  initialized = true;
  showApp();
  await initRemote(email);
});

form.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = emailInput.value.trim();
  submitBtn.disabled = true;
  statusEl.textContent = "Sending…";
  const { error } = await sendMagicLink(email);
  submitBtn.disabled = false;
  statusEl.textContent = error
    ? `Couldn't send link: ${error.message}`
    : `Check ${email} for a sign-in link.`;
});

document.getElementById("signout-btn")?.addEventListener("click", async () => {
  initialized = false;
  await signOut();
  document.getElementById("menu-sheet")?.classList.remove("open");
});
