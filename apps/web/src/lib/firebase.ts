import { initializeApp } from "firebase/app";
import { getToken, initializeAppCheck, ReCaptchaEnterpriseProvider } from "firebase/app-check";
import { setAppCheckSource } from "./api/client";

/** Firebase App Check: proves to the API that a request comes from this site. Loaded only when a site key is set. */
const check = initializeAppCheck(initializeApp({
  apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
  projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
  appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
}), { provider: new ReCaptchaEnterpriseProvider(process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY!), isTokenAutoRefreshEnabled: true });
setAppCheckSource(() => getToken(check).then((t) => t.token, () => null));
