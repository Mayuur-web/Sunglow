import { readFile } from "node:fs/promises";
import path from "node:path";

import { ImageResponse } from "next/og";

import { STYLE_MAP, charCount, type CardData } from "@/lib/card-data";
import { getPublicCard } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const WIDTH = 1200;
const HEIGHT = 630;

interface OgFont {
  name: string;
  data: ArrayBuffer;
  weight: 400 | 600;
  style: "normal" | "italic";
}

let fontCache: Promise<OgFont[]> | null = null;

async function readFont(file: string): Promise<ArrayBuffer> {
  const buffer = await readFile(path.join(process.cwd(), "assets", "fonts", file));
  return buffer.buffer.slice(
    buffer.byteOffset,
    buffer.byteOffset + buffer.byteLength,
  ) as ArrayBuffer;
}

function loadFonts(): Promise<OgFont[]> {
  if (fontCache) return fontCache;

  const pending = Promise.all([
    readFont("InstrumentSerif-Regular.ttf"),
    readFont("InstrumentSerif-Italic.ttf"),
    readFont("inter-latin-400-normal.woff"),
    readFont("inter-latin-600-normal.woff"),
  ])
    .then(([serif, serifItalic, inter, interBold]): OgFont[] => [
      { name: "Instrument Serif", data: serif, weight: 400, style: "normal" },
      { name: "Instrument Serif", data: serifItalic, weight: 400, style: "italic" },
      { name: "Inter", data: inter, weight: 400, style: "normal" },
      { name: "Inter", data: interBold, weight: 600, style: "normal" },
    ])
    .catch((error: unknown) => {
      fontCache = null;
      throw error;
    });

  fontCache = pending;
  return pending;
}

function Backdrop() {
  return (
    <div
      style={{
        position: "absolute",
        top: 0,
        left: 0,
        width: WIDTH,
        height: HEIGHT,
        display: "flex",
      }}
    >
      <div
        style={{
          position: "absolute",
          top: -200,
          right: -160,
          width: 600,
          height: 600,
          borderRadius: 300,
          display: "flex",
          background:
            "radial-gradient(circle, rgba(242,169,59,0.34) 0%, rgba(242,169,59,0.1) 45%, rgba(242,169,59,0) 70%)",
        }}
      />
      <div
        style={{
          position: "absolute",
          top: 112,
          right: 74,
          width: 150,
          height: 75,
          overflow: "hidden",
          display: "flex",
        }}
      >
        <div
          style={{
            width: 150,
            height: 150,
            borderRadius: 75,
            backgroundColor: "#F2A93B",
            display: "flex",
          }}
        />
      </div>
      <div
        style={{
          position: "absolute",
          top: 187,
          right: 46,
          width: 206,
          height: 2,
          backgroundColor: "#D6C9B5",
          display: "flex",
        }}
      />
    </div>
  );
}

function Wordmark() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "flex-start",
        fontFamily: "Instrument Serif",
        fontSize: 48,
        lineHeight: 1,
        letterSpacing: -1,
        color: "#1A1714",
      }}
    >
      <span>sunglow</span>
      <div
        style={{
          width: 9,
          height: 9,
          borderRadius: 9,
          backgroundColor: "#F2A93B",
          marginLeft: 3,
          marginTop: 7,
          display: "flex",
        }}
      />
    </div>
  );
}

