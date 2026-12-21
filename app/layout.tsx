import type { Metadata, Viewport } from "next";
import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";

import { configuredSiteOrigin } from "@/lib/site";

import "./globals.css";
import "./card.css";
import "./maker.css";

const instrumentSerif = Instrument_Serif({
  weight: "400",
  style: ["normal", "italic"],
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-sans",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

const siteUrl = configuredSiteOrigin() ?? "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: "Sunglow — Give your words some light.",
    template: "%s · Sunglow",
  },
  description:
    "Turn a song and a short lyric line into a moving card. Share it with one link or save it as an image. Free, no account.",
  applicationName: "Sunglow",
  creator: "Sunglow",
  publisher: "Sunglow",
  openGraph: {
    type: "website",
    siteName: "Sunglow",
    title: "Sunglow — Give your words some light.",
    description:
      "Turn a song and a short lyric line into a moving card. Share it with one link or save it as an image.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Sunglow — Give your words some light.",
    description:
      "Turn a song and a short lyric line into a moving card. Share it with one link or save it as an image.",
  },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#FAF6EF",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" data-scroll-behavior="smooth">
      <body
        className={`${instrumentSerif.variable} ${inter.variable} ${jetbrainsMono.variable}`}
      >
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
