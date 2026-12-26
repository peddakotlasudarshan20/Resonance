import { createClient } from "@supabase/supabase-js";

// These values identify the project; they are not secrets. Access is decided by the API.
// The placeholders only let the empty shell of a page be prerendered; a build for the web needs the real ones.
export const auth = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL ?? "http://127.0.0.1:54321",
  process.env.NEXT_PUBLIC_SUPABASE_KEY ?? "not-set",
  // "implicit" lets the link in an email work on a different device from the one that asked for it.
  { auth: { flowType: "implicit", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true } },
).auth;

/** Google needs its own setup in Supabase, so the button appears only once that is done. */
export const GOOGLE = process.env.NEXT_PUBLIC_GOOGLE_SIGN_IN === "true";

/** What someone typed before confirming their address. It waits in this browser only, and goes once the account exists. */
export type Pending = { email: string; name: string; born: string };
const KEY = "joining";
export const pending = {
  get(): Pending | null {
    try { return JSON.parse(localStorage.getItem(KEY) ?? "null") as Pending | null; } catch { return null; }
  },
  set(p: Pending) { try { localStorage.setItem(KEY, JSON.stringify(p)); } catch { /* Private browsing: the form asks again. */ } },
  clear() { try { localStorage.removeItem(KEY); } catch { /* Nothing was kept. */ } },
};
