import { put } from "@vercel/blob";
import { NextResponse } from "next/server";
import {
  ALLOWED_TYPES,
  MAX_FILE_BYTES,
  MAX_PAGES,
} from "@/lib/flipbook";
import { addPage, pagePathname, readManifest } from "@/lib/blob-store";

function extForType(type: string): "jpg" | "png" | null {
  if (type === "image/jpeg") return "jpg";
  if (type === "image/png") return "png";
  return null;
}

export async function POST(request: Request) {
  try {
    const manifest = await readManifest();
    if (manifest.pages.length >= MAX_PAGES) {
      return NextResponse.json(
        { error: `Maximum ${MAX_PAGES} images allowed` },
        { status: 400 },
      );
    }

    const form = await request.formData();
    const file = form.get("file");
    if (!(file instanceof File)) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Only PNG and JPEG images are allowed" },
        { status: 400 },
      );
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        { error: "File must be 10 MB or smaller" },
        { status: 400 },
      );
    }

    const ext = extForType(file.type);
    if (!ext) {
      return NextResponse.json({ error: "Invalid image type" }, { status: 400 });
    }

    const id = crypto.randomUUID();
    const pathname = pagePathname(id, ext);

    const blob = await put(pathname, file, {
      access: "private",
      addRandomSuffix: false,
      allowOverwrite: false,
      contentType: file.type,
    });

    const page = await addPage(pathname, blob.url, id);

    return NextResponse.json({
      page: { ...page, url: `/api/flipbook/image/${id}` },
      total: manifest.pages.length + 1,
    });
  } catch (error) {
    console.error("POST /api/flipbook/upload", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
