# Flipbook portfolio

Portrait photo flipbook with page-curl spreads, Vercel Blob storage, and a separate editor route.

- **View:** `/` — full-screen flipbook, bottom progress bar (hides when idle), mobile swipe
- **Edit:** `/edit` — upload PNG/JPEG, drag to reorder, remove pages (max 50 × 10 MB)
- **Retention:** uploads reset a 6-month timer; daily cron purges blobs and shows an empty state on the public link

## Deploy on Vercel

1. Push this repo and import it in [Vercel](https://vercel.com).
2. Add **Blob** storage to the project (Vercel will set `BLOB_READ_WRITE_TOKEN`).
3. Set **`CRON_SECRET`** to a long random string (used by the cleanup cron).
4. Deploy. Open `/edit` to upload, then share `/` for viewing.

## Local development

```bash
cp .env.example .env.local
# Add BLOB_READ_WRITE_TOKEN and CRON_SECRET from your Vercel project
npm install
npm run dev
```

Cron only runs on Vercel. To test cleanup locally:

```bash
curl -H "Authorization: Bearer YOUR_CRON_SECRET" http://localhost:3000/api/cron/cleanup
```

## Notes

- No login: keep `/edit` unlinked if you want it obscure.
- After expiry, the public page shows: *Empty flipbook — re-upload for viewing*.
