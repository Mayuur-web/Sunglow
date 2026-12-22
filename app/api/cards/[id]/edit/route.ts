import { NextResponse } from "next/server";

import { parseCardData } from "@/lib/card-data";
import { getCardForEdit, updateCard } from "@/lib/db";
import { NO_STORE, isSameOrigin, readJson } from "@/lib/http";

export const dynamic = "force-dynamic";

interface RouteContext {
  params: Promise<{ id: string }>;
}

function errorResponse(
  status: "missing" | "hidden" | "forbidden",
): NextResponse {
  if (status === "missing") {
    return NextResponse.json(
      { error: "This card is gone or the link is wrong." },
      { status: 404, headers: NO_STORE },
    );
  }
  if (status === "hidden") {
    return NextResponse.json(
      { error: "This card is not available." },
      { status: 410, headers: NO_STORE },
    );
  }
  return NextResponse.json(
    { error: "This device cannot edit this card." },
    { status: 403, headers: NO_STORE },
  );
}

export async function GET(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const editKey = request.headers.get("x-edit-key")?.trim() ?? "";

  if (!editKey) {
    return NextResponse.json(
      { error: "This device cannot edit this card." },
      { status: 403, headers: NO_STORE },
    );
  }

  try {
    const result = await getCardForEdit(id, editKey);
    if (result.status !== "ok") return errorResponse(result.status);
    return NextResponse.json(
      {
        card: {
          id: result.card.id,
          data: result.card.data,
          createdAt: result.card.createdAt,
          listed: result.card.listed,
        },
      },
      { headers: NO_STORE },
    );
  } catch (error) {
    console.error("Verify edit key failed", error);
    return NextResponse.json(
      { error: "Could not check this card. Please try again." },
      { status: 500, headers: NO_STORE },
    );
  }
}

export async function PUT(request: Request, context: RouteContext) {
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

  const parsed = parseCardData(input.data);
  if (!parsed.ok) {
    return NextResponse.json(
      { error: "Please check the card fields.", fields: parsed.errors },
      { status: 400, headers: NO_STORE },
    );
  }

  try {
    const result = await updateCard(id, editKey, parsed.data);
    if (result.status !== "ok") return errorResponse(result.status);
    return NextResponse.json(
      {
        card: {
          id: result.card.id,
          data: result.card.data,
          createdAt: result.card.createdAt,
          listed: result.card.listed,
        },
      },
      { headers: NO_STORE },
    );
  } catch (error) {
    console.error("Update card failed", error);
    return NextResponse.json(
      { error: "Could not save your changes. Please try again." },
      { status: 500, headers: NO_STORE },
    );
  }
}
