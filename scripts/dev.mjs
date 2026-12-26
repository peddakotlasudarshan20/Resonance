// Starts everything locally: PostgreSQL, the Firebase Auth emulator, the Java API and the website.
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { API, apiEnv, AUTH_HOST, PROJECT, ready, ROOT } from "./lib.mjs";

const built = process.argv.includes("--built");
const windows = process.platform === "win32";
const children = [];
let stopping = false;

function run(name, command, args, cwd, env = {}) {
  const child = spawn(command, args, { cwd, env: { ...process.env, ...env }, stdio: ["ignore", "inherit", "inherit"], shell: windows && command.endsWith(".bat") });
  child.on("exit", (code) => { if (!stopping) { console.error(`\n${name} stopped (code ${code}). Closing the rest.`); stop(1); } });
  children.push(child);
}
function stop(code) {
  if (stopping) return;
  stopping = true;
  for (const c of children) c.kill("SIGINT");
  setTimeout(() => process.exit(code), 6000).unref();
  Promise.all(children.map((c) => (c.exitCode !== null || c.signalCode ? null : new Promise((r) => c.once("exit", r))))).then(() => process.exit(code));
}
process.on("SIGINT", () => stop(0));
process.on("SIGTERM", () => stop(0));

if (spawnSync("docker", ["compose", "up", "-d", "--wait"], { cwd: ROOT, stdio: "inherit", shell: windows }).status !== 0) {
  console.error("PostgreSQL did not start. Is Docker running?");
  process.exit(1);
}

const web = { NEXT_PUBLIC_API_URL: API, NEXT_PUBLIC_FIREBASE_AUTH_EMULATOR: `http://${AUTH_HOST}` };
const next = `${ROOT}/apps/web/node_modules/next/dist/bin/next`;
if (built && spawnSync(process.execPath, [next, "build"], { cwd: `${ROOT}/apps/web`, stdio: "inherit", env: { ...process.env, ...web } }).status !== 0) process.exit(1);

const saved = `${ROOT}/firebase/.emulator-data`;
// Started through node rather than npx, which does not pass the stop signal on.
run("The Auth emulator", process.execPath, [`${ROOT}/node_modules/firebase-tools/lib/bin/firebase.js`, "--config", "firebase/firebase.json", "--project", PROJECT, "emulators:start", "--only", "auth", ...(existsSync(saved) ? ["--import", saved] : []), "--export-on-exit", saved], ROOT);
run("The API", windows ? "gradlew.bat" : "./gradlew", ["bootRun", "--console=plain", "-q"], `${ROOT}/services/api`, apiEnv);
run("The website", process.execPath, [next, built ? "start" : "dev"], `${ROOT}/apps/web`, web);

try {
  await Promise.all([ready("The Auth emulator", `http://${AUTH_HOST}/`), ready("The API", `${API}/actuator/health`, 420), ready("The website", "http://localhost:3000/")]);
  console.log("\nResonance is running at http://localhost:3000\nCreate the demo accounts with: npm run demo\nStop with Ctrl+C\n");
} catch (e) {
  console.error(e.message);
  stop(1);
}
