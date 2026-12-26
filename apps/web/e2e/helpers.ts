import { expect, test as base, type Browser, type Page } from "@playwright/test";
import { readFileSync } from "node:fs";
import { totp } from "../../../scripts/lib.mjs";

const AUTH = "http://127.0.0.1:9099";
const PROJECT = "demo-resonance";
export const API = "http://localhost:8080/api/v1";
export const PASSWORD = "correct horse battery";

/** Any console error or uncaught exception fails the test, unless the test expected that refusal. */
export const test = base.extend<{ problems: { allow: (r: RegExp) => void } }>({
  problems: [async ({ page }, use) => {
    const seen: string[] = [];
    const allowed: RegExp[] = [];
    page.on("pageerror", (e) => seen.push(e.message));
    // Google is not reachable from every test machine.
    page.on("console", (m) => { if (m.type() === "error" && !m.location().url.startsWith("https://apis.google.com/")) seen.push(m.text()); });
    await use({ allow: (r) => allowed.push(r) });
    expect(seen.filter((s) => !allowed.some((r) => r.test(s)))).toEqual([]);
  }, { auto: true }],
});
export { expect };

let made = 0;
export const newEmail = (name: string) => `${name}-${Date.now()}-${process.pid}-${++made}@e2e.test`;

/** The emulator keeps the links it would have emailed. */
export async function emailedLink(email: string, type: "VERIFY_EMAIL" | "PASSWORD_RESET"): Promise<string> {
  let link: string | undefined;
  await expect(async () => {
    const { oobCodes } = await (await fetch(`${AUTH}/emulator/v1/projects/${PROJECT}/oobCodes`)).json();
    link = oobCodes.findLast((o: { email: string; requestType: string }) => o.email === email && o.requestType === type)?.oobLink;
    expect(link).toBeTruthy();
  }).toPass();
  return link!;
}

export async function hasSignIn(email: string): Promise<boolean> {
  const r = await fetch(`${AUTH}/identitytoolkit.googleapis.com/v1/projects/${PROJECT}/accounts:lookup`, { method: "POST", headers: { Authorization: "Bearer owner", "Content-Type": "application/json" }, body: JSON.stringify({ email: [email] }) });
  return !!(await r.json()).users?.length;
}

/** Joins through the screens, exactly as a person would. */
export async function join(page: Page, name: string, email: string) {
  await page.goto("/join");
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Date of birth").fill("1998-03-14");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page.getByRole("heading", { name: "Confirm your email address" })).toBeVisible();
  expect((await fetch(await emailedLink(email, "VERIFY_EMAIL"))).ok).toBe(true);
  await page.getByRole("button", { name: "I have confirmed it" }).click();
  await expect(page.getByRole("heading", { name: "What are you curious about?" })).toBeVisible();
}

export async function finishQuestions(page: Page) {
  for (const q of ["What can you do?", "What help do you need?", "What describes you?"]) {
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByRole("heading", { name: q })).toBeVisible();
  }
  await page.getByRole("button", { name: "Open Resonance" }).click();
  await expect(page.getByRole("heading", { name: /^Hello/ })).toBeVisible();
}

export async function newPerson(browser: Browser, name: string) {
  const page = await (await browser.newContext()).newPage();
  const email = newEmail(name.toLowerCase());
  await join(page, name, email);
  await finishQuestions(page);
  return { page, email, name };
}

export async function signIn(page: Page, email: string, password: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
}

type Logins = { password: string; accounts: { email: string; authenticatorKey?: string }[] };
export const demo = () => JSON.parse(readFileSync(new URL("../../../.demo-logins.local", import.meta.url), "utf8")) as Logins;

/** Opens the staff area with a password and a code. Each code works once, so a used one means waiting for the next. */
export async function openStaff(page: Page, who: string) {
  const { password, accounts } = demo();
  const account = accounts.find((a) => a.email === `${who}@demo.test`)!;
  await signIn(page, account.email, password);
  await expect(page.getByRole("heading", { name: /^Hello/ })).toBeVisible();
  await page.goto("/staff");
  await enterCode(page, account.authenticatorKey!);
  await expect(page.getByRole("navigation", { name: "Resonance administration" })).toBeVisible();
}

export async function enterCode(page: Page, key: string) {
  await expect(async () => {
    await page.getByLabel("6-digit code").fill(totp(key));
    await page.getByRole("button", { name: "Continue" }).click();
    await expect(page.getByLabel("6-digit code")).toBeHidden({ timeout: 1500 });
  }).toPass({ intervals: [6000], timeout: 40_000 });
}
