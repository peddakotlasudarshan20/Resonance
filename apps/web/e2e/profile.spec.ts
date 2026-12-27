import { demo, expect, newPerson, signIn, test } from "./helpers";

test("choosing exact topics and skills, adding a photo, and being found by them", async ({ browser, page }) => {
  const { page: mine } = await newPerson(browser, "Devika");
  await mine.goto("/app/profile");
  await mine.getByRole("button", { name: "Computer Science", exact: true }).click();
  const topics = mine.getByRole("group", { name: "Subtopics" });
  for (const topic of ["Web development", "AWS", "DevOps"]) await topics.getByRole("button", { name: topic, exact: true }).click();
  const skills = mine.getByRole("group", { name: "What you can do" });
  await skills.getByRole("textbox").fill("kubern");
  await skills.getByRole("button", { name: "Kubernetes", exact: true }).click();
  // Every skill is there to see without typing.
  expect(await skills.getByRole("button").count()).toBeGreaterThan(280);
  await mine.locator("input[type=file]").setInputFiles("public/icons/icon-512.png");
  await expect(mine.locator("form img")).toHaveAttribute("src", /^data:image\/jpeg/);
  await mine.getByRole("button", { name: "Save changes" }).click();
  await expect(mine.getByRole("status").filter({ hasText: "Saved" })).toBeVisible();
  await mine.getByRole("link", { name: "See your profile" }).click();
  await expect(mine.locator("article img")).toBeVisible();
  await expect(mine.getByText("DevOps", { exact: false }).first()).toBeVisible();

  await signIn(page, "faculty@demo.test", demo().password);
  await expect(page.getByRole("heading", { name: /^Hello/ })).toBeVisible();
  await page.goto("/app/people");
  await page.getByRole("searchbox").fill("DevOps");
  await expect(page.getByRole("link", { name: "Devika" }).first()).toBeVisible();
  await expect(page.locator("article").filter({ hasText: "Devika" }).first().locator("img")).toHaveAttribute("src", /^data:image\/jpeg/);
});
