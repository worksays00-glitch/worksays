import { notFound } from "next/navigation";
import WorkSays from "@/components/worksays";
const routes = [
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
  if (!routes.includes(route) && !/^profile\/[0-9a-f-]{36}$/.test(route))
    notFound();
  return <WorkSays route={route} />;
}
