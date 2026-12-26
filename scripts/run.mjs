// Starts several programs together and closes them together.
import { spawn } from "node:child_process";

const windows = process.platform === "win32";
export function runner(cleanUp = () => {}) {
  const children = [];
  let stopping = false;
  const stop = (code) => {
    if (stopping) return;
    stopping = true;
    for (const c of children) c.kill("SIGINT");
    const finish = () => { cleanUp(); process.exit(code); };
    setTimeout(finish, 8000).unref();
    Promise.all(children.map((c) => (c.exitCode !== null || c.signalCode ? null : new Promise((r) => c.once("exit", r))))).then(finish);
  };
  process.on("SIGINT", () => stop(0));
  process.on("SIGTERM", () => stop(0));
  return {
    stop,
    run(name, command, args, cwd, env = {}) {
      const child = spawn(command, args, { cwd, env: { ...process.env, ...env }, stdio: ["ignore", "inherit", "inherit"], shell: windows && command.endsWith(".bat") });
      child.on("exit", (code) => { if (!stopping) { console.error(`\n${name} stopped (code ${code}). Closing the rest.`); stop(1); } });
      children.push(child);
    },
  };
}
