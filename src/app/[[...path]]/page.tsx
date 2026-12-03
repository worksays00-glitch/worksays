import { notFound } from "next/navigation";
import WorkSays from "@/components/worksays";
const routes = [
  "examples",
  "create",
  "onboarding",
  "",
  "network",
  "jobs",
  "jobs/new",
  "messages",
  "notifications",
  "profile",
  "profile/edit",
  "workers",
  "services",
  "bookings",
  "verification",
  "employer",
  "admin",
  "admin/content-studio",
  "worksays",
  "settings",
  "saved",
  "login",
  "register",
  "reset-password",
  "update-password",
  "support",
  "legal",
  "groups",
  "learning",
];
export default async function Page({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const { path = [] } = await params;
  const route = path.join("/");
  if (
    !routes.includes(route) &&
    !/^profile\/[0-9a-f-]{36}$/.test(route) &&
    !/^worksays\/posts\/[0-9a-f-]{36}$/.test(route)
  )
    notFound();
  return <WorkSays route={route} />;
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ path?: string[] }>;
}) {
  const route = (await params).path?.join("/") ?? "";
  if (!route.startsWith("worksays")) return {};
  const base =
    process.env.NEXT_PUBLIC_SITE_URL ?? "https://worksays.vercel.app";
  let title = "WorkSays — Let Your Work Speak.",
    description =
      "Official WorkSays community. Show your skills. Build your future.";
  const id = route.match(/^worksays\/posts\/([0-9a-f-]{36})$/)?.[1];
  if (
    id &&
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
  ) {
    try {
      const result = await fetch(
        `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/official_posts?id=eq.${id}&select=title,body&state=eq.published&public_access=eq.true`,
        {
          headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY },
          cache: "no-store",
        },
      );
      if (result.ok) {
        const rows = await result.json();
        if (rows[0]) {
          title = rows[0].title || title;
          description = rows[0].body.slice(0, 180);
        }
      }
    } catch {
      /* Keep generic public metadata if the database is unavailable. */
    }
  }
  return {
    title,
    description,
    alternates: { canonical: `${base}/${route}` },
    openGraph: {
      title,
      description,
      url: `${base}/${route}`,
      type: "website",
      images: [`${base}/official-social.png`],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [`${base}/official-social.png`],
    },
  };
}

