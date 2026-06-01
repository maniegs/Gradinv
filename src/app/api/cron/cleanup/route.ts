import { NextResponse } from "next/server";
import { deleteAllFlipbookBlobs, readMeta } from "@/lib/blob-store";

export async function GET(request: Request) {
  const auth = request.headers.get("authorization");
  const secret = process.env.CRON_SECRET;

  if (!secret || auth !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const meta = await readMeta();
    if (!meta?.expiresAt) {
      return NextResponse.json({ ok: true, action: "nothing_to_expire" });
    }

    if (meta.expired) {
      return NextResponse.json({ ok: true, action: "already_expired" });
    }

    const expiresAt = new Date(meta.expiresAt).getTime();
    if (Date.now() < expiresAt) {
      return NextResponse.json({
        ok: true,
        action: "not_yet",
        expiresAt: meta.expiresAt,
      });
    }

    await deleteAllFlipbookBlobs();
    return NextResponse.json({ ok: true, action: "purged" });
  } catch (error) {
    console.error("GET /api/cron/cleanup", error);
    return NextResponse.json({ error: "Cleanup failed" }, { status: 500 });
  }
}
