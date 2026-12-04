import { test, expect } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
const cfg = JSON.parse(
  fs.readFileSync("scripts/worksays-test-public.json", "utf8"),
);
const users = JSON.parse(fs.readFileSync(".handoff/parity-users.json", "utf8"));
const api = () =>
  createClient(
    cfg.EXPO_PUBLIC_SUPABASE_URL,
    cfg.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false } },
  );
async function login(page: any, email: string, password: string) {
  await page.goto("/");
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  await expect(
    page.getByRole("tab", { name: "Home", exact: true }),
  ).toBeVisible();
}
test("authorized native Studio saves and publishes; member cannot publish", async ({
  page,
}) => {
  await login(page, users.company.email, users.password);
  await page.goto("/?view=studio");
  await expect(
    page.getByRole("button", { name: "Create official post", exact: true }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "Create official post", exact: true })
    .click();
  const title = "Native Studio verification " + Date.now();
  await page.getByLabel("Title", { exact: true }).fill(title);
  await page
    .getByLabel("Caption / article", { exact: true })
    .fill("Synthetic test content, not production.");
  await page
    .getByRole("button", { name: "Save official draft / changes", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Publish now", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Publish now", exact: true }).click();
  const c = api();
  await c.auth.signInWithPassword({
    email: users.company.email,
    password: users.password,
  });
  const result = await c
    .from("official_posts")
    .select("*")
    .eq("title", title)
    .single();
  expect(result.error).toBeNull();
  expect(result.data.state).toBe("published");
  const worker = api();
  await worker.auth.signInWithPassword({
    email: users.worker.email,
    password: users.password,
  });
  const denied = await worker
    .from("official_posts")
    .insert({
      title: "Unauthorized",
      body: "Denied",
      kind: "text",
      state: "published",
    });
  expect(denied.error).not.toBeNull();
  await page.screenshot({
    path: "output/native-studio-parity.png",
    fullPage: true,
  });
});
test("legacy customer identity and records survive native profile editing", async ({
  page,
}) => {
  const c = api(),
    email = `legacy-native-${Date.now()}@example.com`,
    password = users.password;
  const a = await c.auth.signUp({
    email,
    password,
    options: { data: { display_name: "Legacy Customer", account_type: "customer" } },
  });
  expect(a.error).toBeNull();
  const id = a.data.user!.id;
  expect(
    (
      await c
        .from("profiles")
        .update({
          account_type: "customer",
          display_name: "Legacy Customer",
          city: "Test Andheri",
          skills: ["Electrician"],
        })
        .eq("id", id)
    ).error,
  ).toBeNull();
  const post = await c
    .from("posts")
    .insert({
      author_id: id,
      body: "Existing legacy record",
      visibility: "public",
    })
    .select()
    .single();
  expect(post.error).toBeNull();
  await login(page, email, password);
  await page.getByRole("button", { name: "Me", exact: true }).click();
  await page
    .getByRole("button", { name: "Edit my details", exact: true })
    .click();
  await page
    .getByLabel("Your name", { exact: true })
    .fill("Legacy Customer Updated");
  await page
    .getByRole("button", { name: "Save and continue", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Save and continue", exact: true }),
  ).toHaveCount(0);
  const profile = await c.from("profiles").select("*").eq("id", id).single();
  expect(profile.data.account_type).toBe("customer");
  expect(profile.data.display_name).toBe("Legacy Customer Updated");
  expect(
    (await c.from("posts").select("id").eq("id", post.data.id).single()).data
      ?.id,
  ).toBe(post.data.id);
});
