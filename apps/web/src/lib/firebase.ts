import { initializeApp } from "firebase/app";
import { initializeAppCheck, getToken, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import { browserLocalPersistence, browserPopupRedirectResolver, connectAuthEmulator, indexedDBLocalPersistence, initializeAuth } from "firebase/auth";
import { setAppCheckSource } from "./api/client";

// These values identify the project; they are not secrets. Access is decided by the API.
const app = initializeApp({
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY ?? "demo-key",
  authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? "demo-resonance",
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
});

// The browser-only parts are left out while Next.js prerenders the empty shell of a page.
export const auth = initializeAuth(app, typeof window === "undefined" ? undefined : {
  persistence: [indexedDBLocalPersistence, browserLocalPersistence],
  // On phones this fetches a Google script at once, so that the pop-up is not blocked. Only the pages with that button pay for it.
  popupRedirectResolver: /^\/(sign-in|join)/.test(location.pathname) ? browserPopupRedirectResolver : undefined,
});

const emulator = process.env.NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR;
if (emulator) connectAuthEmulator(auth, emulator, { disableWarnings: true });

const siteKey = process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY;
if (siteKey) {
  const check = initializeAppCheck(app, { provider: new ReCaptchaEnterpriseProvider(siteKey), isTokenAutoRefreshEnabled: true });
  setAppCheckSource(() => getToken(check).then((t) => t.token, () => null));
}
