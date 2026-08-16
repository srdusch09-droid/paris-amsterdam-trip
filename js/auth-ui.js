// ---------------------------------------------------------------------------
// Wires the sign-in gate (#auth-gate) to Supabase auth, and reveals #app
// once a session exists for one of the allow-listed emails. app.js and the
// rest of the app don't know or care about auth — they just render whatever
// storage.getState() has, and get called again once initRemote() finishes.
// ---------------------------------------------------------------------------
import { onAuthChange, sendMagicLink, verifyEmailCode, isAllowedEmail, signOut } from "./auth.js";
import { initRemote } from "./storage.js";

const gate = document.getElementById("auth-gate");
const appEl = document.getElementById("app");
const form = document.getElementById("auth-form");
const emailInput = document.getElementById("auth-email");
const submitBtn = document.getElementById("auth-submit");
const statusEl = document.getElementById("auth-status");
const codeForm = document.getElementById("auth-code-form");
const codeInput = document.getElementById("auth-code");
const codeSubmitBtn = document.getElementById("auth-code-submit");
const codeHint = document.getElementById("auth-code-hint");

function showGate(message = "") {
  gate.hidden = false;
  appEl.hidden = true;
  statusEl.textContent = message;
  codeForm.hidden = true;
  codeHint.hidden = true;
  codeInput.value = "";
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
  if (error) {
    statusEl.textContent = `Couldn't send link: ${error.message}`;
    return;
  }
  statusEl.textContent = `Check ${email} for a sign-in link.`;
  // Reveal the code path once we know an email is actually in flight —
  // the 6-digit code is in that same email, next to the link.
  codeForm.hidden = false;
  codeHint.hidden = false;
  codeInput.focus();
});

codeForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const email = emailInput.value.trim();
  const code = codeInput.value.trim();
  if (!email) {
    statusEl.textContent = "Enter your email above first, then request a code.";
    return;
  }
  codeSubmitBtn.disabled = true;
  statusEl.textContent = "Verifying…";
  const { error } = await verifyEmailCode(email, code);
  codeSubmitBtn.disabled = false;
  if (error) {
    statusEl.textContent = `Couldn't verify that code: ${error.message}`;
  }
  // On success, onAuthChange above fires automatically once Supabase
  // updates the session — no need to do anything else here.
});

document.getElementById("signout-btn")?.addEventListener("click", async () => {
  initialized = false;
  await signOut();
  document.getElementById("menu-sheet")?.classList.remove("open");
});
