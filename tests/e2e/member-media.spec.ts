import { test, expect } from "@playwright/test";
test("member photo picker previews and removes media without granting demo uploads", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: "Share your work" }).click();
  await expect(
    page.getByRole("button", { name: "Photo", exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Video", exact: true }),
  ).toBeVisible();
  await page.getByLabel("Choose photo").setInputFiles({
    name: "sample.png",
    mimeType: "image/png",
    buffer: Buffer.from(
      "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+jRZkAAAAASUVORK5CYII=",
      "base64",
    ),
  });
  await expect(page.getByAltText("Selected photo preview")).toBeVisible();
  await page.getByLabel("Write a post").fill("My completed work");
  await page.getByRole("button", { name: "Post", exact: true }).click();
  await expect(
    page.locator(".member-composer").getByRole("alert"),
  ).toContainText("requires a signed-in account");
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    )
    .toBe(true);
  await page.getByRole("button", { name: "Remove attachment" }).click();
  await expect(page.getByAltText("Selected photo preview")).toHaveCount(0);
  await page.screenshot({
    path: `output/member-composer-${page.viewportSize()!.width}.png`,
  });
});

test("mobile menu exposes profile editing and hides Studio from non-staff", async ({
  page,
}, testInfo) => {
  test.skip(testInfo.project.name !== "mobile");
  await page.goto("/");
  await expect(
    page
      .getByRole("navigation", { name: "Mobile navigation" })
      .getByRole("link", { name: "Profile", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Toggle menu" }).click();
  const menu = page.getByRole("navigation", { name: "More navigation" });
  await expect(
    menu.getByRole("link", { name: "Content Studio", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", {name:"Toggle menu"}).click();
  await page.getByRole("navigation", {name:"Mobile navigation"}).getByRole("link", {name:"Profile",exact:true}).click();
  await page.getByRole("link", {name:"Edit profile",exact:true}).click();
  await expect(page).toHaveURL(/\/profile\/edit$/);
  await expect(menu).toHaveCount(0);
  await page.goto("/");
  await expect
    .poll(() =>
      page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
    )
    .toBe(true);
  await page.screenshot({ path: "output/mobile-compact-home.png" });
});

