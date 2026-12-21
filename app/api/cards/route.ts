import { NextResponse } from "next/server";

import { parseCardData } from "@/lib/card-data";
import { createCard } from "@/lib/db";
import { NO_STORE, isSameOrigin, readJson } from "@/lib/http";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  if (!isSameOrigin(request)) {
    return NextResponse.json(
      { error: "This request must come from Sunglow." },
      { status: 403, headers: NO_STORE },
    );
  }

  const read = await readJson(request);
  if (!read.ok) {
    return NextResponse.json(
      { error: read.error },
      { status: read.status, headers: NO_STORE },
    );
  }

  const body = read.body;
  const payload =
    body && typeof body === "object" && "data" in body
      ? (body as { data: unknown }).data
      : body;
  const parsed = parseCardData(payload);

  if (!parsed.ok) {
    return NextResponse.json(
      { error: "Please check the card fields.", fields: parsed.errors },
      { status: 400, headers: NO_STORE },
    );
  }

  try {
    const created = await createCard(parsed.data);
    return NextResponse.json(created, { status: 201, headers: NO_STORE });
  } catch (error) {
    console.error("Create card failed", error);
    return NextResponse.json(
      { error: "Could not save your card. Please try again." },
      { status: 500, headers: NO_STORE },
    );
  }
}
