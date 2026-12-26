import { ApiError } from "./api/client";

const KNOWN: Record<string, string> = {
  "auth/invalid-credential": "wrong", "auth/wrong-password": "wrong", "auth/user-not-found": "wrong",
  "auth/email-already-in-use": "taken", "auth/weak-password": "weak", "auth/password-does-not-meet-requirements": "weak",
  "auth/invalid-email": "email", "auth/too-many-requests": "slow", "auth/network-request-failed": "offline",
  "auth/popup-closed-by-user": "closed", "auth/cancelled-popup-request": "closed", "auth/popup-blocked": "blocked",
};

/** Firebase speaks in codes; people do not. Never says whether an address has an account at sign-in. */
export function readable(e: unknown, t: (key: string) => string): ApiError {
  if (e instanceof ApiError) return e;
  const code = (e as { code?: string }).code ?? "";
  return new ApiError(0, code, t(`error-${KNOWN[code] ?? "other"}`));
}
