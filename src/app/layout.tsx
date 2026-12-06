import type { Metadata, Viewport } from "next";
import "./globals.css";
import { AppNav } from "@/components/AppNav";
import { AccountSync } from "@/account/AccountSync";
import { AiScreenProvider } from "@/ai/AiScreenContext";
import { AssistantPanel } from "@/ai/AssistantPanel";
import { RegisterSW } from "@/components/RegisterSW";

export const metadata: Metadata = {
  title: "English",
  description: "Reading, vocabulary and Linguaskill preparation.",
  applicationName: "English",
  appleWebApp: { capable: true, title: "English", statusBarStyle: "default" },
  icons: {
    icon: [{ url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" }],
    apple: [{ url: "/icons/apple-touch-icon.png", sizes: "180x180" }],
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FAF8F5",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en">
      <body>
        <AiScreenProvider>
          {children}
          <AssistantPanel />
        </AiScreenProvider>
        <AppNav />
        <AccountSync />
        <RegisterSW />
      </body>
    </html>
  );
}
