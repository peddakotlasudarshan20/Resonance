// Prints the current authenticator codes for the demo staff accounts.
import { readFileSync } from "node:fs";
import { LOGINS, totp } from "./lib.mjs";

const { accounts } = JSON.parse(readFileSync(LOGINS, "utf8"));
console.log(`Valid for ${30 - (Math.floor(Date.now() / 1000) % 30)} more seconds`);
for (const a of accounts.filter((x) => x.authenticatorKey)) console.log(`${totp(a.authenticatorKey)}  ${a.email}`);
