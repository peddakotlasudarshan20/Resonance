// Creates demo accounts through the same API that members use. Emulator only: there is no way to point it at a real project.
import { randomBytes } from "node:crypto";
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import { API, AUTH_HOST, LOGINS, PROJECT, ready, ROOT, totp } from "./lib.mjs";

const local = /^(localhost|127\.0\.0\.1)(:\d+)?$/;
if (!local.test(AUTH_HOST) || !local.test(new URL(API).host)) throw new Error("Demo accounts are only ever created on this computer.");
if (existsSync(LOGINS) && !process.argv.includes("--again")) {
  console.log("The demo accounts already exist:\n");
  show(JSON.parse(readFileSync(LOGINS, "utf8")));
  process.exit(0);
}
await ready("The API", `${API}/actuator/health`, 10);
await ready("The Auth emulator", `http://${AUTH_HOST}/`, 10);

const password = process.env.DEMO_PASSWORD ?? `demo-${randomBytes(6).toString("base64url")}`;
const identity = `http://${AUTH_HOST}/identitytoolkit.googleapis.com/v1`;

async function call(url, method, body, headers = {}) {
  const r = await fetch(url, { method, headers: { "Content-Type": "application/json", ...headers }, body: body && JSON.stringify(body) });
  const text = await r.text();
  if (!r.ok) throw new Error(`${method} ${url}: ${r.status} ${text}`);
  return text ? JSON.parse(text) : null;
}

let count = 0;
class Person {
  static async create(email, name, profile) {
    const p = new Person();
    Object.assign(p, { email, name, headers: { "X-Forwarded-For": `203.0.113.${++count}` } }); // One address each, so the rate limit sees separate people.
    const made = await call(`${identity}/accounts:signUp?key=demo`, "POST", { email, password, returnSecureToken: true });
    await call(`${identity}/projects/${PROJECT}/accounts:update`, "POST", { localId: made.localId, emailVerified: true }, { Authorization: "Bearer owner" });
    await p.signIn();
    await p.api("POST", "/accounts/register", { displayName: name, dateOfBirth: "1995-04-12", acceptTerms: true });
    await p.api("PUT", "/me/profile", {
      displayName: name, headline: "", bio: "", curiosity: "", helpNeeded: "", learningGoals: "", education: "", affiliation: "", experience: "", country: "IN", availability: "FEW_HOURS",
      photoUrl: null, university: "", phone: null,
      openToMentoring: false, discoverable: true, visibility: "MEMBERS", languages: ["en", "te"], subtopicIds: [], fieldIds: [], skillIds: [], neededSkillIds: [], identities: [],
      sections: { ABOUT: "MEMBERS", BACKGROUND: "MEMBERS", SKILLS: "MEMBERS", GOALS: "MEMBERS", LOCATION: "MEMBERS", AVAILABILITY: "MEMBERS" }, ...profile,
    });
    p.id = (await p.api("GET", "/me")).profile.id;
    return p;
  }
  async signIn() {
    const t = await call(`${identity}/accounts:signInWithPassword?key=demo`, "POST", { email: this.email, password, returnSecureToken: true });
    this.headers.Authorization = `Bearer ${t.idToken}`;
  }
  api(method, path, body, headers) { return call(`${API}/api/v1${path}`, method, body, { ...this.headers, ...headers }); }
  async enrol() {
    this.key = (await this.api("POST", "/staff/mfa/enrol")).secret;
    this.headers["X-Staff-Session"] = (await this.api("POST", "/staff/mfa/verify", { code: totp(this.key) })).token;
  }
  async invite(email, roleCode) {
    return (await this.api("POST", "/staff/invitations", { email, roleCode })).link.split("#")[1];
  }
}

const ref = await call(`${API}/api/v1/reference`, "GET");
const fields = (...slugs) => slugs.map((s) => ref.fields.find((f) => f.slug === s)?.id ?? (() => { throw new Error(`No field ${s}`); })());
const skills = (...names) => names.map((n) => ref.skills.find((s) => s.name === n)?.id ?? (() => { throw new Error(`No skill ${n}`); })());

const owner = await Person.create("owner@demo.test", "Demo Owner", {});
if (spawnSync(process.execPath, ["scripts/founder.mjs", owner.email], { cwd: ROOT, stdio: "inherit" }).status !== 0) throw new Error("The owner role could not be given.");
await owner.enrol();

