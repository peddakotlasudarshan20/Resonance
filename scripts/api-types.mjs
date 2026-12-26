// Rebuilds docs/openapi.json from the Java controllers, then the web client's types from it.
import { execFileSync } from "node:child_process";
import { ROOT } from "./lib.mjs";

const windows = process.platform === "win32";
execFileSync(windows ? "gradlew.bat" : "./gradlew", ["test", "--tests", "*theApiDescriptionIsWrittenForTheWebClient", "--rerun"], { cwd: `${ROOT}/services/api`, stdio: "inherit", shell: windows });
execFileSync("npm", ["run", "api:types"], { cwd: `${ROOT}/apps/web`, stdio: "inherit", shell: windows });
