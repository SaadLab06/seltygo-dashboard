// POST a CMR file to the n8n webhook that drives the validation pipeline.
// We ALSO stash the original file in Supabase Storage so the dashboard can show
// the real scan, and pass its public URL to n8n (which writes it into the row).
import { supabase } from './supabase'

const WEBHOOK_URL = import.meta.env.VITE_CMR_WEBHOOK_URL || ''
const BUCKET = 'cmr-docs'

export const isWebhookConfigured = Boolean(WEBHOOK_URL)
export const UPLOAD_FIELD = 'data'

// Best-effort: upload the file to Storage and return a public URL.
// Returns '' on any failure (no bucket, no env) so the flow never breaks.
async function stashInStorage(file) {
  if (!supabase) return ''
  try {
    const ext = (file.name.split('.').pop() || 'bin').toLowerCase()
    const id = crypto.randomUUID ? crypto.randomUUID() : String(Date.now())
    const path = `${id}.${ext}`
    const { error } = await supabase.storage
      .from(BUCKET)
      .upload(path, file, { upsert: false, contentType: file.type || undefined })
    if (error) return ''
    const { data } = supabase.storage.from(BUCKET).getPublicUrl(path)
    return data?.publicUrl || ''
  } catch {
    return ''
  }
}

export async function uploadCmr(file) {
  if (!WEBHOOK_URL) throw new Error('Webhook URL non configurée (VITE_CMR_WEBHOOK_URL).')

  const documentUrl = await stashInStorage(file)

  const form = new FormData()
  form.append(UPLOAD_FIELD, file, file.name)
  form.append('fileName', file.name)
  form.append('source', 'seltygo-dashboard')
  if (documentUrl) form.append('document_url', documentUrl)

  const res = await fetch(WEBHOOK_URL, { method: 'POST', body: form })
  if (!res.ok) {
    throw new Error(`Le webhook a répondu ${res.status}`)
  }

  const text = await res.text()
  let body = text
  try {
    body = text ? JSON.parse(text) : null
  } catch {
    /* non-JSON response is fine */
  }

  // n8n's last node may echo the persisted row — pull the cmr id if present so
  // the UI can deep-link to the result without waiting for a full reload.
  const row = Array.isArray(body) ? body[0] : body
  const cmrId =
    (row && (row.cmr_id || row.cmrId || row.id)) ||
    (row && row.json && (row.json.cmr_id || row.json.cmrId)) ||
    null

  return { status: res.status, body, documentUrl, cmrId }
}
