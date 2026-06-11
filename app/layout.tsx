import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { I18nProvider } from "@/lib/i18n/client";
import { getDict, getLocale } from "@/lib/i18n/server";
import { siteOrigin } from "@/lib/site-url";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export async function generateMetadata(): Promise<Metadata> {
  const d = await getDict();
  return {
    // Request-derived origin so OG/twitter URLs point at THIS deployment
    // (preview or prod), not a static env var. See lib/site-url.ts.
    metadataBase: new URL(await siteOrigin()),
    title: d.meta.title,
    description: d.meta.description,
    // The app ships its own translations; machine translation would garble the
    // UI (and Chrome's translator mutates DOM text nodes, which breaks React).
    other: { google: "notranslate" },
  };
}

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const locale = await getLocale();
  return (
    <html
      lang={locale}
      translate="no"
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">
        <I18nProvider locale={locale}>{children}</I18nProvider>
      </body>
    </html>
  );
}
