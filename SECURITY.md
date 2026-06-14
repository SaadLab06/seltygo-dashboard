# Security posture — SeltyGo CMR dashboard

Quick audit of the public-facing surface. The dashboard is a static SPA; the only
backend it talks to is Supabase (with the **publishable / anon key**) and the n8n
webhook. The anon key is embedded in the browser bundle and must be treated as
**public**, so all real protection lives in Supabase RLS.

## Trust model

| Actor | Key | Can do |
| --- | --- | --- |
| Browser (dashboard) | anon / publishable | **read** `cmr_documents`, **upload** scans to `cmr-docs` |
| n8n pipeline | service-role | **write** validated rows (bypasses RLS) |
| Public | — | **read** uploaded scans (bucket is public) |

## What's enforced (`supabase/realtime-security.sql`)

- ✅ Anon key **cannot** insert/update/delete `cmr_documents` — only n8n (service
  role) writes the validation store. RLS is on with no anon write policy.
- ✅ Uploaded scans are **immutable** to the anon key (insert + read only, no
  update/delete policy).
- ✅ Realtime is scoped to `cmr_documents` only.

## Known accepted risks (fine for the demo — revisit before real client data)

1. **Full-table read.** `cmr_documents` SELECT is `using (true)`, so anyone with
   the (public) anon key can read every row. For production, add an `org_id`
   column and scope reads to the authenticated org. Sketch is in the SQL file.
2. **Public storage bucket.** `cmr-docs` is public-read and anon can upload with
   no size/type cap at the policy layer (the UI restricts to JPG/PNG/WEBP/PDF,
   but that's client-side only). Mitigations for production:
   - set a **file-size limit** and allowed MIME types on the bucket
     (Supabase → Storage → bucket settings),
   - make the bucket **private** and serve scans via short-lived signed URLs,
   - add a Storage upload rate limit / turnstile in front of the upload.
3. **Open webhook.** The n8n webhook accepts unauthenticated POSTs. Add a shared
   secret header (checked in the first n8n node) before going live.

## Deploying to Vercel

Set these as **Environment Variables** (they're inlined at build time, so they
must exist before the build runs):

```
VITE_SUPABASE_URL
VITE_SUPABASE_PUBLISHABLE_KEY
VITE_CMR_WEBHOOK_URL
```

`vercel.json` already pins the Vite framework, build command, output dir, and the
SPA rewrite. Never put the **service-role** key in any `VITE_*` var — it would
ship to the browser.
