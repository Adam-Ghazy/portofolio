import type { Metadata } from "next";
import { ThemeProvider } from "@/components/ThemeProvider";
import { I18nProvider } from "@/components/I18nProvider";
import { THEME_INIT_SCRIPT } from "@/lib/theme";
import { getSiteUrl } from "@/lib/site-url";
import "./globals.css";

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: "Adam Ghazy - Portfolio",
  description:
    "Personal portfolio of Adam Ghazy Al Falah, a Mobile, Frontend & Backend Developer building practical applications with Flutter, Next.js, React, Laravel, and REST APIs.",
  keywords: [
    "Adam Ghazy Al Falah",
    "Flutter Developer",
    "Mobile Developer",
    "Frontend Developer",
    "Backend Developer",
    "Laravel Developer",
    "React.js Developer",
    "Indonesia Developer",
    "Madiun Developer",
    "Surabaya Developer",
    "REST API Developer",
    "Software Engineer",
    "PENS Graduate",
  ],
  authors: [{ name: "Adam Ghazy Al Falah", url: siteUrl }],
  creator: "Adam Ghazy Al Falah",
  alternates: {
    canonical: "/",
  },
  openGraph: {
    type: "website",
    locale: "en_US",
    url: siteUrl,
    title: "Adam Ghazy - Portfolio",
    description:
      "Mobile, Frontend & Backend Developer building practical digital solutions with Flutter, Next.js, Laravel, and REST APIs.",
    siteName: "Adam Ghazy Al Falah Portfolio",
  },
  twitter: {
    card: "summary_large_image",
    title: "Adam Ghazy - Portfolio",
    description:
      "Mobile, Frontend & Backend Developer building practical digital solutions with Flutter, Next.js, Laravel, and REST APIs.",
  },
  icons: {
    icon: "/favicon.ico",
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Geist:wght@300..700&family=JetBrains+Mono:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <ThemeProvider>
          <I18nProvider>{children}</I18nProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