const staff = [];
for (const [email, name, role] of [["admin@demo.test", "Demo Admin", "PLATFORM_ADMIN"], ["moderator@demo.test", "Demo Moderator", "MODERATOR"], ["verifier@demo.test", "Demo Verifier", "VERIFICATION_OFFICER"]]) {
  const p = await Person.create(email, name, {});
  await p.api("POST", "/staff/invitations/accept", { token: await owner.invite(email, role) });
  await p.enrol();
  staff.push({ p, role });
}
const verifier = staff[2].p;

const student = await Person.create("student@demo.test", "Demo Student", { headline: "Final-year student studying damaged DNA", identities: ["UNDERGRADUATE"], fieldIds: fields("biology", "physics"), skillIds: skills("Cell culture"), neededSkillIds: skills("Programming", "Statistics"), curiosity: "Why some cells repair themselves faster than others.", helpNeeded: "Someone to help model my measurements." });
const mentor = await Person.create("faculty@demo.test", "Demo Professor", { headline: "Teaches statistics to scientists", identities: ["PROFESSOR", "MENTOR", "SCIENTIST"], fieldIds: fields("mathematics", "computer-science"), skillIds: skills("Statistics", "Programming"), neededSkillIds: skills("Technical writing"), openToMentoring: true });
const company = await Person.create("company@demo.test", "Demo Company Owner", { headline: "Builds low-cost lab instruments", identities: ["COMPANY_REPRESENTATIVE", "ENTREPRENEUR"], fieldIds: fields("electronics", "agriculture"), skillIds: skills("Circuit design"), neededSkillIds: skills("Cell culture") });
const university = await Person.create("university@demo.test", "Demo University Admin", { headline: "Runs a university research office", identities: ["INSTITUTION_REPRESENTATIVE"], fieldIds: fields("physics"), skillIds: skills("Technical writing") });
const lab = await Person.create("lab@demo.test", "Demo Lab Director", { headline: "Leads a water-quality laboratory", identities: ["LAB_REPRESENTATIVE", "SCIENTIST"], fieldIds: fields("chemistry", "environment"), skillIds: skills("Technical writing"), neededSkillIds: skills("Circuit design") });

for (const [person, name, typeCode, members] of [
  [company, "Demo Instruments", "STARTUP", [[student, "MEMBER"]]], [university, "Demo University", "UNIVERSITY", [[mentor, "MANAGER"], [student, "MEMBER"]]], [lab, "Demo Water Laboratory", "LABORATORY", [[mentor, "MEMBER"]]],
]) {
  const org = await person.api("POST", "/organisations", { name, typeCode, country: "IN", website: "", summary: "A demo organisation for trying Resonance." }, { "Idempotency-Key": crypto.randomUUID() });
  for (const [m, role] of members) {
    const { invitation } = await person.api("POST", `/organisations/${org.slug}/invitations`, { email: m.email, role });
    await m.api("POST", `/invitations/${invitation.id}/accept`);
  }
  if (person !== lab) { // The laboratory stays unverified, so both states can be seen.
    await person.api("POST", `/organisations/${org.slug}/verification`, { note: "Demo request", url: "" });
    const open = await verifier.api("GET", "/staff/verification");
    await verifier.api("POST", `/staff/verification/${open.items[0].id}`, { approve: true, note: "Demo check. Nothing real was verified." });
  }
}

const logins = {
  site: "http://localhost:3000/sign-in", password,
  accounts: [
    { role: "PLATFORM_OWNER", email: owner.email, authenticatorKey: owner.key },
    ...staff.map(({ p, role }) => ({ role, email: p.email, authenticatorKey: p.key })),
    { role: "Student", email: student.email }, { role: "Professor, mentor and researcher", email: mentor.email }, { role: "Company owner", email: company.email },
    { role: "University owner", email: university.email }, { role: "Laboratory owner", email: lab.email },
  ],
};
writeFileSync(LOGINS, JSON.stringify(logins, null, 2), { mode: 0o600 });
show(logins);

function show(l) {
  console.log(`Sign in at ${l.site}\nPassword for every account: ${l.password}\n`);
  console.table(l.accounts.map((a) => ({ role: a.role, email: a.email, "authenticator key": a.authenticatorKey ?? "" })));
  console.log("Staff: add the key to an authenticator app, or run `npm run demo:code` for the current code.");
}
