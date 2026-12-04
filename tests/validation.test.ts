import test from "node:test";
import assert from "node:assert/strict";
import {
  safeNext,
  postInput,
  jobInput,
  validateUpload,
} from "../src/lib/validation";
test("authentication redirects stay on this site", () => {
  for (const value of [
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    null,
  ])
    assert.equal(safeNext(value), "/");
  assert.equal(safeNext("/profile/edit"), "/profile/edit");
});
test("empty posts and impossible pay ranges are rejected", () => {
  assert.equal(postInput.safeParse({ body: "   " }).success, false);
  assert.equal(
    postInput.safeParse({ body: "A safe installation completed today." })
      .success,
    true,
  );
  assert.equal(
    jobInput.safeParse({
      title: "Electrician",
      company_name: "Test Company",
      city: "Mumbai",
      description: "Install and maintain electrical equipment.",
      salary_min: 50000,
      salary_max: 20000,
      job_type: "Full-time",
    }).success,
    false,
  );
});
test("unsafe uploads are rejected", () => {
  assert.throws(() =>
    validateUpload({ type: "image/svg+xml", size: 100 }, "photo"),
  );
  assert.throws(() =>
    validateUpload(
      { type: "application/pdf", size: 11 * 1024 * 1024 },
      "document",
    ),
  );
  assert.doesNotThrow(() =>
    validateUpload({ type: "application/pdf", size: 1000 }, "document"),
  );
});
