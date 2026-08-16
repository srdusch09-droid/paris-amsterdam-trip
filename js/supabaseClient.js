// ---------------------------------------------------------------------------
// Supabase project config. The publishable/anon key is safe to ship in
// client-side code — it has no power on its own. Every read/write to
// trip_data is gated by the Row Level Security policies set up in the
// Supabase SQL editor, which only allow the two emails in ALLOWED_EMAILS.
// ---------------------------------------------------------------------------
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

export const SUPABASE_URL = "https://phohyatwenhbpjlqndhl.supabase.co";
export const SUPABASE_ANON_KEY = "sb_publishable_YSXo8VzvDm6sc8fDHE0nVg_znCyHYQJ";
export const ALLOWED_EMAILS = ["srdusch09@gmail.com", "sarah.estok7@gmail.com"];
export const TRIP_ID = "paris-amsterdam-2026";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    persistSession: true,
    autoRefreshToken: true,
    // "implicit" (not the default "pkce") because the magic-link email is
    // very likely opened in a different browser context than the one that
    // requested it — e.g. tapped from the Gmail app on iOS, which is a
    // different webview than Safari. PKCE requires matching local state
    // between those two contexts and fails in exactly that case; implicit
    // puts the session token straight in the redirect URL instead.
    flowType: "implicit",
  },
});
