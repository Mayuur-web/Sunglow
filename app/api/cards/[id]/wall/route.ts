import { NextResponse } from "next/server";

import { setCardListed } from "@/lib/db";
import { NO_STORE, isSameOrigin, readJson } from "@/lib/http";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

export async function POST(request: Request, context: RouteContext) {
  if (!isSameOrigin(request)) {
    return NextResponse.json(
      { error: "This request must come from Sunglow." },
      { status: 403, headers: NO_STORE },
    );
  }

  const { id } = await context.params;

  const read = await readJson(request);
  if (!read.ok) {
    return NextResponse.json(
      { error: read.error },
      { status: read.status, headers: NO_STORE },
    );
  }

  const input =
    read.body && typeof read.body === "object"
      ? (read.body as Record<string, unknown>)
      : {};
  const editKey = typeof input.editKey === "string" ? input.editKey.trim() : "";

  if (!editKey) {
    return NextResponse.json(
      { error: "This device cannot edit this card." },
      { status: 403, headers: NO_STORE },
    );
  }

  if (typeof input.listed !== "boolean") {
    return NextResponse.json(
      { error: "Say true or false for the wall." },
      { status: 400, headers: NO_STORE },
    );
  }

  try {
    const result = await setCardListed(id, editKey, input.listed);
    if (result.status === "missing") {
      return NextResponse.json(
        { error: "This card is gone or the link is wrong." },
        { status: 404, headers: NO_STORE },
      );
    }
    if (result.status === "hidden") {
      return NextResponse.json(
        { error: "This card is not available." },
        { status: 410, headers: NO_STORE },
      );
    }
    if (result.status === "forbidden") {
      return NextResponse.json(
        { error: "This device cannot edit this card." },
        { status: 403, headers: NO_STORE },
      );
    }
    return NextResponse.json({ listed: result.listed }, { headers: NO_STORE });
  } catch (error) {
    console.error("Wall toggle failed", error);
    return NextResponse.json(
      { error: "Could not change the wall setting. Please try again." },
      { status: 500, headers: NO_STORE },
    );
  }
}
