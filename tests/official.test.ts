import test from "node:test";
import assert from "node:assert/strict";
import {
  blankPost,
  postSchema,
  localizedPost,
  rankOfficial,
  validateMedia,
  csvCell,
} from "../src/lib/official";
test("safe content input, reviewed translation fallback and relevance", () => {
  const p = blankPost();
  p.translations = { hi: { title: "कौशल", body: "अपना काम दिखाएँ" } };
  assert.equal(localizedPost(p, "hi").title, "कौशल");
  assert.equal(localizedPost(p, "mr").body, p.body);
  assert.throws(() =>
    postSchema.parse({ ...p, link_url: "javascript:alert(1)" }),
  );
  const matching = { ...p, id: "matching", skills: ["Welding"] };
  assert.equal(
    rankOfficial([p, matching], ["welding"], "", "en")[0].id,
    "matching",
  );
  assert.equal(csvCell("=SUM(A1)"), `"'=SUM(A1)"`);
});
test("media signature validation rejects spoofed formats and active documents", () => {
  assert.throws(() =>
    validateMedia(
      new TextEncoder().encode('<svg onload="alert(1)">'),
      "image/png",
    ),
  );
  assert.throws(() =>
    validateMedia(new TextEncoder().encode("<html>"), "text/html"),
  );
  assert.doesNotThrow(() =>
    validateMedia(
      Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10]),
      "image/png",
    ),
  );
  assert.doesNotThrow(() =>
    validateMedia(new TextEncoder().encode("WEBVTT\n\n"), "text/vtt"),
  );
});
