import { expect, newPerson, test } from "./helpers";

test("two people: a project, a request to join, a private chat, and nobody else", async ({ browser }) => {
  test.setTimeout(120_000);
  const [owner, joiner, outsider] = await Promise.all([newPerson(browser, `Kavya${Date.now()}`), newPerson(browser, `Imran${Date.now()}`), newPerson(browser, "Stranger")]);
  const title = `Copper strip soil sensor ${Date.now()}`;

  await owner.page.goto("/app/projects/new");
  await owner.page.getByLabel("Title").fill(title);
  await owner.page.getByRole("button", { name: "Create the project" }).click();
  await expect(owner.page.getByRole("heading", { name: title })).toBeVisible();
  const project = new URL(owner.page.url()).pathname;

  await joiner.page.goto("/app/projects");
  await joiner.page.getByLabel("Search projects").fill(title);
  await joiner.page.getByRole("link", { name: title }).click();
  await joiner.page.getByRole("button", { name: "Ask to join" }).click();
  await joiner.page.getByRole("dialog").getByRole("textbox").fill("I design circuits and would like to build the sensor.");
  await joiner.page.getByRole("dialog").getByRole("button", { name: "Send the request" }).click();
  await expect(joiner.page.getByText(`${owner.name} will see your request.`)).toBeVisible();

  await owner.page.goto("/app/messages");
  await expect(owner.page.getByText("I design circuits")).toBeVisible();
  await owner.page.getByRole("button", { name: "Accept" }).click();
  await expect(owner.page).toHaveURL(/\/app\/messages\/.+/);
  const workspace = new URL(owner.page.url()).pathname;
  await owner.page.getByLabel("Write a message").fill("Welcome! Shall we start?");
  await owner.page.getByRole("button", { name: "Send", exact: true }).click();

  // It arrives without a reload.
  await joiner.page.goto(workspace);
  await expect(joiner.page.getByText("Welcome! Shall we start?")).toBeVisible();
  await joiner.page.getByLabel("Write a message").fill("Yes, today.");
  await joiner.page.getByLabel("Write a message").press("Enter");
  await expect(owner.page.getByText("Yes, today.")).toBeVisible();

  await outsider.page.goto(workspace);
  await expect(outsider.page.getByText("That workspace was not found.")).toBeVisible();

  // A proven stage without evidence is refused, in words.
  await owner.page.goto(project);
  await owner.page.getByLabel("Stage").selectOption({ label: "9. Experimental results" });
  await owner.page.getByLabel("Kind of update").selectOption({ label: "Experiment" });
  await owner.page.getByLabel("What happened?").fill("Three weeks of readings.");
  await owner.page.getByRole("button", { name: "Add an update" }).click();
  await expect(owner.page.locator("main").getByRole("alert")).toContainText("needs a link to the evidence");
  await owner.page.getByLabel("Link to the evidence").fill("https://example.org/data");
  await owner.page.getByRole("button", { name: "Add an update" }).click();
  await expect(owner.page.getByRole("link", { name: "See the evidence" })).toBeVisible();
});
