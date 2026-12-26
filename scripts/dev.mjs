// Starts the API and the website on this computer, connected to the live Supabase project. What you change here is real.
import { GRADLE, liveEnv, ready, ROOT } from "./lib.mjs";
import { runner } from "./run.mjs";

const env = liveEnv();
const { run, stop } = runner();
run("The API", GRADLE, ["bootRun", "--console=plain", "-q"], `${ROOT}/services/api`, { ...env, RESONANCE_ENV: "local", WEB_ORIGIN: "http://localhost:3000", PORT: "8080" });
run("The website", process.execPath, [`${ROOT}/apps/web/node_modules/next/dist/bin/next`, "dev"], `${ROOT}/apps/web`, {
  NEXT_PUBLIC_API_URL: "http://localhost:8080", NEXT_PUBLIC_SUPABASE_URL: env.SUPABASE_URL, NEXT_PUBLIC_SUPABASE_KEY: env.SUPABASE_PUBLISHABLE_KEY,
});
try {
  await Promise.all([ready("The API", "http://localhost:8080/actuator/health", 420), ready("The website", "http://localhost:3000/")]);
  console.log("\nResonance is running at http://localhost:3000, with the live database.\nStop with Ctrl+C\n");
} catch (e) {
  console.error(e.message);
  stop(1);
}
