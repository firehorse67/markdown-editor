import type { Metadata } from "next";
import Script from "next/script";
import { Source_Sans_3 } from "next/font/google";
import { Providers } from "@/components/providers/Providers";
import "./globals.css";

const sourceSans = Source_Sans_3({
  subsets: ["latin"],
  variable: "--font-source-sans",
});

export const metadata: Metadata = {
  title: "Markdown Editor",
  description: "Personal markdown editor with live preview, import, and export.",
  metadataBase: new URL("https://markdown.goreyapps.com"),
  alternates: {
    canonical: "https://markdown.goreyapps.com",
  },
  robots: {
    index: false,
    follow: false,
  },
  icons: {
    icon: "/favicon.ico",
    apple: "/apple-touch-icon.png",
  },
  manifest: "/site.webmanifest",
  appleWebApp: {
    capable: true,
    title: "Markdown",
    statusBarStyle: "default",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={`${sourceSans.variable} font-sans`}>
        <Providers>
          {children}
        </Providers>
        {/* Google Tag Manager on markdown.goreyapps.com only; other copies load nothing. */}
        <Script src="/analytics.js" strategy="afterInteractive" />
      </body>
    </html>
  );
}
