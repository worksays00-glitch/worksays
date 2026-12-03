import { test, expect } from "@playwright/test";
for (const [goal, role, destination, action] of [
  ["Find work", "worker", "/jobs", "Skip for now — find jobs"],
  ["Hire workers", "employer", "/jobs/new", "Post a job"],
  ["Get work done", "customer", "/workers", "Find a worker"],
]) {
  test(`guided ${role} setup saves profile and offers the right next step`, async ({
    page,
  }) => {
    await page.goto("/onboarding");
    await page.getByRole("button", { name: new RegExp(`^${goal}`) }).click();
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page
      .getByLabel(
        role === "employer" ? "Company / contractor name" : "Your name",
        { exact: true },
      )
      .fill("Setup Test");
    await page.getByLabel("City / area").fill("Pune");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await page.getByLabel("Other skill / trade").fill("Tile fitting");
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(page.getByText("Setup Test", { exact: true })).toBeVisible();
    await expect
      .poll(() =>
        page.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth + 1,
        ),
      )
      .toBe(true);
    await page
      .getByRole("button", { name: "Create my profile", exact: true })
      .click();
    await expect(
      page.getByRole("heading", { name: "Your profile is ready!" }),
    ).toBeVisible();
    await expect(
      page.getByRole("link", { name: action, exact: true }),
    ).toHaveAttribute("href", new RegExp(`^${destination}`));
    await page.getByRole("link", { name: "WorkSays home" }).click();
    await page.getByText("More options", { exact: true }).click();
    await expect(
      page.getByRole("link", {
        name:
          role === "employer"
            ? "Post a job"
            : role === "customer"
              ? "Find a worker"
              : "Find jobs",
        exact: true,
      }),
    ).toBeVisible();
    await page.getByRole("link", { name: "Change my goal" }).click();
    await expect(
      page.getByRole("button", { name: new RegExp(`^${goal}`) }),
    ).toHaveAttribute("aria-pressed", "true");
    if (role === "worker")
      await page.screenshot({
        path: `output/setup-${page.viewportSize()!.width}.png`,
      });
    await page.getByRole("button", { name: "Next", exact: true }).click();
    await expect(
      page.getByLabel(
        role === "employer" ? "Company / contractor name" : "Your name",
        { exact: true },
      ),
    ).toHaveValue("Setup Test");
  });
}
test("setup validates details and restores this account draft on refresh", async ({
  page,
}) => {
  await page.goto("/onboarding");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await page.getByLabel("Your name", { exact: true }).fill("");
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.locator(".setup-card").getByRole("alert")).toContainText(
    "name and city",
  );
  await page.getByLabel("Your name", { exact: true }).fill("Draft Worker");
  await page.getByLabel("City / area").fill("Mumbai");
  await page.reload();
  await expect(page.getByLabel("Your name", { exact: true })).toHaveValue(
    "Draft Worker",
  );
  await expect(page.getByLabel("City / area")).toHaveValue("Mumbai");
});

