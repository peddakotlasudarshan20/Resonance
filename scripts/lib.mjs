import { createHmac } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import { homedir } from "node:os";
import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("..", import.meta.url));
/** The live project. The key identifies the website and is public by design; the database password is not here. */
export const SUPABASE_URL = "https://bstttmebroiewbhopgyh.supabase.co";
export const LOGINS = `${ROOT}/.demo-logins.local`;

/** The Gradle wrapper. Windows needs the leading dot, because it may not search the current folder. */
export const GRADLE = process.platform === "win32" ? ".\\gradlew.bat" : "./gradlew";
// Gradle refuses to start when JAVA_HOME names a JDK that has been removed; without it, it uses the java on the PATH.
if (process.env.JAVA_HOME && !existsSync(process.env.JAVA_HOME)) {
  console.warn(`JAVA_HOME points to a folder that does not exist (${process.env.JAVA_HOME}). Using the java on the PATH instead.`);
  delete process.env.JAVA_HOME;
}

/** The throwaway copy that the browser tests use. Its own ports, so it never meets a site you have open. */
export const TEST = { api: "http://localhost:8180", web: "http://localhost:3100", supabase: "http://127.0.0.1:54321", mail: "http://127.0.0.1:54324", folder: `${ROOT}/supabase/.temp/test-stack` };

/** Settings for reaching the live database from this computer. They stay in your home folder, outside the repository. */
export const LIVE_ENV = `${homedir()}/.resonance/api.env`;
export function liveEnv() {
  if (!existsSync(LIVE_ENV)) throw new Error(`${LIVE_ENV} is missing. See "Start it on your computer" in README.md.`);
  return Object.fromEntries(readFileSync(LIVE_ENV, "utf8").split(/\r?\n/).filter((l) => /^\w+=/.test(l)).map((l) => [l.slice(0, l.indexOf("=")), l.slice(l.indexOf("=") + 1)]));
}
export const testApiEnv = {
  RESONANCE_ENV: "local", PORT: "8180", SUPABASE_URL: TEST.supabase, WEB_ORIGIN: TEST.web,
  DATABASE_URL: "jdbc:postgresql://127.0.0.1:54322/postgres", DATABASE_USER: "postgres", DATABASE_PASSWORD: "postgres", DATABASE_SCHEMA: "resonance",
};

/** Asks until something answers. */
export async function ready(name, url, seconds = 180) {
  for (let i = 0; i < seconds * 2; i++) {
    try { if ((await fetch(url)).status < 500) return; } catch { /* not up yet */ }
    await new Promise((r) => setTimeout(r, 500));
  }
  throw new Error(`${name} did not start within ${seconds} seconds.`);
}

/** The six digits an authenticator app would show (RFC 6238). */
export function totp(secret, at = Date.now()) {
  const alphabet = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
  const bits = [...secret.replaceAll(" ", "")].map((c) => alphabet.indexOf(c).toString(2).padStart(5, "0")).join("");
  const key = Buffer.from(bits.match(/.{8}/g).map((b) => parseInt(b, 2)));
  const step = Buffer.alloc(8);
  step.writeBigUInt64BE(BigInt(Math.floor(at / 30_000)));
  const mac = createHmac("sha1", key).update(step).digest();
  const offset = mac[19] & 15;
  return String((mac.readUInt32BE(offset) & 0x7fffffff) % 1_000_000).padStart(6, "0");
}
