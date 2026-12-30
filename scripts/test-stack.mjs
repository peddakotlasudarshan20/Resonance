// A complete, empty Resonance for the browser tests: its own Supabase in Docker, the API and a production build of the
// website. It never touches the live project, and everything in it is erased when it stops. Start it, then `npm run demo`.
import { spawnSync } from "node:child_process";
import { mkdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { GRADLE, LOGINS, ready, ROOT, TEST, testApiEnv } from "./lib.mjs";
import { runner } from "./run.mjs";

const cli = (...args) => spawnSync(process.execPath, [`${ROOT}/node_modules/supabase/dist/supabase.js`, "--workdir", TEST.folder, ...args], { cwd: ROOT, encoding: "utf8", stdio: ["ignore", "pipe", "inherit"] });
const must = (r, what) => { if (r.status !== 0) { console.error(`${what} failed.\n${r.stdout ?? ""}`); process.exit(1); } return r.stdout; };

// The live settings, with this computer's addresses and without the limits that would slow a test down.
const config = JSON.parse(readFileSync(`${ROOT}/supabase/config.jsonc`, "utf8").replace(/^\s*\/\/.*$/gm, ""));
Object.assign(config, { project_id: "resonance-test", api: { enabled: true, port: 54321, schemas: [] }, db: { port: 54322, major_version: 17 }, local_smtp: { enabled: true, port: 54324 } });
for (const k of ["studio", "realtime", "storage", "edge_runtime", "analytics"]) config[k] = { enabled: false };
delete config.auth.external; // Google cannot be reached from a test, and its secret stays out of it.
Object.assign(config.auth, { site_url: TEST.web, additional_redirect_urls: [`${TEST.web}/**`], rate_limit: { email_sent: 10000, sign_in_sign_ups: 10000, token_refresh: 10000, token_verifications: 10000 } });
Object.assign(config.auth.email, { max_frequency: "1s" });
mkdirSync(`${TEST.folder}/supabase`, { recursive: true });
writeFileSync(`${TEST.folder}/supabase/config.jsonc`, JSON.stringify(config, null, 2));

rmSync(LOGINS, { force: true }); // Belongs to the previous, erased copy.
must(cli("start"), "Starting the test database");
const { run, stop } = runner(() => cli("stop", "--no-backup"));
const keys = JSON.parse(must(cli("status", "-o", "json"), "Reading the test keys"));
writeFileSync(`${TEST.folder}/keys.json`, JSON.stringify(keys));

const web = { NEXT_PUBLIC_API_URL: TEST.api, NEXT_PUBLIC_SITE_URL: TEST.web, NEXT_PUBLIC_SUPABASE_URL: TEST.supabase, NEXT_PUBLIC_SUPABASE_KEY: keys.PUBLISHABLE_KEY ?? keys.ANON_KEY, NEXT_PUBLIC_GOOGLE_SIGN_IN: "false", NEXT_DIST_DIR: ".next-test" };
const next = `${ROOT}/apps/web/node_modules/next/dist/bin/next`;
run("The API", GRADLE, ["bootRun", "--console=plain", "-q"], `${ROOT}/services/api`, testApiEnv);
if (spawnSync(process.execPath, [next, "build"], { cwd: `${ROOT}/apps/web`, stdio: "inherit", env: { ...process.env, ...web } }).status !== 0) stop(1);
else run("The website", process.execPath, [next, "start", "-p", "3100"], `${ROOT}/apps/web`, web);
try {
  await Promise.all([ready("The API", `${TEST.api}/actuator/health`, 420), ready("The website", TEST.web)]);
  console.log(`\nThe test copy is running at ${TEST.web}`);
} catch (e) {
  console.error(e.message);
  stop(1);
}
