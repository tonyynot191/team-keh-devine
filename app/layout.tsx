
import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "./globals.css";
import SiteHeader from "./components/SiteHeader";
import SiteFooter from "./components/SiteFooter";
import ServiceWorkerRegistration from "./components/ServiceWorkerRegistration";
import MobileBottomNav from "./components/MobileBottomNav";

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
    <html lang="en">
      <body className="min-h-screen bg-slate-50 antialiased">
        <Suspense
          fallback={
            <div className="h-[76px] border-b border-slate-200 bg-white sm:h-[82px]" />
          }
        >
          <SiteHeader />
        </Suspense>

        {children}

<SiteFooter />

<ServiceWorkerRegistration />
<Suspense fallback={null}>
  <MobileBottomNav />
</Suspense>
      </body>
    </html>
  );
}
