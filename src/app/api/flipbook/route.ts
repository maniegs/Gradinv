import { NextResponse } from "next/server";
import { EMPTY_MESSAGE } from "@/lib/flipbook";
import { readManifest, readMeta } from "@/lib/blob-store";

export async function GET() {
  try {
    const [manifest, meta] = await Promise.all([readManifest(), readMeta()]);
    const expired = meta?.expired === true;
    const empty = manifest.pages.length === 0;
    const pages = expired
      ? []
      : manifest.pages.map((page) => ({
          ...page,
          url: `/api/flipbook/image/${page.id}`,
        }));

    return NextResponse.json({
      pages,
      expired,
      empty,
      expiresAt: meta?.expiresAt ?? null,
      message: expired || empty ? EMPTY_MESSAGE : null,
    });
  } catch (error) {
    console.error("GET /api/flipbook", error);
    return NextResponse.json(
      { pages: [], expired: false, empty: true, message: EMPTY_MESSAGE },
      { status: 500 },
    );
  }
}
