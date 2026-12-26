import { expect, newPerson, test } from "./helpers";

test("an organisation: invite, change a role, switch, and remove without touching the person's account", async ({ browser }) => {
  test.setTimeout(120_000);
  const [owner, member, outsider] = await Promise.all([newPerson(browser, "Owner"), newPerson(browser, "Member"), newPerson(browser, "Outsider")]);

  await owner.page.goto("/app/organisations/new");
  await owner.page.getByLabel("Name").fill("Test Lab");
  await owner.page.getByLabel("Type").selectOption({ label: "Laboratory" });
  await owner.page.getByRole("checkbox").check();
  await owner.page.getByRole("button", { name: "Create an organisation" }).click();
  await expect(owner.page.getByRole("heading", { name: "Test Lab" })).toBeVisible();
  const workspace = new URL(owner.page.url()).pathname;

  await owner.page.getByLabel("Email address").fill(member.email);
  await owner.page.getByRole("button", { name: "Invite", exact: true }).click();
  const link = await owner.page.locator("code").textContent();

  // The link alone is worth nothing: only the invited address can use it.
  await outsider.page.goto(link!);
  await expect(outsider.page.getByText("You are not in an organisation yet")).toBeVisible();
  await expect(outsider.page.getByRole("button", { name: "Accept" })).toHaveCount(0);
  await outsider.page.goto(workspace);
  await expect(outsider.page.getByText("That organisation was not found.")).toBeVisible();

  await member.page.goto(link!);
  await member.page.getByRole("button", { name: "Accept" }).click();
  await member.page.getByRole("link", { name: "Test Lab" }).click();
  await expect(member.page.getByRole("heading", { name: "Members" })).toBeVisible();
  await expect(member.page.getByRole("heading", { name: "Invite someone" })).toHaveCount(0);
  await expect(member.page.getByRole("button", { name: /^Manage/ })).toHaveCount(0);

  await owner.page.reload();
  await owner.page.getByRole("button", { name: "Manage Member" }).click();
  await owner.page.getByRole("dialog").getByLabel("Role").selectOption({ label: "manager" });
  await owner.page.getByRole("dialog").getByRole("button", { name: "Save changes" }).click();
  await expect(owner.page.getByRole("dialog")).toHaveCount(0);
  await member.page.reload();
  await expect(member.page.getByRole("heading", { name: "Invite someone" })).toBeVisible();
  await expect(member.page.getByRole("button", { name: /^Manage/ })).toHaveCount(0);

  const switcher = member.page.getByLabel("Switch workspace").filter({ visible: true });
  await switcher.selectOption({ label: "Member (you)" });
  await expect(member.page).toHaveURL(/\/app$/);
  await switcher.selectOption({ label: "Test Lab" });
  await expect(member.page).toHaveURL(new RegExp(`${workspace}$`));

  await owner.page.getByRole("button", { name: "Manage Member" }).click();
  await owner.page.getByRole("button", { name: "Remove from the organisation" }).click();
  await expect(owner.page.getByRole("dialog")).toHaveCount(0);
  await member.page.reload();
  await expect(member.page.getByText("That organisation was not found.")).toBeVisible();
  await member.page.goto("/app");
  await expect(member.page.getByRole("heading", { name: "Hello, Member" })).toBeVisible();

  await owner.page.getByRole("button", { name: "Leave this organisation" }).click();
  await owner.page.getByRole("dialog").getByRole("button", { name: "Leave this organisation" }).click();
  await expect(owner.page.getByRole("dialog").getByRole("alert")).toContainText(/owner/i);
});
