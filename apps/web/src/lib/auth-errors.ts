import { ApiError } from "./api/client";

const KNOWN: Record<string, string> = {
  invalid_credentials: "wrong", user_not_found: "wrong",
  user_already_exists: "taken", email_exists: "taken", weak_password: "weak", same_password: "same",
  validation_failed: "email", email_address_invalid: "email", email_address_not_authorized: "mail", email_not_confirmed: "unconfirmed",
  over_request_rate_limit: "slow", over_email_send_rate_limit: "mail-slow", otp_expired: "expired",
  phone_invalid: "phone", phone_provider_disabled: "sms", sms_send_failed: "sms", over_sms_send_rate_limit: "sms-slow",
  unexpected_failure: "server", provider_cancelled: "cancelled", provider_failed: "provider", signup_disabled: "server",
};

/** Supabase speaks in codes; people do not. Never says whether an address has an account at sign-in. */
export function readable(e: unknown, t: (key: string) => string): ApiError {
  if (e instanceof ApiError) return e;
  const { code = "", name, status } = e as { code?: string; name?: string; status?: number };
  // The library uses one name for "no answer" and for "the server failed", but only the second has a status.
  const key = name === "AuthRetryableFetchError" ? (status ? "server" : "offline") : KNOWN[code] ?? "other";
  return new ApiError(0, code, t(`error-${key}`));
}

/** Supabase returns its errors; the screens want them thrown, like every other failure. */
export async function must<R extends { data: unknown; error: unknown }>(call: Promise<R>): Promise<Extract<R, { error: null }>["data"]> {
  const { data, error } = await call;
  if (error) throw error;
  return data as Extract<R, { error: null }>["data"];
}
