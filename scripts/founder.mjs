// Gives the first owner role, once. On the live site: npm run founder -- you@example.com
import { spawnSync } from "node:child_process";
import { GRADLE, liveEnv, ROOT, testApiEnv } from "./lib.mjs";

const email = process.argv[2];
if (!email) { console.error("Usage: npm run founder -- <email of an existing, confirmed account>"); process.exit(1); }
const settings = process.argv.includes("--test") ? testApiEnv : { ...liveEnv(), RESONANCE_ENV: "production" };
const windows = process.platform === "win32";
const r = spawnSync(GRADLE, ["bootRun", "--console=plain", "-q"], {
  cwd: `${ROOT}/services/api`, stdio: "inherit", shell: windows, env: { ...process.env, ...settings, PORT: "0", FOUNDER_EMAIL: email, PROVISION_FOUNDER: "true" },
});
process.exit(r.status ?? 1);
