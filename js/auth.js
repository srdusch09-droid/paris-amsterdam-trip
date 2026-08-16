// ---------------------------------------------------------------------------
// Passwordless email sign-in (magic link) via Supabase Auth.
// Anyone can request a link, but Row Level Security on trip_data only
// grants read/write to the two emails in ALLOWED_EMAILS — everyone else's
// link works but sees nothing.
// ---------------------------------------------------------------------------
import { supabase, ALLOWED_EMAILS } from "./supabaseClient.js";

export function isAllowedEmail(email) {
  return ALLOWED_EMAILS.includes((email || "").trim().toLowerCase());
}

// Calls `callback(session | null)` immediately with the current session,
// then again on every sign-in/sign-out/token-refresh.
export function onAuthChange(callback) {
  supabase.auth.getSession().then(({ data }) => callback(data.session));
  supabase.auth.onAuthStateChange((_event, session) => callback(session));
}

export async function sendMagicLink(email) {
  const redirectTo = window.location.origin + window.location.pathname;
  return supabase.auth.signInWithOtp({
    email: email.trim().toLowerCase(),
    options: { emailRedirectTo: redirectTo },
  });
}

// The same sign-in email also contains a 6-digit code. Verifying it signs
// in the current tab/window directly — no link tap, no handoff to a
// different browser context. This is the reliable path on iOS home-screen
// installs, where tapping the link can land the session somewhere other
// than the installed icon.
export async function verifyEmailCode(email, code) {
  return supabase.auth.verifyOtp({
    email: email.trim().toLowerCase(),
    token: code.trim(),
    type: "email",
  });
}

export async function signOut() {
  await supabase.auth.signOut();
}
