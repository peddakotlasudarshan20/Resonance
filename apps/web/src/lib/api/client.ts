import createClient from "openapi-fetch";
import { API_URL, LIVE_SITE, SITE_URL } from "../public-config";
import type { paths } from "./schema";
import type { Schemas } from "./schema-types";

export type { Schemas };
export type Me = Schemas["Me"];

/** A refusal from the API, with the code the interface acts on. */
export class ApiError extends Error {
  constructor(readonly status: number, readonly code: string, message: string, readonly fields: Record<string, string> = {}) {
    super(message);
  }
}

let idToken: (() => Promise<string | null>) | null = null;
let staffToken: string | null = null;
export const setIdTokenSource = (source: typeof idToken) => { idToken = source; };
export const setStaffToken = (token: string | null) => { staffToken = token; };
let appCheck: (() => Promise<string | null>) | null = null;
export const setAppCheckSource = (source: typeof appCheck) => { appCheck = source; };

export const api = createClient<paths>({ baseUrl: API_URL });

api.use({
  async onRequest({ request }) {
    const token = await idToken?.();
    if (token) request.headers.set("Authorization", `Bearer ${token}`);
    const check = await appCheck?.();
    if (check) request.headers.set("X-Firebase-AppCheck", check);
    if (staffToken && new URL(request.url).pathname.startsWith("/api/v1/staff")) request.headers.set("X-Staff-Session", staffToken);
    return request;
  },
});

type Reply<T> = { data?: T; error?: unknown; response: Response };

/** Gives the data, or throws an {@link ApiError}: one way to fail, everywhere. */
export async function unwrap<T>(call: Promise<Reply<T>>): Promise<T> {
  let reply: Reply<T>;
  try {
    reply = await call;
  } catch {
    // The API answers only the addresses it knows, and a refusal looks to a browser like no answer at all.
    const copy = typeof location !== "undefined" && location.origin !== SITE_URL && location.hostname !== "localhost";
    throw new ApiError(0, "OFFLINE", copy ? `This is a copy of Resonance that is not connected. Use ${LIVE_SITE} instead.` : "We could not reach Resonance. Check your connection and try again.");
  }
  if (reply.response.ok) return reply.data as T;
  const p = (reply.error ?? {}) as { code?: string; detail?: string; fields?: Record<string, string> };
  throw new ApiError(reply.response.status, p.code ?? "UNKNOWN", p.detail ?? "Something went wrong. Please try again.", p.fields);
}

/** The same request, sign-in and errors as `api`, for the parts described in ./network.ts. */
export async function call<T = void>(method: "GET" | "POST" | "PUT" | "DELETE", path: string, body?: unknown): Promise<T> {
  return unwrap<T>(raw(method, path, body instanceof Blob ? body : body === undefined ? undefined : JSON.stringify(body), body instanceof Blob ? "application/octet-stream" : "application/json").then(async (response) => {
    const text = await response.text();
    const parsed = text ? JSON.parse(text) as unknown : undefined;
    return response.ok ? { data: parsed as T, response } : { error: parsed, response };
  }));
}

/** Files arrive through a request with the member's token, because a plain link could not carry one. */
export async function download(path: string): Promise<Blob> {
  const response = await raw("GET", path).catch(() => null);
  if (!response?.ok) throw new ApiError(response?.status ?? 0, "FILE", "That file could not be opened. Try again.");
  return response.blob();
}

async function raw(method: string, path: string, body?: BodyInit, type?: string): Promise<Response> {
  const headers = new Headers();
  if (body !== undefined && type) headers.set("Content-Type", type);
  const token = await idToken?.();
  if (token) headers.set("Authorization", `Bearer ${token}`);
  const check = await appCheck?.();
  if (check) headers.set("X-Firebase-AppCheck", check);
  if (staffToken && path.startsWith("/staff")) headers.set("X-Staff-Session", staffToken);
  return fetch(`${API_URL}/api/v1${path}`, { method, headers, body });
}

let woken = false;
/** The server sleeps when nobody is here. Knocking as soon as someone arrives means it is up by the time they sign in. */
export function wake() {
  if (woken) return;
  woken = true;
  void api.GET("/api/v1/status").catch(() => { woken = false; });
}
