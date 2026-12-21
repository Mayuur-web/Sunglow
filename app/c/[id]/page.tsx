import type { Metadata } from "next";
import { headers } from "next/headers";
import { notFound } from "next/navigation";
import { cache } from "react";

import { ShareView } from "@/components/ShareView";
import { Unavailable } from "@/components/Unavailable";
import { getPublicCard } from "@/lib/db";
import { configuredSiteOrigin } from "@/lib/site";

export const dynamic = "force-dynamic";

// One database read per request, shared by metadata and the page.
const loadCard = cache(getPublicCard);

interface CardPageProps {
  params: Promise<{ id: string }>;
}

async function requestOrigin(): Promise<string> {
  const configured = configuredSiteOrigin();
  if (configured) return configured;

  const headerList = await headers();
  const forwardedHost = headerList.get("x-forwarded-host")?.split(",")[0]?.trim();
  const host =
    forwardedHost ||
    headerList.get("host")?.trim() ||
    null;
  const forwardedProto = headerList.get("x-forwarded-proto")?.split(",")[0]?.trim();
  const proto =
    forwardedProto ||
    (host && (host.startsWith("localhost") || host.startsWith("127."))
      ? "http"
      : "https");
  const cleanHost = host || "localhost:3000";
  return `${proto}://${cleanHost}`;
}

export async function generateMetadata({ params }: CardPageProps): Promise<Metadata> {
  const { id } = await params;

  let result;
  try {
    result = await loadCard(id);
  } catch (error) {
    console.error("Load card metadata failed", error);
    return {
      title: "Lyric card",
      robots: { index: false, follow: false },
    };
  }

  if (result.status !== "ok") {
    return {
      title: result.status === "hidden" ? "Card not available" : "Card not found",
      robots: { index: false, follow: false },
    };
  }

  const { data } = result.card;
  const origin = await requestOrigin();
  const pageUrl = `${origin}/c/${result.card.id}`;
  const imageUrl = `${origin}/c/${result.card.id}/og`;
  const songLine = `${data.song}${data.artist ? ` — ${data.artist}` : ""}`;
  const lyricLine = `${data.line1}${data.line2 ? ` / ${data.line2}` : ""}`;
  const description = `“${lyricLine}” — a moving lyric card on Sunglow.`;
  const title = `${songLine} · Sunglow`;

  return {
    title: songLine,
    description,
    alternates: { canonical: pageUrl },
    robots: { index: false, follow: false },
    openGraph: {
      type: "website",
      siteName: "Sunglow",
      title,
      description,
      url: pageUrl,
      locale: "en_US",
      images: [
        {
          url: imageUrl,
          width: 1200,
          height: 630,
          alt: `Sunglow lyric card for ${songLine}`,
          type: "image/png",
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [imageUrl],
    },
  };
}

export default async function CardPage({ params }: CardPageProps) {
  const { id } = await params;

  let result;
  try {
    result = await loadCard(id);
  } catch (error) {
    console.error("Load card page failed", error);
    return (
      <Unavailable
        title="This card is taking a little longer."
        copy="The card could not open right now. Please try again in a moment."
        homeLabel="Back to home"
      />
    );
  }

  if (result.status === "missing") notFound();

  if (result.status === "hidden") {
    return (
      <Unavailable
        title="This card is not available."
        copy="It was hidden after reports."
        homeLabel="Back to home"
      />
    );
  }

  return (
    <ShareView
      card={{
        id: result.card.id,
        data: result.card.data,
      }}
    />
  );
}
