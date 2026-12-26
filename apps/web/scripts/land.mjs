// Turns Natural Earth land (public domain) into evenly spread dots for the globe. Run: node scripts/land.mjs
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { geoContains } from "d3-geo";
import { feature } from "topojson-client";

const require = createRequire(import.meta.url);
const topo = JSON.parse(readFileSync(require.resolve("world-atlas/land-110m.json"), "utf8"));
const land = feature(topo, topo.objects.land);
const COUNT = 7000, out = [];
for (let i = 0; i < COUNT; i++) {
  const lat = (Math.asin(1 - (2 * (i + 0.5)) / COUNT) * 180) / Math.PI;
  const lon = ((i * 137.50776405) % 360) - 180;
  if (lat > -60 && geoContains(land, [lon, lat])) out.push(Math.round(lat * 10), Math.round(lon * 10));
}
writeFileSync(new URL("../src/components/land.json", import.meta.url), JSON.stringify(out));
console.log(out.length / 2, "dots");