function CardOgImage({ data }: { data: CardData }) {
  const lines = [data.line1, data.line2].filter(Boolean);
  const maxLen = Math.max(1, charCount(data.line1), charCount(data.line2));
  const lyricSize = Math.max(31, Math.min(96, Math.floor(1030 / (maxLen * 0.52))));
  const style = STYLE_MAP[data.style];

  return (
    <div
      style={{
        position: "relative",
        width: WIDTH,
        height: HEIGHT,
        display: "flex",
        backgroundColor: "#FAF6EF",
        color: "#1A1714",
        fontFamily: "Inter",
        overflow: "hidden",
      }}
    >
      <Backdrop />

      <div
        style={{
          position: "absolute",
          top: 46,
          left: 60,
          right: 60,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
        }}
      >
        <Wordmark />
        <div
          style={{
            display: "flex",
            alignItems: "center",
            padding: "10px 16px",
            border: "1px solid #E8DFD0",
            borderRadius: 999,
            backgroundColor: "rgba(255,253,249,0.78)",
            color: "#6B6259",
            fontSize: 14,
            fontWeight: 600,
            letterSpacing: 1.5,
            textTransform: "uppercase",
          }}
        >
          {style.index} · {style.name}
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          top: 148,
          left: 60,
          right: 60,
          bottom: 104,
          display: "flex",
          alignItems: "center",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "stretch",
            maxWidth: 1070,
          }}
        >
          <div
            style={{
              width: 5,
              borderRadius: 3,
              backgroundColor: "#F2A93B",
              marginRight: 24,
              flexShrink: 0,
              display: "flex",
            }}
          />
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              maxWidth: 1000,
            }}
          >
            {lines.map((line, index) => (
              <div
                key={`${index}-${line}`}
                style={{
                  fontFamily: "Instrument Serif",
                  fontSize: lyricSize,
                  lineHeight: 0.99,
                  letterSpacing: Math.round(lyricSize * -0.025),
                  fontStyle: index === 1 ? "italic" : "normal",
                  color: "#1A1714",
                }}
              >
                {line}
              </div>
            ))}
          </div>
        </div>
      </div>

      <div
        style={{
          position: "absolute",
          bottom: 42,
          left: 60,
          right: 60,
          display: "flex",
          alignItems: "flex-end",
          justifyContent: "space-between",
        }}
      >
        <div style={{ display: "flex", flexDirection: "column", maxWidth: 720 }}>
          <div
            style={{
              fontSize: 17,
              fontWeight: 600,
              letterSpacing: 1.8,
              textTransform: "uppercase",
              lineHeight: 1.2,
              color: "#1A1714",
            }}
          >
            {data.song}
          </div>
          {data.artist ? (
            <div
              style={{
                marginTop: 7,
                fontSize: 15,
                fontWeight: 400,
                letterSpacing: 1.6,
                textTransform: "uppercase",
                lineHeight: 1.2,
                color: "#6B6259",
              }}
            >
              {data.artist}
            </div>
          ) : null}
        </div>
        <div style={{ display: "flex", fontSize: 14, color: "#8A7F73", letterSpacing: 0.2 }}>
          A moving lyric card · sunglow
        </div>
      </div>
    </div>
  );
}

function MissingOgImage({ hidden }: { hidden: boolean }) {
  return (
    <div
      style={{
        position: "relative",
        width: WIDTH,
        height: HEIGHT,
        display: "flex",
        backgroundColor: "#FAF6EF",
        color: "#1A1714",
        fontFamily: "Inter",
        overflow: "hidden",
      }}
    >
      <Backdrop />
      <div style={{ position: "absolute", top: 46, left: 60, display: "flex" }}>
        <Wordmark />
      </div>
      <div
        style={{
          position: "absolute",
          top: 150,
          left: 60,
          right: 60,
          bottom: 64,
          display: "flex",
          flexDirection: "column",
          justifyContent: "center",
        }}
      >
        <div
          style={{
            fontFamily: "Instrument Serif",
            fontSize: hidden ? 78 : 72,
            lineHeight: 1,
            letterSpacing: -2,
            color: "#1A1714",
          }}
        >
          {hidden ? "This card is" : "This card is gone"}
        </div>
        <div
          style={{
            fontFamily: "Instrument Serif",
            fontSize: hidden ? 78 : 72,
            fontStyle: "italic",
            lineHeight: 1.02,
            letterSpacing: -2,
            color: "#1A1714",
            display: "flex",
          }}
        >
          {hidden ? "not available." : "or the link is wrong."}
        </div>
        <div style={{ marginTop: 22, fontSize: 17, color: "#6B6259", display: "flex" }}>
          Make your own little card at sunglow.
        </div>
      </div>
    </div>
  );
}

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;

  let fonts: OgFont[];
  try {
    fonts = await loadFonts();
  } catch (error) {
    console.error("Load OG fonts failed", error);
    return new Response("Image unavailable", { status: 500 });
  }

  let result;
  try {
    result = await getPublicCard(id);
  } catch (error) {
    console.error("Load card for OG failed", error);
    return new Response("Image unavailable", { status: 500 });
  }

  if (result.status !== "ok") {
    const hidden = result.status === "hidden";
    const response = new ImageResponse(
      <MissingOgImage hidden={hidden} />,
      {
        width: WIDTH,
        height: HEIGHT,
        fonts,
        status: hidden ? 410 : 404,
      },
    );
    response.headers.set("Cache-Control", "no-store");
    return response;
  }

  const response = new ImageResponse(
    <CardOgImage data={result.card.data} />,
    {
      width: WIDTH,
      height: HEIGHT,
      fonts,
    },
  );
  response.headers.set(
    "Cache-Control",
    "public, max-age=0, s-maxage=300, stale-while-revalidate=60",
  );
  return response;
}
