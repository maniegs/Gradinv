import { NextResponse } from "next/server";
import { removePage } from "@/lib/blob-store";

type RouteContext = { params: Promise<{ id: string }> };

export async function DELETE(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const manifest = await removePage(id);
    return NextResponse.json({ pages: manifest.pages });
  } catch (error) {
    console.error("DELETE /api/flipbook/[id]", error);
    const message = error instanceof Error ? error.message : "Delete failed";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
