import { z } from "zod";
export const postInput = z.object({
  body: z.string().trim().min(1, "Write something before posting.").max(5000),
  visibility: z.enum(["public", "connections", "everyone"]).default("public"),
});
export const profileInput = z.object({
  experience_years: z.number().int().min(0).max(80).nullable().optional(),
  rate_amount: z.number().min(0).max(1000000).nullable().optional(),
  rate_unit: z.enum(["day","job"]).optional(),
  display_name: z.string().trim().min(2).max(80),
  headline: z.string().trim().max(160),
  city: z.string().trim().max(80),
  about: z.string().trim().max(3000),
  skills: z.array(z.string().trim().min(1).max(60)).max(20),
  account_type: z.enum(["worker", "employer", "customer"]),
  available: z.boolean(),
  daily_rate: z.number().min(0).max(1000000),
});
export const jobInput = z
  .object({
    title: z.string().trim().min(4).max(120),
    company_name: z.string().trim().min(2).max(120),
    city: z.string().trim().min(2).max(80),
    description: z.string().trim().min(20).max(6000),
    salary_min: z.number().min(0).max(100000000),
    salary_max: z.number().min(0).max(100000000),
    job_type: z.enum([
      "Full-time",
      "Part-time",
      "Contract",
      "Daily wage",
      "Apprenticeship",
    ]),
  })
  .refine((v) => v.salary_max >= v.salary_min, {
    message: "Maximum pay must be at least minimum pay.",
    path: ["salary_max"],
  });
export function safeNext(value: string | null) {
  return value &&
    value.startsWith("/") &&
    !value.startsWith("//") &&
    !value.includes("\\")
    ? value
    : "/";
}
export function validateUpload(
  file: Pick<File, "size" | "type">,
  kind: "photo" | "document",
) {
  const allowed =
    kind === "photo"
      ? ["image/jpeg", "image/png", "image/webp"]
      : ["application/pdf", "image/jpeg", "image/png"];
  if (!allowed.includes(file.type))
    throw new Error(
      "Choose a JPEG, PNG, WebP photo or a PDF document as appropriate.",
    );
  if (file.size > 10 * 1024 * 1024)
    throw new Error("Files must be 10 MB or smaller.");
}
export const bookingTransitions: Record<string, string[]> = {
  requested: ["accepted", "cancelled"],
  accepted: ["in_progress", "cancelled"],
  in_progress: ["completed", "disputed"],
  disputed: [],
  completed: [],
  cancelled: [],
};

