import type { Metadata } from "next";
import "@fontsource/inter/400.css";
import "@fontsource/inter/500.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "./globals.css";
import { PlatformProvider } from "@/components/platform-provider";
export const metadata: Metadata = {
  title: {
    default: "WorkSays — Let your work speak",
    template: "%s | WorkSays",
  },
  description:
    "A professional community for skilled workers. Share your craft, find opportunities, and build trusted connections.",
};
export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body>
        <PlatformProvider>{children}</PlatformProvider>
      </body>
    </html>
  );
}
