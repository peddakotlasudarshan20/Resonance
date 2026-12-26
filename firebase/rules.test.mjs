import { assertFails, initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { readFileSync } from "node:fs";
import { after, before, test } from "node:test";

const rules = (name) => readFileSync(new URL(name, import.meta.url), "utf8");
let env;
before(async () => {
  env = await initializeTestEnvironment({
    projectId: "demo-resonance",
    firestore: { rules: rules("firestore.rules"), host: "127.0.0.1", port: 8085 },
    storage: { rules: rules("storage.rules"), host: "127.0.0.1", port: 9199 },
  });
});
after(() => env?.cleanup());

for (const [who, context] of [["a visitor", () => env.unauthenticatedContext()], ["a member", () => env.authenticatedContext("member", { email_verified: true })], ["someone claiming to be an admin", () => env.authenticatedContext("x", { admin: true, role: "PLATFORM_OWNER" })]]) {
  test(`${who} cannot read or write Firestore`, async () => {
    const db = context().firestore();
    await assertFails(db.doc("conversations/one").get());
    await assertFails(db.doc("conversations/one/messages/two").set({ text: "hello" }));
    await assertFails(db.collection("anything").get());
  });
  test(`${who} cannot read or write files`, async () => {
    const file = context().storage().ref("projects/one/report.pdf");
    await assertFails(file.getMetadata());
    await assertFails(file.putString("x").then());
  });
}
