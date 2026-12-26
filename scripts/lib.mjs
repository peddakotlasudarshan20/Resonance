import { createHmac } from "node:crypto";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

export const ROOT = fileURLToPath(new URL("..", import.meta.url));
export const PROJECT = "demo-resonance";
export const AUTH_HOST = process.env.FIREBASE_AUTH_EMULATOR_HOST ?? "127.0.0.1:9099";
export const API = process.env.API_URL ?? "http://localhost:8080";
export const LOGINS = `${ROOT}/.demo-logins.local`;

/** The Gradle wrapper. Windows needs the leading dot, because it may not search the current folder. */
export const GRADLE = process.platform === "win32" ? ".\\gradlew.bat" : "./gradlew";
// Gradle refuses to start when JAVA_HOME names a JDK that has been removed; without it, it uses the java on the PATH.
if (process.env.JAVA_HOME && !existsSync(process.env.JAVA_HOME)) {
  console.warn(`JAVA_HOME points to a folder that does not exist (${process.env.JAVA_HOME}). Using the java on the PATH instead.`);
  delete process.env.JAVA_HOME;
}

/** What the API needs to run against the local database and the Auth emulator. */
export const apiEnv = {
  RESONANCE_ENV: "local", DATABASE_URL: "jdbc:postgresql://localhost:5434/resonance", DATABASE_USER: "resonance", DATABASE_PASSWORD: "local-only",
  FIREBASE_AUTH_EMULATOR_HOST: AUTH_HOST, FIREBASE_PROJECT_ID: PROJECT, WEB_ORIGIN: "http://localhost:3000",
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
