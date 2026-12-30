import { createClient } from "@supabase/supabase-js";
import { SUPABASE_KEY, SUPABASE_URL } from "./public-config";

export { GOOGLE } from "./public-config";

/**
 * When Google or an emailed link fails, the reason comes back in the address. It is read here, before the client below
 * tidies the address away, so that the page can say what happened instead of quietly showing the form again.
 */
export const returned: { code: string } | null = (() => {
  if (typeof window === "undefined") return null;
  const parts = new URLSearchParams(`${location.hash.slice(1)}&${location.search.slice(1)}`);
  if (!parts.get("error")) return null;
  console.warn("Sign-in came back with an error:", parts.get("error"), parts.get("error_code"), parts.get("error_description"));
  return { code: parts.get("error_code") === "otp_expired" ? "otp_expired" : parts.get("error") === "access_denied" ? "provider_cancelled" : "provider_failed" };
})();

export const auth = createClient(SUPABASE_URL, SUPABASE_KEY, {
  // "implicit" lets the link in an email work on a different device from the one that asked for it.
  auth: { flowType: "implicit", persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
}).auth;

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
