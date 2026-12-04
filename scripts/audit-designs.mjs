import fs from "node:fs";
import path from "node:path";
const base = "stitch_worksays_platform_ui_ux_design";
const audit = [];
let media = [];
for (const name of fs.readdirSync(base)) {
  const file = path.join(base, name, "code.html");
  if (!fs.existsSync(file)) continue;
  const html = fs.readFileSync(file, "utf8");
  const images = [
    ...html.matchAll(
      /(?:src="|url\(')(https:\/\/lh3\.googleusercontent\.com\/[^"')]+)/g,
    ),
  ].map((m) => m[1]);
  audit.push({
    screen: name,
    bytes: Buffer.byteLength(html),
    images: images.length,
    headings: [...html.matchAll(/<h[1-3][^>]*>([\s\S]*?)<\/h[1-3]>/g)].map(
      (m) => m[1].replace(/<[^>]*>/g, "").trim(),
    ),
  });
  if (name === "worksays_home_feed") media = [...new Set(images)];
}
fs.mkdirSync("docs", { recursive: true });
fs.writeFileSync(
  "docs/design-audit.json",
  JSON.stringify(audit, null, 2) + "\n",
);
fs.writeFileSync(
  "src/lib/design-media.json",
  JSON.stringify(media, null, 2) + "\n",
);
console.log(
  `Read all ${audit.length} HTML design screens; retained ${media.length} original feed image references.`,
);
