import { test, expect } from "@playwright/test";
test("language and RTL preference survive a reload", async ({ page }) => {
  await page.goto("/settings");
  await page.getByLabel("Preferred language").selectOption("ur");
  await page
    .getByRole("button", { name: "Save language", exact: true })
    .click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByLabel("Preferred language")).toHaveValue("ur");
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth + 1,
      ),
    )
    .toBe(true);
});
test("demo posting, reactions and saved posts work across navigation", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByText("DEMO PREVIEW")).toBeVisible();
  await page.getByRole("link", { name: "Share your work" }).click();
  await page
    .getByRole("textbox", { name: "Write a post" })
    .fill("A careful installation completed safely today.");
  await page.getByLabel("Work trade").fill("Electrician");
  await page.getByRole("button", { name: "Post", exact: true }).click();
  const post = page
    .locator("article")
    .filter({ hasText: "A careful installation completed safely today." });
  await expect(post).toBeVisible();
  await post.getByRole("button", { name: "Like", exact: true }).click();
  await expect(
    post.getByRole("button", { name: "Liked", exact: true }),
  ).toBeVisible();
  await post.getByRole("button", { name: "Save post", exact: true }).click();
  await page.getByRole("link", { name: "WorkSays home" }).click();
  await expect(
    page.getByText("A careful installation completed safely today."),
  ).toBeVisible();
});
test("job filtering and application submission", async ({ page }) => {
  await page.goto("/jobs");
  await page
    .getByRole("textbox", { name: "Search jobs", exact: true })
    .fill("Commercial Solar Technician");
  await expect(page.locator(".job-card").first()).toContainText(
    "Commercial Solar Technician",
  );
  await page
    .getByRole("button", { name: "View job", exact: true })
    .first()
    .click();
  await page
    .getByRole("textbox", { name: "Introduce yourself" })
    .fill("Experienced in safe commercial solar installation.");
  await page
    .getByRole("button", { name: "Apply for this job", exact: true })
    .click();
  await expect(
    page.getByText("Application submitted. Track it below."),
  ).toBeVisible();
});
test("private conversation demo sends a message", async ({ page }) => {
  await page.goto("/messages");
  await page
    .getByRole("textbox", { name: "Message", exact: true })
    .fill("Ready to discuss the project tomorrow.");
  await page.getByRole("button", { name: "Send", exact: true }).click();
  await expect(
    page.getByText("Ready to discuss the project tomorrow."),
  ).toBeVisible();
});
test("admin is not granted in demo and login cannot fake success", async ({
  page,
}) => {
  await page.goto("/admin");
  await expect(page.getByText("Administrator access required")).toBeVisible();
  await page.goto("/login");
  await expect(
    page.getByRole("button", { name: "Sign in", exact: true }),
  ).toBeDisabled();
});
test("key routes fit the viewport without horizontal overflow", async ({
  page,
}) => {
  for (const route of [
    "/",
    "/network",
    "/jobs",
    "/messages",
    "/profile",
    "/services",
    "/settings",
  ]) {
    await page.goto(route);
    await expect(page.locator("#main")).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= window.innerWidth + 1,
        ),
      )
      .toBe(true);
  }
});

