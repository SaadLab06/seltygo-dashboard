# SeltyGo · Logi-Core Command Center

React + Vite + Tailwind rebuild of the Stitch dashboard design, for the SeltyGo (Yazid) pitch demo / Loom.

## Run

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # production build → dist/
```

## Screens
- **Batch View** (`/`) — global queue: KPI cards + filterable CMR table.
- **Validation Mode** (`/validation`) — 3-pane workspace: live queue · document viewer · data inspector with the AI-extracted vs ERP comparison and the weight anomaly.

Switch between them via the top nav (Batch View / Validation Mode).

## Editing the demo data
All content is in `src/data/`:
- `batch.js` — KPI cards + batch table rows
- `queue.js` — live queue list (left pane)
- `inspection.js` — document fields, anomalies, and the comparison table

The validation data mirrors the n8n CMR pipeline: order = 12.5 T, scanned CMR = 14.2 T → weight mismatch flagged.

## Database (Supabase)
The dashboard reads CMR records from a single Supabase table, `cmr_documents` — the
same table the n8n pipeline writes its validation results into.

- Client: `src/lib/supabase.js` (env in `.env`, gitignored).
- Data access: `src/lib/cmrApi.js` — `fetchBatchRows()`, `fetchQueue()`, `fetchDocument(cmrId)`.
  **Every call falls back to the local demo data** if the table is missing or env is unset,
  so the UI never breaks during a recording.

### Activate the live DB (one-time)
Open Supabase → SQL Editor → New query → paste `supabase/schema.sql` → Run.
That creates the table, an anon read policy (RLS), and seeds the demo CMRs.
The dashboard switches from static data to the DB automatically on next load.

### n8n → DB contract
After validation, your n8n workflow inserts/updates a row in `cmr_documents`
(`cmr_id`, `status`, `stamp`, `anomalies`, `comparison_rows`, …). The dashboard then
shows it live. Columns are documented in `supabase/schema.sql`.

## Design tokens
Ported verbatim from the Stitch export into `tailwind.config.js` (colors, fonts, spacing, type scale). Fonts (Barlow Condensed, Courier Prime, Material Symbols) load via `index.html`.
