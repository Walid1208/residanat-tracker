import type { Metadata, Viewport } from "next";
import { Geist } from "next/font/google";
import "./globals.css";
import { Sidebar } from "@/components/layout/sidebar";
import { MobileNav } from "@/components/layout/mobile-nav";
import { TimerWidget } from "@/components/timer-widget";
import { GlobalProviders } from "@/components/global-providers";
import { PinGate } from "@/components/pin-gate";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Residanat Tracker",
  description: "Medical residency exam preparation - 563 courses",
  manifest: "/manifest.json",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  maximumScale: 1,
  themeColor: "#1E40AF",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={`${geistSans.variable} font-sans antialiased`}>
        <PinGate>
          <div className="flex min-h-screen">
            <Sidebar />
            <main className="flex-1 pb-20 md:pb-0 md:ml-64">
              <div className="container mx-auto max-w-6xl px-4 py-6">
                {children}
              </div>
            </main>
            <MobileNav />
            <TimerWidget />
            <GlobalProviders />
          </div>
        </PinGate>
      </body>
    </html>
  );
}
