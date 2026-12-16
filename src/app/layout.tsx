import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MYCA Thread — WhatsApp-First AI CRM",
  description:
    "Unified WhatsApp, Instagram, LinkedIn, Email & VoIP CRM with 5-minute AI agents, native scheduling, and flat unlimited-contact pricing.",
  icons: {
    icon: "/thread-logo.svg",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-canvas text-ink selection:bg-[#d2e7fa] selection:text-[#0f2238]">
        {children}
      </body>
    </html>
  );
}
