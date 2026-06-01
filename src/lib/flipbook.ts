export const MAX_PAGES = 50;
export const MAX_FILE_BYTES = 10 * 1024 * 1024;
export const ALLOWED_TYPES = new Set(["image/jpeg", "image/png"]);
export const MANIFEST_PATHNAME = "flipbook/manifest.json";
export const META_PATHNAME = "flipbook/meta.json";
export const PAGE_PREFIX = "flipbook/pages/";
export const RETENTION_MS = 180 * 24 * 60 * 60 * 1000; // ~6 months

export type FlipbookPage = {
  id: string;
  url: string;
  pathname: string;
  uploadedAt: string;
};

export type FlipbookManifest = {
  pages: FlipbookPage[];
};

export type FlipbookMeta = {
  expiresAt: string;
  expired?: boolean;
};

export const EMPTY_MESSAGE =
  "Empty flipbook — re-upload for viewing";
