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

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var saved = localStorage.getItem('myca-thread-theme');
    var prefersDark = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (saved === 'dark' || (!saved && prefersDark)) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full bg-canvas text-ink selection:bg-[#d2e7fa] selection:text-[#0f2238] dark:selection:bg-[#1e3a66] dark:selection:text-[#eef2f7]">
        {children}
      </body>
    </html>
  );
}
