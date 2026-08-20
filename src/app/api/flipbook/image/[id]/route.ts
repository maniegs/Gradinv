import { NextResponse } from "next/server";
import { get } from "@vercel/blob";
import { readManifest } from "@/lib/blob-store";

type RouteContext = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: RouteContext) {
  try {
    const { id } = await context.params;
    const manifest = await readManifest();
    const page = manifest.pages.find((p) => p.id === id);
    if (!page) {
      return NextResponse.json({ error: "Page not found" }, { status: 404 });
    }

    const result = await get(page.pathname, { access: "private" });
    if (!result) {
      return NextResponse.json({ error: "Image not found" }, { status: 404 });
    }

    const headers = new Headers();
    headers.set("Content-Type", result.blob.contentType ?? "application/octet-stream");
    headers.set("Cache-Control", result.blob.cacheControl || "public, max-age=31536000, immutable");

    return new Response(result.stream as unknown as BodyInit, { headers });
  } catch (error) {
    console.error("GET /api/flipbook/image/[id]", error);
    return NextResponse.json({ error: "Image load failed" }, { status: 500 });
  }
}