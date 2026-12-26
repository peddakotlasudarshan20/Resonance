import { chromium } from "@playwright/test";
const out = process.argv[2];
const b = await chromium.launch({ args: ["--enable-unsafe-swiftshader", "--use-angle=swiftshader"] });
const shot = async (name, path, o = {}, act) => {
  const p = await (await b.newContext({ viewport: { width: 1366, height: 768 }, ...o })).newPage();
  p.on("pageerror", (e) => console.log(name, "PAGEERROR", e.message));
  p.on("console", (m) => { if (m.type() === "error") console.log(name, "CONSOLE", m.text().slice(0, 200)); });
  await p.goto("http://localhost:3000" + path, { waitUntil: "load" });
  if (act) await act(p);
  await p.waitForTimeout(7000);
  await p.screenshot({ path: `${out}/${name}.png` });
  console.log(name, "canvas:", await p.locator("canvas").count());
};
await shot("home", "/");
await Promise.all([
  shot("world", "/", {}, (p) => p.evaluate(() => { const s = [...document.querySelectorAll("section")].at(-1); s.scrollIntoView({ behavior: "instant" }); })),
  shot("join", "/join"),
  shot("phone", "/", { viewport: { width: 390, height: 844 } }),
]);
await b.close();
