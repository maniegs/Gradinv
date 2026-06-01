import { NextResponse } from "next/server";
import { reorderPages } from "@/lib/blob-store";

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as { ids?: string[] };
    if (!body.ids || !Array.isArray(body.ids) || body.ids.length === 0) {
      return NextResponse.json({ error: "ids array required" }, { status: 400 });
    }

    const manifest = await reorderPages(body.ids);
    return NextResponse.json({ pages: manifest.pages });
  } catch (error) {
    console.error("PUT /api/flipbook/order", error);
    const message =
      error instanceof Error ? error.message : "Reorder failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
