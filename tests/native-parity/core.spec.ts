import { test, expect, type Page } from "@playwright/test";
import { createClient } from "@supabase/supabase-js";
import fs from "node:fs";
import path from "node:path";
const cfg = JSON.parse(
  fs.readFileSync("scripts/worksays-test-public.json", "utf8"),
);
const password = "Synthetic-Parity-Only-957326";
const make = () =>
  createClient(
    cfg.EXPO_PUBLIC_SUPABASE_URL,
    cfg.EXPO_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
    { auth: { persistSession: false } },
  );
async function signup(page: Page, role: string, email: string, name: string) {
  await page.goto("/");
  await page
    .getByRole("button", { name: "New here? Create account", exact: true })
    .click();
  await page.getByLabel("Email", { exact: true }).fill(email);
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page
    .getByRole("button", { name: "Create account", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Save and continue", exact: true }),
  ).toHaveCount(0);
  await page.getByRole("button", { name: role, exact: true }).click();
  await page
    .getByLabel(
      role === "Skilled Worker" ? "Your name" : "Company / crew name",
      { exact: true },
    )
    .fill(name);
  await page.getByLabel("Area / city", { exact: true }).fill("Test Andheri");
  await page.getByRole("button", { name: "Electrician", exact: true }).click();
  await page
    .getByRole("button", { name: "Save and continue", exact: true })
    .click();
  await expect(
    page.getByRole("tab", { name: "Home", exact: true }),
  ).toBeVisible();
}
async function more(page: Page, name: string) {
  await page.getByRole("button", { name: "More", exact: true }).click();
  await page.getByRole("button", { name, exact: true }).click();
}
test("three native roles, shared records, jobs, services, connections, messages and role denial", async ({
  browser,
}) => {
  expect(cfg.EXPO_PUBLIC_SUPABASE_URL).toBe(
    "https://akuiyhdsfsxmnpjjzcne.supabase.co",
  );
  const suffix = Date.now(),
    workerEmail = `parity-worker-${suffix}@example.com`,
    crewEmail = `parity-crew-${suffix}@example.com`,
    companyEmail = `parity-company-${suffix}@example.com`;
  const wc = await browser.newContext(),
    cc = await browser.newContext(),
    bc = await browser.newContext();
  const worker = await wc.newPage(),
    crew = await cc.newPage(),
    company = await bc.newPage();
  await signup(
    worker,
    "Skilled Worker",
    workerEmail,
    `Parity Electrician ${suffix}`,
  );
  await signup(crew, "Contractor", crewEmail, `Parity Crew ${suffix}`);
  await signup(company, "Company", companyEmail, `Parity Company ${suffix}`);
  const w = make(),
    c = make(),
    b = make();
  const wa = await w.auth.signInWithPassword({ email: workerEmail, password }),
    ca = await c.auth.signInWithPassword({ email: crewEmail, password }),
    ba = await b.auth.signInWithPassword({ email: companyEmail, password });
  expect(wa.error).toBeNull();
  expect(ca.data.user?.user_metadata.employer_kind).toBe("contractor");
  expect(ba.data.user?.user_metadata.employer_kind).toBe("company");
  const wid = wa.data.user!.id;
  expect(
    (await w.from("profiles").select("account_type").eq("id", wid).single())
      .data?.account_type,
  ).toBe("worker");
  const chooser = worker.waitForEvent("filechooser");
  await worker
    .getByRole("button", { name: "Choose photo or video", exact: true })
    .click();
  await (await chooser).setFiles(path.resolve("output/native-fixture.mp4"));
  await worker.getByRole("button", { name: "Post work", exact: true }).click();
  await expect(
    worker.getByText("Your work was posted.", { exact: true }),
  ).toBeVisible();
  await crew.getByRole("button", { name: "Refresh", exact: true }).click();
  await crew.getByLabel("Search trade", { exact: true }).fill("Electrician");
  await crew.getByLabel("Search area", { exact: true }).fill("Test Andheri");
  const card = crew
    .getByText(`Parity Electrician ${suffix}`, { exact: true })
    .locator("..");
  await card
    .getByRole("button", { name: "See profile and work", exact: true })
    .click();
  const video = crew.locator("video").first();
  await expect(video).toBeVisible();
  await video.evaluate(async (v: HTMLVideoElement) => {
    v.muted = true;
    await v.play();
  });
  await expect
    .poll(() => video.evaluate((v: HTMLVideoElement) => v.currentTime))
    .toBeGreaterThan(0);
  await crew.getByRole("button", { name: "Connect", exact: true }).click();
  await worker.getByRole("tab", { name: "Network", exact: true }).click();
  await worker
    .getByRole("button", { name: "Accept request", exact: true })
    .click();
  await crew.getByRole("button", { name: "Message", exact: true }).click();
  await crew
    .getByLabel("Private message", { exact: true })
    .fill("Synthetic parity request");
  await crew.getByRole("button", { name: "Send message", exact: true }).click();
  await worker.getByRole("tab", { name: "Inbox", exact: true }).click();
  await worker
    .getByRole("button", {
      name: `Chat with Parity Crew ${suffix}`,
      exact: true,
    })
    .click();
  await expect(
    worker.getByText("Synthetic parity request", { exact: true }),
  ).toBeVisible();
  await worker
    .getByLabel("Private message", { exact: true })
    .fill("Synthetic parity reply");
  await worker
    .getByRole("button", { name: "Send message", exact: true })
    .click();
  await expect(
    crew.getByText("Synthetic parity reply", { exact: true }),
  ).toBeVisible();
  await more(company, "Business");
  for (const [label, value] of Object.entries({
    "Job title": `Parity electrician job ${suffix}`,
    "Job description":
      "Synthetic electrical installation job for parity testing only.",
    "Minimum pay INR": "1000",
    "Maximum pay INR": "1500",
  }))
    await company.getByLabel(label, { exact: true }).fill(value);
  await company.getByRole("button", { name: "Contract", exact: true }).click();
  await company
    .getByRole("button", { name: "Publish job", exact: true })
    .click();
  await expect(
    company.getByText(`Parity electrician job ${suffix}`, { exact: true }),
  ).toBeVisible();
  await more(worker, "Jobs");
  await worker
    .getByLabel("Search keyword", { exact: true })
    .fill(`Parity electrician job ${suffix}`);
  await worker.getByRole("button", { name: "Search", exact: true }).click();
  await worker
    .getByRole("button", { name: "Apply for job", exact: true })
    .click();
  await company
    .getByRole("button", { name: "Refresh listings", exact: true })
    .click();
  await company
    .getByRole("button", { name: "Mark shortlisted", exact: true })
    .click();
  await more(worker, "Services");
  for (const [label, value] of Object.entries({
    "Service title": `Parity wiring ${suffix}`,
    Description: "Synthetic wiring service for isolated testing.",
    "Starting price INR": "500",
  }))
    await worker.getByLabel(label, { exact: true }).fill(value);
  await worker
    .getByRole("button", { name: "Publish service", exact: true })
    .click();
  await more(crew, "Services");
  await crew
    .getByLabel("Search keyword", { exact: true })
    .fill(`Parity wiring ${suffix}`);
  await crew.getByRole("button", { name: "Search", exact: true }).click();
  await crew
    .getByRole("button", { name: "Request booking", exact: true })
    .click();
  await crew
    .getByLabel("Describe the work", { exact: true })
    .fill("Synthetic wiring booking request.");
  await crew
    .getByLabel("Preferred date YYYY-MM-DD", { exact: true })
    .fill("2027-01-15");
  await crew
    .getByRole("button", { name: "Send booking request", exact: true })
    .click();
  await more(worker, "Bookings");
  await worker.getByRole("button", { name: "accepted", exact: true }).click();
  await worker.goto("/?view=studio");
  await expect(
    worker.getByText("Content staff access required", { exact: true }),
  ).toBeVisible();
  await worker.goto("/?view=admin");
  await expect(
    worker.getByText("Administrator access required", { exact: true }),
  ).toBeVisible();
  fs.mkdirSync(".handoff", { recursive: true });
  fs.writeFileSync(
    ".handoff/parity-users.json",
    JSON.stringify({
      worker: { email: workerEmail, id: wid },
      crew: { email: crewEmail, id: ca.data.user!.id },
      company: { email: companyEmail, id: ba.data.user!.id },
      password,
    }),
  );
  await company.screenshot({
    path: "output/native-business-parity.png",
    fullPage: true,
  });
  await wc.close();
  await cc.close();
  await bc.close();
});
