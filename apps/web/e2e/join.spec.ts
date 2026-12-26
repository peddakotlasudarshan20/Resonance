import { emailedLink, expect, finishQuestions, hasSignIn, join, newEmail, PASSWORD, SITE, signIn, test } from "./helpers";

test("someone under 18 gets a kind answer, and no account is made", async ({ page }) => {
  await page.goto("/join");
  await page.getByLabel("Your name").fill("Young Person");
  const born = new Date();
  born.setFullYear(born.getFullYear() - 18);
  born.setDate(born.getDate() + 2);
  await page.getByLabel("Date of birth").fill(born.toISOString().slice(0, 10));
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await expect(page.getByRole("heading", { name: "We would love to have you, a little later" })).toBeVisible();
  await expect(page.getByLabel("Email address")).toHaveCount(0);
});

test("joining, answering the questions, signing out and recovering a password", async ({ page, problems }) => {
  const email = newEmail("join");
  await join(page, "Asha Rao", email);

  await page.getByRole("button", { name: "Biology", exact: true }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("textbox", { name: "What you can do" }).fill("Micro");
  await page.getByRole("button", { name: "Microscopy", exact: true }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByRole("button", { name: "Mentor", exact: true }).click();
  await page.getByRole("button", { name: "Company representative" }).click();
  await page.getByRole("button", { name: "Open Resonance" }).click();

  // The first role chosen opens first; the other is one tap away.
  await expect(page.getByRole("heading", { name: "Hello, Asha" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Mentoring" })).toBeVisible();
  await page.getByText("Company", { exact: true }).click();
  await expect(page.getByText("You are not part of a company here yet")).toBeVisible();

  await page.goto("/app/settings");
  await page.locator("main").getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/sign-in/);
  await page.goto("/app/profile");
  await expect(page).toHaveURL(/sign-in\?next=%2Fapp%2Fprofile/);

  problems.allow(/400/); // Supabase answers a wrong password with 400, which the browser logs.
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill("not the password");
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(page.locator("form").getByRole("alert")).toHaveText("That email address and password do not match.");

  await page.getByRole("link", { name: "Forgot your password?" }).click();
  await expect(page.getByRole("heading", { name: "Reset your password" })).toBeVisible();
  await page.getByLabel("Email address").fill(email);
  await page.getByRole("button", { name: "Send the link" }).click();
  await expect(page.getByRole("status")).toContainText("a link is on its way");
  await page.goto(await emailedLink(email, /reset/i));
  await page.getByLabel("New password").fill("a-brand-new-password");
  await page.getByRole("button", { name: "Save and continue" }).click();
  await expect(page.getByRole("heading", { name: "Hello, Asha" })).toBeVisible();
  await page.goto("/app/settings");
  await page.locator("main").getByRole("button", { name: "Sign out", exact: true }).click();
  await expect(page).toHaveURL(/sign-in/);
  await signIn(page, email, "a-brand-new-password");
  await expect(page.getByRole("heading", { name: "Hello, Asha" })).toBeVisible();
});

test("deleting an account removes the sign-in as well", async ({ page, problems }) => {
  problems.allow(/403/); // Signing out of an account that is already gone.
  const email = newEmail("leaver");
  await join(page, "Leaver", email);
  await finishQuestions(page);
  await page.goto("/app/settings");
  await page.getByRole("button", { name: "Delete my account" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Delete my account" })).toBeDisabled();
  await dialog.getByLabel('Type "delete" to confirm').fill("delete");
  await dialog.getByRole("button", { name: "Delete my account" }).click();
  await expect(page).toHaveURL(/\/($|sign-in)/);
  await expect.poll(() => hasSignIn(email)).toBe(false);
});

test("a sign-in link cannot send anyone to another site", async ({ page }) => {
  const email = newEmail("next");
  await join(page, "Next", email);
  await finishQuestions(page);
  for (const next of ["//evil.example", "https://evil.example", "/\\evil.example"]) {
    await page.goto(`/sign-in?next=${encodeURIComponent(next)}`);
    await expect(page).toHaveURL(`${SITE}/app`);
  }
  expect(PASSWORD.length).toBeGreaterThan(9);
});

test("signing in before confirming the address explains what to do", async ({ page, problems }) => {
  problems.allow(/400/);
  const email = newEmail("early");
  await page.goto("/join");
  await page.getByLabel("Your name").fill("Early Bird");
  await page.getByLabel("Date of birth").fill("1998-03-14");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.getByLabel("Email address").fill(email);
  await page.getByLabel("Password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create my account" }).click();
  await expect(page.getByRole("heading", { name: "Confirm your email address" })).toBeVisible();
  await page.getByRole("link", { name: "I have confirmed it" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await signIn(page, email, PASSWORD);
  await expect(page.getByRole("heading", { name: "Confirm your email address" })).toBeVisible();
});
