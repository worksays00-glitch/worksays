import { z } from "zod";
export const contentKinds = [
  "text",
  "images",
  "video",
  "poll",
  "article",
  "newsletter",
  "announcement",
  "challenge",
  "job",
  "banner",
  "story",
  "skill",
  "before_after",
  "education",
] as const;
export const postSchema = z.object({
  kind: z.enum(contentKinds),
  title: z.string().max(180),
  body: z.string().max(30000),
  language: z.string().regex(/^[a-z]{2,3}(-[A-Za-z]{2,4})?$/),
  translations: z.record(
    z.string().regex(/^[a-z]{2,3}(-[A-Za-z]{2,4})?$/),
    z.object({ title: z.string().max(180), body: z.string().max(30000) }),
  ),
  tags: z.array(z.string().max(60)).max(20),
  skills: z.array(z.string().max(80)).max(20),
  mentions: z.array(z.uuid()).max(20),
  city: z.string().max(80),
  public_access: z.boolean(),
  cta: z.enum(["none", "worker", "employer", "customer"]),
  link_url: z.union([
    z.literal(""),
    z.url().refine((v) => v.startsWith("https://"), "Use an HTTPS link"),
  ]),
  campaign: z.string().max(80),
  poll_options: z.array(z.string().min(1).max(150)).max(8),
  poll_ends_at: z.string().nullable(),
});
export type OfficialPost = z.infer<typeof postSchema> & {
  id: string;
  state: "draft" | "scheduled" | "published" | "archived" | "deleted";
  publish_at: string | null;
  published_at: string | null;
  pinned: boolean;
  featured: boolean;
  revision: number;
  created_at: string;
};
export type OfficialMedia = {
  id: string;
  post_id: string | null;
  path: string;
  name: string;
  mime: string;
  bytes: number;
  alt: string;
  language: string;
  purpose: string;
  position: number;
};
export type OfficialRole = "editor" | "publisher" | "administrator" | null;
export type Stats = {
  followers: number;
  likes: number;
  saves: number;
  reposts: number;
  comments: number;
  votes: Record<string, number>;
};
export const blankPost = (): OfficialPost => ({
  id: "",
  kind: "text",
  title: "",
  body: "",
  language: "en",
  translations: {},
  tags: [],
  skills: [],
  mentions: [],
  city: "",
  public_access: true,
  cta: "worker",
  link_url: "",
  campaign: "",
  poll_options: [],
  poll_ends_at: null,
  state: "draft",
  publish_at: null,
  published_at: null,
  pinned: false,
  featured: false,
  revision: 1,
  created_at: new Date().toISOString(),
});
export function localizedPost(post: OfficialPost, language: string) {
  return post.translations[language] ?? { title: post.title, body: post.body };
}
export function rankOfficial(
  posts: OfficialPost[],
  skills: string[],
  city: string,
  language: string,
) {
  return [...posts].sort((a, b) => {
    const score = (p: OfficialPost) =>
      Number(p.featured) * 8 +
      Number(p.language === language || !!p.translations[language]) * 2 +
      Number(!!city && p.city.toLowerCase() === city.toLowerCase()) * 2 +
      p.skills.filter((s) =>
        skills.some((x) => x.toLowerCase() === s.toLowerCase()),
      ).length *
        3;
    return (
      score(b) - score(a) ||
      Date.parse(b.published_at ?? b.created_at) -
        Date.parse(a.published_at ?? a.created_at)
    );
  });
}
export const splitTags = (value: string) =>
  value
    .split(",")
    .map((v) => v.trim())
    .filter(Boolean);
export function csvCell(value: unknown) {
  const str = String(value ?? "");
  return (
    '"' +
    (/^[=+@\-\t\r]/.test(str) ? "'" : "") +
    str.replaceAll('"', '""') +
    '"'
  );
}
export function validateMedia(bytes: Uint8Array, mime: string) {
  if (!bytes.length || bytes.length > 50 * 1024 * 1024)
    throw new Error("Files must be under 50 MB.");
  const ascii = (start: number, end: number) =>
    String.fromCharCode(...bytes.slice(start, end));
  const valid =
    mime === "image/jpeg"
      ? bytes[0] === 255 && bytes[1] === 216 && bytes[2] === 255
      : mime === "image/png"
        ? bytes.slice(0, 8).join(",") === "137,80,78,71,13,10,26,10"
        : mime === "image/webp"
          ? ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP"
          : mime === "video/mp4"
            ? ascii(4, 8) === "ftyp"
            : mime === "video/webm"
              ? bytes.slice(0, 4).join(",") === "26,69,223,163"
              : mime === "text/vtt"
                ? new TextDecoder()
                    .decode(bytes)
                    .replace(/^\uFEFF/, "")
                    .startsWith("WEBVTT") && bytes.length <= 1024 * 1024
                : false;
  if (!valid)
    throw new Error(
      "File contents do not match a supported JPEG, PNG, WebP, MP4, WebM or WebVTT file.",
    );
}
