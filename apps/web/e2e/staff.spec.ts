import { demo, enterCode, expect, newPerson, openStaff, signIn, test } from "./helpers";

test.describe.configure({ mode: "serial" });

test("a member cannot open the staff area", async ({ page }) => {
  await signIn(page, "student@demo.test", demo().password);
  await expect(page.getByRole("heading", { name: /^Hello/ })).toBeVisible();
  await expect(page.getByRole("link", { name: "Administration" })).toHaveCount(0);
  await page.goto("/staff");
  await expect(page.getByText("This area is for Resonance staff.")).toBeVisible();
});

test("each staff role sees only its own pages", async ({ browser }) => {
  const see = async (who: string, tabs: string[]) => {
    const page = await (await browser.newContext()).newPage();
    await openStaff(page, who);
    await expect(page.getByRole("navigation", { name: "Resonance administration" }).getByRole("link")).toHaveText(tabs.map((t) => new RegExp(`^${t}`)));
    return page;
  };
  const [moderator] = await Promise.all([see("moderator", ["Reports", "New terms", "Accounts"]), see("verifier", ["Verification"])]);
  await moderator!.goto("/staff/people");
  await expect(moderator!.getByText("Your role does not include this page.")).toBeVisible();
});

test("suspend, appeal and reinstate", async ({ browser, page }) => {
  test.setTimeout(100_000);
  const [person] = await Promise.all([newPerson(browser, `Suspendee${Date.now()}`), openStaff(page, "admin")]);
  await page.getByRole("link", { name: "Accounts" }).click();
  await page.getByLabel("Name or email address").fill(person.email);
  await page.getByRole("button", { name: `Suspend ${person.name}` }).click();
  await page.getByRole("dialog").getByRole("textbox").fill("Test of the suspension flow");
  await page.getByRole("dialog").getByRole("button", { name: "Suspend" }).click();
  await expect(page.getByRole("button", { name: `Reinstate ${person.name}` })).toBeVisible();

  await person.page.goto("/app");
  await expect(person.page.getByRole("heading", { name: "Your account is suspended" })).toBeVisible();
  await expect(person.page.getByText("Test of the suspension flow")).toBeVisible();
  await person.page.getByLabel("Appeal this decision").fill("This was a mistake.");
  await person.page.getByRole("button", { name: "Send my appeal" }).click();
  await expect(person.page.getByText("Your appeal has arrived.")).toBeVisible();

  await page.getByRole("link", { name: /^Appeals/ }).click();
  await page.getByRole("listitem").filter({ hasText: person.name }).getByRole("button", { name: "Reinstate" }).click();
  await page.getByRole("dialog").getByRole("textbox").fill("You were right.");
  await page.getByRole("dialog").getByRole("button", { name: "Save the decision" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await person.page.goto("/app");
  await expect(person.page.getByRole("heading", { name: /^Hello/ })).toBeVisible();
});

test("the owner invites a moderator, who must set up an authenticator before seeing anything", async ({ browser, page }) => {
  test.setTimeout(100_000);
  const [person, outsider] = await Promise.all([newPerson(browser, `Recruit${Date.now()}`), newPerson(browser, "Finder"), openStaff(page, "owner")]);
  await page.getByRole("link", { name: "Staff", exact: true }).click();
  await page.getByLabel("Email address").fill(person.email);
  await page.getByLabel("Role").selectOption({ label: "Moderator" });
  await page.getByRole("button", { name: "Invite" }).click();
  const link = (await page.locator("code").textContent())!;

  await outsider.page.goto(link);
  await outsider.page.getByRole("button", { name: "Accept" }).click();
  await expect(outsider.page.locator("main").getByRole("alert")).toBeVisible();

  await person.page.goto(link);
  await person.page.getByRole("button", { name: "Accept" }).click();
  await expect(person.page.getByRole("heading", { name: "Set up your authenticator" })).toBeVisible();
  await person.page.getByRole("button", { name: "Show the QR code" }).click();
  await enterCode(person.page, (await person.page.locator("code").textContent())!.replaceAll(" ", ""));
  await expect(person.page.getByRole("heading", { name: "Save your recovery codes" })).toBeVisible();
  await person.page.getByRole("button", { name: "I have saved them" }).click();
  await expect(person.page.getByRole("link", { name: "Reports" })).toBeVisible();

  await page.reload();
  await page.getByRole("listitem").filter({ hasText: person.email }).getByRole("button", { name: "Remove role" }).click();
  await page.getByRole("dialog").getByRole("textbox").fill("End of the test");
  await page.getByRole("dialog").getByRole("button", { name: "Remove role" }).click();
  await expect(page.getByText(person.email)).toHaveCount(0);
  await person.page.goto("/staff");
  await expect(person.page.getByText("This area is for Resonance staff.")).toBeVisible();

  await page.getByRole("link", { name: "Audit log" }).click();
  await expect(page.getByRole("row").filter({ hasText: "End of the test" })).toBeVisible();
  await page.getByRole("button", { name: "Check the whole log" }).click();
  await expect(page.getByText("The log is complete and unchanged.")).toBeVisible();
});
