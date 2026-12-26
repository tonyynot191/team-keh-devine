import type { Metadata, Viewport } from "next";
import "./globals.css";
import PushListener from "./components/PushListener";
import ThemeSync from "./components/ThemeSync";
import { themeScript } from "./components/themeScript";
import SiteChrome from "./components/SiteChrome";
import SiteFooterVisibility from "./components/SiteFooterVisibility";
import ServiceWorkerRegistration from "./components/ServiceWorkerRegistration";
import { Suspense } from "react";

export const metadata: Metadata = {
  title: "Team Keh & Devine | Everything Students Need",
  description:
    "Discover academic resources, accommodation, businesses, events and important student information through Team Keh & Devine.",
  applicationName: "Team Keh & Devine",
  icons: {
    icon: [
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png",
  },
  manifest: "/manifest.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Team Keh & Devine",
    statusBarStyle: "default",
  },
  formatDetection: {
    telephone: false,
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: "#10264A",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="min-h-screen bg-slate-50 antialiased">
        <Suspense fallback={null}>
          <SiteChrome />
        </Suspense>

        {children}

        <Suspense fallback={null}>
          <SiteFooterVisibility />
        </Suspense>

        <ThemeSync />
        <PushListener />
        <ServiceWorkerRegistration />
      </body>
    </html>
  );
}