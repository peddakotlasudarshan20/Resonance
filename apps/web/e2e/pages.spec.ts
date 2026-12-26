import AxeBuilder from "@axe-core/playwright";
import { type Page } from "@playwright/test";
import { demo, expect, signIn, test } from "./helpers";

const PUBLIC = ["/", "/about", "/how-it-works", "/explore/researchers", "/explore/projects", "/communities", "/opportunities", "/companies", "/universities", "/security", "/guidelines", "/privacy", "/terms", "/copyright", "/research-integrity", "/help", "/contact", "/sign-in", "/join", "/reset-password"];
const SIGNED_IN = ["/app", "/app/people", "/app/projects", "/app/projects/new", "/app/messages", "/app/organisations", "/app/organisations/new", "/app/profile", "/app/settings"];

async function check(page: Page, path: string, theme: string) {
  await page.goto(path);
  await page.waitForLoadState("networkidle");
  const axe = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"]).analyze();
  expect.soft(axe.violations.map((v) => `${path} ${theme}: ${v.id} ${v.nodes.slice(0, 3).map((n) => n.target + " " + (n.any[0]?.message ?? "")).join(" | ")}`)).toEqual([]);
  for (const width of [320, 768, 1366]) {
    await page.setViewportSize({ width, height: 768 });
    expect.soft(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), `${path} at ${width}px`).toBeLessThanOrEqual(0);
  }
}

for (const theme of ["light", "dark", "mono"]) {
  test(`public pages are accessible and fit every width: ${theme}`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    for (const path of PUBLIC) await check(page, path, theme);
  });
  test(`signed-in pages are accessible and fit every width: ${theme}`, async ({ page }) => {
    test.setTimeout(90_000);
    await page.addInitScript((t) => localStorage.setItem("theme", t), theme);
    await signIn(page, "faculty@demo.test", demo().password);
    await expect(page.getByRole("heading", { name: /^Hello/ })).toBeVisible();
    const org = await page.locator("aside select option").nth(1).getAttribute("value");
    for (const path of [...SIGNED_IN, `/app/organisations/${org}`]) await check(page, path, theme);
  });
}
