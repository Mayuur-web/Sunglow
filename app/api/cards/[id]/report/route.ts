import { NextResponse } from "next/server";

import { reportCard } from "@/lib/db";
import { NO_STORE, isSameOrigin } from "@/lib/http";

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

  try {
    const result = await reportCard(id);
    if (result.status === "missing") {
      return NextResponse.json(
        { error: "This card is gone or the link is wrong." },
        { status: 404, headers: NO_STORE },
      );
    }
    return NextResponse.json(
      { hidden: result.hidden, available: !result.hidden },
      { headers: NO_STORE },
    );
  } catch (error) {
    console.error("Report card failed", error);
    return NextResponse.json(
      { error: "Could not send the report. Please try again." },
      { status: 500, headers: NO_STORE },
    );
  }
}
