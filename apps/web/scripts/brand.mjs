// Draws every logo file from the one source in src/components. Run: node scripts/brand.mjs
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import sharp from "sharp";
import { figurePath } from "../src/lib/figure.ts";

const root = new URL("..", import.meta.url).pathname;
const word = JSON.parse(readFileSync(`${root}src/components/wordmark.json`, "utf8"));
const source = readFileSync(`${root}src/components/logo.tsx`, "utf8");
const [left, centre, right] = ["left", "centre", "right"].map((k) => source.match(new RegExp(`${k}: "([^"]+)"`))[1]);
const mark = `<path d="${left}"/><path fill-rule="evenodd" d="${centre}"/><path d="${right}"/>`;
const NIGHT = "#070D1C", INK = "#0E1830", LIGHT = "#E8EEF8", BRASS = "#E6B85C";
const svg = (w, h, body, fill) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" fill="${fill}">${body}</svg>\n`;
const wordAt = (x, baseline, height) => { const s = height / word.cap; return { body: `<path transform="translate(${x} ${baseline}) scale(${s.toFixed(5)})" d="${word.d}"/>`, width: word.w * s }; };

mkdirSync(`${root}public/brand`, { recursive: true });
mkdirSync(`${root}public/icons`, { recursive: true });
for (const [name, fill] of [["light", INK], ["dark", LIGHT], ["mono", "#000000"]]) {
  writeFileSync(`${root}public/brand/symbol-${name}.svg`, svg(100, 100, mark, fill));
  const h = wordAt(118, 69, 40);
  writeFileSync(`${root}public/brand/horizontal-${name}.svg`, svg(Math.ceil(118 + h.width), 100, mark + h.body, fill));
  const s = wordAt(0, 150, 26);
  writeFileSync(`${root}public/brand/stacked-${name}.svg`, svg(Math.ceil(s.width), 158, `<g transform="translate(${(s.width / 2 - 50).toFixed(1)} 0)">${mark}</g>${s.body}`, fill));
}
const icon = (scale, radius) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="${radius}" fill="${NIGHT}"/><g fill="${LIGHT}" transform="translate(${50 - 50 * scale} ${50 - 50 * scale}) scale(${scale})">${mark}</g></svg>`;
writeFileSync(`${root}src/app/icon.svg`, icon(0.92, 16) + "\n");
await sharp(Buffer.from(icon(0.76, 0)), { density: 500 }).resize(180).png().toFile(`${root}src/app/apple-icon.png`);
for (const size of [192, 512]) await sharp(Buffer.from(icon(0.84, 16)), { density: 600 }).resize(size).png().toFile(`${root}public/icons/icon-${size}.png`);
await sharp(Buffer.from(icon(0.6, 0)), { density: 600 }).resize(512).png().toFile(`${root}public/icons/maskable-512.png`);

// Share image: the figure Electronics and Medicine make together.
const og = wordAt(0, 0, 58);
await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630"><rect width="1200" height="630" fill="${NIGHT}"/>
<g transform="translate(650 45) scale(5.4)"><rect width="100" height="100" fill="#172238" stroke="#C3CCDA" stroke-opacity=".4" stroke-width=".4"/><path d="${figurePath([{ n: 2, m: 5 }, { n: 3, m: 5 }])}" fill="none" stroke="${BRASS}" stroke-width=".9" stroke-linecap="round" stroke-dasharray="0 1.1"/></g>
<g fill="${LIGHT}"><g transform="translate(70 180) scale(1.5)">${mark}</g><g transform="translate(74 420)">${og.body}</g></g></svg>`)).png().toFile(`${root}src/app/opengraph-image.png`);
writeFileSync(`${root}src/app/opengraph-image.alt.txt`, "Resonance: a brass Chladni figure on a steel plate");
