// Gives the first owner role, once. Locally: npm run founder -- you@example.com
// For staging and production, run the same job on Cloud Run: see docs/LAUNCH.md.
import { spawnSync } from "node:child_process";
import { apiEnv, ROOT } from "./lib.mjs";

const email = process.argv[2];
if (!email) { console.error("Usage: npm run founder -- <email of an existing, confirmed account>"); process.exit(1); }
const windows = process.platform === "win32";
const r = spawnSync(windows ? "gradlew.bat" : "./gradlew", ["bootRun", "--console=plain", "-q"], {
  cwd: `${ROOT}/services/api`, stdio: "inherit", shell: windows, env: { ...process.env, ...apiEnv, PORT: "0", FOUNDER_EMAIL: email, PROVISION_FOUNDER: "true" },
});
process.exit(r.status ?? 1);
