import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import { Toaster } from "sonner";
import { siteConfig } from "@/config/site";
import "./globals.css";

const jakarta = localFont({
  src: [
    { path: "./fonts/plus-jakarta-sans-latin-wght-normal.woff2", weight: "200 800", style: "normal" },
  ],
  variable: "--font-jakarta",
  display: "swap",
});

export const metadata: Metadata = {
  title: { default: siteConfig.name, template: `%s | ${siteConfig.shortName}` },
  description: siteConfig.description,
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#0A6BAD" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="id" className={jakarta.variable}>
      <head>
        {/* Muat foto latar lebih awal agar tidak berkedip; ukuran kecil untuk layar ponsel. */}
        <link rel="preload" as="image" href="/bg-kantor-sm.webp" media="(max-width: 768px)" />
        <link rel="preload" as="image" href="/bg-kantor.webp" media="(min-width: 769px)" />
      </head>
      <body>
        {children}
        <Toaster richColors position="top-right" closeButton />
      </body>
    </html>
  );
}
