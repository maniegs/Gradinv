import { head, list, put, del } from "@vercel/blob";
import {
  FlipbookManifest,
  FlipbookMeta,
  FlipbookPage,
  MANIFEST_PATHNAME,
  META_PATHNAME,
  PAGE_PREFIX,
  RETENTION_MS,
} from "./flipbook";

const defaultManifest = (): FlipbookManifest => ({ pages: [] });

export async function readManifest(): Promise<FlipbookManifest> {
  try {
    const info = await head(MANIFEST_PATHNAME);
    const res = await fetch(info.url, { cache: "no-store" });
    if (!res.ok) return defaultManifest();
    return (await res.json()) as FlipbookManifest;
  } catch {
    return defaultManifest();
  }
}

export async function writeManifest(manifest: FlipbookManifest): Promise<void> {
  await put(MANIFEST_PATHNAME, JSON.stringify(manifest), {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  });
}

export async function readMeta(): Promise<FlipbookMeta | null> {
  try {
    const info = await head(META_PATHNAME);
    const res = await fetch(info.url, { cache: "no-store" });
    if (!res.ok) return null;
    return (await res.json()) as FlipbookMeta;
  } catch {
    return null;
  }
}

export async function writeMeta(meta: FlipbookMeta): Promise<void> {
  await put(META_PATHNAME, JSON.stringify(meta), {
    access: "public",
    addRandomSuffix: false,
    allowOverwrite: true,
    contentType: "application/json",
  });
}

export async function touchExpiry(): Promise<FlipbookMeta> {
  const meta: FlipbookMeta = {
    expiresAt: new Date(Date.now() + RETENTION_MS).toISOString(),
    expired: false,
  };
  await writeMeta(meta);
  return meta;
}

export async function deleteAllFlipbookBlobs(): Promise<void> {
  let cursor: string | undefined;
  do {
    const result = await list({ prefix: "flipbook/", cursor, limit: 100 });
    if (result.blobs.length > 0) {
      await del(result.blobs.map((b) => b.url));
    }
    cursor = result.hasMore ? result.cursor : undefined;
  } while (cursor);

  await writeMeta({
    expiresAt: new Date().toISOString(),
    expired: true,
  });
}

export async function deletePageBlob(page: FlipbookPage): Promise<void> {
  await del(page.url);
}

export async function addPage(
  pathname: string,
  url: string,
  id?: string,
): Promise<FlipbookPage> {
  const manifest = await readManifest();
  const page: FlipbookPage = {
    id: id ?? crypto.randomUUID(),
    url,
    pathname,
    uploadedAt: new Date().toISOString(),
  };
  manifest.pages.push(page);
  await writeManifest(manifest);
  await touchExpiry();
  return page;
}

export async function reorderPages(ids: string[]): Promise<FlipbookManifest> {
  const manifest = await readManifest();
  const byId = new Map(manifest.pages.map((p) => [p.id, p]));
  const ordered: FlipbookPage[] = [];
  for (const id of ids) {
    const page = byId.get(id);
    if (page) ordered.push(page);
  }
  if (ordered.length !== manifest.pages.length) {
    throw new Error("Invalid page order");
  }
  manifest.pages = ordered;
  await writeManifest(manifest);
  await touchExpiry();
  return manifest;
}

export async function removePage(id: string): Promise<FlipbookManifest> {
  const manifest = await readManifest();
  const index = manifest.pages.findIndex((p) => p.id === id);
  if (index === -1) throw new Error("Page not found");
  const [removed] = manifest.pages.splice(index, 1);
  await deletePageBlob(removed);
  await writeManifest(manifest);
  if (manifest.pages.length > 0) {
    await touchExpiry();
  }
  return manifest;
}

export function pagePathname(id: string, ext: "jpg" | "png"): string {
  return `${PAGE_PREFIX}${id}.${ext}`;
}
