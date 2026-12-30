/**
 * Where the website finds everything else. None of these are secret: every visitor's browser receives them.
 * A build without its own settings talks to the live project, because the alternative is a sign-in page that calls the
 * visitor's own computer and can never work. `next dev` expects the API from `npm run dev` on this computer.
 */
const live = process.env.NODE_ENV === "production";

export const LIVE_SITE = "https://resonance-connect.vercel.app";
export const SITE_URL = process.env.NEXT_PUBLIC_SITE_URL || (live ? LIVE_SITE : "http://localhost:3000");
export const API_URL = process.env.NEXT_PUBLIC_API_URL || (live ? "https://resonance-api-xi.vercel.app" : "http://localhost:8080");
export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://bstttmebroiewbhopgyh.supabase.co";
/** The "publishable" key. Never the secret one. */
export const SUPABASE_KEY = process.env.NEXT_PUBLIC_SUPABASE_KEY || "sb_publishable_ujNF4gUVjjHYlbuduFtxJQ_h0roVuaL";
/** Google is set up in Supabase. "false" hides the button. */
export const GOOGLE = process.env.NEXT_PUBLIC_GOOGLE_SIGN_IN !== "false";
